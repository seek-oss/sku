---
'pnpm-plugin-sku': patch
---

Deprecate `pnpm-plugin-sku`

`sku` now writes its recommended pnpm settings directly into `pnpm-workspace.yaml`, so this plugin is deprecated and will no longer receive updates.

To migrate, upgrade `sku` and run `sku format`. This removes `pnpm-plugin-sku` from `configDependencies` and adds the recommended settings to `pnpm-workspace.yaml`.
