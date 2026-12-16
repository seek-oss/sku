# @sku-lib/create

## 2.0.0

### Major Changes

- Remove the `webpack` template ([#1778](https://github.com/seek-oss/sku/pull/1778))

  **BREAKING CHANGE**

  `--template webpack` is no longer supported, and the interactive prompt no longer offers it.
  The available templates are `vite` and `ssr`, which both use Vite and Vitest.
  An unknown `--template` value now fails with an error that lists the available templates.

### Minor Changes

- New projects are scaffolded with recommended pnpm settings written directly into `pnpm-workspace.yaml`, rather than installing `pnpm-plugin-sku`. ([#1718](https://github.com/seek-oss/sku/pull/1718))

- Update templates for the new `sku` defaults ([#1776](https://github.com/seek-oss/sku/pull/1776))

  The `vite` and `ssr` templates no longer set `testRunner: 'vitest'` or `bundler: 'vite'` in `sku.config.ts`, because these are now the defaults in `sku`.

### Patch Changes

- Update `commander` dependency from `^14.0.1` to `^15.1.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

## 1.5.0

### Minor Changes

- Scaffold new apps with `pnpm@12.20.0` ([#1757](https://github.com/seek-oss/sku/pull/1757))

## 1.4.1

### Patch Changes

- `@sku-lib/create` version now tracks the `pnpm` version it was released with, so scaffolded apps always get a consistent, repeatable result. ([#1721](https://github.com/seek-oss/sku/pull/1721))

- Update the SSR create template so `RootLayout` renders `<html>`, `<head>`, and `<body>`, and nest `ErrorBoundary` on a child route. ([#1720](https://github.com/seek-oss/sku/pull/1720))

- Managed Data Mode root layouts now need to render the full `<html>`, `<head>`, and `<body>`, not just inside the `<body>`. Allowing it to render into any part of document. ([#1720](https://github.com/seek-oss/sku/pull/1720))

- Make use of `entrySideEffects` on the Vite SSR and Vite SSG templates ([#1717](https://github.com/seek-oss/sku/pull/1717))

## 1.4.0

### Minor Changes

- Add experimental Managed Data Mode SSR via `buildType: 'ssr'` ([#1687](https://github.com/seek-oss/sku/pull/1687))

  **Experimental — not for production.**
  Managed Data Mode SSR is available for evaluation and testing.
  Do not use it in production yet; the API and behaviour may change.

  **Managed Data Mode** enables sku to own the HTML Document, streaming/hydration, the Node server, and CSP.
  sku wires React Router Data Mode for routing and data.
  Apps own routes, data, and providers.

  Scaffold a new app with `@sku-lib/create`:

  ```sh
  pnpm dlx @sku-lib/create my-app --template ssr
  ```

  Docs: [Server rendering](https://seek-oss.github.io/sku/#/./docs/ssr/)

### Patch Changes

- Stop writing pnpm 10-only settings into `pnpm-workspace.yaml` ([#1699](https://github.com/seek-oss/sku/pull/1699))

  `ignorePatchFailures` and `packageManagerStrictVersion` were removed in pnpm 11, which is what `@sku-lib/create` pins for new apps. Leaving them in the default config made pnpm warn that the settings were unrecognized.

- Updated dependencies [[`1f00a84`](https://github.com/seek-oss/sku/commit/1f00a844dd40a675c27bab56169e4caed48d37b2), [`091e21a`](https://github.com/seek-oss/sku/commit/091e21afd8c7aec5c20e4588cf94adf24eb9992a)]:
  - pnpm-plugin-sku@0.2.1

## 1.3.3

### Patch Changes

- Include Vite client types in the vite template ([#1691](https://github.com/seek-oss/sku/pull/1691))

  New vite projects now have Vite client APIs typed out of the box.

## 1.3.2

### Patch Changes

- Improve package manager detection ([#1674](https://github.com/seek-oss/sku/pull/1674))

  Package manager detection has been improved, and should now correctly detect the package manager your project uses, even when running from a coding agent.

## 1.3.1

### Patch Changes

- Updated dependencies [[`ad2a50d`](https://github.com/seek-oss/sku/commit/ad2a50d31f4ead5a196c5eb4a641382b8acafc31)]:
  - pnpm-plugin-sku@0.2.0

## 1.3.0

### Minor Changes

- Adds `pathAliases` entry for `#src/*` on creation ([#1651](https://github.com/seek-oss/sku/pull/1651))

## 1.2.0

### Minor Changes

- When `pnpm` is used to run the CLI, the `package.json#packageManager` field will now be set to the latest v11 version of PNPM and a `pnpm-workspace.yaml` will be included in directory root ([#1574](https://github.com/seek-oss/sku/pull/1574))

### Patch Changes

- Updated dependencies [[`51ce9bb`](https://github.com/seek-oss/sku/commit/51ce9bba4fce76f42d09c4c005d90d3ba9ba26d1), [`51ce9bb`](https://github.com/seek-oss/sku/commit/51ce9bba4fce76f42d09c4c005d90d3ba9ba26d1), [`51ce9bb`](https://github.com/seek-oss/sku/commit/51ce9bba4fce76f42d09c4c005d90d3ba9ba26d1)]:
  - pnpm-plugin-sku@0.1.0

## 1.1.6

### Patch Changes

- Update `eta` dependency to `^4.5.0` ([#1483](https://github.com/seek-oss/sku/pull/1483))

## 1.1.5

### Patch Changes

- Install pnpm-plugin-sku on creation ([#1478](https://github.com/seek-oss/sku/pull/1478))

## 1.1.4

### Patch Changes

- Migrate package bundling to use tsdown ([#1464](https://github.com/seek-oss/sku/pull/1464))

## 1.1.3

### Patch Changes

- Remove `@sku-lib/vitest` as a peer dependency. ([#1455](https://github.com/seek-oss/sku/pull/1455))

  `@sku-lib/vitest` is now included in the core `sku` package. If you use `testRunner: 'vitest'` in your sku config, simply add `vitest` as a dev dependency if it is not already present:

  ```sh
  pnpm install -D vitest
  ```

  You can safely remove `@sku-lib/vitest` from your dependencies.

## 1.1.2

### Patch Changes

- No longer install `pnpm-plugin-sku` ([#1451](https://github.com/seek-oss/sku/pull/1451))

## 1.1.1

### Patch Changes

- Updated dependencies [[`c7408a2`](https://github.com/seek-oss/sku/commit/c7408a27de24db01fc599bad2e96cd1f3a110682)]:
  - @sku-lib/utils@1.1.1

## 1.1.0

### Minor Changes

- Vite template no longer marked as experimental ([#1431](https://github.com/seek-oss/sku/pull/1431))

## 1.0.1

### Patch Changes

- Updated dependencies [[`67d4fe8`](https://github.com/seek-oss/sku/commit/67d4fe8a8b1b289c08acd31bfa16cc587017eecb)]:
  - @sku-lib/utils@1.1.0

## 1.0.0

### Major Changes

- Drop support for Node.js versions below 22.19.0 ([#1419](https://github.com/seek-oss/sku/pull/1419))

  BREAKING CHANGE:

  The minimum supported Node.js version is now 22.19.0. Consumers must upgrade to Node.js v22.19.0 or later.

- First major release marking stable support for this package ([#1418](https://github.com/seek-oss/sku/pull/1418))

- Throw error when given unsupported arguments. ([#1418](https://github.com/seek-oss/sku/pull/1418))
  This is now the default behaviour of the updated commander.js version.

  **BREAKING CHANGE**:

  Excess command-arguments will now cause an error.
  To fix this, remove any unsupported arguments provided to the command.

### Minor Changes

- Vite template will be created without experimental flags ([#1424](https://github.com/seek-oss/sku/pull/1424))

### Patch Changes

- Updated webpack description to remove `sku init` reference ([#1421](https://github.com/seek-oss/sku/pull/1421))

- Updated dependencies [[`7ad51f4`](https://github.com/seek-oss/sku/commit/7ad51f42e3c55e1588e908c79f7f83c950acb4c1)]:
  - @sku-lib/utils@1.0.0

## 0.1.0

### Minor Changes

- Release new standalone `sku` template creation CLI ([#1383](https://github.com/seek-oss/sku/pull/1383))

  Introduces a new `@sku-lib/create` package that provides a standalone CLI for scaffolding new sku projects. This package replaces the functionality of `sku init` with a dedicated tool optimized for project creation. The existing `sku init` command is now deprecated and will be removed in a future release.

  **Features:**
  - 🚀 **Simple project creation**: `npx @sku-lib/create my-app` or `pnpm dlx @sku-lib/create my-app`
  - 🔧 **Template support**: Choose between webpack (default) and vite bundlers
  - 📦 **Smart package manager detection**: Automatically detects npm, yarn or pnpm
  - ✨ **Pre-formatted output**: Generated projects are lint-clean and formatted
  - 🛡️ **Input validation**: Secure project creation with npm naming validation

  **Usage:**

  ```bash
  # Create new project with template selection
  npx @sku-lib/create my-app
  pnpm dlx @sku-lib/create my-app

  # Create with specific template
  npx @sku-lib/create my-app --template vite
  pnpm dlx @sku-lib/create my-app --template vite

  # Initialize in current directory
  npx @sku-lib/create .
  pnpm dlx @sku-lib/create .
  ```
