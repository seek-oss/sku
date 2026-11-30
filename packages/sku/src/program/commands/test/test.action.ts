import { runVocabCompile } from '../../../services/vocab/runVocab.js';
import { configureProject } from '../../../utils/configure.js';
import { assertPathAliasImports } from '../../../utils/pathAliasImports.js';
import type { SkuContext } from '../../../context/createSkuContext.js';
import { runJestTests } from './jest-test-handler.js';
import { vitestHandler } from './vitest-test-handler.js';
import { banner } from '@sku-private/utils/console';

export const testAction = async (
  {
    skuContext,
  }: {
    skuContext: SkuContext;
  },
  { args = [] }: { args: string[] },
) => {
  await configureProject(skuContext);
  await assertPathAliasImports(skuContext.pathAliases);
  await runVocabCompile(skuContext);

  if (skuContext.testRunner === 'vitest') {
    await vitestHandler({ skuContext, args });
    return;
  }

  banner('caution', 'Jest test runner is deprecated', [
    'The Jest test runner is deprecated and will be removed in the next major version of Sku. Please migrate to Vitest.',
    'https://seek-oss.github.io/sku/vitest',
  ]);
  await runJestTests({ args });
};
