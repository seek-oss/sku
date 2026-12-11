# `pnpm-plugin-sku`

[PNPM config dependency] for `sku` that configures recommended PNPM settings.

> [!WARNING]
> This package is deprecated and will no longer receive updates.
> `sku` now writes its recommended pnpm settings directly into `pnpm-workspace.yaml`.
> To migrate, upgrade `sku` and run `sku format`, which removes `pnpm-plugin-sku` from `configDependencies`.

## Usage

> [!IMPORTANT]
> This package is intended to be used with `pnpm` version [10.13] or later.
> It will _not_ be automatically loaded in `pnpm` versions prior to 10.13.

```sh
pnpm add --config pnpm-plugin-sku
pnpm install
```

[PNPM config dependency]: https://pnpm.io/config-dependencies
[10.13]: https://github.com/pnpm/pnpm/releases/tag/v10.13.0

## Programmatic Config Access

The default PNPM config used by the plugin can be accessed via the `config` entrypoint:

```ts
import { defaultConfig } from 'pnpm-plugin-sku/config';
```
