---
'sku': major
---

`sku test`: Add support for `.node.test.*` files

Files matching `*.node.test.*` run in the regular `node` environment instead of `jsdom`.

[`setupTests`](https://seek-oss.github.io/sku/configuration#setuptests) now also accepts an object with `dom` and `node` keys to configure setup files per environment. A string or array applies to the `dom` environment only, so `.node.test.*` files no longer run the setup files unless configured via `setupTests.node`.

**EXAMPLE USAGE:**

```ts
// sku.config.ts
import type { SkuConfig } from 'sku';

export default {
  setupTests: {
    dom: ['./setup-dom-tests.ts'],
    node: ['./setup-node-tests.ts'],
  },
} satisfies SkuConfig;
```
