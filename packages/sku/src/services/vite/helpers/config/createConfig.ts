import type { SkuContext } from '../../../../context/createSkuContext.js';
import { createRequire } from 'node:module';
import type { InlineConfig } from 'vite';
import { vitePluginVocab } from '@vocab/vite';
import { cjsInterop } from 'vite-plugin-cjs-interop';
import react from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { displayName } from '@sku-lib/rolldown-plugin-display-name';
import { unassert } from '@sku-lib/rolldown-plugin-unassert';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { getVocabConfig } from '../../../vocab/config.js';
import { skuPlugin } from '../../skuPlugin.js';

const require = createRequire(import.meta.url);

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

  // ? Review these babel plugins
  const prodBabelPlugins: Array<string | [string, object]> = [
    require.resolve('babel-plugin-transform-react-remove-prop-types'),
    require.resolve('@babel/plugin-transform-react-constant-elements'),
  ];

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
      babel({
        // turn this on for react-compiler support
        // presets: [reactCompilerPreset()],
        plugins: [
          require.resolve('babel-plugin-macros'),
          ...(isProductionBuild ? prodBabelPlugins : []),
        ],
        // Babel plugins currently only run on source code. Webpack runs then on all of
        // `node_modules`, significantly impacting build performance.
        // Running the remaining Babel plugins on all deps isn't that crucial for apps, and the plan
        // is to eventually remove/replace all babel plugins with more performant alternatives.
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
