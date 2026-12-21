import path from 'node:path';
import { defaultExclude, defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { TEST_TIMEOUT } from '@sku-private/test-utils/constants';

const defaultInclude = '**/*.{test,spec}.?(c|m)[jt]s?(x)';
const rolldownPluginUnassertTests = 'packages/rolldown-plugin-unassert';

// Approximate CI durations (in seconds) for the slowest test suites so `--shard`
// distributes heavy suites evenly instead of relying on path-hash luck.
const SUITE_WEIGHTS: Record<string, number> = {
  'tests/browser/storybook-config.test.ts': 106,
  'tests/browser/braid-design-system.test.ts': 92,
  'tests/browser/security-controls.test.ts': 52,
  'tests/browser/typescript-css-modules.test.ts': 45,
  'tests/browser/ssr-hello-world.test.ts': 42,
  'tests/browser/assertion-removal.test.ts': 40,
  'tests/browser/translations.test.ts': 33,
  'tests/node/pnpm-workspace-config.test.ts': 30,
  'tests/browser/styling.test.ts': 28,
  'tests/browser/sku-with-https.test.ts': 25,
  'tests/browser/multiple-routes.test.ts': 25,
  'tests/node/lint-format.test.ts': 23,
  'tests/browser/public-assets.test.ts': 22,
  'tests/browser/sku-webpack-plugin.test.ts': 21,
  'tests/browser/ssr-document.test.ts': 19,
  'tests/browser/custom-src-paths.test.ts': 18,
  'tests/node/test-command.test.ts': 17,
  'tests/browser/logging.test.ts': 17,
  'tests/browser/suspense.test.ts': 14,
  'tests/browser/polyfills.test.ts': 14,
};

const DEFAULT_PROJECT_WEIGHTS: Record<string, number> = {
  browser: 10,
  node: 5,
  unit: 1,
};

class WeightedShardSequencer extends BaseSequencer {
  async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { config } = this.ctx;
    if (!config.shard) {
      return files;
    }

    const { index, count } = config.shard;
    const weighted = files
      .map((spec) => {
        const relativePath = path
          .relative(config.root, spec.moduleId)
          .replaceAll('\\', '/');
        const weight =
          SUITE_WEIGHTS[relativePath] ??
          DEFAULT_PROJECT_WEIGHTS[spec.project.name] ??
          1;
        return { spec, relativePath, weight };
      })
      .sort(
        (a, b) =>
          b.weight - a.weight || a.relativePath.localeCompare(b.relativePath),
      );

    const shards: Array<{ total: number; specs: TestSpecification[] }> =
      Array.from({ length: count }, () => ({ total: 0, specs: [] }));

    for (const { spec, weight } of weighted) {
      let lightest = shards[0];
      for (const shard of shards) {
        if (shard.total < lightest.total) {
          lightest = shard;
        }
      }
      lightest.specs.push(spec);
      lightest.total += weight;
    }

    return shards[index - 1]?.specs ?? [];
  }
}

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    watch: {
      ignored: ['**/fixtures/**'],
    },
  },
  test: {
    exclude: [...defaultExclude, '**/fixtures/**'],
    // Only the benchmark project below has a benchmark suite.
    benchmark: { include: [] },
    hookTimeout: TEST_TIMEOUT + 1000,
    maxWorkers: '80%',
    pool: 'threads',
    restoreMocks: true,
    retry: 1,
    sequence: {
      sequencer: WeightedShardSequencer,
    },
    // Increasing the number so functions using TEST_TIMEOUT can timeout before the test does.
    testTimeout: TEST_TIMEOUT + 1000,
    env: {
      SKU_CSP_NONCE: 'RANDOM_NONCE',
    },
    projects: [
      // Benchmark run with `vitest bench`
      {
        test: {
          name: 'rolldown-plugin-unassert-benchmark',
          root: `./${rolldownPluginUnassertTests}`,
          include: [],
          globalSetup: ['./benchmark/global-setup.ts'],
          benchmark: { include: ['benchmark/**/*.bench.ts'] },
          testTimeout: 30 * 60_000,
          hookTimeout: 10 * 60_000,
        },
      },
      // unit tests don't need snapshot serializers or cli setup
      {
        test: {
          name: 'unit',
          include: [`packages/${defaultInclude}`, `private/${defaultInclude}`],
        },
      },
      // Integration tests spawn sku processes, dev servers and browsers, so they
      // need the process-level isolation of forks.
      {
        test: {
          name: 'node',
          pool: 'forks',
          setupFiles: './vitest-setup.ts',
          include: [`tests/node/${defaultInclude}`],
        },
      },
      {
        test: {
          name: 'browser',
          pool: 'forks',
          setupFiles: './vitest-setup.ts',
          include: [`tests/browser/${defaultInclude}`],
        },
      },
    ],
  },
});
