import type { SkuContext } from '../../../../context/createSkuContext.js';
import type { InlineConfig } from 'vite';
import { vitePluginVocab } from '@vocab/vite';
import { cjsInterop } from 'vite-plugin-cjs-interop';
import react from '@vitejs/plugin-react';
import { displayName } from '@sku-lib/rolldown-plugin-display-name';
import { unassert } from '@sku-lib/rolldown-plugin-unassert';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { getVocabConfig } from '../../../vocab/config.js';
import { skuPlugin } from '../../skuPlugin.js';

const vanillaExtractCompilerPluginAllowlist = [
  // Without this plugin, user-configured overrides won't be passed through to the VE compiler
  'sku:dangerously-set-vite-config',
  'sku:strip-server-config',
];

export const createConfig = (
  skuContext: SkuContext,
  environment?: string,
): InlineConfig => {
  const vocabConfig = getVocabConfig(skuContext);
  const isProductionBuild = process.env.NODE_ENV === 'production';

  return {
    plugins: [
      /**
       * user added plugins (Disabled for SSR)
       */
      skuContext.buildType !== 'ssr' && skuContext.dangerouslySetVitePlugins,

      /**
       * vendor plugins
       */
      vocabConfig && vitePluginVocab({ vocabConfig }),
      cjsInterop({
        dependencies: skuContext.serveCjsInteropDependencies,
        apply: 'serve',
      }),
      cjsInterop({
        dependencies: skuContext.buildCjsInteropDependencies,
        apply: 'build',
      }),
      isProductionBuild && skuContext.displayNamesProd && displayName(),
      react(),
      isProductionBuild &&
        unassert({
          variables: ['assert', 'invariant'],
          modules: ['assert', 'node:assert', 'tiny-invariant', 'outvariant'],
        }),
      vanillaExtractPlugin({
        unstable_pluginFilter: ({ name }) =>
          vanillaExtractCompilerPluginAllowlist.includes(name),
      }),
      /**
       * The sku plugin (only sku specific changes)
       */
      skuPlugin({ skuContext, environment }),
    ],
  };
};
