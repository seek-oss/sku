import { configDefaults } from 'vitest/config';
import { makeStableViteHashes } from '@sku-private/test-utils';

export default {
  setupTests: {
    dom: ['./setup-test.ts'],
    node: ['./setup-test.node.ts'],
  },
  dangerouslySetVitestConfig: (config) => ({
    ...config,
    exclude: [...(config.exclude ?? configDefaults.exclude), '**/excluded/**'],
  }),
  dangerouslySetViteConfig: makeStableViteHashes,
};
