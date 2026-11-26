import { makeStableViteHashes } from '@sku-private/test-utils';

export default {
  setupTests: {
    dom: ['./setup-test.ts'],
    node: ['./setup-test.node.ts'],
  },
  dangerouslySetViteConfig: makeStableViteHashes,
};
