import type { SkuContext } from '../../../context/createSkuContext.js';
import type { InlineConfig } from 'vite';
import type { TestUserConfig } from 'vitest/node';
import { hasErrorCode } from '../../../utils/error-guards.js';
import { createConfig } from '../../../services/vite/helpers/config/createConfig.js';
import { critical, strong } from '@sku-private/utils/console';

export const vitestHandler = async ({
  skuContext,
  args,
}: {
  skuContext: SkuContext;
  args: string[];
}) => {
  const { parseCLI, startVitest } = await lazyLoadVitest();
  const { configDefaults } = await import('vitest/config');
  const nodeTestGlob = '**/*.node.test.?(c|m)[jt]s?(x)';

  const results = parseCLI(['vitest', ...args]);

  const overrideableOptions: TestUserConfig = skuContext.vitestDecorator({
    css: true,
  });

  // Projects don't inherit inline Vite config or test options, so they are applied to each project explicitly.
  // The Vite config is created per project so plugin instances aren't shared between them.
  const createProject = (test: TestUserConfig): InlineConfig => ({
    ...createConfig(skuContext),
    test: { ...overrideableOptions, ...test },
  });

  const nonOverrideableOptions: TestUserConfig = {
    // options passed in via the CLI will have priority over `dangerouslySetVitestConfig`
    ...results.options,
    projects: [
      createProject({
        name: 'dom',
        environment: 'jsdom',
        setupFiles: skuContext.paths.setupTests.dom,
        include: configDefaults.include,
        exclude: [...configDefaults.exclude, nodeTestGlob],
      }),
      // `.node.test.*` files run in the regular node environment
      createProject({
        name: 'node',
        environment: 'node',
        setupFiles: skuContext.paths.setupTests.node,
        include: [nodeTestGlob],
      }),
    ],
    config: false,
  };

  const ctx = await startVitest(results.filter, {
    ...overrideableOptions,
    ...nonOverrideableOptions,
  });

  if (!ctx.shouldKeepServer()) {
    await ctx.exit();
  }
};

const lazyLoadVitest = async () => {
  try {
    const vitest = await import('vitest/node');
    return vitest;
  } catch (error) {
    if (hasErrorCode(error) && error.code === 'ERR_MODULE_NOT_FOUND') {
      const vitest = strong('vitest');
      console.error(
        critical(
          `Could not find ${vitest}. Please install it in your project's devDependencies.`,
        ),
      );
      process.exit(1);
    }
    throw error;
  }
};
