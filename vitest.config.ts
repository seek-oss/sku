import fs from 'node:fs';
import path from 'node:path';
import { defaultExclude, defineConfig } from 'vitest/config';
import {
  BaseSequencer,
  type Reporter,
  type TestModule,
  type TestSpecification,
  type Vitest,
} from 'vitest/node';
import { TEST_TIMEOUT } from '@sku-private/test-utils/constants';

const defaultInclude = '**/*.{test,spec}.?(c|m)[jt]s?(x)';
const rolldownPluginUnassertTests = 'packages/rolldown-plugin-unassert';
const TIMINGS_DIR = path.join('node_modules', '.cache', 'vitest-timings');

interface ShardTimingsFile {
  updatedAt: number;
  durations: Record<string, number>;
}

const toRelativePosixPath = (root: string, filePath: string) =>
  path.relative(root, filePath).replaceAll('\\', '/');

const loadCachedTimings = (root: string): Record<string, number> => {
  const dir = path.join(root, TIMINGS_DIR);
  if (!fs.existsSync(dir)) {
    return {};
  }

  const files: ShardTimingsFile[] = [];
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.json')) {
      continue;
    }
    try {
      const parsed = JSON.parse(
        fs.readFileSync(path.join(dir, entry), 'utf8'),
      ) as ShardTimingsFile;
      if (parsed && typeof parsed.durations === 'object') {
        files.push(parsed);
      }
    } catch {
      // Ignore corrupt or partial cache files
    }
  }

  files.sort((a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0));

  const merged: Record<string, number> = {};
  for (const file of files) {
    Object.assign(merged, file.durations);
  }
  return merged;
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 1;
};

class CachedTimingsSequencer extends BaseSequencer {
  async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { config } = this.ctx;
    if (!config.shard) {
      return files;
    }

    const { index, count } = config.shard;
    const cachedTimings = loadCachedTimings(config.root);
    const cachedValues = Object.values(cachedTimings);
    const fallbackDuration =
      cachedValues.length > 0 ? median(cachedValues) : undefined;

    const weighted = files
      .map((spec) => {
        const relativePath = toRelativePosixPath(config.root, spec.moduleId);
        const weight =
          cachedTimings[relativePath] ??
          fallbackDuration ??
          fs.statSync(spec.moduleId).size;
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

class TimingsCacheReporter implements Reporter {
  private vitest?: Vitest;

  onInit(vitest: Vitest) {
    this.vitest = vitest;
  }

  onTestRunEnd(testModules: readonly TestModule[]) {
    const shard = this.vitest?.config.shard;
    const root = this.vitest?.config.root;
    if (!shard || !root) {
      return;
    }

    const durations: Record<string, number> = {};
    for (const testModule of testModules) {
      const duration = Math.round(testModule.diagnostic().duration);
      if (duration > 0) {
        durations[toRelativePosixPath(root, testModule.moduleId)] = duration;
      }
    }

    const dir = path.join(root, TIMINGS_DIR);
    fs.mkdirSync(dir, { recursive: true });
    const payload: ShardTimingsFile = { updatedAt: Date.now(), durations };
    fs.writeFileSync(
      path.join(dir, `shard-${shard.index}.json`),
      JSON.stringify(payload, null, 2),
    );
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
    reporters: ['default', new TimingsCacheReporter()],
    restoreMocks: true,
    retry: 1,
    sequence: {
      sequencer: CachedTimingsSequencer,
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
