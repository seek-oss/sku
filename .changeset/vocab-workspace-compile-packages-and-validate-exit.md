---
'sku': patch
---

`translations`: Fix `sku translations validate` exit code and support workspace `compilePackages`

- Exit with a non-zero status code when `sku translations validate` finds missing translation keys instead of reporting success and exiting `0`.
- Compile and validate Vocab translations in workspace `compilePackages` outside `node_modules` alongside the app's own translations.
