# sku

## 17.0.0

### Major Changes

- Change the default `bundler` to `vite` ([#1776](https://github.com/seek-oss/sku/pull/1776))

  **BREAKING CHANGE**

  `bundler` now defaults to `'vite'` instead of `'webpack'`.
  Apps that don't set `bundler` will build and serve with Vite.
  Apps that have not yet migrated to Vite should set `bundler: 'webpack'`.

  Webpack-only options, such as `dangerouslySetWebpackConfig`, `srcPaths` and `serverPort`, now cause a type error unless the config sets `bundler: 'webpack'`.

  Library mode is only supported with webpack.
  `libraryEntry`, `libraryName` and `libraryFile` are now only available on the webpack config type, and config validation fails when `libraryEntry` is used without `bundler: 'webpack'`.

- Remove Jest support. Vitest is now the only test runner. ([#1776](https://github.com/seek-oss/sku/pull/1776))

  **BREAKING CHANGE**

  `sku test` always runs Vitest, for both the `vite` and `webpack` bundlers.
  Install `vitest` in your app's `devDependencies` to run tests.

  The following have been removed:

  - The `testRunner` option.
  - The `dangerouslySetJestConfig` option. Use `dangerouslySetVitestConfig` instead.
  - The `sku/jest-preset` export.
  - The Jest ESLint rules. sku always uses the Vitest ESLint rules.
  - The `jest` types in the generated `tsconfig.json`.

  Follow the [Jest to Vitest migration guide](https://seek-oss.github.io/sku/vitest) to migrate your tests. It includes a codemod and a prompt for AI coding agents.

- `vite`: Rename `vitePlugins` to `dangerouslySetVitePlugins` ([#1800](https://github.com/seek-oss/sku/pull/1800))

  The `vitePlugins` config option has been renamed to `dangerouslySetVitePlugins` to signal that custom Vite plugins are an escape hatch.
  Its behaviour is unchanged: it accepts an array of Vite plugins and is still not supported for SSR.

  **MIGRATION GUIDE**

  ```diff
   export default {
     bundler: 'vite',
  -  vitePlugins: [myPlugin()],
  +  dangerouslySetVitePlugins: [myPlugin()],
   } satisfies SkuConfig;
  ```

- Upgrade to Express 5 and `webpack-dev-server` 6 ([#1773](https://github.com/seek-oss/sku/pull/1773))

  **BREAKING CHANGE:**

  Sku now requires Express 5. Your app and middleware may need to be updated to use Express 5.

  **MIGRATION GUIDE**

  1. Upgrade `express` to `^5.2.1` in your app, and `@types/express` to `^5.0.6` if you use it.
     Upgrade any Express middleware you depend on to a version that supports Express 5.
     Express's [migration guide](https://expressjs.com/en/guide/migrating-5.html) covers the full list of changes.

  2. Update route paths in your server `middleware` and `devServerMiddleware` files.
     Express 5 uses `path-to-regexp` v8, so bare wildcards and optional parameters throw at startup:

     ```diff
     - app.get('*', handler);
     + app.get('/{*splat}', handler);

     - app.get('/users/:id?', handler);
     + app.get('/users{/:id}', handler);
     ```

  3. Check how your app reads query strings.
     Express 5 defaults to the `simple` query parser, so `?a[b]=c` is no longer parsed into a nested object.
     If you rely on nested query values, restore the old behaviour in your server entry `middleware`:

     ```ts
     app.set('query parser', 'extended');
     ```

     `req.query` is also now a read-only getter, so assignments like `req.query = …` no longer work.

  4. Remove use of APIs that Express 5 removed, such as `app.del()`, `req.param()`, `res.json(status, body)`, `res.send(status)` and `res.redirect('back')`.

  5. Fix any type errors from `@types/express` 5, make sure tests pass and that the dev server starts without errors.

- Drop support for React 18.x ([#1767](https://github.com/seek-oss/sku/pull/1767))

  **BREAKING CHANGE**

  React 18 is no longer supported. Consumers must upgrade to React 19. Follow the [React 19 upgrade guide] and make sure any dependencies that rely on React are compatible with React 19.

  The "React 18 or below detected" warning shown by `sku configure` has been removed.

  [React 19 upgrade guide]: https://react.dev/blog/2024/04/25/react-19-upgrade-guide

- Upgrade `jsdom` to v31 for Vitest's `jsdom` test environment. ([#1781](https://github.com/seek-oss/sku/pull/1781))

  **BREAKING CHANGE**

  sku now depends on `jsdom` v31 directly. Previously, apps got `jsdom` v26 through `jest-environment-jsdom`.
  Please review [the breaking changes](https://npmx.dev/package-changelog/jsdom) between v26 and v31.

- `vite`: Stop using Babel plugins for transformations ([#1811](https://github.com/seek-oss/sku/pull/1811))

  **BREAKING CHANGE**

  When using `bundler: 'vite'`, sku no longer runs Babel plugins on your code. This removes the following transformations:

  - `babel-plugin-macros`: Babel plugin macros are no longer supported.
  - `babel-plugin-transform-react-remove-prop-types`: `propTypes` are no longer stripped from production builds. Ideally, you should not depend on React dependencies that still rely on `propTypes`.
  - `@babel/plugin-transform-react-constant-elements`: The React constant elements transform has been removed, as it clashes with our planned future support for the React Compiler.

  This change only affects Vite. Apps using `bundler: 'webpack'` still use Babel and are unaffected.

- Remove Phrase integration (`sku translations push` and `sku translations pull`) ([#1804](https://github.com/seek-oss/sku/pull/1804))

  **BREAKING CHANGE**

  The `sku translations push` and `sku translations pull` commands and the `@vocab/phrase` dependency have been removed due to lack of use.
  `sku translations compile` and `sku translations validate` remain unchanged.

  If you still require Phrase integration, install and invoke `@vocab/cli` directly instead (`vocab push` / `vocab pull`).

- `lint|format`: Manage recommended pnpm settings directly in `pnpm-workspace.yaml` instead of injecting them at runtime via `pnpm-plugin-sku`. ([#1718](https://github.com/seek-oss/sku/pull/1718))

  **BREAKING CHANGE**:

  Sku-managed settings are marked with a `[sku_managed]` comment. `sku lint` now checks that these settings are up to date, and `sku format` writes any required changes, including removing `pnpm-plugin-sku` from `configDependencies`.

  Values can be user-managed by removing the `[sku_managed]` comment from any setting or entry. However, user settings that match sku's defaults will always be re-adopted with the marker.

  To opt out of workspace management entirely, set `managedWorkspace: false` in your sku config. This skips the `sku lint` check and the `sku format` sync. It defaults to `true` and does not affect the explicit `sku configure workspace` subcommand.

  To migrate an existing project, run `sku format` and commit the resulting diff.

- Enable `distSubfolders` by default ([#1777](https://github.com/seek-oss/sku/pull/1777))

  **BREAKING CHANGE**

  `distSubfolders` now defaults to `true`.
  Build output is split into subfolders instead of being written to the root of `dist`.

  See the [`distSubfolders`](https://seek-oss.github.io/sku/docs/configuration#distsubfolders) docs for more details.

  If you deploy your app with a static site deployment tool, you may need to update its settings to match the new output structure.
  If you use a SEEK-managed deployment package, upgrade it to a version that supports the new output structure.

- Update `path-to-regexp` dependency from `^8.4.2` to `^9.0.1` ([#1807](https://github.com/seek-oss/sku/pull/1807))

  **BREAKING CHANGE**

  Routes with multiple parameters in a single path segment are now matched differently. Previously the first parameter was greedy, now the last one is.
  For example, given the route `/:file.:ext` and the path `/foo.json.html`, `file` was previously `foo.json` and `ext` was `html`. Now, `file` is `foo` and `ext` is `json.html`.

  Review any routes that have two or more parameters in a single segment.
  See the [`path-to-regexp` v9.0.0 release notes](https://github.com/pillarjs/path-to-regexp/releases/tag/v9.0.0) for more details.

- `sku test`: Add support for `.node.test.*` files ([#1803](https://github.com/seek-oss/sku/pull/1803))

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

- `sku test`: Use the `threads` pool by default ([#1805](https://github.com/seek-oss/sku/pull/1805))

  **BREAKING CHANGE**

  Vitest now runs tests in worker threads (`pool: 'threads'`) instead of the Vitest default, `forks`. This applies to both `dom` and `node` tests.

  `threads` is expected to be slightly more performant than `forks`, and the tradeoffs between the two are unlikely to be relevant to consumers.

  To continue using the previous behavior, pass `--pool=forks` or set `pool` with `dangerouslySetVitestConfig`.

  See the Vitest [`pool` documentation](https://vitest.dev/config/pool) for the differences between the options.

- `sku test`: Require `vitest` v5 ([#1803](https://github.com/seek-oss/sku/pull/1803))

  `vitest` v4 is no longer supported. Please update `vitest` to v5.

### Minor Changes

- Update `prettier` dependency from `~3.9.0` to `~3.10.0` ([#1810](https://github.com/seek-oss/sku/pull/1810))

  This change may result in some code formatting changes. Please review [the Prettier 3.10.0 release notes].

  [the Prettier 3.10.0 release notes]: https://prettier.io/blog/2026/11/11/3.10.0

- `configure`: Add a `sku configure workspace` subcommand that syncs the `pnpm-workspace.yaml` at the workspace root. ([#1718](https://github.com/seek-oss/sku/pull/1718))

  Run `sku configure workspace` to apply sku's recommended pnpm workspace configurations to the `pnpm-workspace.yaml` at the workspace root. This will also create the file if it doesn't exist.

  Run `sku configure workspace --check` to check the workspace configurations against sku's recommended settings. This command will fail if the file is missing.

  This command allows syncing and checking the workspace configuration manually even if `managedWorkspace` is set to `false`.

### Patch Changes

- Update `renderToStringAsync` to use React's API designed for static site generation ([#1768](https://github.com/seek-oss/sku/pull/1768))

- Update generated TypeScript config to improve monorepo support ([#1809](https://github.com/seek-oss/sku/pull/1809))

- Update `commander` dependency from `^14.0.1` to `^15.1.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

- Update `node-html-parser` dependency from `^7.0.1` to `^9.0.14` ([#1807](https://github.com/seek-oss/sku/pull/1807))

- Update `obug` dependency from `^2.1.3` to `^3.0.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

- Update `react-refresh` dependency from `^0.18.0` to `^0.19.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

- Update `sort-package-json` dependency from `^3.6.0` to `^4.1.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

- Updated dependencies [[`30fef12`](https://github.com/seek-oss/sku/commit/30fef125e77291aaf971d893f5a1ca2552667add), [`2499025`](https://github.com/seek-oss/sku/commit/2499025ee765416bd678d4e6d6b49445a11e9be3)]:
  - @sku-lib/vite@3.0.0

## 16.10.0

### Minor Changes

- Managed Data Mode SSR: Add optional `logger` to `defineServerEntry` ([#1798](https://github.com/seek-oss/sku/pull/1798))

  Pass a structured `logger` (`SkuServerLogger`, with `info(fields, message)` and `error(fields, message)` methods) to `defineServerEntry` to route sku's SSR server runtime logs through your logger on both `sku start` and the production server:

  - Readiness state transitions (`logger.info({ previous, next }, 'readiness <previous> -> <next>')`)
  - Production shutdown errors (`logger.error({ error }, message)`)
  - React render stream errors (`logger.error({ error }, 'Render stream error')`)

  Works directly with `@seek/logger`, Pino (with `errorKey: 'error'`), or any custom adapter matching `SkuServerLogger`.

- Add support for Storybook v11 ([#1802](https://github.com/seek-oss/sku/pull/1802))

  The `@storybook/react-vite` and `@storybook/react-webpack5` optional peer dependency ranges now include `^11.0.0`. See the Storybook [migration guide](https://storybook.js.org/docs/11/migration-guide) for upgrade instructions.

## 16.9.0

### Minor Changes

- Managed Data Mode SSR: Serve `/livez` and `/readyz` from the sku server ([#1770](https://github.com/seek-oss/sku/pull/1770))

  `GET` and `HEAD /livez` return 200 `ok` when the process can respond, including during shutdown.
  `GET` and `HEAD /readyz` return 503 `unavailable` until `onListen` returns, then 200 `ok`, and 503 again on `SIGTERM` or `SIGINT`.
  Other methods on those paths return 405 with `Allow: GET, HEAD`.

  `sku start` and the production server answer both routes ahead of your middleware.
  There is no app callback on either route. Use `onListen` for one-time startup work.

### Patch Changes

- Fix `RangeError: Array buffer allocation failed` errors during Vite production builds on machines with less than 6 GiB of memory ([#1790](https://github.com/seek-oss/sku/pull/1790))

- Parse fewer modules when removing assertions in Vite production builds ([#1790](https://github.com/seek-oss/sku/pull/1790))

- Updated dependencies [[`e7c7cf1`](https://github.com/seek-oss/sku/commit/e7c7cf15fef58397169bac0cf145f526d8f007c2)]:
  - @sku-lib/rolldown-plugin-display-name@0.1.1

## 16.8.0

### Minor Changes

- Add [`outvariant`](https://www.npmjs.com/package/outvariant) as a supported assertion library for assertion removal ([#1780](https://github.com/seek-oss/sku/pull/1780))

  Calls to `invariant` imported from `outvariant` are now removed from production builds.

- Managed Data Mode SSR: Shut down the production server gracefully on `SIGTERM`, and add an `onShutdown` server entry hook ([#1761](https://github.com/seek-oss/sku/pull/1761))

  On `SIGTERM`, the production server stops accepting connections, waits for in-flight requests to finish, then calls `onShutdown` so you can flush telemetry.
  It exits with code 1 if `onShutdown` throws, or if shutdown takes longer than 25 seconds.

  `sku start` and the production server now fail to start if a `SIGTERM` listener is registered after `onListen`.
  Move that work into `onShutdown`.

  The production server now keeps keep-alive connections open for 35 seconds by default (previously Node's default of 5 seconds).
  `sku start` still uses Node's default.
  You can still set a different `keepAliveTimeout` in `onListen`.

- Deprecate Jest test runner ([#1785](https://github.com/seek-oss/sku/pull/1785))

  The Jest test runner is deprecated and will be removed in the next major version of Sku.
  A warning banner will be displayed when the Jest test runner is used.

  Please migrate to Vitest by following the migration guide:
  https://seek-oss.github.io/sku/vitest

### Patch Changes

- `vite`: Replace `babel-plugin-unassert` with faster internal implementation based on the OXC toolchain ([#1763](https://github.com/seek-oss/sku/pull/1763))

- `vite`: Replace `@sku-lib/babel-plugin-display-name` with the faster `@sku-lib/rolldown-plugin-display-name`, based on the OXC toolchain ([#1774](https://github.com/seek-oss/sku/pull/1774))

- Upgrade `@vocab/vite` dependency to `^1.1.0` ([#1788](https://github.com/seek-oss/sku/pull/1788))

- Updated dependencies [[`012450b`](https://github.com/seek-oss/sku/commit/012450ba004a283460fa7a7fc44c1cc061168548)]:
  - @sku-lib/rolldown-plugin-display-name@0.1.0

## 16.7.0

### Minor Changes

- Managed Data Mode SSR: Add a `csp` option with peer `enforced` and `reportOnly` policies that can each extend individual CSP directives ([#1755](https://github.com/seek-oss/sku/pull/1755))

  Each policy is `true` (sku's directives with nothing extra) or an object with `extraSources` and `reportTo`.
  Leave a policy out to turn it off.
  The policies don't inherit from each other.

  `extraSources` is a map from directive name to extra sources.
  The supported directives are `script-src`, `style-src`, `img-src`, `font-src`, `connect-src`, `frame-src`, `media-src`, `worker-src`, `manifest-src` and `form-action`.
  A supported directive that sku doesn't emit by default is emitted as `'self'` plus the configured sources.

  `reportTo` is a URL.
  sku names the reporting endpoints `csp` and `csp-report-only`.

  **EXAMPLE USAGE**:

  ```ts
  export default {
    bundler: 'vite',
    buildType: 'ssr',
    csp: {
      enforced: {
        extraSources: {
          'connect-src': ['https://browser-intake-datadoghq.com'],
        },
        reportTo: 'https://csp.example.com/report',
      },
    },
  } satisfies SkuConfig;
  ```

  **BREAKING CHANGE (experimental SSR only)**:

  The flat `csp*` options are no longer supported with `buildType: 'ssr'` and fail config validation.
  Move each one to its `csp` replacement:

  | Flat option                        | `csp` replacement                           |
  | ---------------------------------- | ------------------------------------------- |
  | `cspEnabled: true`                 | `csp.enforced`                              |
  | `cspExtraScriptSrcHosts`           | `csp.enforced.extraSources['script-src']`   |
  | `cspReportTo`                      | `csp.enforced.reportTo`                     |
  | `cspReportOnlyEnabled: true`       | `csp.reportOnly`                            |
  | `cspReportOnlyExtraScriptSrcHosts` | `csp.reportOnly.extraSources['script-src']` |
  | `cspReportOnlyReportTo`            | `csp.reportOnly.reportTo`                   |
  | `cspDelivery`                      | Remove it. SSR always uses headers          |

  `reportTo` only accepts a URL.
  Replace an endpoint name or an `[endpoint, url]` tuple with its URL.

  The report-only policy no longer defaults to the enforced policy's script hosts and `reportTo`.
  If you relied on that, set the same values on both policies:

  ```diff
  +const policy = {
  +  extraSources: { 'script-src': ['https://cdn.example.com'] },
  +  reportTo: 'https://csp.example.com/report',
  +};
  +
   export default {
     bundler: 'vite',
     buildType: 'ssr',
  -  cspEnabled: true,
  -  cspExtraScriptSrcHosts: ['https://cdn.example.com'],
  -  cspReportTo: 'https://csp.example.com/report',
  -  cspReportOnlyEnabled: true,
  +  csp: { enforced: policy, reportOnly: policy },
   } satisfies SkuConfig;
  ```

  Static and webpack apps keep using the flat options, and fail config validation if they set `csp`.

- `sku lint`: Warn about duplicate and mismatched package versions ([#1758](https://github.com/seek-oss/sku/pull/1758))

  Lint now checks `react`, `react-dom`, `braid-design-system`, `@vanilla-extract/css` and your compile packages for duplicate and mismatched versions.
  The warnings never fail lint and can be turned off completely with `skuSkipValidatePeerDeps` in `package.json`.

  This replaces the duplicate package warnings in `sku start`, `sku build` and `sku serve`, which didn't run with pnpm.
  The new check works with pnpm, npm and yarn.

- Vite SSR: `sku build` bundles dependencies into `dist/server`, so the production server starts with `node server.mjs` without `node_modules` ([#1753](https://github.com/seek-oss/sku/pull/1753))

  The server entry is now `dist/server/server.mjs` (previously `dist/server/server.js`), and its chunks use the `.chunk.mjs` extension, so Node always loads them as ES modules regardless of any `package.json` they are deployed under.
  Update any deploy or start scripts that run `node dist/server/server.js`.

### Patch Changes

- Fix more cases where Vanilla Extract packages are missing from the server build ([#1758](https://github.com/seek-oss/sku/pull/1758))

  When sku chooses which dependencies to bundle, it now includes packages whose `exports` field leaves out `./package.json`.

- Fix `pnpm-plugin-sku` being reported as missing when the app is not at the workspace root ([#1757](https://github.com/seek-oss/sku/pull/1757))

  The check now runs from the workspace root, so it behaves the same on pnpm 11 and pnpm 12.

- Fix rare cases where Vanilla Extract packages are missing from the server build ([#1737](https://github.com/seek-oss/sku/pull/1737))

- Managed Data Mode SSR: Run the language chunk and route modules before hydrating in production ([#1756](https://github.com/seek-oss/sku/pull/1756))

  Previously the production client only preloaded the Vocab language chunk and never ran it, so translated pages hydrated without their messages and threw React error #418.
  The client now imports every module the server rendered the page with before calling `hydrateRoot`.

- Vite: Strip `assert` and `invariant` calls from dependencies in production builds ([#1759](https://github.com/seek-oss/sku/pull/1759))

  Previously, assertions were only removed from your own code, which could leave them in the bundle for packages like `braid-design-system`. This now matches the webpack behaviour.

## 16.6.1

### Patch Changes

- `start`: Bind the Vite dev server explicitly to IPv4 due to lack of IPv6 support in some CI environments ([#1749](https://github.com/seek-oss/sku/pull/1749))

- `vite`: Ignore `.pnpm-store` from being watched during `sku start` ([#1749](https://github.com/seek-oss/sku/pull/1749))

## 16.6.0

### Minor Changes

- Add `distSubfolders` option ([#1742](https://github.com/seek-oss/sku/pull/1742))

  When set to `true`, build output is split into a subfolder per intended use, instead of writing everything to the root of `dist`:

  - Static apps (Vite or webpack): `sku build` writes HTML documents to `dist/rendered` and every other file (including files from `public`) to `dist/client`.
  - Webpack SSR apps: `sku build-ssr` writes client assets (including files from `public`) to `dist/client` and the server bundle to `dist/server`.

  `sku serve` serves both the default and subfolder static layouts.

  The option is rejected with `buildType: 'ssr'`, whose output is already split into `dist/client` and `dist/server`.
  When it is enabled, `public` must not contain `.html` files.

  This option defaults to `false`, and will default to `true` in a future major release.

  `client`, `rendered` and `server` are now reserved and can't be used as `environments` names, regardless of whether the option is enabled.

### Patch Changes

- Fix rolldown `codeSplitting` warning ([#1746](https://github.com/seek-oss/sku/pull/1746))

- `sku lint`: Exclude sku's generated output from TypeScript type checking ([#1744](https://github.com/seek-oss/sku/pull/1744))

  The generated `tsconfig.json` now excludes the build `target` directory, `coverage` and `report`.

- Updated dependencies [[`abd8fc6`](https://github.com/seek-oss/sku/commit/abd8fc66510267f05b644ecbf2e0a88d9f93812c)]:
  - @sku-lib/vite@2.0.4

## 16.5.0

### Minor Changes

- Add support for Vitest v5 ([#1739](https://github.com/seek-oss/sku/pull/1739))

### Patch Changes

- `setup-hosts`: Append missing entries to the hosts file instead of rewriting it ([#1734](https://github.com/seek-oss/sku/pull/1734))

  `setup-hosts` no longer changes existing lines in the hosts file, including comments and whitespace. It also warns when the hosts file already maps a host to a different IP address, because that entry may take precedence.

  sku no longer depends on `hostile`.

## 16.4.0

### Minor Changes

- `pathAliases` syncing has moved to `sku format`, and `sku lint` fails when out of sync. ([#1733](https://github.com/seek-oss/sku/pull/1733))

  Sku previously forced syncing of `package.json#imports` on install and before every command, but now only runs on `sku format` (to sync) and `sku lint` (to check).

  Commands that resolve `#` imports run the lint check so missed entries are detected, rather than silently modifying the file.

  Since syncing was forced previously on every command, no breaking changes are expected.

- Remove the `postinstall` hook ([#1729](https://github.com/seek-oss/sku/pull/1729))

  Sku no longer runs a script at install time. Generated project files (`tsconfig.json`, `eslint.config.mjs`, `.prettierrc`, etc.) are no longer created during `install` and instead are written by running any sku command or by running `sku configure` explicitly.

  The `skuSkipPostInstall`/`skuSkipPostinstall` package.json fields are no longer read and can be removed from projects. `skuSkipConfigure` is unaffected.

## 16.3.0

### Minor Changes

- Managed Data Mode root layouts now need to render the full `<html>`, `<head>`, and `<body>`, not just inside the `<body>`. Allowing it to render into any part of document. ([#1720](https://github.com/seek-oss/sku/pull/1720))

- Add `entrySideEffects` so apps can import isomorphic modules (such as Braid reset) before any consumer module. ([#1717](https://github.com/seek-oss/sku/pull/1717))

- Webpack SSR: Pass the listening server and port to `onStart` ([#1730](https://github.com/seek-oss/sku/pull/1730))

  `onStart` still receives the Express app as its first argument. A new second argument carries `{ httpServer, port }`, so apps can set keep-alive timeouts and close the server on shutdown.

  ```tsx
  import type { Server } from 'sku';

  export default (): Server => ({
    renderCallback,
    onStart: (app, { httpServer, port }) => {
      httpServer.keepAliveTimeout = 20_000;
      process.on('SIGTERM', () => {
        httpServer.close(() => process.exit(0));
      });
    },
  });
  ```

  See the [Webpack SSR](https://seek-oss.github.io/sku/ssr/webpack-ssr) docs for more details.

## 16.2.0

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

- Update `@vocab/vite` dependency to `^1.0.6` ([#1707](https://github.com/seek-oss/sku/pull/1707))

- `csp`: Update `sku serve` command to include CSP headers in response. ([#1700](https://github.com/seek-oss/sku/pull/1700))

- `build|start (vite)`: Fail `sku build` when a `sku/@loadable/component` import remains in the module graph, and warn on `sku start` ([#1696](https://github.com/seek-oss/sku/pull/1696))

  Webpack loadable imports now warn on `sku start` and fail `sku build`, whether or not `--convert-loadable` is set. The flag still converts default imports to `@sku-lib/vite/loadable`; any leftover (e.g. `loadableReady`) must be removed manually. Previously these imports were only logged on `sku start` for app source, potentially letting unsupported code ship to production.

- `vite`: Fix SSG hydration racing ahead of loadable chunks ([#1707](https://github.com/seek-oss/sku/pull/1707))

  The client entrypoint now waits for registered chunk scripts to evaluate before hydrating. This prevents hydration mismatches in multi-language SSG apps when the vocab language chunk has not run yet.

- Updated dependencies [[`c3b0df4`](https://github.com/seek-oss/sku/commit/c3b0df4b84d63df72cc263e812c19f176893f2d1)]:
  - @sku-lib/vite@2.0.3

## 16.1.1

### Patch Changes

- Unpin and update `webpack` dependency to `^5.109.0` ([#1683](https://github.com/seek-oss/sku/pull/1683))

  `sku`'s `webpack` dependency was pinned to `5.108.1` in the v16 release to prevent a bug in a newer `webpack` version from affecting `sku` consumers. The fix for this bug was released in `5.109.0`, so the `webpack` dependency has now been unpinned.

- `build|start (vite)`: `--convert-loadable` now converts loadable imports for dependencies that ship `.mjs`, `.cjs` or aliased imports ([#1694](https://github.com/seek-oss/sku/pull/1694))

- `build|start (vite)`: Handle Vanilla Extract styles from packages that ship source code ([#1694](https://github.com/seek-oss/sku/pull/1694))

  If you were using `dangerouslySetViteConfig` to exclude packages from `optimizeDeps` to work around this, you can now remove that configuration along with any of its CommonJS dependencies listed in `optimizeDeps.include`.

- `start (vite)`: Pollyfill files are scanned for dependancy optimization on cold-start to reduce app reloads ([#1694](https://github.com/seek-oss/sku/pull/1694))

## 16.1.0

### Minor Changes

- `csp`: Add support for report-only Content Security Policy. ([#1631](https://github.com/seek-oss/sku/pull/1631))

  Two new configuration options, `cspReportOnlyEnabled` and `cspReportOnlyExtraScriptSrcHosts`, allow the generation of a "report-only" CSP delivered via the `Content-Security-Policy-Report-Only` header.

  See the [Content Security Policy](https://seek-oss.github.io/sku/docs/csp#report-only-content-security-policy) section of the sku docs for more details.

- `csp`: Add `cspDelivery` config option. ([#1630](https://github.com/seek-oss/sku/pull/1630))

  A new configuration option, `cspDelivery`, allows control of how the Content Security Policy is delivered and can be set to one of two values:

  - `tag`: The CSP is embedded directly in the rendered HTML content via a `<meta http-equiv="Content-Security-Policy" …>` tag. This is the default and matches the previous behaviour.
  - `header`: The CSP is written to a JSON metadata file alongside the rendered HTML content. This metadata can be used at deployment and/or request time to include a `Content-Security-Policy` header in the response for the rendered HTML content.

  See the [Content Security Policy](https://seek-oss.github.io/sku/docs/csp#delivery) section of the sku docs for more details.

- `csp`: Add support for reporting Content Security Policy violations. ([#1675](https://github.com/seek-oss/sku/pull/1675))

  Two new configuration options, `cspReportTo` and `cspReportOnlyReportTo`, allow the reporting of CSP violations via the browser [Reporting API](https://developer.mozilla.org/en-US/docs/Web/API/Reporting_API).

  See the [Content Security Policy](https://seek-oss.github.io/sku/docs/csp#report-to) section of the sku docs for more details.

- storybook: Add `viteFinal` API to the `sku/config/storybook` entrypoint ([#1676](https://github.com/seek-oss/sku/pull/1676))

  This API is the Vite equivalent to the existing webpack-specific APIs already available via the `sku/config/storybook` entrypoint.
  It injects sku-specific configuration into Storybook's Vite config, helping to ensure your Storybook works correctly with Braid and Vanilla Extract.
  Please read the [sku Storybook docs] for more information.

  [sku Storybook docs]: https://seek-oss.github.io/sku/docs/storybook

### Patch Changes

- Missing `*.localhost` hosts no longer trigger hosts-file warnings ([#1679](https://github.com/seek-oss/sku/pull/1679))

- `configure`: Always add `.ssl` to `.gitignore` ([#1668](https://github.com/seek-oss/sku/pull/1668))

  sku now always adds `.ssl` to `.gitignore`, rather than only when `httpsDevServer` is enabled.

- Improve package manager detection ([#1674](https://github.com/seek-oss/sku/pull/1674))

  Package manager detection has been improved, and should now correctly detect the package manager your project uses, even when running from a coding agent.

## 16.0.0

There are a lot of changes in this major release, however most consumers should only need to run the following to address the majority of issues:

```sh
pnpm dlx @sku-lib/codemod migrate-root-resolution . && pnpm sku format
```

You will also need to update any `@sku-lib/*` packages to the latest version.

It is still **strongly recommended** to read the entire release notes.

### Major Changes

- `config`: Remove `rootResolution` in favour of native subpath imports ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Node.js can now resolve path aliases natively via [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) in `package.json#imports`. `sku`'s [`pathAliases`](https://seek-oss.github.io/sku/docs/configuration#pathaliases) option now uses this and works with both the `webpack` and `vite` bundlers.

  **BREAKING CHANGE**:

  `sku` generates `tsconfig.json#paths` from your `pathAliases` option and mirrors them into `package.json#imports` so aliases resolve natively at build time. Specifiers must use a `#` prefix, so `import x from 'src/foo'` becomes `import x from '#src/foo'`.

  `sku` takes ownership of the `package.json` `imports` field and keeps it in sync with `pathAliases`, so you no longer need to maintain `imports` by hand.

  To migrate, run the `migrate-root-resolution` codemod to update your project. It rewrites `src/...` imports to `#src/...` and adds the matching `#src/*` entry to the `pathAliases` option in your sku config:

  ```sh
  pnpm dlx @sku-lib/codemod migrate-root-resolution .
  ```

  After running the codemod, your sku config will contain:

  ```ts
  export default {
    pathAliases: {
      '#src/*': './src/*',
    },
  } satisfies SkuConfig;
  ```

  **Note:** Any other custom aliases will need to be manually migrated by adding the alias to `pathAliases` and find-and-replacing the specifier in your codebase to add a `#` prefix.

- `deps`: Update minimum supported Node.js version to [24.16.0] ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  Node.js versions below v24.16.0 are no longer supported. Please upgrade to at least v24.16.0.

  [24.16.0]: https://nodejs.org/en/blog/release/v24.16.0

- `deps`: TypeScript updated to version 6 ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  sku now generates a TypeScript 6 compatible `tsconfig.json` for you, so most projects will not need changes. However, TypeScript 6 ships new defaults and deprecations that may affect your source code, dependencies, or any custom config. See the [TypeScript 6.0 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/) or the [5.x to 6.0 migration guide](https://gist.github.com/privatenumber/3d2e80da28f84ee30b77d53e1693378f) for full details.

  Run `sku configure` to regenerate your `tsconfig.json`, then `sku lint` to surface anything below.

  #### Most likely to need attention
  - **Missing `@types` packages.** TypeScript no longer auto-loads every `@types/*` package. In sku, only `node` and `jest` (when using the Jest test runner) are included by default. If you see `Cannot find name`/`Cannot find type definition` errors for globals, add them via [`dangerouslySetTSConfig`](https://seek-oss.github.io/sku/docs/configuration#dangerouslysettsconfig):

    ```typescript
    dangerouslySetTSConfig: (config) => ({
      ...config,
      compilerOptions: {
        ...config.compilerOptions,
        types: [...config.compilerOptions.types, 'cypress'],
      },
    }),
    ```

  #### If you customize your tsconfig
  - **Remove `baseUrl`** — deprecated in TS 6, will be removed in TS 7. If you set `baseUrl` via `dangerouslySetTSConfig`, remove it. For import aliases, use the [`pathAliases`](https://seek-oss.github.io/sku/docs/configuration#pathaliases) config option instead.
  - **Remove deprecated options** if you set any of these in `dangerouslySetTSConfig`: `downlevelIteration`, `outFile`, `alwaysStrict: false`, `esModuleInterop: false`, `allowSyntheticDefaultImports: false`, `moduleResolution: node`/`node10`/`classic`, `module: amd`/`umd`/`system`/`none`, `target: es3`/`es5`.

  #### Source code updates (less common)
  - **Import attributes:** replace `import x from './data.json' assert { type: 'json' }` with `with { type: 'json' }`.
  - **Namespaces:** replace `module Foo { }` with `namespace Foo { }`.
  - **CJS default imports:** replace `import * as x from 'cjs-pkg'` with `import x from 'cjs-pkg'` (interop is always on now).
  - **Inference edge cases:** TS 6's improved method inference can change a few inferred types — add explicit annotations where needed.

  #### Tooling & dependencies
  - **Dependencies with legacy `.d.ts` syntax:** Old `module Foo { }` namespaces may need upgrading, forking, or patching.
  - **Temporal polyfills:** If you used `@js-temporal/polyfill` or `temporal-polyfill`, they are now no longer type-compatible with the new built-in `Temporal` lib types.

  > Tip: if deprecation errors come from options you set via `dangerouslySetTSConfig`, you can add `ignoreDeprecations: '6.0'` there to silence them temporarily. This will stop working in TypeScript 7.

- `deps`: Update `path-to-regexp` dependency from `^6.3.0` to `8.4.2` ([#1651](https://github.com/seek-oss/sku/pull/1651))

  This update spans two major versions. Please read the release notes for both [v7] and [v8].

  **BREAKING CHANGE**:

  The change most likely to impact `sku` consumers is the requirement that [wildcards] (`*`) now must specify a key name, just like [path parameters] (`:`). In most cases this should be a simple migration: `/home/*` -> `/home/*rest`.

  It is _highly recommended_ to review all routes configured in your application and test navigation to these routes to ensure they still function as expected.

  [v7]: https://github.com/pillarjs/path-to-regexp/releases/tag/v7.0.0
  [v8]: https://github.com/pillarjs/path-to-regexp/releases/tag/v8.0.0
  [wildcards]: https://github.com/pillarjs/path-to-regexp#wildcard
  [path parameters]: https://github.com/pillarjs/path-to-regexp#parameters

- `lint`: Skip the TypeScript check when file paths are provided ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Previously, `sku lint <path>` ran ESLint and Prettier on the given paths but still ran TypeScript across the _entire project_. This is because TypeScript ignores your `tsconfig.json` when filenames are passed explicitly, so the check can't be scoped to a single path. This unexpected behaviour has now been removed.

  **BREAKING CHANGE**:

  `sku` now skips the TypeScript check entirely when a file path is provided. To replicate the previous behaviour, run `tsc` manually first:

  ```diff
  {
    "scripts": {
  -    "lint-path": "sku lint <path>"
  +    "lint-path": "tsc && sku lint <path>"
    }
  }
  ```

- `storybook`: Drop support for Storybook v7, v8 and v9 ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  `sku`'s `@storybook/react-webpack5` peer dependency range no longer includes `^7.0.0 || ^8.0.0 || ^9.0.0`. `^10.0.0` is now the only supported version range. Consumers must upgrade `@storybook/react-wepback5` and any other Storybook-related dependencies to at least v10.

  Please refer to the [Storybook v10 migration guide] for breaking changes as well as guidance on automatically upgrading your Storybook to v10.

  [Storybook v10 migration guide]: https://storybook.js.org/docs/10/releases/migration-guide

- `config`: Deprecate CommonJS `module.exports` format for sku configs ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  Sku config files must now be ESM syntax. If CommonJS is used, `sku` will display a banner and exit.

  ```diff
  -module.exports = {
  +export default {
    ...,
  };
  ```

- `configure`: Remove automatic `.eslintignore` migration ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Automatic `.eslintignore` migration was added in sku v14 as part of the migration to ESLint v9's flat config format. This automatic migration logic no longer serves a purpose for most sku consumers, so it has been removed.

  **BREAKING CHANGE**:

  Consumers upgrading from sku v13 or older should first migrate to v14 or v15 before attempting to migrate to v16.

- `deps`: Drop support for `vitest` versions below `4.1.0` ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  `sku` no longer supports `vitest` versions below `4.1.0`. Consumers that use `vitest` must upgrade their `vitest` dependency to `4.1.0` or later.

- `format`: Throws if Prettier cannot complete formatting (invalid syntax, missing config, etc.) ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  Previously, `sku format` would silently fail if Prettier was unable to complete formatting due to invalid syntax, missing config, etc. This has now been changed to throw an error.

- `init`: Remove `init` command ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  The `init` command was deprecated in v15.0.0 and is now removed.
  To create a new `sku` project, use `@sku-lib/create`.

- `lint|format`: Promote `package.json` key sorting lint rule from `warn` to `error` ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  Unsorted keys in `package.json` will now be treated as errors. Running `sku format` will automatically fix this error.

- `pre-commit`: Remove `pre-commit` command ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  The `pre-commit` command saw very little use and bundled `lint-staged` (and its many transitive dependencies) into every `sku` install. Setting this up yourself is straightforward and gives you full control over which commands run before each commit, so this feature has been removed.

  Sku's pre-commit hook documentation has been updated to support projects wanting to continue using this feature. See the [pre-commit hook documentation](https://seek-oss.github.io/sku/docs/extra-features#pre-commit-hook) for a full migration guide.

- `start-srr`: SSR server now accessible via webpack dev server ([#1651](https://github.com/seek-oss/sku/pull/1651))

  When running `sku start-ssr`, users would previously access the SSR server directly. Static assets would then be loaded from the webpack dev server on a separate host.
  `sku start-ssr` will now proxy requests from the webpack dev server to the consumer's app (the SSR server), allowing the dev server to act as a single entrypoint.

  **BREAKING CHANGE**:

  When starting the dev server consumers may notice some changes:

  - A new port used when opening the browser window
  - Changes to the path used when loading assets

  See [Development server entry] for more information.

  [Development server entry]: https://seek-oss.github.io/sku/docs/server-rendering#development-server-entry

- `storybook`: Publish Storybook config as ESM-only ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  The Storybook config available via the `sku/config/storybook` entrypoint is now published as ESM-only and requires a version of Storybook that supports ESM config. This change is coupled with dropping support for older Storybook versions, so a compatible (ESM-supporting) version is guaranteed as part of the required Storybook upgrade.

- `telemetry`: Remove interop for very old versions of `@seek/sku-telemetry` ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  `sku` is no longer compatible with `@seek/sku-telemetry` versions below v1.3.0. v1.3.0 was released almost 6 years ago so most consumers are unlikely to be affected.

- `vite`: Align build output file names with webpack conventions ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Chunk and asset file names generated by `vite` builds have been updated to more closely align with webpack naming conventions.

  **BREAKING CHANGE**:

  Relying on specific output file names is brittle and strongly discouraged — if you do, verify that any dependent systems still work as expected.

- `webpack`: Remove deprecated default export from `sku/webpack-plugin` entrypoint ([#1651](https://github.com/seek-oss/sku/pull/1651))

  **BREAKING CHANGE**:

  The named export `SkuWebpackPlugin` is now the only export provided by the `sku/webpack-plugin` entrypoint.

  ```diff
  -import SkuWebpackPlugin from 'sku/webpack-plugin';
  +import { SkuWebpackPlugin } from 'sku/webpack-plugin';
  ```

- `webpack`: Replace `cssnano` with `lightningcss` for CSS minification ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Both Webpack and Vite apps now use `lightningcss` for CSS minification.

  **BREAKING CHANGE**:

  The structure of minified CSS output by webpack apps has changed, though the resulting styles should be unaffected. We recommend testing a production build to confirm.

### Minor Changes

- `configure`: Display a warning banner when React 18 is detected ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Sku fully supports React 19 and it is recommended for use. A warning banner will be displayed when React 18 is detected to encourage applications to upgrade.

- `deps`: Update `prettier` dependency from `~3.8.0` to `~3.9.0` ([#1651](https://github.com/seek-oss/sku/pull/1651))

  This change may result in some code formatting changes. Please review [the Prettier 3.9.0 release notes].

  [the Prettier 3.9.0 release notes]: https://prettier.io/blog/2026/06/27/3.9.0

- `lint`: Run all lint checks instead of bailing on the first failure ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Previously, a single failing lint check would halt the entire process, so you'd only see errors from the first check to fail and would have to fix them before any other errors surfaced.

  To surface everything at once, `sku` now runs all lint checks even when some fail. You'll see errors from every check in a single run, and the process still exits with a non-zero code if any errors are found.

- `vite`: Enable support for configuring a public assets directory via the `public` option in sku config ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Previously, the [`public`] configuration option was only supported in Webpack apps. It is now also supported in Vite apps.

  [`public`]: https://seek-oss.github.io/sku/docs/configuration#public

### Patch Changes

- `config`: Use async `jiti` API to load sku config asynchronously ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Unpin `webpack-dev-server` dependency ([#1651](https://github.com/seek-oss/sku/pull/1651))

  [`webpack-dev-server@5.2.1`] changed dev server behaviour to be more secure when handling cross-origin requests. This resulted in CORS errors in sku SSR apps during local development. The `webpack-dev-server` dependency version was restricted to older versions in `sku@14.8.0` to temporarily mitigate this issue.

  This issue has now been resolved, and the dependency has been unpinned. SSR consumers that were overriding `webpack-dev-server` to a specific version in their `package.json` should now be able to remove such restrictions.

  [`webpack-dev-server@5.2.1`]: https://github.com/webpack/webpack-dev-server/releases/tag/v5.2.1
  [`sku@14.8.0`]: https://github.com/seek-oss/sku/releases/tag/sku%4014.8.0

- `deps`: Move `rolldown` to a dev dependency ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `cross-spawn` with `tinyexec` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `death` package with internal implementation ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Update `vite-plugin-cjs-interop` dependency from `^3.0.0` to `^4.0.3` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `escape-string-regexp` dependency with native `RegExp.escape` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `debug` with `obug` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Update `@vanilla-extract/vite-plugin` dependency to `^5.2.5` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `find-up` with `empathic` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `pretty-ms` dependency with native `Intl.DurationFormat` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Replace `open` with `tiny-open` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `deps`: Memoize route matching, replace `nano-memoize` dependency with `memoize` ([#1651](https://github.com/seek-oss/sku/pull/1651))

- `jest`: Convert internal file mock to ESM ([#1651](https://github.com/seek-oss/sku/pull/1651))

  The internal file mock used by sku to mock asset imports in Jest tests has been converted to ESM

- `loadable`: Ship `sku/@loadable/component` as compiled JavaScript instead of TypeScript source ([#1651](https://github.com/seek-oss/sku/pull/1651))

  This entrypoint previously resolved to an uncompiled `.ts` file. It now resolves to a compiled `.mjs` file.

- `vite`: Apply `dangerouslySetViteConfig` after internal sku config ([#1651](https://github.com/seek-oss/sku/pull/1651))

  Changes made in `dangerouslySetViteConfig` will now be applied after `sku`'s internal vite config. This ensures user-configured overrides are honored regardless of the order of `sku`'s internal vite plugins.

- Updated dependencies [[`a5bd7bf`](https://github.com/seek-oss/sku/commit/a5bd7bffc3ec0e1b2a3a7cbcf07b32556860ab44)]:
  - @sku-lib/vite@2.0.2

## 15.15.5

### Patch Changes

- `vite`: Fixed a bug causing `build` to hang when a custom `server.watch` config was set ([#1600](https://github.com/seek-oss/sku/pull/1600))

## 15.15.4

### Patch Changes

- `vite`: Avoid redundant work during static pre-rendering ([#1590](https://github.com/seek-oss/sku/pull/1590))

- Simplify public asset copying logic ([#1592](https://github.com/seek-oss/sku/pull/1592))

- Increase minimum `@vocab/vite` to v1.0.4 to ensure improved translation bundling ([#1595](https://github.com/seek-oss/sku/pull/1595))

- Lazy load telemetry so the banner only shows up in commands that use it ([#1594](https://github.com/seek-oss/sku/pull/1594))

- Add `cross-fetch` to list of unnecessary polyfills ([#1596](https://github.com/seek-oss/sku/pull/1596))

- Unpin `@sku-lib/babel-plugin-display-name` and `@sku-lib/vite` dependencies ([#1587](https://github.com/seek-oss/sku/pull/1587))

- `vite`: Pass through options set via `dangerouslySetViteConfig` to the Vanilla Extract plugin ([#1588](https://github.com/seek-oss/sku/pull/1588))

- `vite`: Clear render timeout after successful `renderToStringAsync` ([#1590](https://github.com/seek-oss/sku/pull/1590))

  Vite apps that use `renderToStringAsync` were being artificially slowed down by a 5 second timeout that was not being cleared.

## 15.15.3

### Patch Changes

- Add `babel-polyfill`, `node-fetch` and `url-search-params-polyfill` to list of unnecessary polyfills ([#1584](https://github.com/seek-oss/sku/pull/1584))

  These polyfill dependencies are unnecessary given sku's browser support policy. Warnings will now be logged if they are detected. To address these warnings uninstall the dependencies and remove all references to them from your application.

- Updated dependencies [[`974166d`](https://github.com/seek-oss/sku/commit/974166d6a88af0ff938f44da07b75b571100a409)]:
  - @sku-lib/vite@2.0.1

## 15.15.2

### Patch Changes

- Replace `chalk` dependency with native `styleText`, align text styling to be more consistent ([#1575](https://github.com/seek-oss/sku/pull/1575))

## 15.15.1

### Patch Changes

- Fix a bug causing `compilePackages` from sku config to be ignored ([#1571](https://github.com/seek-oss/sku/pull/1571))

## 15.15.0

### Minor Changes

- Update `browserslist-config-seek` to `~3.4.1` ([#1570](https://github.com/seek-oss/sku/pull/1570))

  `sku` applications and libraries now default to supporting the following browser versions:

  | Browser          | Oldest supported version |
  | ---------------- | ------------------------ |
  | Chrome           | 95                       |
  | Edge             | 95                       |
  | Safari           | 15.4                     |
  | Firefox          | 98                       |
  | Samsung Internet | 16                       |

### Patch Changes

- Lazily detect compile packages ([#1563](https://github.com/seek-oss/sku/pull/1563))

- `vite`: Fix the browser not opening to the right url when a fallback port it used ([#1561](https://github.com/seek-oss/sku/pull/1561))

- vite: make vanilla-extract dep scan resolve path aliases for `css.ts` imports ([#1558](https://github.com/seek-oss/sku/pull/1558))

- Improve performance of compile package detection ([#1563](https://github.com/seek-oss/sku/pull/1563))

## 15.14.1

### Patch Changes

- Fixes a bug causing incorrect bundling of the `sku/@loadable/component` and `sku/vite/client` entrypoints ([#1559](https://github.com/seek-oss/sku/pull/1559))

## 15.14.0

### Minor Changes

- `vite`: Improve error messaging during `sku build` ([#1548](https://github.com/seek-oss/sku/pull/1548))

  Pre-render errors and failures in the first errored route will now be logged with stack traces for easier debugging.

### Patch Changes

- `storybook`: Pass through `sku` sourcemap config to the Storybook webpack config ([#1553](https://github.com/seek-oss/sku/pull/1553))

## 15.13.0

### Minor Changes

- `webpack`: Add support for Vite-style query parameters when importing SVG files ([#1538](https://github.com/seek-oss/sku/pull/1538))

  To support migration from webpack to Vite, SVG imports in webpack now support the same `raw`, `inline` and `url` query parameters as Vite. This allows you to specify how the SVG should be imported: as a raw string, a base64 data URL, or an asset URL. See [the image asset docs] for more information.

  If your application is still using webpack, it is recommended to run the following codemod to automatically migrate all SVG imports to use the `raw` query parameter:

  ```sh
  pnpm dlx @sku-lib/codemod svg-import-query-param .
  ```

  This will ensure consistent SVG import behaviour when the time comes to migrate your application to Vite. The `url` and `inline` query parameters can also be used, however they aren't a drop-in replacement for the existing import behaviour (i.e. without any query paramters).

  [the image asset docs]: https://seek-oss.github.io/sku/#/./docs/extra-features?id=importing-image-assets

### Patch Changes

- `vite`: Align asset inline limit with webpack ([#1538](https://github.com/seek-oss/sku/pull/1538))

  To align with sku's webpack config, image assets imported in a Vite app that are smaller than 10,000 bytes will now be inlined as base64-encoded [`data` URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data). Previously the limit was 4,096 bytes.

- `vocab`: Set `projectRoot` in vocab config to fix crash with `tinyglobby@0.2.16` ([#1542](https://github.com/seek-oss/sku/pull/1542))

## 15.12.2

### Patch Changes

- Update `vite-plugin-cjs-interop` and `@vitejs/plugin-basic-ssl` dependencies to `vite@8`-compatible versions ([#1531](https://github.com/seek-oss/sku/pull/1531))

- Update `svgo-loader` dependency to `^5.0.0` ([#1535](https://github.com/seek-oss/sku/pull/1535))

- Update `picomatch` to `^4.0.4` to address CVE-2026-33671 and CVE-2026-33672 ([#1537](https://github.com/seek-oss/sku/pull/1537))

## 15.12.1

### Patch Changes

- fix vitest v3 compatibility ([#1529](https://github.com/seek-oss/sku/pull/1529))

## 15.12.0

### Minor Changes

- Bumping vite version to vite@8 ([#1526](https://github.com/seek-oss/sku/pull/1526))

  This update should not affect most applications, unless you have specified unsupported vite@8 options via `dangerouslySetViteConfig`. Since this API is subject to potential changes, this is a minor (not breaking) release.

  If your app relies on `@sku-lib/vite`, please ensure you upgrade to at least version 2.0.0.

  ```
  pnpm update @sku-lib/vite^2.0.0
  ```

### Patch Changes

- Updated minimum versions of dependencies to address security vulnerabilities ([#1526](https://github.com/seek-oss/sku/pull/1526))

- Updated dependencies [[`a34849d`](https://github.com/seek-oss/sku/commit/a34849d4ba3bbfae56e6e1d1459592497d754567)]:
  - @sku-lib/vite@2.0.0

## 15.11.0

### Minor Changes

- config: Stable support for `vitePlugins` ([#1520](https://github.com/seek-oss/sku/pull/1520))

## 15.10.3

### Patch Changes

- start(vite): minimize reloads caused by dependency optimization on cold startup ([#1516](https://github.com/seek-oss/sku/pull/1516))

## 15.10.2

### Patch Changes

- Fix a bug where conditional CJS interop for `@apollo/client` would fail if the app used a PNPM catalog dependency ([#1517](https://github.com/seek-oss/sku/pull/1517))

## 15.10.1

### Patch Changes

- `vite`: Improve compatibility with `@apollo/client` v3 and v4 ([#1512](https://github.com/seek-oss/sku/pull/1512))

  CJS interop for `@apollo/client` is now applied conditionally depending on both the major version and the `sku` command being executed.

## 15.10.0

### Minor Changes

- Update prettier dependency from `~3.6.2` to `~3.8.0` ([#1500](https://github.com/seek-oss/sku/pull/1500))

  While the 3.8.0 release was primarily focused on formatting Angular code, the 3.7.0 release contains changes that may result in code formatting changes in your application.
  Please review the [Prettier 3.7.0 release notes].

  [Prettier 3.7.0 release notes]: https://prettier.io/blog/2025/11/27/3.7.0

- Introduce `__UNSTABLE_vitePlugins` configuration option to support adding 3rd-party and/or custom Vite plugins ([#1502](https://github.com/seek-oss/sku/pull/1502))

### Patch Changes

- Update Storybook babel config to target `last 2 chrome versions` ([#1497](https://github.com/seek-oss/sku/pull/1497))

## 15.9.1

### Patch Changes

- Resolve paths for transitive compilePackage dependencies ([#1495](https://github.com/seek-oss/sku/pull/1495))

## 15.9.0

### Minor Changes

- Add auto-translate feature for translations push command ([#1444](https://github.com/seek-oss/sku/pull/1444))

  Adds a new `--auto-translate` flag to the `sku translations push` command that enables automatic translation for missing translations in the Phrase platform. When enabled, this flag instructs Phrase to automatically translate any missing keys using machine translation.

  ```sh
  $ sku translations push --auto-translate
  ```

## 15.8.0

### Minor Changes

- lint|format: Enforce sorted keys in package.json ([#1480](https://github.com/seek-oss/sku/pull/1480))

  ESLint will now warn if the keys in package.json are not sorted. Running `sku format` will automatically fix the sort order.

  If you need to, you can disable this rule by using `dangerouslySetESLintConfig` in your sku config (not recommended):

  ```ts
  const config = {
    ...,
    dangerouslySetESLintConfig: (esLintConfig) => [
      ...esLintConfig,
      {
        files: ['**/package.json'],
        rules: {
          'package-json/sort': 'off',
        },
      },
    ],
  }
  ```

## 15.7.1

### Patch Changes

- vite|vitest: Ensure compilePackage includes defaults ([#1489](https://github.com/seek-oss/sku/pull/1489))

  Default and automatically resolved compilePackage values are now properly included.

- Remove unused `eta` dependency ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Re-enable `vite-plugin-cjs-interop` dependency ([#1481](https://github.com/seek-oss/sku/pull/1481))

  Previously, this package was internalised due to a bug. Now that the issue has been resolved upstream, we're reverting to using the official package.

- Remove unused `prompts` dependency ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Update `serialize-javascript` dependency to `^7.0.0` ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Update `magicast` dependency to `^0.5.0` ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Remove unused `compression` dependency ([#1488](https://github.com/seek-oss/sku/pull/1488))

- Update `webpack-bundle-analyzer` dependency to `^5.1.1` ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Update `react-refresh` dependency to `^0.18.0` ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Update `vite-tsconfig-paths` dependency to `^6.0.3` ([#1483](https://github.com/seek-oss/sku/pull/1483))

- Fix incorrect hostname matching for `vite` when using non-standard HTTP ports (e.g. in local development). ([#1484](https://github.com/seek-oss/sku/pull/1484))

## 15.7.0

### Minor Changes

- Support Storybook v10 ([#1472](https://github.com/seek-oss/sku/pull/1472))

  Storybook v10 requires its configuration files to be written in ESM. In applications that are already using ESM (have set `"type": "module"` in their `package.json`), there should be very little, if anything, to change.

  If you are not using ESM yet, then you _may_ need to make changes to your storybook configuration files, though it's worth running `storybook` first to confirm whether any changes are necessary.

  Typical changes include:
  - Renaming file extensions from `.js` to `.mjs` (or typescript equivalents)
  - Converting `require` statements to `import` statements
  - Converting `module.exports` to `export` statements
  - Adding file extensions to import statements (e.g. `import foo from './foo.js'` instead of `import foo from './foo'`)

  For more information, see the [Storybook v10 migration guide].

  [Storybook v10 migration guide]: https://storybook.js.org/docs/releases/migration-guide

### Patch Changes

- Enable pnpm-plugin-sku install notice ([#1478](https://github.com/seek-oss/sku/pull/1478))

  Messaging was temporarily removed due to Renovate issues with configDependencies. With the issue fixed, the install notice is reenabled.

- Update `eslint-config-seek` dependency to `^15.0.4` ([#1476](https://github.com/seek-oss/sku/pull/1476))

## 15.6.0

### Minor Changes

- Use `vitest`-specific ESLint rules when `testRunner: 'vitest'` is configured ([#1466](https://github.com/seek-oss/sku/pull/1466))

  Consumers using `vitest` may see new ESLint rules applied to their codebase.
  Previously `jest` rules were always applied regardless of the configured test runner.

- Update `eslint-config-seek` to `^15.0.0` ([#1466](https://github.com/seek-oss/sku/pull/1466))

  Consumers may see new linting errors or warnings. Some of these may be auto-fixable via `sku format`, but others may require manual intervention. Please see the [`eslint-config-seek` changelog] for more information.

  [`eslint-config-seek` changelog]: https://github.com/seek-oss/eslint-config-seek/blob/master/CHANGELOG.md#1500

### Patch Changes

- Warn if pnpm virtual store is found when another package manager in use ([#1469](https://github.com/seek-oss/sku/pull/1469))

  When a `pnpm` virtual store directory (`node_modules/.pnpm`) is detected but a different package manager (such as npm or yarn) is in use, a warning will now be printed, but the build will continue.

  **Note:** This behavior is only temporary and is _not recommended_; mixing package managers in a project can cause unexpected issues. Please migrate to a consistent package manager as soon as possible. This warning may become a hard error in a future release.

## 15.5.0

### Minor Changes

- `vite`: Enable local HTTPS dev servers to use the HTTP/2 protocol ([#1462](https://github.com/seek-oss/sku/pull/1462))

### Patch Changes

- Migrate package bundling to use tsdown ([#1464](https://github.com/seek-oss/sku/pull/1464))

- Updated dependencies [[`a5b0195`](https://github.com/seek-oss/sku/commit/a5b0195c6d85632bcd43be89b0aeb23cb717b9b9)]:
  - @sku-lib/babel-plugin-display-name@0.0.2
  - @sku-lib/vite@1.0.1

## 15.4.0

### Minor Changes

- New `createUnsafeNonce` allows inserting [nonce] values in [Content Security Policy (CSP)] Tag. ([#1459](https://github.com/seek-oss/sku/pull/1459))

  Nonce's can be used to permit inline scripts that are generated after the initial render.
  Nonce's will allow dynamic scripts to run without validation.
  Please consider if other options can be used and if using this feature is safe for your use-case.

  ```ts
  // render.tsx
  export default {
    renderApp: ({ createUnsafeNonce }) => {
      const appHtml = renderToString(<App />);
      const dynamicScriptNonce = createUnsafeNonce();

      return { appHtml, dynamicScriptNonce };
    },
    // ...
  }
  ```

  [nonce]: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/nonce
  [Content Security Policy (CSP)]: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy

- Add vitest v4 support ([#1449](https://github.com/seek-oss/sku/pull/1449))

- Added `dangerouslySetVitestConfig` option ([#1449](https://github.com/seek-oss/sku/pull/1449))

### Patch Changes

- webpack: Scope css loader by requesting module not file path ([#1461](https://github.com/seek-oss/sku/pull/1461))

- Remove `@sku-lib/vitest` as a peer dependency. ([#1455](https://github.com/seek-oss/sku/pull/1455))

  `@sku-lib/vitest` is now included in the core `sku` package. If you use `testRunner: 'vitest'` in your sku config, simply add `vitest` as a dev dependency if it is not already present:

  ```sh
  pnpm install -D vitest
  ```

  You can safely remove `@sku-lib/vitest` from your dependencies.

- `vite`: Fix `compilePackages` bundling ([#1449](https://github.com/seek-oss/sku/pull/1449))

## 15.3.1

### Patch Changes

- Replace `@zendesk/babel-plugin-react-displayname` dependency with `@sku-lib/babel-plugin-display-name` ([#1450](https://github.com/seek-oss/sku/pull/1450))

- Updated dependencies [[`bdd48be`](https://github.com/seek-oss/sku/commit/bdd48be26240bdca78e6ed5046f2fa93366ba43e)]:
  - @sku-lib/babel-plugin-display-name@0.0.1

## 15.3.0

### Minor Changes

- serve: Add support for the `--list-urls, -l` flag ([#1448](https://github.com/seek-oss/sku/pull/1448))

  Previously, `serve` printed every site's URL to the console. This logic now aligns with the behaviour of the `start|start-ssr` commands - only printing the first available server URL unless the `-l` flag is passed.

  The service will still be available on all site hosts regardless of the passed flag. This change only affects terminal output.

### Patch Changes

- Fix `@seek/sku-telemetry` package detection ([#1447](https://github.com/seek-oss/sku/pull/1447))

- serve: `--site` flag will open the given site by default ([#1448](https://github.com/seek-oss/sku/pull/1448))

- start|start-ssr|serve: The first url displayed when starting a server will be the one opened in the browser ([#1448](https://github.com/seek-oss/sku/pull/1448))

- Updated dependencies [[`c7408a2`](https://github.com/seek-oss/sku/commit/c7408a27de24db01fc599bad2e96cd1f3a110682)]:
  - @sku-lib/utils@1.1.1

## 15.2.1

### Patch Changes

- test(vitest): Vitest now works for React apps ([#1441](https://github.com/seek-oss/sku/pull/1441))

  The vitest runner wasn't inheriting the vite config so many vitest plugins, including React, were missing. This has now been resolved.

- start(vite): sku `environment` value will be set correctly ([#1441](https://github.com/seek-oss/sku/pull/1441))

- vite: Transitive cjs interop now works correctly ([#1441](https://github.com/seek-oss/sku/pull/1441))

## 15.2.0

### Minor Changes

- `start-ssr`: `--list-urls, -l` flag is available for SSR apps ([#1435](https://github.com/seek-oss/sku/pull/1435))

### Patch Changes

- Fix incorrect devServerMiddleware validation logic ([#1437](https://github.com/seek-oss/sku/pull/1437))

## 15.1.0

### Minor Changes

- `start`: New flag added to list all the urls the dev server can be accessed on: `--list-urls, -l` ([#1434](https://github.com/seek-oss/sku/pull/1434))

### Patch Changes

- `start(vite)`: Correct fallback port will be displayed when initial port is taken ([#1432](https://github.com/seek-oss/sku/pull/1432))

- Updated dependencies [[`67d4fe8`](https://github.com/seek-oss/sku/commit/67d4fe8a8b1b289c08acd31bfa16cc587017eecb)]:
  - @sku-lib/utils@1.1.0

## 15.0.1

### Patch Changes

- `configure`: No longer prompt to install `pnpm-plugin-sku` ([#1426](https://github.com/seek-oss/sku/pull/1426))

  The `configDependencies` pnpm-workspace property has issues on Renovate/Mend, causing automated dependency management to fail. Until the issue with Renovate is resolved `sku` will not prompt to install `pnpm-plugin-sku` when running `sku configure`

## 15.0.0

### Major Changes

- Drop support for Node.js versions below 22.19.0 ([#1419](https://github.com/seek-oss/sku/pull/1419))

  BREAKING CHANGE:

  The minimum supported Node.js version is now 22.19.0. Consumers must upgrade to Node.js v22.19.0 or later.

- Drop `sku init` in favour of `@sku-lib/create` ([#1421](https://github.com/seek-oss/sku/pull/1421))

  BREAKING CHANGE:

  The `sku init` command will now no longer do anything and will display a deprecation notice when used.
  It will be removed entirely in a future major version.

  To create a new `sku` project, use `@sku-lib/create` instead. Example usage:

  ```
  pnpm dlx @sku-lib/create my-app
  ```

- Throw on invalid `--config` file path ([#1420](https://github.com/seek-oss/sku/pull/1420))

  **BREAKING CHANGE**:

  `sku` no longer falls back to default sku config files when the config file specified with the `--config` flag cannot be found.
  It will now throw an error and exit the program instead.

  This ensures users are aware that the configuration file is either missing or incorrectly specified, rather than silently falling back to a default configuration that may not be appropriate for their use case.

  If you encounter this error, ensure that the `--config` flag points to a valid configuration file.

- Throw error when given unsupported arguments. ([#1418](https://github.com/seek-oss/sku/pull/1418))
  This is now the default behaviour of the updated commander.js version.

  **BREAKING CHANGE**:

  Excess command-arguments will now cause an error.
  To fix this, remove any unsupported arguments provided to the command.

  ```bash
  # Error
  sku build extra-arg

  > error: too many arguments for 'build'. Expected 0 arguments but got 1.

  # Fix
  sku build
  ```

- Default values for entry files use `.tsx` extensions instead of `.js`: ([#1420](https://github.com/seek-oss/sku/pull/1420))

  **BREAKING CHANGE**:

  The following `sku` config options have had their default values changed.
  - `clientEntry`: `'src/client.js'` → `'src/client.tsx'`
  - `renderEntry`: `'src/render.js'` → `'src/render.tsx'`
  - `serverEntry`: `'src/server.js'` → `'src/server.tsx'`

  Existing projects with `.js` entry files will need to either rename their files to `.tsx` or explicitly specify the `.js` paths in their sku config:

  ```diff
  // sku.config.ts
  export default {
  +  clientEntry: 'src/client.js',
  +  renderEntry: 'src/render.js',
  +  serverEntry: 'src/server.js',
    // ... rest of config
  }
  ```

### Minor Changes

- Vite and Vitest can be used without experimental flags ([#1424](https://github.com/seek-oss/sku/pull/1424))

  The Vite bundler and Vitest test runner now have stable support and can be used in production for static apps.

  See sku's [vite] documentation for more information and migration guidance.

  [vite]: https://seek-oss.github.io/sku/#/./docs/vite

### Patch Changes

- Updated dependencies [[`7ad51f4`](https://github.com/seek-oss/sku/commit/7ad51f42e3c55e1588e908c79f7f83c950acb4c1)]:
  - @sku-lib/utils@1.0.0
  - @sku-lib/vite@1.0.0

## 14.13.0

### Minor Changes

- Emit warnings when unnecessary polyfills are detected ([#1405](https://github.com/seek-oss/sku/pull/1405))

  To help reduce bundle size, start and build commands now warn about polyfills that are no longer necessary in modern browsers.

### Patch Changes

- Replace `resolve-from` dependency with native `require.resolve` ([#1410](https://github.com/seek-oss/sku/pull/1410))

## 14.12.2

### Patch Changes

- `vitest`: Correctly forward compile packages ([#1397](https://github.com/seek-oss/sku/pull/1397))

## 14.12.1

### Patch Changes

- `vitest`: Correctly forward CJS interop dependencies ([#1395](https://github.com/seek-oss/sku/pull/1395))

## 14.12.0

### Minor Changes

- **DEPRECATION**: `sku init` is now deprecated in favor of `@sku-lib/create` ([#1389](https://github.com/seek-oss/sku/pull/1389))

  The `sku init` command now shows a deprecation warning directing users to use the new standalone `@sku-lib/create` package instead. This new package provides better UX with interactive prompts and maintains full parity with `sku init` functionality.

  **Usage:**
  - Old: `pnpm dlx sku init my-app`
  - New: `pnpm dlx @sku-lib/create my-app`

  The `sku init` command will continue to work but will be removed in an upcoming release.

### Patch Changes

- Move util functions from `sku` to `@sku-lib/utils` package to allow usage between packages. No functional changes. ([#1377](https://github.com/seek-oss/sku/pull/1377))

- `deps`: Update `vite-plugin-cjs-interop` from `^2.2.0` to `^2.3.0` ([#1386](https://github.com/seek-oss/sku/pull/1386))

- `test (vitest)`: Added missing `pathAlias` support for the vitest test runner ([#1381](https://github.com/seek-oss/sku/pull/1381))

- Remove unused experimental `sku/vite/loadable` entrypoint ([#1382](https://github.com/seek-oss/sku/pull/1382))

## 14.11.0

### Minor Changes

- Expose named `SkuWebpackPlugin` export from `sku/webpack-plugin`, deprecate default export ([#1374](https://github.com/seek-oss/sku/pull/1374))

  **MIGRATION GUIDE**

  ```diff
  -import SkuWebpackPlugin from 'sku/webpack-plugin';
  +import { SkuWebpackPlugin } from 'sku/webpack-plugin';
  ```

### Patch Changes

- `start`: Shows Not Found (404) messaging instead of an error when routes are empty ([#1370](https://github.com/seek-oss/sku/pull/1370))

- Fixes a bug where `sku`'s `postinstall` script would fail during `sku init` ([#1376](https://github.com/seek-oss/sku/pull/1376))

## 14.10.1

### Patch Changes

- Optimize and improve error handling inside `postinstall` script ([#1362](https://github.com/seek-oss/sku/pull/1362))

- Update dependencies: ([#1367](https://github.com/seek-oss/sku/pull/1367))
  - `node-html-pareser`: `^6.1.1` -> `^7.0.1`
  - `picomatch`: `^3.0.1` -> `^4.0.3`
  - `rollup-plugin-visualizer`: `^5.12.0` -> `^6.0.3`
  - `selfsigned`: `^2.1.1` -> `^3.0.1`
- Remove warning when `.npmrc` file is detected ([#1364](https://github.com/seek-oss/sku/pull/1364))

- Remove unused `sirv` dependency ([#1367](https://github.com/seek-oss/sku/pull/1367))

## 14.10.0

### Minor Changes

- Add production babel plugins to Vite bundler for optimized builds. ([#1350](https://github.com/seek-oss/sku/pull/1350))
  - `babel-plugin-transform-react-remove-prop-types` - Strips PropTypes from production builds
  - `@babel/plugin-transform-react-constant-elements` - Hoists constant JSX elements

### Patch Changes

- `start(vite)`: Fix sporadic hydration issues ([#1356](https://github.com/seek-oss/sku/pull/1356))

- Fix hot reload modules loading as ESM causing Reference Error for type: module packages ([#1361](https://github.com/seek-oss/sku/pull/1361))

  When in type: module package hot-module files (`*.hot-update.js`) could be loaded as ESM.
  Resulting in a reference error.

  **Example Error:**

  ```js
  exports.id = 0;
  ^
  // ReferenceError: exports is not defined
  ```

  Hot reload modules are now exported as `*.hot-update.cjs` to ensure they are loaded as CJS.

- Don't emit `.npmrc` validation warning on CI ([#1352](https://github.com/seek-oss/sku/pull/1352))

  `.npmrc` files may be generated on CI, causing a false positive

## 14.9.0

### Minor Changes

- This release improves support for the experimental Vite bundler, enabling full sku static-site config parity with the Webpack bundler. This is a big step forward for the Vite bundler, bringing us closer to taking it out of experimental mode. ([#1305](https://github.com/seek-oss/sku/pull/1305))

  ### React 19 support

  Sku now has React 19 support, while still supporting React 18. **React 19 contains breaking changes**. Please refer to the [React 19 migration guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) for more information on how to upgrade your application.

  ### Vite bundler improvements
  - `config`: The vite bundler now has full support for all sku static-site config properties. (library mode and ssr mode is not supported.)
  - `config`: Add `pathAliases` configuration for custom import paths with Vite bundler.
  - `build`: Bundle analysis reports are now generated for Vite builds in the `/report/` directory. This matches the behaviour of the Webpack bundler.
  - `start`: Inline Vanilla Extract CSS to fix flash of unstyled text.
  - Explicitly deny commands unsupported by the vite bundler.

    Static site generation is our primary focus for the Vite bundler at this time, so SSR commands (`start-ssr`, `build-ssr`) with the experimental Vite bundler will now throw an error. Disable the experimental vite mode to continue using sku in SSR apps.

  - Vite v7 is now supported. Dropped support for v6.

  ### `sku init`
  - Dependencies will now correctly be pinned when running `sku init` in PNPM workspaces.
  - Populate `packageManager` field in `package.json` if the new app is at the repo root.
  - Install PNPM config dependency when PNPM is detected as the package manager.
  - Specify an exact version of `sku` when installing dependencies.

    This fixes an issue where running `sku init` with a snapshot version of `sku` would install the latest version of `sku` instead of the specified version.

  ### `sku configure`
  - Suggest recommended configuration changes for PNPM applications.

    During configuration, `sku` will conditionally output warning logs that suggest users make the following changes:
    - migrate `.npmrc` configuration to `pnpm-workspace.yaml`
    - update PNPM to at least v10.13.0
    - delete top-level `node_modules` and install the `pnpm-plugin-sku` [config dependency] via `pnpm add --config pnpm-plugin-sku && pnpm install`

    Applying all of these changes will suppress these warnings.

    The combination of these three changes will ensure PNPM hoists dependencies necessary for a smooth development experience across all IDEs, and runs necessary post-install scripts for some of `sku`'s dependencies. The [config dependency] in particular enables `sku` to effectively manage any future configuration changes that are necessary to ensure PNPM applications function correctly.

    [config dependency]: https://pnpm.io/config-dependencies

  ### General improvements
  - `config`: The `SkuConfig` type has better type safety for webpack and vite options.

    When using `__experimental__bundler: 'vite'`, the `SkuConfig` type will be more strict, and will not allow you to use any properties that are not supported by the Vite bundler.

  - `start`: Don't emit telemetry when `OPEN_TAB=false` is set.
  - `test`: Fixes a bug where project configuration and Vocab translation compilation were running twice instead of once.
  - `deps`: Replace `didyoumean2` dependency with `fastest-levenshtein`

### Patch Changes

- Updated dependencies [[`98f12bc`](https://github.com/seek-oss/sku/commit/98f12bc6f5ab9bb0e732d8b14a564d4b15f557ae), [`3f6fe0c`](https://github.com/seek-oss/sku/commit/3f6fe0ccac359ccd6127ce77895a867e66099af3)]:
  - @sku-lib/vite@0.1.2

## 14.8.0

### Minor Changes

- deps: Jest 30 ([#1295](https://github.com/seek-oss/sku/pull/1295))

  This major Jest release includes breaking changes. See the [Jest 30](https://jestjs.io/blog/2025/06/04/jest-30) announcement for more information.

  Notable changes that may affect your tests:
  - **JSDOM no longer allows mocking `window.location`**: If your tests mock `window.location`, or you use the [`jest-location-mock`](https://www.npmjs.com/package/jest-location-mock) package, you may need to [patch jsdom](https://jestjs.io/blog/2025/06/04/jest-30#known-issues). It's also worth considering whether you can avoid mocking `window.location` entirely by using `react-router`'s [`MemoryRouter`](https://reactrouter.com/6.30.1/routers/picking-a-router#testing) or [`createRoutesStub`](https://reactrouter.com/start/framework/testing).
  - **Updated expect aliases**: Expect aliases have been removed which may affect your test assertions. Please run `sku format` to update your test files automatically if you are still using these old aliases.
  - **Updated snapshot printing**: Jest have updated the way snapshots are printed, which may require you to update your snapshot tests.

  In this release, we have enabled the [global cleanup](https://jestjs.io/blog/2025/06/04/jest-30#globals-cleanup-between-test-files) feature by default. This automatically cleans up global state between test files, helping to prevent memory leaks and ensure test isolation.

  If you need to revert to the previous behavior, you can configure the `globalsCleanup` option via `dangerouslySetJestConfig` in your `sku.config.ts` file:

  ```ts
  export default {
    dangerouslySetJestConfig: (config) => ({
      ...config,
      testEnvironmentOptions: {
        globalsCleanup: 'soft', // Jest default or `'off'` to disable completely
      },
    }),
  };
  ```

### Patch Changes

- Modify `webpack-dev-server` dependency range to `<=5.2.0` ([#1293](https://github.com/seek-oss/sku/pull/1293))

  [`webpack-dev-server@5.2.1`][wds release] introduced a CORS change that can break local development in some cases. Although 5.2.2 allegedly addresses this issue, it did not fix the issue in `sku`. Until a proper fix is available, we are pinning the version to `<=5.2.0` to prevent the dependency from being updated during lockfile maintenance.

  [wds release]: https://github.com/webpack/webpack-dev-server/releases/tag/v5.2.1

- Update `prettier` dependency to `~3.6.2` ([#1297](https://github.com/seek-oss/sku/pull/1297))

## 14.7.0

### Minor Changes

- Add `^9.0.0` to `@storybook/react-webpack5` optional peer dependency to support Storybook v9 ([#1294](https://github.com/seek-oss/sku/pull/1294))

  Storybook v9 is now available. This release contains breaking changes. Consumers that use Storybook should ensure they read [the v9 migration guide].

  [the v9 migration guide]: https://storybook.js.org/docs/migration-guide

### Patch Changes

- Updated dependencies [[`d76bd1c`](https://github.com/seek-oss/sku/commit/d76bd1c2a6eb3e1e5ba9be3714f0fa00e4656c0a)]:
  - @sku-lib/vite@0.1.1

## 14.6.0

### Minor Changes

- - Change `__unsafeDangerouslySetViteConfig` to `__UNSAFE_EXPERIMENTAL__dangerouslySetViteConfig` to align with the existing naming convention. ([#1286](https://github.com/seek-oss/sku/pull/1286))
  - Add `__UNSAFE_EXPERIMENTAL__cjsInteropDependencies` to the `SkuConfig` type. This is an array of cjs import paths that have both a default and named exports. This is used to enable CommonJS interop for these dependencies when using the `vite` bundler.

### Patch Changes

- Update `@vanilla-extract/vite-plugin` dependency to `^5.0.7` to a fix a bug causing the static render to fail when executing files with singleton variables such as React context ([#1289](https://github.com/seek-oss/sku/pull/1289))

- `start`: Properly reuses Chromium tabs when starting a server. ([#1288](https://github.com/seek-oss/sku/pull/1288))

  Fixes an issue of always opening a new tab in Chromium browsers when one could be reused.

## 14.5.0

### Minor Changes

- `vite (start)`: `initialPath` will now be added to the url output when starting a server ([#1280](https://github.com/seek-oss/sku/pull/1280))

### Patch Changes

- Declare `@sku-lib/vite` as a dependency instead of a dev dependency ([#1283](https://github.com/seek-oss/sku/pull/1283))

## 14.4.0

### Minor Changes

- `sku test`: Add experimental support for `vitest` ([#1271](https://github.com/seek-oss/sku/pull/1271))

  > Note: this is an experimental feature. Do not use in production.

- Added `__unstableDangerouslySetViteConfig` to the sku config. ([#1276](https://github.com/seek-oss/sku/pull/1276))

  This property is unstable and its implementation may change in future releases.

- Added `compilePackages` and `skipPackageCompatibilityCompilation` support to the Vite compiler. ([#1276](https://github.com/seek-oss/sku/pull/1276))

### Patch Changes

- Removed `tsconfig.json` from the published files. ([#1276](https://github.com/seek-oss/sku/pull/1276))

- Adding `babel-plugin-macros` to the Vite babel plugins ([#1276](https://github.com/seek-oss/sku/pull/1276))

- Modify root resolution extension order ([#1279](https://github.com/seek-oss/sku/pull/1279))

  Fixes a bug that caused multiple versions of the same package to be bundled in certain situations

- Revert addition of `--disable-warning` flag to `sku` binary ([#1278](https://github.com/seek-oss/sku/pull/1278))

  This flag was added to suppress certain warnings about experimental features being used by `sku`. However, the method use to set this flag is not compatible with certain distributions of Linux without additional configuration, so it has been removed.

## 14.3.0

### Minor Changes

#### General

- Add Port and Strict Port toggle for Start and Serve ([#1232](https://github.com/seek-oss/sku/pull/1232))

  Previously `sku serve` would allow you to choose the port to use with `--port`. This is now available on `sku start`.

  **Start development server using port 8080:**

  ```sh
  sku start --port 8080
  ```

  By default, if this port is unavailable a new port will be chosen. If you'd instead prefer to the command to fail, the `--strict-port` in now available.

  **Fails if port not available:**

  ```sh
  sku serve --port 8080 --strict-port
  ```

- Support root resolution of `.jsx` and `.cjs` files ([#1219](https://github.com/seek-oss/sku/pull/1219))

- `setup-hosts` ipv6 hosts are now added alongside their ipv4 counterpart ([#1221](https://github.com/seek-oss/sku/pull/1221))

#### Vite Bundler

Various improvements were made to sku's Vite support. However, it is still not production ready. ([#1269](https://github.com/seek-oss/sku/pull/1269))

General

- Ensure bundled pre-render entrypoint has a consistent name, regardless of the configured `renderEntry`.
- Change render entrypoint file `api` to match that of `webpack` rendering.
- Add the `vite-tsconfig-paths` plugin. This allows `vite` to respect the base path and path aliases in the `tsconfig.json`.
- Support multi-language applications via Vocab.
- Enable `csp` functionality.

Build

- Ensure `publicPath` is prepended to asset URLs imported by Vanilla Extract stylesheets.
- Strip assertions during production build.
- All asset files now get added directly to the `dist` folder instead of being nested.
- Aligns `publicPath` logic to mimic Webpack behaviour.

Start

- Enabled `httpsDevServer`.
- Improved error handling during static render.
- Enabled `devServerMiddleware`.
- Opens default browser on server start.
- Force HTTP/1 when enabling https dev server.

Loadable

- The loadable code has been moved to `@sku-lib/vite`.

### Patch Changes

- Remove `env-ci` dependency ([#1248](https://github.com/seek-oss/sku/pull/1248))

- Disable Node experimental warnings to reduce log noise ([#1236](https://github.com/seek-oss/sku/pull/1236))

- Updated the following dependencies: ([#1249](https://github.com/seek-oss/sku/pull/1249))
  - `escape-string-regexp`
  - `find-up`
  - `get-port`
  - `indent-string`
  - `open`
  - `pretty-ms`
  - `wrap-ansi`
- CLI: Speed up command execution by asynchronously loading commands at runtime ([#1245](https://github.com/seek-oss/sku/pull/1245))

- Re-order root resolution file extensions in order of most common to least common file types ([#1219](https://github.com/seek-oss/sku/pull/1219))

  Files with no extension will now be resolved in the following order: `.ts` -> `.tsx` -> `.mts` -> `.cts` -> `.js` -> `.jsx` -> `.mjs` -> `.cjs` -> `.json`

- `sku init`: Update template to use a named export for `App` ([#1262](https://github.com/seek-oss/sku/pull/1262))

- `deps`: Update `webpack`-related dependencies ([#1259](https://github.com/seek-oss/sku/pull/1259))
  - `@pmmmwh/react-refresh-webpack-plugin`: `^0.5.15` -> `^0.6.0`
  - `babel-loader`: `^9.1.2` -> `^10.0.0`
  - `css-loader`: `^6.7.1` -> `^7.1.2`
  - `cssnano`: `^6.0.0` -> `^7.0.7`
  - `react-refresh`: `^0.14.0` -> `^0.17.0`
  - `webpack`: `^5.52.0` -> `^5.99.8`
  - `webpack-merge`: `^5.8.0` -> `^6.0.1`

- Update `lint-staged` dependency to `^16.0.0` ([#1248](https://github.com/seek-oss/sku/pull/1248))

- `configure`: Emit resolve sku config path to generated ESLint config ([#1243](https://github.com/seek-oss/sku/pull/1243))

- `lint|format`: Avoid redundantly loading ESLint config ([#1243](https://github.com/seek-oss/sku/pull/1243))

- Updated dependencies [[`1fc74a6`](https://github.com/seek-oss/sku/commit/1fc74a6d4ae3f99609b57da0333012e9ba6e42c0)]:
  - @sku-lib/vite@0.1.0

## 14.2.0

### Minor Changes

- Change `prettier` dependency range from minor-version flexible to patch-version flexible. Update `prettier` dependency to `~3.5.0`. ([#1210](https://github.com/seek-oss/sku/pull/1210))

  This change may result in some code formatting changes. Please review the [Prettier 3.5.0 release notes].

  [Prettier 3.5.0 release notes]: https://prettier.io/blog/2025/02/09/3.5.0

- `vite`: Emit start time metric for `sku start` ([#1214](https://github.com/seek-oss/sku/pull/1214))

- Update TypeScript dependency from `~5.6.0` to `~5.8.0` ([#1095](https://github.com/seek-oss/sku/pull/1095))

  These 2 major release include breaking changes. See the [TypeScript 5.7] and [TypeScript 5.8] announcements for more information.

  [TypeScript 5.7]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-7/
  [TypeScript 5.8]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/

### Patch Changes

- `vite`: Emit more accurate HMR rebuild timing metrics during `sku start` ([#1211](https://github.com/seek-oss/sku/pull/1211))

  Previously this metric was captured server-side by relying on plugin hooks firing in the correct order. This proved to be inaccurate, so we now capture this metric client-side and send the data back to the dev server.

- Update `eslint-config-seek` dependency to `^14.4.0` ([#1208](https://github.com/seek-oss/sku/pull/1208))

## 14.1.1

### Patch Changes

- vite build (experimental): Allowing specific cjs package interop and support publicPath values ([#1203](https://github.com/seek-oss/sku/pull/1203))

## 14.1.0

### Minor Changes

- Vite support is currently being internally prototyped. This is not ready for use in applications, stay tuned for updates in future releases. ([#1192](https://github.com/seek-oss/sku/pull/1192))

### Patch Changes

- Fix package entrypoint ordering errors raised by [publint](https://publint.dev/sku@14.0.5) ([#1202](https://github.com/seek-oss/sku/pull/1202))

- Fixes a bug where multi-language sites would not generate a reference to a translation chunk in some cases ([#1204](https://github.com/seek-oss/sku/pull/1204))

## 14.0.5

### Patch Changes

- `sku test`: Fixes a bug where extra CLI arguments were not being passed through to `jest` ([#1193](https://github.com/seek-oss/sku/pull/1193))

## 14.0.4

### Patch Changes

- Fix incorrectly formatted logs ([#1185](https://github.com/seek-oss/sku/pull/1185))

- Change internal handling of the `sku` config. ([#1175](https://github.com/seek-oss/sku/pull/1175))

  This has resulted in a slight change to the output of the eslint file.
  This file is generated by sku so no changes are needed.

  > [!NOTE]
  > If you are using `dangerouslySetESLintConfig` to change your eslint config it will only work if the option is set in a `sku.config.[ts|js|mjs]` file.
  > Custom config paths that set `dangerouslySetESLintConfig` will have no effect on the resolved eslint config.

- Ignore correct eslint config file ([#1177](https://github.com/seek-oss/sku/pull/1177))

- Fix `.webp` and `.avif` support ([#1181](https://github.com/seek-oss/sku/pull/1181))

- Fix missing support for mocking `.bmp` file imports in jest tests ([#1187](https://github.com/seek-oss/sku/pull/1187))

## 14.0.3

### Patch Changes

- `sku test`: Fixes a bug where `jest` would fail to run tests on Node versions that enable require(esm) by default (>=[22.12.0][node 22.12]) ([#1173](https://github.com/seek-oss/sku/pull/1173))

  [node 22.12]: https://nodejs.org/en/blog/release/v22.12.0

## 14.0.2

### Patch Changes

- Reduce config loading log noise ([#1169](https://github.com/seek-oss/sku/pull/1169))

## 14.0.1

### Patch Changes

- Fix release ([#1165](https://github.com/seek-oss/sku/pull/1165))

## 14.0.0

- Migrating `sku` to ESM from commonjs ([#1156](https://github.com/seek-oss/sku/pull/1156))

  **BREAKING CHANGE**:

  Most of [`sku`s API entrypoints](https://seek-oss.github.io/sku/#/./docs/api) are now ESM. Consumers that use the following API entrypoints may need to convert some of their configuration files to ESM:

  ***

  `sku/webpack-plugin` is now an ES module and has to be imported as such.

  If you are using `require()` to import `sku/webpack-plugin` you will have to change it to `import`.

  ```diff
  - const SkuWebpackPlugin = require('sku/webpack-plugin');
  + import SkuWebpackPlugin from 'sku/webpack-plugin';
  ```

  > [!NOTE]
  > The file that is importing `sku/webpack-plugin` must also be an ES module so further changes may be required.

  ***

  `sku/config/eslint` is a new entrypoint that exposes `sku`'s flat ESLint configuration. It now only supports ESM.

- Update `eslint-config-seek` to v14 ([#1156](https://github.com/seek-oss/sku/pull/1156))

  Alongside the migration to ESLint v9, `eslint-config-seek` has been updated to v14 which supports the new flat config format.

  Some lint rules have been changed or renamed, so consumers should run `sku format` to automatically update their code to conform to the new rules. You may still need to manually review and adjust your code after running `sku format` as not all issues are auto-fixable.

  > [!NOTE]
  > You may need to migrate your ESLint configuration before running `sku format`.
  > Please read the release notes for more information on how to migrate your ESLint configuration.

  Additionally, `eslint-plugin-import` has been replaced with `eslint-plugin-import-x`. You should replace any references to `eslint-plugin-import` with `eslint-plugin-import-x` and any `import/` rules with `import-x/`.

  See the [`eslint-config-seek` release notes] for more information.

  [`eslint-config-seek` release notes]: https://github.com/seek-oss/eslint-config-seek/blob/master/CHANGELOG.md#eslint-config-seek

- Change the CLI to commander.js. ([#1156](https://github.com/seek-oss/sku/pull/1156))

  **BREAKING CHANGE**

  `sku` now uses [commander.js](https://github.com/tj/commander.js) for its CLI. The CLI options and commands are now more narrowly defined and scoped. Some combinations of options that were previously possible may no longer work.

  The new `-h, --help` flag now shows the help output generated by commander.js and shows the available commands and options.

  The following option flags are now available in their respective scope

  #### Global options
  - the `-e, --environment` option
  - the `-c, --config` option
  - the `-d, --debug` option
  - **new:** the `-h, --help` option
  - **new:** the `-v, --version` option

  #### Scoped options
  - the `build`, `build-ssr`, `start`, and `start-ssr` commands have the following options
    - `-s, --stats` option
  - the `serve` command now has the following options
    - `--port` option
    - `--site` option
  - the `translation compile` command now has the following options
    - `-w, --watch` option
  - the `translation push` command now has the following option
    - `--delete-unused-keys` option
  - the `init` command now has the following options
    - `-p, --package-manager` option. This has changed from `--packageManager` preferring `kebab-case` over `camelCase` for option flags.
    - `--verbose` option

- Update to ESLint v9 ([#1156](https://github.com/seek-oss/sku/pull/1156))

  ESLint v9 defaults to the new [flat config format]. As such, `sku`'s ESLint config has been migrated to this new format, and consumers will need to migrate any custom overrides set via `dangerouslySetESLintConfig` to the new format as well.

  For example, if you are overriding an ESLint rule, you can migrate to the new config format like so:

  ```diff
  dangerouslySetESLintConfig: (config) => {
  -  return {
  -    ...config,
  -    rules: {
  -      ...config.rules,
  -      'no-console': 'off'
  -    }
  -  };
  +  return [
  +    ...config,
  +    {
  +      rules: {
  +        'no-console': 'off'
  +      }
  +    }
  +  ];
  }
  ```

  More complicated overrides such as the use of plugins or modification of parser options may require a more involved migration. Please refer to the [migration guide] for more information.

  Additionally, the `.eslintignore` file is no longer used by ESLint. Instead, [ignore patterns] are now configured directly in your ESLint config file. Since `sku` controls your ESLint config, you can configure any custom ignore patterns in your sku config via the new `eslintIgnore` option.

  For example:

  ```ts
  import type { SkuConfig } from 'sku';

  export default {
    eslintIgnore: ['a-large-file.js', '**/generated/'],
  } satisfies SkuConfig;
  ```

  > [!TIP]
  > Upon installation, `sku` will automatically try to migrate any custom entries in your `.eslintignore` to the new `eslintIgnore` configuration.
  > **This migration must be done locally, it will not be committed to your repository from CI.**
  > If this migration fails, you will need to manually migrate any custom ignore entries.

  > [!IMPORTANT]
  > Changes to ignore patterns or other ESLint configuration via `eslintIgnore` and `dangerouslySetESLintConfig` respectively will no longer be reflected directly in your `eslint.config.js` file.
  > The `sku/config/eslint` entrypoint handles the composition of these configurations.
  > The best way to visualize your final ESLint configuration is use the official [ESLint config inspector].

  [flat config format]: https://eslint.org/docs/latest/use/configure/configuration-files#configuration-objects
  [migration guide]: https://eslint.org/docs/latest/use/configure/migration-guide
  [ignore patterns]: https://eslint.org/docs/latest/use/configure/ignore
  [ESLint config inspector]: https://github.com/eslint/config-inspector

- Drop support for Node.js versions below 20.18.2 ([#1156](https://github.com/seek-oss/sku/pull/1156))

  **BREAKING CHANGE**:

  The minimum supported Node.js version is now 20.18.2. Consumers must upgrade to Node.js v20.18.2 or later.

- Drop support for React 17.x ([#1156](https://github.com/seek-oss/sku/pull/1156))

  **BREAKING CHANGE**

  React 17 is no longer supported. Consumers will need to upgrade to React 18. Consumers still on v17 should follow the [How to Upgrade to React 18 guide]. Additionally, ensure any dependencies that rely on React are compatible with React 18.

  [How to Upgrade to React 18 guide]: https://react.dev/blog/2022/03/08/react-18-upgrade-guide

### Minor Changes

- Expose `sku`'s ESLint config under `sku/config/eslint` entrypoint ([#1156](https://github.com/seek-oss/sku/pull/1156))

  This entrypoint is used by sku to configure ESLint. Most consumers will not need to use this entrypoint directly.

- Add support for `.mjs` sku configuration files ([#1156](https://github.com/seek-oss/sku/pull/1156))

  In addition to `sku.config.ts` and `sku.config.js`, sku will now also look for a `sku.config.mjs` file when attempting to resolve your application's configuration file.

- Update `prettier` from `^2.8.8` to `^3.4.1`

  [Prettier V3] brings various code formatting changes than can be automatically fixed by running `sku format`.

  [Prettier V3]: https://prettier.io/blog/2023/07/05/3.0.0.html

### Patch Changes

- `sku init`: Ensure latest React 18 version is installed in new projects as React 19 is not yet supported ([#1156](https://github.com/seek-oss/sku/pull/1156))

## 13.4.1

### Patch Changes

- `sku init`: Add a `pnpm.onlyBuiltDependencies` field to the `package.json` file if `pnpm` v10 is detected ([#1160](https://github.com/seek-oss/sku/pull/1160))

  As of [`pnpm` v10], dependency lifecycle scripts are no longer run by default. Instead, explicit permission must be given on a per-dependency basis.

  New `sku` projects will have this field added automatically if `pnpm` v10 is detected in order to ensure `sku` and its dependencies can run necessary lifecycle scripts after installation.

  [`pnpm` v10]: https://github.com/pnpm/pnpm/releases/tag/v10.0.0

## 13.4.0

### Minor Changes

- Add WebP and AVIF image format support to sku ([#1119](https://github.com/seek-oss/sku/pull/1119))

  Support for `webp` and `avif` image formats has been added. Note that browser support for these formats may vary. To ensure compatibility across browsers, consumers are advised to use the `<picture>` element with fallback formats.

### Patch Changes

- Fixes a bug that caused React 19 applications to fail during `sku build` ([#1143](https://github.com/seek-oss/sku/pull/1143))

  Note: remaining on React 18 is recommended until `sku` officially supports React 19. Updating your application to React 19 may require overriding dependency versions by configuring your package manager. Additionally, there may be other incompatibilities that haven't been found yet.

## 13.3.0

### Minor Changes

- Update TypeScript to 5.6 ([#1048](https://github.com/seek-oss/sku/pull/1048))

  This release includes breaking changes. See the [TypeScript 5.6 announcement] for more information.

  [TypeScript 5.6 announcement]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-6/

- Update and pin `browserslist-config-seek` to version `3.2.0` ([#1078](https://github.com/seek-oss/sku/pull/1078))

  `sku` applications and libraries now default to supporting the following browser versions:

  | Browser          | Oldest supported version |
  | ---------------- | ------------------------ |
  | Chrome           | 84                       |
  | Edge             | 84                       |
  | Safari           | 14.1                     |
  | Firefox          | 86                       |
  | Samsung Internet | 14                       |

### Patch Changes

- Set `esbuild-register` target to `node18.20` ([#1076](https://github.com/seek-oss/sku/pull/1076))

- `sku translations`: Throw an error when `languages` has not been configured ([#1090](https://github.com/seek-oss/sku/pull/1090))

  Previously, if `languages` was not configured, the `sku translations` command would log a message and continue to run the command, which would eventually error due to the lack of a vocab config (generated from the `languages` config).
  We now throw an error sooner to make it clear that the `languages` configuration is required to run any `sku translations` commands.

- `sku translations`: Suggest using the `vocab` CLI when `languages` is not configured and a vocab config file is detected ([#1090](https://github.com/seek-oss/sku/pull/1090))

- `sku translations`: Improve log messages and align timing of log messages with actual command execution ([#1075](https://github.com/seek-oss/sku/pull/1075))

- `sku pre-commit`: Update `lint-staged` dependency to `^15.2.10` ([#1084](https://github.com/seek-oss/sku/pull/1084))

- Update `env-ci` dependency to `^11.1.0` ([#1082](https://github.com/seek-oss/sku/pull/1082))

- `sku translations`: When `languages` is configured in sku config _and_ a vocab config file is found, a warning will be shown telling the user that the vocab config file will be ignored ([#1090](https://github.com/seek-oss/sku/pull/1090))

## 13.2.1

### Patch Changes

- Improve error handling and messaging when opening the user's browser during the `start`, `start-ssr` and `serve` scripts ([#1069](https://github.com/seek-oss/sku/pull/1069))

  This fixes a macOS error where `sku` would crash when failing to detect the user's default browser.
  Instead, the user will be shown a warning message with instructions to enable the system permission required to fix the issue.

## 13.2.0

### Minor Changes

- Add experimental `renderToStringAsync` parameter in `renderApp` ([#1050](https://github.com/seek-oss/sku/pull/1050))

  The new `renderToStringAsync` method can be called instead of React DOM's `renderToString`. It is an asynchronous function, but once awaited should return the same result.

  This new function won't error when hitting suspended components during a static render, instead it'll wait for all suspended boundaries to resolve.

  **Note:** `react-dom` is now an optional peer dependency for use in this function. All known uses of static rendering use `react-dom` and shouldn't need to make a change.

  The function is being provided to enable teams to trial the behaviour, but is not encouraged for production use.

  ```diff
  -import { renderToString } from 'react-dom/server';

  const skuRender: Render<RenderContext> = {
  -  renderApp: ({ SkuProvider, environment }) => {
  +  renderApp: async ({ SkuProvider, environment, renderToStringAsync }) => {
  -    const appHtml = renderToString(
  +    const appHtml = await renderToStringAsync(
        <SkuProvider>
          <App environment={environment as ClientContext['environment']} />
        </SkuProvider>,
      );

      return {
        appHtml,
      };
    },
    // ...
  };
  ```

  This new feature is experimental, and is likely to change in implementation or may be removed completely.

### Patch Changes

- Disable `babel-loader` cache compression ([#1060](https://github.com/seek-oss/sku/pull/1060))

  `sku` applications tend to transpile many modules and upload all cache files as a single compressed file. This makes compressing each individual cache file superfluous, so this feature has been disabled.

- Adds "Chrome" and "Edge" as fallback browser names for reusing existing tabs, improving compatibility with different Chromium browser versions which may use abbreviated browser names. ([#1061](https://github.com/seek-oss/sku/pull/1061))

## 13.1.3

### Patch Changes

- Reverts #1039 ([#1053](https://github.com/seek-oss/sku/pull/1053))

  This change was causing a dependency to be cloned via `git` which may not be available in all CI envrionments.

## 13.1.2

### Patch Changes

- Replace `ejs` dependency with `eta` ([#1044](https://github.com/seek-oss/sku/pull/1044))

- Update `didyoumean2` dependency to fix issue when running `npx sku init` ([#1051](https://github.com/seek-oss/sku/pull/1051))

## 13.1.1

### Patch Changes

- Use HTTPS URL for `zendesk/babel-plugin-react-displayname` dependency to hopefully prevent it from being cloned via SSH ([#1039](https://github.com/seek-oss/sku/pull/1039))

- Replace `@manypkg/find-root` dependency with `find-up` ([#1040](https://github.com/seek-oss/sku/pull/1040))

- Replace `@antfu/ni` dependency with `package-manager-detector` ([#1040](https://github.com/seek-oss/sku/pull/1040))

## 13.1.0

### Minor Changes

- Widen support for reusing existing browser tab to more Chromium browsers. ([#1036](https://github.com/seek-oss/sku/pull/1036))

  `start` and `start-ssr` scripts would previously only reuse an existing tab in Google Chrome.
  This change adds support for the following Chromium browsers:
  - Google Chrome,
  - Google Chrome Canary,
  - Microsoft Edge,
  - Brave Browser,
  - Vivaldi,
  - Chromium,
  - Arc.

  A tab will be reused if:
  - The OS is macOS,
  - The user's default browser is a supported Chromium browser,
  - The user has an existing tab open in a supported Chromium browser with the exact same URL.

  If any of the above is not true, a new tab will be created in the user's default browser.

## 13.0.4

### Patch Changes

- Fixes a bug preventing `.mdx` files from loading in Storybook when using `sku`'s `webpackFinal` Storybook configuration ([#1032](https://github.com/seek-oss/sku/pull/1032))

## 13.0.3

### Patch Changes

- Fix incorrect path in ignore files when running `sku init` ([#1028](https://github.com/seek-oss/sku/pull/1028))

  sku generates ignore files (e.g. `.eslintignore`) for the project.
  When ran as part of `sku init`, the current working directory (CWD) would sometimes be incorrect.
  It should now give the same result as `sku configure`.

  This change includes a refactor to how the webpack target directory is set in ignore files.

## 13.0.2

### Patch Changes

- Replace `sku/config/jest` entrypoint with `sku/jest-preset` ([#1024](https://github.com/seek-oss/sku/pull/1024))

  **BREAKING CHANGE FOR CUSTOM JEST CONFIG**:

  This breaking change will only affect a very small number of projects that have a custom Jest configuration/wish to debug tests in their IDE, and it is intended to be a quick fix/improvement for a feature released in `sku@13.0.0`. Therefore, it's not being released as a major version.

  The `sku/config/jest` entrypoint has been removed in favor of a new `sku/jest-preset` entrypoint. The `sku/jest-preset` module is a better way to expose a [jest preset], rather than a relative path (the previous implementation), as it works even if `sku` is hoisted to a parent `node_modules` directory.

  **MIGRATION GUIDE**:

  ```diff
  // jest.config.js
  - const { preset } = require('sku/config/jest');

  /** @type {import('jest').Config} */
  module.exports = {
     // If you've already migrated to sku v13
  -  preset,
     // If you're still on sku v12.x
  -  preset: 'sku/config/jest',
  +  preset: 'sku',
  };
  ```

  [jest preset]: https://jestjs.io/docs/configuration#preset-string

## 13.0.1

### Patch Changes

- Add `pnpm-lock.yaml` to `.prettierignore` and `.eslintignore` ([#1021](https://github.com/seek-oss/sku/pull/1021))

## 13.0.0

### Major Changes

- Export jest preset ([#984](https://github.com/seek-oss/sku/pull/984))

  **BREAKING CHANGE**:

  The jest preset is now accessible via the `sku` preset. This may affect users that require a jest config for debugging tests in their IDE. See the [testing documentation] for more information.

  **MIGRATION GUIDE**:

  ```diff
  // jest.config.js
  /** @type {import('jest').Config} */
  module.exports = {
  -  preset: 'sku/config/jest',
  +  preset: 'sku',
  };
  ```

  [testing documentation]: https://seek-oss.github.io/sku/#/./docs/testing

- Update default supported browsers ([#1000](https://github.com/seek-oss/sku/pull/1000))

  `sku` applications and libraries now default to supporting more recent browser versions:

  | Browser          | Oldest supported version |
  | ---------------- | ------------------------ |
  | Chrome           | 84                       |
  | Edge             | 84                       |
  | Safari           | 14.1                     |
  | Firefox          | 63                       |
  | Samsung Internet | 14.0                     |

  **BREAKING CHANGE**:

  Production builds will now contain code that may not be compatible with older browser versions. If your application still needs to support older browsers, you can configure a custom [browserslist] query via the [`supportedBrowsers`] configuration option in your sku config.

  [browserslist]: https://browsersl.ist/
  [`supportedBrowser`]: https://seek-oss.github.io/sku/#/./docs/configuration?id=supportedbrowsers

- Remove Storybook-related features from `sku` ([#996](https://github.com/seek-oss/sku/pull/996))

  **BREAKING CHANGE**

  All Storybook-related features have been removed from `sku`. Sku no longer installs Storybook dependencies, configures Storybook, provides Storybook CLI commands, or re-exports Storybook APIs. If you are using Storybook, you will need to install Storybook dependencies yourself. See [`sku`'s Storybook documentation][storybook docs] for more information.

  [storybook docs]: https://seek-oss.github.io/sku/#/./docs/storybook

  **MIGRATION GUIDE**:

  #### Update your `sku` config

  The following `sku` configuration options have been removed:
  - `storybookAddons`
  - `storybookPort`
  - `storybookStoryStore`
  - `storybookTarget`

  Please remove these properties from your sku configuration file, but keep the values around for use later in the migration.

  #### Update your ignore files

  Sku no longer manages certain Storybook-related ignore file entries.
  Run `sku configure` to update your ignore files:

  ```sh
  pnpm exec sku configure
  ```

  You will need to re-add your `storybookTarget` value (from the previous step) to your `.prettierignore`, `.eslintignore`, and `.gitignore` files.

  #### Install Storybook dependencies

  `sku` was previously installing Storybook v7 dependencies for you. The first command below will install the latest (v8) Storybook dependencies.

  If you wish to stay on Storybook v7 for the time being, use the second command below.

  **NOTE**: Consumers that still depend on the deprecated `storiesOf` API will need to stay on Storybook v7 until they migrate away from this API.

  ```sh
  # Storybook v8
  pnpm install -D storybook @storybook/react @storybook/react-webpack5 @storybook/addon-webpack5-compiler-babel
  ```

  ```sh
  # Storybook v7
  pnpm install -D storybook@^7.6.17 @storybook/react@^7.6.17 @storybook/react-webpack5@^7.6.17
  ```

  #### Configure Storybook

  Sku no longer configures your [Storybook main configuration file][sb main] for you. To migrate to a minimal, `sku`-compatible Storybook configuration, first locate your `.storybook/main.js` file.

  ```js
  // .storybook/main.js - Old configuration

  /** THIS FILE IS GENERATED BY SKU, MANUAL CHANGES WILL BE DISCARDED **/
  import storybookConfig from 'sku/config/storybook';

  export default { ...storybookConfig };
  ```

  Rename this file to `.storybook/main.ts` and replace its contents with the following, making adjustments as necessary for your project:

  ```ts
  // .storybook/main.ts - New configuration

  import { babel, webpackFinal } from 'sku/config/storybook';
  import type { StorybookConfig } from '@storybook/react-webpack5';

  export default {
    stories: ['../src/**/*.stories.tsx'],
    features: {
      // Required for Storybook v7 if using the `storiesOf` API.
      // If you set `storybookStoryStore: false` in your sku config, you will want this.
      storyStoreV7: false,
    },
    framework: {
      name: '@storybook/react-webpack5',
      options: {
        builder: {
          fsCache: true, // For faster startup times after the first `storybook dev`
        },
      },
    },
    addons: [
      // Copy addons from your `storybookAddons` sku config here
      '@storybook/addon-webpack5-compiler-babel', // Required for Storybook >=8.0.0
    ],
    babel,
    webpackFinal,
  } satisfies StorybookConfig;
  ```

  See [`sku`'s Storybook documentation][storybook docs] for more information on configuring Storybook.

  [sb main]: https://storybook.js.org/docs/api/main-config/main-config
  [storybook docs]: https://seek-oss.github.io/sku/#/./docs/storybook

  #### Update `package.json` scripts

  The `sku` CLI no longer provides the `sku storybook` and `sku build-storybook` commands. Please migrate to [the official Storybook CLI][storybook cli]:

  ```diff
  // package.json
  {
    "scripts": {
  -    "storybook": "sku storybook",
       // Replace 8081 with your previously configured `storybookPort`,
       // if you configured one and wish to keep it
  +    "storybook": "storybook dev --port 8081",
  -    "build:storybook": "sku build-storybook"
        // Replace `dist-storybook` with your previously configured `storybookTarget`,
        // if you configured one and wish to keep it
  +    "build:storybook": "storybook build --output-dir dist-storybook"
    }
  }
  ```

  If you have a [multi-language] application, you will want to compile your translations before running the Storybook CLI:

  ```jsonc
  // package.json
  {
    "scripts": {
      "storybook": "sku translations compile && storybook dev", // or storybook build
    },
  }
  ```

  If you want to run a development Storybook and see Vocab translations update in real time, you can run the [`sku translations compile --watch`][translations compile watch] command at the same time as `storybook dev`.
  This can be achieved via a package such as [`concurrently`], or if you are using `pnpm` you can use `pnpm`'s built-in support for [running multiple scripts] in parallel.

  Please read the [Storybook CLI documentation] for more information.

  [multi-language]: ./docs/multi-language
  [translations compile watch]: ./docs/cli?id=translations-compile
  [`concurrently`]: https://www.npmjs.com/package/concurrently
  [running multiple scripts]: https://pnpm.io/8.x/cli/run#running-multiple-scripts
  [storybook cli]: https://storybook.js.org/docs/cli/

  #### Update Storybook imports

  `sku` no longer re-exports Storybook APIs under the `sku/@storybook/react` entrypoint. Please update your imports to use the official Storybook package:

  ```diff
  // MyComponent.stories.tsx

  -import type { Meta } from 'sku/@storybook/react';
  +import type { Meta } from '@storybook/react';
  ```

- Remove LESS style support ([#1005](https://github.com/seek-oss/sku/pull/1005))

  **BREAKING CHANGE**:

  [LESS] style support has been removed.

  **MIGRATION GUIDE**:

  Please migrate all styles defined in `.less` files to [Vanilla Extract] styles. `*.less.d.ts` files are no longer git-ignored and should be deleted. Reach out in [`#sku-support`] if you need help with this migration.

  [Vanilla Extract]: https://seek-oss.github.io/sku/#/./docs/styling?id=vanilla-extract
  [LESS]: http://lesscss.org/
  [`#sku-support`]: https://seek.enterprise.slack.com/archives/CDL5VP5NU

- Target `sku`'s minimum supported node version when building the server entry ([#1006](https://github.com/seek-oss/sku/pull/1006))

  **BREAKING CHANGE**

  When building the server entry, the output code was previously transpiled to be compatible with a relatively old version of Node.js. This change updates the version to mirror sku's minimum supported Node.js version (18.20.0 at time of writing). SSR users should ensure their server's Node.js runtime is up-to-date with the minimum supported version.

- Drop support for Node.js versions below 18.20.0 ([#986](https://github.com/seek-oss/sku/pull/986))

  **BREAKING CHANGE**:

  The minimum supported Node.js version is now 18.20.0. Consumers must upgrade to Node.js v18.20.0 or later.

- Remove support for `orderImports` config option ([#1014](https://github.com/seek-oss/sku/pull/1014))

  **BREAKING CHANGE:**

  `orderImports` is now always enabled and has been removed from the configuration options.

  **MIGRATION GUIDE**

  > To reduce the number of changes when migrating to `sku` v13 you may choose to enable `orderImports` and run `sku format` before upgrading.

  Remove `orderImports` from `sku.config.ts`:

  ```diff
  // sku.config.ts

  import { type SkuConfig } from 'sku';

  export default {
  - orderImports: false,
  - orderImports: true,
  } satisfies SkuConfig;
  ```

  Then run `sku format`.

  **Note:** Changing import order can affect the behaviour of your application. After running `sku format`, please ensure your app still works and looks as expected. Additionally, `@ts-ignore` comments above imports will **not** be moved as part of the autofix. These comments will need be moved manually.

- Remove support for the `env` config property ([#980](https://github.com/seek-oss/sku/pull/980))

  **BREAKING CHANGE**:

  Support for the `env` config property has been removed. This config property was deprecated in sku v7.0.0 in favour of the `environments` property. Please see the [sku v7 migration guide] for more information.

  [sku v7 migration guide]: https://github.com/seek-oss/sku/blob/f37ea1dcbe2d6403bba6897c7a9e0cb9b231c74c/docs/migration-guides/v7.0.0.md#env

- `sourceMapsProd` is now `true` by default ([#979](https://github.com/seek-oss/sku/pull/979))

  **BREAKING CHANGE**:

  `sourceMapsProd` is now `true` by default. To enable the previous behaviour, set `sourceMapsProd: false` in your sku config:

  ```ts
  // sku.config.ts
  import type { SkuConfig } from 'sku';

  export default {
    sourceMapsProd: false,
  } satisfies SkuConfig;
  ```

  **NOTE**: Production source maps can increase memory usage during builds to the point where the Node process exhausts its heap memory. If this occurs, you can increase the memory limit for the Node process by setting the `NODE_OPTIONS` environment variable to `--max-old-space-size=4096` (or a higher value) before running the build command.

  For example:

  ```sh
  NODE_OPTIONS=--max-old-space-size=4096 sku build
  ```

- Add peer dependency on `@types/react@^17.0.0 || ^18.0.0` ([#1016](https://github.com/seek-oss/sku/pull/1016))

  **BREAKING CHANGE**

  `sku` now has a peer dependency on `@types/react@^17.0.0 || ^18.0.0`. Most, if not all consumers of `sku` should already have `@types/react` installed, but if not, you will need to install it.

- Add explicit package exports ([#984](https://github.com/seek-oss/sku/pull/984))

  **BREAKING CHANGE**:

  Importing from arbitrary subpaths within `sku` is no longer possible. See the [API documentation] for a comprehensive list of `sku`'s API entrypoints.

  [API documentation]: https://seek-oss.github.io/sku/#/./docs/api

- Remove support for the `--env` CLI argument ([#980](https://github.com/seek-oss/sku/pull/980))

  **BREAKING CHANGE**:

  Support for the `--env` CLI argument has been removed. This argument was replaced long ago by the `--envrironment` argument. There is currently no consumer usage of this argument, so there should be no changes required.

- Remove type-only imports during transpilation and enforce correct type-only import syntax with `verbatimModuleSyntax: true` ([#983](https://github.com/seek-oss/sku/pull/983))

  This change enables babel to mimic the behaviour of TypeScript's [`verbatimModuleSyntax`] compiler option. The following code demonstrates the result of this change when transpiling TypeScript to JavaScript:

  ```ts
  // Erased entirely
  import type { A } from 'a';

  // Rewritten to `import { b } from "bcd";`
  import { b, type c, type d } from 'bcd';

  // Rewritten to `import {} from "xyz";`
  import { type xyz } from 'xyz';
  ```

  This change is not expected to have an effect on bundled application code or library code. However, it may surface some TypeScript errors in `compilePackage` dependencies that do not adhere to the correct type-only import syntax. These errors should be fixed in the dependency's codebase.

  [`verbatimModuleSyntax`]: https://www.typescriptlang.org/tsconfig#verbatimModuleSyntax

- `sku init`: Install dependencies with the package manager that was used to run the command ([#982](https://github.com/seek-oss/sku/pull/982))

  **BREAKING CHANGE**:

  The `sku init` command will now install dependencies with the package manager that was used to run the command. This can be overridden via the `--packageManager` flag:

  ```sh
  npx sku init my-app # Will install dependencies using npm
  pnpm dlx sku init my-app # Will install dependencies using pnpm
  npx sku init --packageManager yarn my-app # Will install dependencies using yarn
  ```

- Drop support for `react` versions below `17.0.0` ([#1016](https://github.com/seek-oss/sku/pull/1016))

  **BREAKING CHANGE**

  `sku` no longer supports react versions below `17.0.0`. Please upgrade your react version to `17.0.0` or higher.

- Remove support for `persistentCache` configuration option ([#1013](https://github.com/seek-oss/sku/pull/1013))

  **BREAKING CHANGE:**

  Disabling `persistentCache` was previously necessary when using [treat], which is no longer supported in `sku`. `persistentCache` is now always enabled and has been removed from the configuration options.

  [treat]: https://seek-oss.github.io/treat/

  **MIGRATION GUIDE:**

  Remove the `persistentCache` option from your sku config.

  ```diff
  // sku.config.ts

  import { type SkuConfig } from 'sku';

  export default {
  - persistentCache: false,
  - persistentCache: true,
  } satisfies SkuConfig;
  ```

- Drop explicit file extensions when calling `prettier` ([#985](https://github.com/seek-oss/sku/pull/985))

  **BREAKING CHANGE**:

  `sku` no longer passes explicit extensions to `prettier` during `sku lint`/`sku format`. Instead, your application's root directory will be the target, and `prettier` will format all files it supports. This may result in some files being formatted that were not previously formatted by `prettier`.

- Remove support for the `--tenant` CLI argument ([#980](https://github.com/seek-oss/sku/pull/980))

  **BREAKING CHANGE**:

  Support for the `--tenant` CLI argument has been removed. This is an old argument that has been unused within `sku` for a long time. There is currently no consumer usage of this argument, so there should be no changes required.

- Remove support for the `--build` CLI argument ([#980](https://github.com/seek-oss/sku/pull/980))

  **BREAKING CHANGE**:

  SUpport for the `--build` CLI argument has been removed. This is an old argument that has been unused within `sku` for a long time. There is currently no consumer usage of this argument, so there should be no changes required.

### Minor Changes

- Upgrade `eslint` to `^8.56.0` and `eslint-config-seek` to `^13.0.0` ([#986](https://github.com/seek-oss/sku/pull/986))

  Due to changes in `eslint-config-seek@13.x`, consumers may see new linting errors or warnings. Some of these may be auto-fixable via `sku format`, but others may require manual intervention. Please see [the `eslint-config-seek` changelog][changelog] for more information.

  [changelog]: https://github.com/seek-oss/eslint-config-seek/blob/master/CHANGELOG.md

- Add `dom.iterable` to the tsconfig `lib` compiler option ([#983](https://github.com/seek-oss/sku/pull/983))

  This change provides type definitions for iterable APIs on some DOM APIs. For example, this enables using [`for...of` syntax] or the [`keys()`] method on `URLSearchParams`:

  ```ts
  const params = new URLSearchParams('a=1&b=2');

  for (const [key, value] of params) {
    // Prints:
    // a 1
    // b 2
    console.log(key, value);
  }

  for (const key of params.keys()) {
    // Prints:
    // a
    // b
    console.log(key);
  }
  ```

  [`for...of` syntax]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of
  [`keys()`]: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/keys

### Patch Changes

- Loosen `esbuild` dependency version to help prevent multiple versions of it ending up in `node_modules` ([#1018](https://github.com/seek-oss/sku/pull/1018))

- Update `@vocab/phrase` dependency to `^2.0.1` ([#1018](https://github.com/seek-oss/sku/pull/1018))

- Update `@swc/core` dependency to `^1.6.13` ([#1018](https://github.com/seek-oss/sku/pull/1018))

## 12.8.1

### Patch Changes

- Fixes a bug causing `sku test --watch` to not put `jest` in watch mode ([#1009](https://github.com/seek-oss/sku/pull/1009))

## 12.8.0

### Minor Changes

- Export a `Server` type for `sku`'s server entrypoint ([#981](https://github.com/seek-oss/sku/pull/981))

  **EXAMPLE USAGE**:

  ```tsx
  // server.tsx
  import { renderToString } from 'react-dom/server';
  import type { Server } from 'sku';
  import { App } from './App';

  export default (): Server => ({
    renderCallback: ({ SkuProvider, getHeadTags, getBodyTags }, _req, res) => {
      const app = renderToString(
        <SkuProvider>
          <App />
        </SkuProvider>,
      );

      res.send(/* html */ `
        <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <title>My Awesome Project</title>
              <meta name="viewport" content="width=device-width, initial-scale=1">
              ${getHeadTags()}
            </head>
            <body>
              <div id="app">${app}</div>
              ${getBodyTags()}
            </body>
         </html>`);
    },
  });
  ```

  > [!NOTE]
  > The `Server` type may conflict with existing attempts in projects to define a `Server` type.

## 12.7.0

### Minor Changes

- Update TypeScript from 5.3 to 5.5 ([#1003](https://github.com/seek-oss/sku/pull/1003))

  Both the 5.4 and 5.5 releases include breaking changes. See the [TypeScript 5.4 announcement] and [TypeScript 5.5 announcement] for more information.

  [typescript 5.4 announcement]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-4/
  [typeScript 5.5 announcement]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-5/

- Add support for `--watch` flag to `sku translations compile` ([#989](https://github.com/seek-oss/sku/pull/989))

  The `sku translations compile` command now accepts a `--watch` flag. When this flag is provided, `translations.json` files will be re-compiled whenever changes are detected.

  **EXAMPLE USAGE**:

  ```sh
  sku translations compile --watch
  ```

### Patch Changes

- Update all `@vocab/*` dependencies ([#989](https://github.com/seek-oss/sku/pull/989))

- Fixes a bug where the project name was not being reported correctly when sending telemetry ([#1001](https://github.com/seek-oss/sku/pull/1001))

- Enable `babel-loader` cache ([#990](https://github.com/seek-oss/sku/pull/990))

  Sku's webpack configuration now configures `babel-loader` to emit a cache to `node_modules/.cache/babel-loader`. The primary use case for this cache is speeding up production builds. It can also speed up local development in situations where the webpack cache is invalidated.

- Minify build output with [SWC] ([#992](https://github.com/seek-oss/sku/pull/992))

  Minification of production build output is now performed by [SWC]. Previously this was performed by [Terser]. This should result in a noticeable reduction in build times for larger projects, as well as a slight decrease in bundle size.

  [swc]: https://swc.rs/docs/configuration/minification
  [terser]: https://terser.org/

## 12.6.2

### Patch Changes

- Fix default compile package detection in PNPM repos ([#975](https://github.com/seek-oss/sku/pull/975))

## 12.6.1

### Patch Changes

- When cleaning the build output directory, only delete files within the directory, rather than the entire directory ([#969](https://github.com/seek-oss/sku/pull/969))

## 12.6.0

### Minor Changes

- Add support for [removing assertion functions][assertion removal docs] named `invariant` and assertions from the `tiny-invariant` library, a lightweight alternative to `assert` ([#966](https://github.com/seek-oss/sku/pull/966))

  **EXAMPLE USAGE**:

  ```tsx
  import React from 'react';
  import invariant from 'tiny-invariant';

  export const Rating = ({ rating }: { rating: number }) => {
    invariant(rating >= 0 && rating <= 5, 'Rating must be between 0 and 5');

    return <div>...</div>;
  };
  ```

  [assertion removal docs]: https://seek-oss.github.io/sku/#/./docs/extra-features?id=assertion-removal

## 12.5.1

### Patch Changes

- Remove `rimraf` dependency in favour of Node.js's `rm` ([#961](https://github.com/seek-oss/sku/pull/961))

- Unpin and bump `@pmmmwh/react-refresh-webpack-plugin` ([#959](https://github.com/seek-oss/sku/pull/959))

- Ensure all sku-generated gitignored files are present in `.prettierignore` and `.eslintignore` too ([#957](https://github.com/seek-oss/sku/pull/957))

  Consumers should notice a few new files being added to the sku-managed sections within `.prettierignore` and `.eslintignore` the next time a `sku` command is run:

  ```diff
  # managed by sku
  *.less.d.ts
  +.eslintcache
  +.eslintrc
  +.prettierrc
  .storybook/main.js
  coverage/
  dist-storybook/
  dist/
  report/
  # end managed by sku
  ```

  These changes should be committed to your repo.

- Disable peer dependency validation for PNPM ([#952](https://github.com/seek-oss/sku/pull/952))

  The method we currently use to validate peer dependencies and warn users about duplicate package is not compatible with how PNPM organizes dependencies in `node_modules`. This feature has been disabled for PNPM repos until further notice.

- Replace `memoizee` dependency with `nano-memoize` ([#953](https://github.com/seek-oss/sku/pull/953))

- Replace `fast-glob` with `fdir` and `picomatch` ([#952](https://github.com/seek-oss/sku/pull/952))

- Replace `validate-npm-package-name` dependency with a regexp ([#954](https://github.com/seek-oss/sku/pull/954))

- Improve performance of peer dependency validation ([#952](https://github.com/seek-oss/sku/pull/952))

  Peer dependency validation shoould now complete within a few seconds, rather than a few minutes.

## 12.5.0

### Minor Changes

- Update TypeScript to 5.3 ([#938](https://github.com/seek-oss/sku/pull/938))

  This release includes breaking changes. See the [TypeScript 5.3 announcement] for more information.

  [TypeScript 5.3 announcement]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-3/

### Patch Changes

- Remove `empty-dir` dependency ([#935](https://github.com/seek-oss/sku/pull/935))

- Replace `command-line-args` with `minimist` for parsing CLI arguments ([#940](https://github.com/seek-oss/sku/pull/940))

- Emit incremental TypeScript build info for faster subsequent type checking ([#938](https://github.com/seek-oss/sku/pull/938))

## 12.4.11

### Patch Changes

- Update `webpack-dev-server` to v5 ([#930](https://github.com/seek-oss/sku/pull/930))

- Stop passing `--quiet` flag to the Storybook CLI when running `sku storybook` ([#929](https://github.com/seek-oss/sku/pull/929))

  This flag was added to suppress verbose CLI output, but as of [Storybook CLI v7.1.0][release notes] this also hides the dev server info which includes the URL to access the Storybook UI.

  The flag has now been removed to provide a better default experience when using the Storybook CLI.
  Users can still pass `--quiet` to suppress verbose output if desired:

  ```sh
  pnpm run sku storybook --quiet
  ```

  [release notes]: https://github.com/storybookjs/storybook/releases/tag/v7.1.0-alpha.38

## 12.4.10

### Patch Changes

- Update dependencies ([#917](https://github.com/seek-oss/sku/pull/917))

## 12.4.9

### Patch Changes

- Report `braid-design-system` version via telemetry ([#913](https://github.com/seek-oss/sku/pull/913))

## 12.4.8

### Patch Changes

- Fix running lint-staged when `package.json` files are staged ([#918](https://github.com/seek-oss/sku/pull/918))

## 12.4.7

### Patch Changes

- Fixes a bug where `.cjs` and `.mjs` files were not being transpiled for browser targets ([#906](https://github.com/seek-oss/sku/pull/906))

## 12.4.6

### Patch Changes

- Fix package manager detection in non-monorepos ([#907](https://github.com/seek-oss/sku/pull/907))

## 12.4.5

### Patch Changes

- Bump some dependencies ([#904](https://github.com/seek-oss/sku/pull/904))

## 12.4.4

### Patch Changes

- Remove `node-emoji` dependency ([#902](https://github.com/seek-oss/sku/pull/902))

## 12.4.3

### Patch Changes

- Asynchronously import `node-emoji` to fix ESM require issue ([#900](https://github.com/seek-oss/sku/pull/900))

## 12.4.2

### Patch Changes

- Better support for setting `displayName` on React components when [`displayNamesProd`](https://seek-oss.github.io/sku/#/./docs/configuration?id=displaynamesprod) is true. ([#894](https://github.com/seek-oss/sku/pull/894))

## 12.4.1

### Patch Changes

- Update eslint-config-seek to version 12, which includes the major bump to ESLint 7 and typescript-eslint 6. ([#892](https://github.com/seek-oss/sku/pull/892))
  You can view the specific changes over in [eslint-config-seek].

  The majority of changes should automatically fix when running `sku format`.

  [eslint-config-seek]: https://github.com/seek-oss/eslint-config-seek/blob/master/CHANGELOG.md#1200

## 12.4.0

### Minor Changes

- Enable caching for ESLint and Prettier ([#881](https://github.com/seek-oss/sku/pull/881))

- Add `--packageManager` flag ([#884](https://github.com/seek-oss/sku/pull/884))

  Sku detects package managers in the following order: `yarn` -> `pnpm` -> `npm`.
  The `--packageManager` flag can be used to override the package manager used for the `sku init` script.
  This affects what package manager is used to install dependencies, as well as the scripts present in the initialized app template.

  ```sh
  $ pnpm dlx sku init --packageManager pnpm my-app
  ```

- Adds support for Storybook configuration via the `.storybook` directory ([#878](https://github.com/seek-oss/sku/pull/878))

  sku now supports the standard `.storybook` configuration directory, as documented in [Storybook's configuration documentation].
  Please read [sku's storybook documentation][sku storybook docs] for more info.

  [Storybook's configuration documentation]: https://storybook.js.org/docs/react/configure/overview
  [sku storybook docs]: https://seek-oss.github.io/sku/#/./docs/storybook

- Drop support for running `devServerMiddleware` alongside `sku storybook` ([#878](https://github.com/seek-oss/sku/pull/878))

  Now that sku supports Storybook configuration via the `.storybook` directory, this feature is unnecessary.
  Storybook middleware can be configured by creating a `middleware.js` file in the `.storybook` directory.
  See [the sku docs][sku storybook middleware] for more info.

  **NOTE**: While this is technically a breaking change, it does not affect app builds, therefore it has been downgraded to a `minor` release.

  [sku storybook middleware]: https://seek-oss.github.io/sku/#/./docs/storybook?id=devserver-middleware

- Update TypeScript to 5.2 ([#886](https://github.com/seek-oss/sku/pull/886))

  This release includes breaking changes. See the [TypeScript 5.2 announcement][ts52] for more information.

  [ts52]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-2/

### Patch Changes

- Fixes a bug where sku would fail to suggest existing `package.json` scripts before suggesting its own commands ([#876](https://github.com/seek-oss/sku/pull/876))

- Remove `lodash` dependency ([#883](https://github.com/seek-oss/sku/pull/883))

- Propagate `--config` argument to Storybook process ([#879](https://github.com/seek-oss/sku/pull/879))

  Fixes a bug where `sku storybook` and `sku build-storybook` would not honour a custom sku config specified via the `--config` flag

- Fixes a bug where `pnpm` was not detected correctly when detecting [compile packages](https://seek-oss.github.io/sku/#/./docs/extra-features?id=compile-packages) ([#876](https://github.com/seek-oss/sku/pull/876))

- Bump `@pmmmwh/react-refresh-webpack-plugin` and `webpack-dev-server` dependencies. Remove unused dependencies. ([#885](https://github.com/seek-oss/sku/pull/885))

- Adds support for `pnpm` when suggesting commands ([#876](https://github.com/seek-oss/sku/pull/876))

- Disable Storybook telemetry ([#878](https://github.com/seek-oss/sku/pull/878))

## 12.3.3

### Patch Changes

- Revert storybook config to CJS ([#873](https://github.com/seek-oss/sku/pull/873))

  Fixes a bug where newer storybook versions (>=7.1.0) could not load sku's storybook config

## 12.3.2

### Patch Changes

- Fixes a bug where `.cjs` and `.mjs` files where not being transformed by babel in jest tests ([#868](https://github.com/seek-oss/sku/pull/868))

## 12.3.1

### Patch Changes

- Remove external CSS imports when running Jest ([#865](https://github.com/seek-oss/sku/pull/865))

## 12.3.0

### Minor Changes

- Allow importing external CSS from `node_modules`. ([#861](https://github.com/seek-oss/sku/pull/861))

  CSS from third-party dependencies can be loaded using a side-effect import, e.g.

  ```tsx
  import { SomeComponent } from 'some-package';

  import 'some-package/dist/styles.css';

  export const MyComponent = () => {
    return <SomeComponent>{/* ... */}</SomeComponent>;
  };
  ```

## 12.2.0

### Minor Changes

- Export internal Jest configuration as a [preset](https://jestjs.io/docs/configuration#preset-string) under `sku/config/jest`. This allows consumers to debug tests in their IDE by specifying the preset in their `jest.config.js`: ([#850](https://github.com/seek-oss/sku/pull/850))

  ```js
  /** @type {import('jest').Config} */
  module.exports = {
    preset: 'sku/config/jest',
  };
  ```

- `srcPaths` no longer affects `tsconfig.json#include`. Instead, you can use the [`dangerouslySetTSConfig`][dangerous] option to have more control over which files are included in the type checking process. ([#848](https://github.com/seek-oss/sku/pull/848))

  Previously, sku managed the `include` field in `tsconfig.json`, but this was problematic for projects that wanted more fine grained control over what was included and/or excluded from compilation.

  > **Note**: If you were previously using [`srcPaths`][srcpaths] for this purpose, you should remove the paths which are not source files.

  [dangerous]: https://seek-oss.github.io/sku/#/./docs/configuration?id=dangerouslysettsconfig
  [srcpaths]: https://seek-oss.github.io/sku/#/./docs/configuration?id=srcpaths

- Update `tsconfig.json` options to match the latest version of the TypeScript compiler. ([#844](https://github.com/seek-oss/sku/pull/844))

### Patch Changes

- Upgrade to TypeScript 5.1 ([#844](https://github.com/seek-oss/sku/pull/844))

- Update dependency `eslint-config-seek`. ([#844](https://github.com/seek-oss/sku/pull/844))

  This reverts [the autofix for a Cypress rule][rule] and [improves the performance][eslint] of linting TypeScript files.

  [rule]: https://github.com/seek-oss/eslint-config-seek/releases/tag/v11.2.1
  [eslint]: https://github.com/seek-oss/eslint-config-seek/releases/tag/v11.3.0

- The presence of a `sku.config.js` file previously had an effect on what was included in the `tsconfig.json#include` array. With the removal of the default `include` array, this is no longer the case and you might see a TypeScript error like this: ([#848](https://github.com/seek-oss/sku/pull/848))

  ```
  error TS18003: No inputs were found in config file '/path/to/project/tsconfig.json'. Specified 'include' paths were '["**/*"]' and 'exclude' paths were '[]'.
  ```

  If your project contains only JavaScript files and you see the above error, you should rename `sku.config.js` to `sku.config.ts` and the error will go away.

## 12.1.2

### Patch Changes

- Don't use `.git` folder to find root, only glob PNPM virtual store if PNPM is detected as the package manager ([#845](https://github.com/seek-oss/sku/pull/845))

## 12.1.1

### Patch Changes

- Improve compile package detection in PNPM apps ([#840](https://github.com/seek-oss/sku/pull/840))

- Makes some more of the array types in the sku config type into readonly versions. ([#843](https://github.com/seek-oss/sku/pull/843))
  This allows for arrays that have been declared with `as const` to be passed in.

  Affected fields are `sites`, `sites[].routes`, `site[].languages`, `routes`, and `routes[].languages`.

## 12.1.0

### Minor Changes

- Remove `babel-plugin-dynamic-import-node` dependency ([#835](https://github.com/seek-oss/sku/pull/835))

  This plugin was used to transform dynamic imports into deferred requires within jest tests.
  However, dynamic imports are well supported in Node, so this plugin is no longer required.

### Patch Changes

- Surface unhandled ESLint errors ([#838](https://github.com/seek-oss/sku/pull/838))

- Update `less-loader` and `node-emoji` dependencies ([#835](https://github.com/seek-oss/sku/pull/835))

## 12.0.5

### Patch Changes

- Fix `sku init` on Windows ([#833](https://github.com/seek-oss/sku/pull/833))

## 12.0.4

### Patch Changes

- Bump `eslint-config-seek` to `11.2.0` ([#830](https://github.com/seek-oss/sku/pull/830))

## 12.0.3

### Patch Changes

- Fix ESLint warning and error reporting ([#826](https://github.com/seek-oss/sku/pull/826))

## 12.0.2

### Patch Changes

- Ensure `sku pre-commit` lints the same files as `sku lint` ([#821](https://github.com/seek-oss/sku/pull/821))

## 12.0.1

### Patch Changes

- Check that paths exist before looking for `*.less` files in them ([#817](https://github.com/seek-oss/sku/pull/817))

## 12.0.0

### Major Changes

- Drop support for styling with [treat]. Please [migrate] styles to [Vanilla Extract]. ([#809](https://github.com/seek-oss/sku/pull/809))

  [treat]: https://seek-oss.github.io/treat/
  [migrate]: https://github.com/seek-oss/braid-design-system/blob/e42c6f9168904f6b607c74157cafebf9b0147489/docs/treat%20to%20vanilla-extract%20migration.md
  [Vanilla Extract]: https://vanilla-extract.style/documentation/getting-started

- Remove workaround for `classnames` package issue ([#803](https://github.com/seek-oss/sku/pull/803))

  A workaround for [a bug in the `classnames`][bug] package has been removed now that the bug has been fixed.

  Please evaluate whether you need to use `classnames` library in your app.
  Prefer using [Braid's `Box` component, which supports the full `clsx` API][box], instead.
  If you need to construct class name strings for components other than `Box`, prefer [the `clsx` package][clsx] over the `classnames` package.

  [bug]: https://github.com/JedWatson/classnames/issues/240
  [box]: https://seek-oss.github.io/braid-design-system/components/Box/#dynamic-css-classes
  [clsx]: https://github.com/lukeed/clsx

- `sku init` no longer installs and configures husky for you ([#804](https://github.com/seek-oss/sku/pull/804))

  BREAKING CHANGE

  `sku init` no longer adds `husky` as a dependecy nor does it configure husky for you out of the box.
  For instructions on how to set up `husky` to use sku's pre-commit hook, see [the docs].

  [the docs]: https://seek-oss.github.io/sku/#/./docs/extra-features?id=pre-commit-hook

- Support Storybook v7 ([#810](https://github.com/seek-oss/sku/pull/810))

  sku now supports Storybook v7. Please read [the Storybook migration guide] for a high-level overview of what has changed. For a more detailed list of changes, take a look at [the full migration notes].
  **NOTE**: Since sku installs and configures Storybook for you, a lot of the changes will not be relevant to users.

  **BREAKING CHANGE**

  As of Storybook v7, stories that use the `storiesOf` API will not work by default. The `storiesOf` API is deprecated and will be removed in Storybook v8, so it is highly encouraged to migrate your stories to the [Component Story Format (CSF)][csf].

  Migration can be done automatically via the migration tools provided by Storybook:

  ```sh
  npx storybook@7 migrate storiesof-to-csf --glob="src/**/*.stories.tsx"
  ```

  After doing this migration, your stories may need some manual cleanup to function correctly, such as adding [a default metadata export][meta].

  When your stories are working, you can also optionally migrate to the newer [CSF 3]:

  ```sh
  npx storybook@7 migrate csf-2-to-3 --glob="src/**/*.stories.tsx"
  ```

  If you cannot migrate your stories to CSF, or you need to dynamically generate stories with `storiesOf` (see [this issue][storiesof issue] for more info on the future of the `storiesOf` API), you can set the `storybookStoryStore` flag to `false` in your sku config:

  ```ts
  import { type SkuConfig } from 'sku';

  export default {
    storybookStoryStore: false,
  } satisfies SkuConfig;
  ```

  [the storybook migration guide]: https://storybook.js.org/docs/react/migration-guide#page-top
  [the full migration notes]: https://github.com/storybookjs/storybook/blob/next/MIGRATION.md#from-version-65x-to-700
  [csf]: https://storybook.js.org/docs/react/api/csf
  [meta]: https://storybook.js.org/docs/react/api/csf#default-export
  [csf 3]: https://storybook.js.org/blog/storybook-csf3-is-here/
  [storiesof issue]: https://github.com/storybookjs/storybook/issues/9828#issuecomment-1370291568

- Drop support for [`seek-style-guide`] ([#803](https://github.com/seek-oss/sku/pull/803))

  BREAKING CHANGE

  `seek-style-guide` is no longer supported by sku. Flow support was already removed from sku in [v11], so
  any `seek-style-guide` components that use flow currently don't work with sku. However, there were remnants
  of `seek-style-guide` still present in sku's codebase. Specifically, import optimization and
  component mocking. These features have now been removed. Please migrate to [`braid-design-system`].

  [`seek-style-guide`]: https://github.com/seek-oss/seek-style-guide
  [v11]: https://github.com/seek-oss/sku/releases/tag/v11.0.0
  [`braid-design-system`]: https://seek-oss.github.io/braid-design-system/

- Require Node.js 18.12+ ([#805](https://github.com/seek-oss/sku/pull/805))

  **BREAKING CHANGE**

  Node 14 has already reached end of life as of April 2023, and Node.js 16 had its end of life date [brought forward to September 2023][node 16 eol], so in the interest of preventing another breaking change in 4 months time, we're pre-emptively dropping support for Node.js 16 in addition to Node.js 14.
  We've chosen to support Node.js versions from v18.12 onwards as this version was the first [Node.js 18 LTS release][node 18.12 release].

  Consider upgrading the Node.js version for your project across:
  - `.nvmrc`
  - `package.json#/engines/node`
  - `@types/node` package version
  - CI/CD configuration (`.buildkite/pipeline.yml`, `Dockerfile`, etc.)

  [node 16 eol]: https://nodejs.org/en/blog/announcements/nodejs16-eol
  [node 18.12 release]: https://nodejs.org/en/blog/release/v18.12.0

### Minor Changes

- Re-export all of `@storybook/react` ([#810](https://github.com/seek-oss/sku/pull/810))

  Previously, only specific APIs were re-exported under `sku/@storybook/react`. All APIs are now re-exported.

- Upgrade to TypeScript 5.0 ([#813](https://github.com/seek-oss/sku/pull/813))

  This major release includes breaking changes. See the [TypeScript 5.0 announcement][ts5] for more information.

  [ts5]: https://devblogs.microsoft.com/typescript/announcing-typescript-5-0/

## 11.13.0

### Minor Changes

- Upgrade ESLint to v8 ([#814](https://github.com/seek-oss/sku/pull/814))

## 11.12.1

### Patch Changes

- Allow Webpack to interpret all `.mjs` files as modules, not just those from `node_modules` ([#811](https://github.com/seek-oss/sku/pull/811))

  This fixes an error with compiled Vocab translation files because Webpack would not parse `require.resolveWeak` in `.mjs` files.

- Bump Prettier to ensure parity with TypeScript and ESLint rules ([#808](https://github.com/seek-oss/sku/pull/808))

- Add warning banner about `.less` files ([#802](https://github.com/seek-oss/sku/pull/802))

## 11.12.0

### Minor Changes

- Add support for Storybook's `preview.js` file and re-export the `DecoratorFn` type from `@storybook/react` ([#792](https://github.com/seek-oss/sku/pull/792))

  sku now supports global customization of story rendering via a `.storybook/preview.(js|ts|tsx)` file.

  **EXAMPLE USAGE:**

  ```tsx
  import 'braid-design-system/reset';
  import apac from 'braid-design-system/themes/apac';
  import { BraidProvider } from 'braid-design-system';

  import React from 'react';
  import type { DecoratorFn } from 'sku/@storybook/react';

  // This will wrap every story in a BraidProvider
  export const decorators: DecoratorFn = [
    (Story) => (
      <BraidProvider theme={apac}>
        <Story />
      </BraidProvider>
    ),
  ];
  ```

  See [the Storybook docs][storybook preview.js] for more info.

  [storybook preview.js]: https://storybook.js.org/docs/react/configure/overview#configure-story-rendering

## 11.11.2

### Patch Changes

- Don't run postinstall script if a project isn't using sku ([#794](https://github.com/seek-oss/sku/pull/794))

## 11.11.1

### Patch Changes

- Check only directories for Storybook stories ([#797](https://github.com/seek-oss/sku/pull/797))

## 11.11.0

### Minor Changes

- Start sku dev server middleware when running storybook ([#787](https://github.com/seek-oss/sku/pull/787))

  When running `sku storybook`, if you have configured `devServerMiddleware` in your sku config, that middleware will now be passed through to storybook and injected into its own middleware stack.

## 11.10.1

### Patch Changes

- Lint all extensions supported by the ESLint config ([#784](https://github.com/seek-oss/sku/pull/784))

## 11.10.0

### Minor Changes

- Update Vocab libraries ([#781](https://github.com/seek-oss/sku/pull/781))

  The `@vocab/types` package has been absorbed into the `@vocab/core` package and the generated translation file will import types from the `@vocab/core` package instead.

  `@vocab/webpack/loader` has been updated to work with more file types (`.js`, `.cjs`, `.mjs`)

- Update to eslint-config-seek v11.0.0. ([#779](https://github.com/seek-oss/sku/pull/779))

  This version of the ESLint config adds additional rules enforcing consistent type imports/exports, as explained in [this article](https://typescript-eslint.io/blog/consistent-type-imports-and-exports-why-and-how/).

  Any reported errors can be auto-fixed with `sku format`.

## 11.9.2

### Patch Changes

- Fix a bug that could occur when running `sku build` or `sku build-ssr` that caused the copying of assets from the `public` folder to the `target` folder to fail ([#776](https://github.com/seek-oss/sku/pull/776))

## 11.9.1

### Patch Changes

- Fix a bug where a function that didn't exist was being called ([#774](https://github.com/seek-oss/sku/pull/774))

## 11.9.0

### Minor Changes

- Re-export `Meta` and `StoryObj` types from `@storybook/react` ([#773](https://github.com/seek-oss/sku/pull/773))

  The `Meta` and `StoryObj` types are now re-exported under `sku/@storybook/react`.

  These types are useful for typing [CSF 3 stories] which are the new recommended way of writing stories.

  **EXAMPLE USAGE**:

  ```ts
  import type { Meta } from 'sku/@storybook/react';

  import { MyComponent } from './MyComponent';

  const meta: Meta<typeof MyComponent> = {
    title: 'Path/To/MyComponent',
    component: MyComponent,
  };
  export default meta;

  type Story = StoryObj<typeof MyComponent>;

  export const Basic: Story = {};

  export const WithProp: Story = {
    render: () => <MyComponent prop="value" />,
  };
  ```

  [CSF 3 stories]: https://storybook.js.org/docs/react/api/csf

### Patch Changes

- Remove dependency on `fs-extra` ([#770](https://github.com/seek-oss/sku/pull/770))

- Update dependencies ([#768](https://github.com/seek-oss/sku/pull/768))

## 11.8.2

### Patch Changes

- start-ssr: Enable `devServerMiddleware` to serve static assets ([#765](https://github.com/seek-oss/sku/pull/765))

  Apply `devServerMiddleware` before sku static asset middleware, to support consumers serving custom static assets.

## 11.8.1

### Patch Changes

- Re-add `@types/jest` as a dependency ([#757](https://github.com/seek-oss/sku/pull/757))

## 11.8.0

### Minor Changes

- Add `libraryFile` configuration option ([#755](https://github.com/seek-oss/sku/pull/755))

  This option allows the file name of the library to be specified in the sku configuration.
  If this option is not specified then the `libraryName` option will be used for this purpose instead (note that this is the previously existing behaviour).

  **EXAMPLE USAGE**:

  ```typescript
  // sku.config.ts
  import type { SkuConfig } from 'sku';

  const skuConfig: SkuConfig = {
    libraryEntry: 'src/library.js',
    renderEntry: 'src/render.js',
    libraryName: 'MyAwesomeLibrary',
    libraryFile: 'my-awesome-library',
  };

  export default skuConfig;
  ```

## 11.7.2

### Patch Changes

- Fix a bug that broke root resolution within `.css.ts` files during tests ([#741](https://github.com/seek-oss/sku/pull/741))

## 11.7.1

### Patch Changes

- Update dependencies ([#724](https://github.com/seek-oss/sku/pull/724))

## 11.7.0

### Minor Changes

- Add `package.json` configuration flags that enable you to skip sku configuration and peer dep validation ([#727](https://github.com/seek-oss/sku/pull/727))

  **NOTE**: These settings disable critical functionality of sku, so you likely
  don't want to use them unless you know what you're doing
  - `skuSkipConfigure`: Skip generation of config files. E.g. .prettierrc, tsconfig.json, etc.
  - `skuSkipValidatePeerDeps`: Skip checking for multiple copies of the same package. You likely want to try and fix the warnings found by this check rather than disabling it.

  **EXAMPLE USAGE**:

  ```jsonc
  // package.json
  {
    "skuSkipConfigure": true,
    "skuSkipValidatePeerDeps": true,
  }
  ```

## 11.6.2

### Patch Changes

- **deps**: `@pmmmwh/react-refresh-webpack-plugin@0.5.8` ([#716](https://github.com/seek-oss/sku/pull/716))

- Update to eslint-config-seek v10.1.1. Read the following release notes for all the changes: ([#718](https://github.com/seek-oss/sku/pull/718))
  - [v10.1.0] brings improved TypeScript support
  - [v10.1.1] re-enables the `no-undef` rule for JavaScript files

  [v10.1.0]: https://github.com/seek-oss/eslint-config-seek/releases/tag/v10.1.0
  [v10.1.1]: https://github.com/seek-oss/eslint-config-seek/releases/tag/v10.1.1

## 11.6.1

### Patch Changes

- Fix transpilation of typescript-specific class keywords ([#714](https://github.com/seek-oss/sku/pull/714))

## 11.6.0

### Minor Changes

- Update to eslint-config-seek v10 ([#709](https://github.com/seek-oss/sku/pull/709))

  This update involves a few major version jumps, so be sure to read the following release notes for all the breaking changes:
  - [v8.0.0](https://github.com/seek-oss/eslint-config-seek/releases/tag/v8.0.0)
  - [v9.0.0](https://github.com/seek-oss/eslint-config-seek/releases/tag/v9.0.0)
  - [v10.0.0](https://github.com/seek-oss/eslint-config-seek/releases/tag/v10.0.0)

  You should be able to automatically fix most lint warnings/errors by running `yarn sku format`.

- Upgrade from jest v27 to v29 ([#709](https://github.com/seek-oss/sku/pull/709))

  Please take a look at the following upgrade guides as there may be breaking changes that affect your tests:
  - [v27 to v28 upgrade guide](https://jestjs.io/docs/28.x/upgrading-to-jest28)
  - [v28 to v29 upgrade guide](https://jestjs.io/docs/upgrading-to-jest29)

  Likely the most significant change is the new default snapshot format:

  ```diff
  - Expected: \\"a\\"
  + Expected: "a"

  - Object {
  -   Array []
  - }
  + {
  +   []
  + }
  ```

  This may require you to update your snapshots.

- Drop support for Node v12 ([#709](https://github.com/seek-oss/sku/pull/709))

  Sku now only supports Node v14.15 and above.
  Although sku itself does not depend on any Node v14 APIs, Node v12 is [no longer officially supported](https://github.com/nodejs/Release#end-of-life-releases), and many of sku's dependencies no longer support it either.
  Please ensure you are using a supported version of Node both locally (e.g. via a `.nvmrc` file) and in CI (check your Docker images).

- Update typescript dependency ([#709](https://github.com/seek-oss/sku/pull/709))

  Sku now has a `typescript` dependency of `^4.5.0`.
  Previously the version was restricted due to a type issue with `braid-design-system` and `typescript@4.5.0`.
  Please take a look at the release notes for recent typescript versions as there may be breaking changes that need to be addressed.

### Patch Changes

- Close `sku start` dev server properly on `SIGINT` ([#706](https://github.com/seek-oss/sku/pull/706))

- Update deps ([#706](https://github.com/seek-oss/sku/pull/706))

## 11.5.0

### Minor Changes

- Add optional `delete-unused-keys` flag to the `translations push` command ([#702](https://github.com/seek-oss/sku/pull/702))

  If this flag is set, unused keys will be deleted from Phrase after translations are pushed.

  ```bash
  sku translations push --delete-unused-keys
  ```

### Patch Changes

- Display a better error message when no `sku translations` command is provided ([#702](https://github.com/seek-oss/sku/pull/702))

## 11.4.5

### Patch Changes

- Roll back typescript version to one that doesn't break vanilla types ([#698](https://github.com/seek-oss/sku/pull/698))

## 11.4.4

### Patch Changes

- Series of small fixes ([#696](https://github.com/seek-oss/sku/pull/696))
  - Update the SkuConfig type to accept `ReadonlyArray`s, to allow for passing in of `as const` arrays.
  - Allowed TypeScript versions newer than 4.5. There were issues in 4.5 that broke vanilla-extract and braid, that have been fixed in 4.6.
  - Updated the `lib` of tsconfig to `es2019`, to allow access to all that flatMappy goodness.

## 11.4.3

### Patch Changes

- Update deps ([#692](https://github.com/seek-oss/sku/pull/692))

## 11.4.2

### Patch Changes

- Allow `:` to be used in dynamic paths again. ([#687](https://github.com/seek-oss/sku/pull/687))

  Previously, dynamic paths were declared using the standard `:param` syntax, but this had been deprecated in favour of `$param`.

  This has now been updated to allow for both.
  This should allow `sku serve` to work for projects using colon syntax.

## 11.4.1

### Patch Changes

- init: Refresh the next steps page ([#688](https://github.com/seek-oss/sku/pull/688))

  Uplift the design (subjective) of the next steps page and add links to more useful content for fresh projects. Includes `Vocab` and slack channels for support and release announcements.

- React 18 support ([#688](https://github.com/seek-oss/sku/pull/688))

## 11.4.0

### Minor Changes

- The `languages` sku config value now accepts `readonly` types ([#685](https://github.com/seek-oss/sku/pull/685))

## 11.3.3

### Patch Changes

- Exclude playroom from vanilla-extract pipeline ([#682](https://github.com/seek-oss/sku/pull/682))

  TL;DR Only affects consumers using running Playroom along side sku — i.e. Braid.

  Due to the current pattern used for the virtual file paths of vanilla-extract's generated stylesheets, we are manually excluding Playroom’s vanilla-extract styles.

  In the future, we are planning to use more realistic virtual file paths, which should honour the default handling of include/exclude path matching and make this work around no longer necessary.

## 11.3.2

### Patch Changes

- Fix banner width in CI ([#680](https://github.com/seek-oss/sku/pull/680))

## 11.3.1

### Patch Changes

- test: Run Jest using the CI flag when in CI environment ([#678](https://github.com/seek-oss/sku/pull/678))

  Tests run in CI should fail if a new snapshot is written, this was not the case and needed to be opted into manually by passing the `--ci` [flag to Jest](https://jestjs.io/docs/cli#--ci).

## 11.3.0

### Minor Changes

- Any app that configures `languages` will automatically have the `en-PSEUDO` language generated for them. ([#675](https://github.com/seek-oss/sku/pull/675))
  `en-PSEUDO` is a generated language created by pseudo-localizing existing `en` translation messages in your app.
  An explanation of the pseudo-localization process, as well as possible use cases for this language, can be found in [the Vocab docs].

  `en-PSEUDO` can be consumed just like any other language in your app:

  ```jsx
  const App = () => <VocabProvider language="en-PSEUDO">...</VocabProvider>;
  ```

  **NB:** Statically-rendered apps will not be able to render an `en-PSEUDO` version of their app at build time.
  If this is a use case that you would find useful, please reach out in #sku-support.

  [the vocab docs]: https://github.com/seek-oss/vocab#pseudo-localization

## 11.2.8

### Patch Changes

- Force upgrade `@vocab/core` to `^1.0.4` to fix a language hierarchy bug that can result in incorrect translation messages being used for a language. ([#672](https://github.com/seek-oss/sku/pull/672))

## 11.2.7

### Patch Changes

- Support static rendering for routes using ':language' ([#670](https://github.com/seek-oss/sku/pull/670))

## 11.2.6

### Patch Changes

- Add "extends" to languages type definition ([#668](https://github.com/seek-oss/sku/pull/668))

## 11.2.5

### Patch Changes

- Fix missing import for resolve modules ([#666](https://github.com/seek-oss/sku/pull/666))

## 11.2.4

### Patch Changes

- Ensure compile packages within nested node_modules are transformed in jest ([#664](https://github.com/seek-oss/sku/pull/664))

- Include `@babel/runtime` in render builds to ensure it is importable ([#664](https://github.com/seek-oss/sku/pull/664))

## 11.2.3

### Patch Changes

- Prevents typescript from being upgraded to 4.5.x ([#662](https://github.com/seek-oss/sku/pull/662))

  Typescript 4.5 has caused a lot of issues with packages included with sku (braid, vanilla-extract) that are caused by a regression that's been introduced in the type checker.
  It seems to be fixed in 4.6.0-dev, but that won't be available until late February.

  To prevent things blowing up in the meantime, the version of typescript has been update to keep it below 4.5, at least until a patch is released in 4.5

## 11.2.2

### Patch Changes

- The autogenerated tsconfig.json no longer explicitly excludes `node_modules` ([#660](https://github.com/seek-oss/sku/pull/660))

## 11.2.1

### Patch Changes

- Fix loading of TS config files that use node builtins or external dependencies. ([#657](https://github.com/seek-oss/sku/pull/657))

## 11.2.0

### Minor Changes

- Config files can now be in TypeScript ([#655](https://github.com/seek-oss/sku/pull/655))

  Previously, projects were configured using a `sku.config.js` file, which exported a config object.
  As most projects at SEEK are now TypeScript based, having a JS config file makes it impossible to reuse any of your production code in the config (e.g. routes).

  This change makes it possible to use a TypeScript config file, by default `sku.config.ts`.
  The easiest way to migrate is to change the module exports to a default export:

  ```diff
  - // sku.config.js
  + // sku.config.ts
  - module.exports = {
  + export default {
    clientEntry: 'src/client.tsx',
    // ...
  }
  ```

  But sku also now exports a type for the config object, to make it easier to setup and understand the configuration options.

  ```diff
  + import type { SkuConfig } from 'sku';
  +
  - module.exports = {
  + const config: SkuConfig = {
    clientEntry: 'src/client.tsx',
    // ...
  }
  +
  + export default config;
  ```

  `sku init` will now create TypeScript config files by default.

### Patch Changes

- Ensure translations are available when running storybook ([#638](https://github.com/seek-oss/sku/pull/638))

## 11.1.0

### Minor Changes

- Include node_modules in node builds ([#651](https://github.com/seek-oss/sku/pull/651))

  Previously, sku would only compile code within your src folder, plus any compile packages, for builds targetting the node environment. While this results in faster builds, it can sometimes lead to incorrect versions of packages being resolved due to clashing version range requirements. All node_modules will now included in the compilation by default, ensuring the correct package version is always required.

  The old behaviour can be re-enabled via the new `externalizeNodeModules` config.

## 11.0.4

### Patch Changes

- Correct exclusion of `removeViewBox` svgo plugin ([#647](https://github.com/seek-oss/sku/pull/647))

## 11.0.3

### Patch Changes

- Run `@vanilla-extract/webpack-plugin` in node builds to ensure class name consistency ([#640](https://github.com/seek-oss/sku/pull/640))

- Update `@vanilla-extract/webpack-plugin` to v2.0.0 ([#640](https://github.com/seek-oss/sku/pull/640))

## 11.0.2

### Patch Changes

- Run babel transform-runtime in development ([#636](https://github.com/seek-oss/sku/pull/636))

  This fixes an issue where the `regeneratorRuntime` is required to be setup manually only for development.

## 11.0.1

### Patch Changes

- Re-introduce lint rules requiring React import when using JSX ([#631](https://github.com/seek-oss/sku/pull/631))

  As sku v11 moved to the new [JSX transform](https://reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html), we removed all lint rules ensuring `React` was imported when using JSX. Unfortunately this change only works if all compile packages (e.g. braid-design-system) switch to sku v11 at the same time, which would also constitute a breaking change. To avoid a lot of package update churn, we are re-introducing the need for `React` imports when JSX is present.

- Update svgo config to remove deprecated "extendDefaultPlugins" utility. ([#632](https://github.com/seek-oss/sku/pull/632))

  This requires svgo@2.4.0, so `Unknown builtin plugin "preset-default" specified` errors can be fixed by refreshing the lockfile.

## 11.0.0

### Major Changes

- Remove `sku chromatic` script ([#629](https://github.com/seek-oss/sku/pull/629))

  Due to changes in the way chromatic is setup, it now makes more sense for consumers to integrate with chromatic directly.

  MIGRATION GUIDE

  Follow the [chromatic install step](https://www.chromatic.com/docs/setup#install).

  Once installed, you can setup CI as follows

  ```bash
  yarn sku build-storybook
  yarn chromatic --storybook-build-dir dist-storybook
  ```

  Your `storybook-build-dir` is whatever you configured your `storybookTarget` as in `sku.config.js`. The default is `dist-storybook`.

  BREAKING CHANGE

  `sku chromatic` script is no longer available.

- Rename the `SkuWebpackPlugin` option `supportedBrowsers` to `browserslist` ([#629](https://github.com/seek-oss/sku/pull/629))

  The `SkuWebpackPlugin` now uses the [browserslist query](https://github.com/browserslist/browserslist) as a compile target for Node code as well.

  BREAKING CHANGE

  If you are consuming the `SkuWebpackPlugin` directly, update uses of `supportedBrowsers` to use `browserslist` instead. If compiling for Node, ensure you pass a valid Node [browserslist query](https://github.com/browserslist/browserslist) (e.g. `current node`).

- Remove `sku playroom` and `sku build-playroom` ([#629](https://github.com/seek-oss/sku/pull/629))

  BREAKING CHANGE

  All playroom scripts have been removed in favour of consumers installing [playroom](https://github.com/seek-oss/playroom) directly. If you'd like to continue using playroom then you can use the [SkuWebpackPlugin](https://seek-oss.github.io/sku/#/./docs/custom-builds).

  Example config:

  ```js
  // playroom.config.js
  const SkuWebpackPlugin = require('sku/webpack-plugin');
  const MiniCssExtractPlugin = require('mini-css-extract-plugin');

  module.exports = {
    components: './src/components',
    outputPath: './dist/playroom',

    webpackConfig: () => ({
      plugins: [
        new MiniCssExtractPlugin(),
        new SkuWebpackPlugin({
          include: paths.src,
          target: 'browser',
          browserslist: ['last 2 chrome versions'],
          mode: 'development',
          displayNamesProd: true,
          removeAssertionsInProduction: false,
          MiniCssExtractPlugin,
        }),
      ],
    }),
  };
  ```

- Remove support for `seek-asia-style-guide` ([#629](https://github.com/seek-oss/sku/pull/629))

  As `seek-asia-style-guide` is no longer used, first class support for it has been removed.

- Upgrade to webpack 5 ([#629](https://github.com/seek-oss/sku/pull/629))

  All start and build scripts, including storybook will now use webpack 5. Along with the webpack upgrade a lot of other related dependencies have been updated.

  MIGRATION GUIDE

  While there is no breaking change from a sku perspective, there are many underlying changes that may require attention.

  Things to validate before merging:
  - If you use `dangerouslySetWebpackConfig`, check it's working against webpack 5
  - Static assets are working correctly (e.g. images, fonts, etc)
  - Both start and build scripts are outputting a working application

  If you are seeing errors mentioning polyfills after upgrading it's likely your app is relying on [automatic NodeJS polyfills](https://webpack.js.org/blog/2020-10-10-webpack-5-release/#automatic-nodejs-polyfills-removed) which were removed in Webpack 5. Reach out in `#sku-support` if you're seeing this to discuss options.

  [Webpack 5 migration guide](https://webpack.js.org/migrate/5)

  [Webpack 5 release notes](https://webpack.js.org/blog/2020-10-10-webpack-5-release/)

- Add persistentCache option and enable by default ([#629](https://github.com/seek-oss/sku/pull/629))

  The new `persistentCache` option will turn on webpack's filesystem caching between runs of `sku start` and `sku start-ssr`. This should result in much faster dev server start times when the cache is vaild.

  BREAKING CHANGE

  Unfortunately treat files are not compatible with the `persistentCache` option, so it will need to be disabled in your project until you have migrated them to Braid components or `.css.ts` files.

  ```js
  // sku.config.js
  module.exports = {
    persistentCache: false,
  };
  ```

  > This limitation only applies to files inside the current project, any treat files within node_modules can be safely ignored.

- Update the minimum supported Node version to 12.13.0 ([#629](https://github.com/seek-oss/sku/pull/629))

  BREAKING CHANGE

  Node 10 is no longer supported

- Remove `test-ssr` command ([#629](https://github.com/seek-oss/sku/pull/629))

  BREAKING CHANGE

  The `sku test-ssr` command is no longer available. Please use `sku test` instead.

- Switch to the `automatic` JSX React runtime ([#629](https://github.com/seek-oss/sku/pull/629))

  > This feature was patched in v11.0.1, ensure you are using at least v11.0.1.

  This changes how JSX is transformed into valid JavaScript and comes with some performance benefits. [Read more about the change here](https://reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html).

  **MIGRATION GUIDE**

  Ensure your app is running React 17. React 16.14 is also supported if required.

  **BREAKING CHANGE**

  The minimum supported version of React is now `v16.14.0`.

- Upgrade to Jest 27 ([#629](https://github.com/seek-oss/sku/pull/629))

  Jest 27 introduces a bunch of new default settings, primarily switching the default test environment from `jsdom` to `node`. However, sku will remain using `jsdom` by default as we feel it makes more sense as a default for UI development. You can read through the [Jest 27 release post](https://jestjs.io/blog/2021/05/25/jest-27) to see the other breaking changes that have occured.

- Remove support for flow ([#629](https://github.com/seek-oss/sku/pull/629))

  Files using [flow types](https://flow.org/) are no longer supported. Any remaining flow types should be migrated to TypeScript.

- Remove `@storybook/addon-knobs` in favor of allowing custom addons. ([#629](https://github.com/seek-oss/sku/pull/629))

  MIGRATION GUIDE

  If you still require the use of `@storybook/addon-knobs` you'll first need to install it.

  **Note**: `@storybook/addon-knobs` has been deprecated in favor of `@storybook/addon-controls`.

  ```bash
  yarn add --dev @storybook/addon-knobs
  ```

  Once installed, inside your `sku.config.js` file, pass `@storybook/addon-knobs` to the `storybookAddons` option.

  ```js
  // sku.config.js
  module.exports = {
    storybookAddons: ['@storybook/addon-knobs'],
  };
  ```

- Add `webpackStats.json` to `build-ssr` output ([#629](https://github.com/seek-oss/sku/pull/629))

  Running `sku build-ssr` will now output a `webpackStats.json` alongside the `server.js` file which is required to be deployed to the same directory as `server.js`.

  BREAKING CHANGE

  SSR applications must now deploy the `webpackStats.json` alongside the `server.js` file.

### Minor Changes

- Add `storybookAddons` config option ([#629](https://github.com/seek-oss/sku/pull/629))

  Custom storybook addons can now be used via the `storybookAddons` config option. For example, if you want to use `@storybook/addon-essentials`, first install the addon.

  ```bash
  yarn add --dev @storybook/addon-essentials
  ```

  Then add it to your `sku.config.js`.

  ```js
  // sku.config.js
  module.exports = {
    storybookAddons: ['@storybook/addon-essentials'],
  };
  ```

- Add `--stats` argument ([#629](https://github.com/seek-oss/sku/pull/629))

  You can now override the default webpack stats preset via the `--stats` option. This is useful for debugging warnings and build issues. You can pass any valid [webpack stats preset](https://webpack.js.org/configuration/stats/#stats-presets).

  ```bash
  sku start --stats errors-warnings
  ```

  The default values are as follows:

  **start/start-ssr**: `summary`

  **build/build-ssr**: `errors-only`

- Move to faster source maps setting in development ([#629](https://github.com/seek-oss/sku/pull/629))

  Previously sku used `inline-source-map` in development which is very slow, particularly for rebuilds. Development source maps now use `eval-cheap-module-source-map`.

- Upgrade to storybook 6 ([#629](https://github.com/seek-oss/sku/pull/629))

## 10.14.2

### Patch Changes

- Fix incorrect "Invalid script passed to 'registerScript'" errors ([#614](https://github.com/seek-oss/sku/pull/614))

## 10.14.1

### Patch Changes

- Fix static rendering of vanilla-extract classes in production ([#610](https://github.com/seek-oss/sku/pull/610))

## 10.14.0

### Minor Changes

- Upgrade to Prettier 2.3 ([#606](https://github.com/seek-oss/sku/pull/606))

  This will require consumers to run `yarn format` to adopt the new Prettier rules. To reduce the mismatch of prettier versions in the future we are unpinning sku's required version, allowing consumers to relock and accept minor and patch updates.

## 10.13.4

### Patch Changes

- Fix Date `instanceof` checks inside render ([#604](https://github.com/seek-oss/sku/pull/604))

## 10.13.3

### Patch Changes

- Group `.css.ts` files with styles when ordering imports ([#600](https://github.com/seek-oss/sku/pull/600))

- Work around a [classnames bug](https://github.com/JedWatson/classnames/issues/240) where dynamic class objects are converted to `[Object object]` during static render ([#602](https://github.com/seek-oss/sku/pull/602))

- Update minimum playroom version ([#600](https://github.com/seek-oss/sku/pull/600))

## 10.13.2

### Patch Changes

- Correctly handle image imports in .css.ts files ([#598](https://github.com/seek-oss/sku/pull/598))

## 10.13.1

### Patch Changes

- Update vanilla-extract to v1 ([#593](https://github.com/seek-oss/sku/pull/593))

- Remove deprecated Braid components from `sku init` template ([#595](https://github.com/seek-oss/sku/pull/595))

## 10.13.0

### Minor Changes

- Add `skipPackageCompatibilityCompilation` option ([#591](https://github.com/seek-oss/sku/pull/591))

  When running `sku build`, sku will compile all your external packages (`node_modules`) through `@babel/preset-env`. This is to ensure external packages satisfy the browser support policy. However, this can cause very slow builds when large packages are processed. The `skipPackageCompatibilityCompilation` option allows you to pass a list of trusted packages to skip this behaviour.

  > Note: `react` & `react-dom` are skipped by default.

  Example:

  ```js
  const config = {
    skipPackageCompatibilityCompilation: [
      '@bloat/very-large-package',
      'lodash',
    ],
  };
  ```

## 10.12.2

### Patch Changes

- Remove cssnano `calc` optimization ([#589](https://github.com/seek-oss/sku/pull/589))

## 10.12.1

### Patch Changes

- Exclude vanilla-extract CSS files from Storybook's webpack config ([#587](https://github.com/seek-oss/sku/pull/587))

## 10.12.0

### Minor Changes

- Add support for @vanilla-extract ([#583](https://github.com/seek-oss/sku/pull/583))

  Note: This is not yet intended for use in production.

## 10.11.0

### Minor Changes

- Add the ability to limit languages to render by route ([#581](https://github.com/seek-oss/sku/pull/581))

## 10.10.1

### Patch Changes

- Fix errors initializing repo after kopy dependency upgrade ([#578](https://github.com/seek-oss/sku/pull/578))

## 10.10.0

### Minor Changes

- Stable support for multi-language functionality ([#576](https://github.com/seek-oss/sku/pull/576))

  With Vocab now released v1.0.0 we now offer stable support for using the new multi-language functionality.

  See [multi-language support guide](https://seek-oss.github.io/sku/#/./docs/multi-language) for how to get started.

### Patch Changes

- Fix unable to find language in URLs that contain query parameters ([#573](https://github.com/seek-oss/sku/pull/573))

## 10.9.5

### Patch Changes

- Upgrade to v0.0.9 Vocab supporting direct usage ([#571](https://github.com/seek-oss/sku/pull/571))

- Replace all instances of \$language in a route not just the first ([#572](https://github.com/seek-oss/sku/pull/572))

- Replace \$language in route when using dev server ([#572](https://github.com/seek-oss/sku/pull/572))

  When implementing `renderApp` for statically rendered applications previously `route` could contain `$language` inside the URL.

  Now `route` will have any `$language` value replaced with the current language being rendered.

  ```ts
  const skuRender: Render<RenderContext> = {
    renderApp: ({ SkuProvider, route, language }) => {
      // e.g. language === "en"

      // previous behaviour
      // route === "/$language/home"

      // new behaviour
      // route === "/en/home"
    },
    ...
  }
  ```

- Upgrade multiple dependencies ([#565](https://github.com/seek-oss/sku/pull/565))

## 10.9.4

### Patch Changes

- Upgrade Vocab depenedency ([#566](https://github.com/seek-oss/sku/pull/566))

## 10.9.3

### Patch Changes

- Fix `sku serve` for multi-language apps ([#562](https://github.com/seek-oss/sku/pull/562))

## 10.9.2

### Patch Changes

- Compile vocab files before lint and test commands ([#560](https://github.com/seek-oss/sku/pull/560))

## 10.9.1

### Patch Changes

- Add multi-language support for server rendered applications ([#556](https://github.com/seek-oss/sku/pull/556))

- Upgrade Vocab to v0.0.8 with new .vocab folder ([#558](https://github.com/seek-oss/sku/pull/558))
  - `useTranslation` renamed to `useTranslations`
  - Support for server-rendered apps with new `addLanguageChunk` render parameter
  - Support for custom format locales in `<VocabProvider>`
  - Improved validation for `translation.json`

- Add generated Vocab files to ignore patterns ([#559](https://github.com/seek-oss/sku/pull/559))

## 10.9.0

### Minor Changes

- Experimental support for multi-language builds using [Vocab](https://github.com/seek-oss/vocab) ([#554](https://github.com/seek-oss/sku/pull/554))

  Not available for SSR applications at this stage.

## 10.8.3

### Patch Changes

- Only generate `.ssl` directory when `httpsDevServer` is enabled ([#552](https://github.com/seek-oss/sku/pull/552))

## 10.8.2

### Patch Changes

- Fix \_addChunk ([#549](https://github.com/seek-oss/sku/pull/549))

## 10.8.1

### Patch Changes

- Expose \_addChunks function in renderApp ([#547](https://github.com/seek-oss/sku/pull/547))

## 10.8.0

### Minor Changes

- Add rootResolution config option and disable for compile packages ([#543](https://github.com/seek-oss/sku/pull/543))

  By default, sku allows you to import modules from the root folder of your repo. e.g. `import something from 'src/modules/something'`. Unfortunately, these kinds of imports only work for apps. In packages, the imports will work locally, but fail when consumed from `node_modules`.

  Adding `"skuCompilePackage": true` to your `package.json` will now disable this behaviour by default. You can also toggle the behaviour by setting `rootResolution` in your sku config.

## 10.7.1

### Patch Changes

- Automatically detect compile packages with @seek scope ([#541](https://github.com/seek-oss/sku/pull/541))

## 10.7.0

### Minor Changes

- **Playroom:** Update to v0.22.0, add `playroomScope` option ([#539](https://github.com/seek-oss/sku/pull/539))

  You can now use Playroom's new custom scope feature by providing a `playroomScope` file.

  **EXAMPLE USAGE**

  sku.config.js:

  ```js
  module.exports = {
    playroomScope: './playroom/useScope.ts',
  };
  ```

  useScope.ts:

  ```js
  import { useToast } from 'braid-design-system';

  export default function useScope() {
    return {
      showToast: useToast(),
    };
  }
  ```

## 10.6.0

### Minor Changes

- Support site specific routes ([#537](https://github.com/seek-oss/sku/pull/537))

  Configured sites can now contain routes which are specific that site. This is useful for cross-brand applications that have different URLs.

  ```js
  // sku.config.js
  module.exports = {
    sites: [
      {
        name: 'alpha',
        host: 'dev.alpha.com.au',
        routes: [
          { route: '/', name: 'home' },
          { route: '/details', name: 'details' },
        ],
      },
      {
        name: 'beta',
        host: 'dev.beta.com.au',
        routes: [
          { route: '/home', name: 'home' },
          { route: '/my-details', name: 'details' },
        ],
      },
    ],
  };
  ```

## 10.5.4

### Patch Changes

- Update to TypeScript 4 and ESLint 7 ([#535](https://github.com/seek-oss/sku/pull/535))

## 10.5.3

### Patch Changes

- Allow force exiting build script ([#533](https://github.com/seek-oss/sku/pull/533))

## 10.5.2

### Patch Changes

- Add tracking for CSS file types ([#531](https://github.com/seek-oss/sku/pull/531))

## 10.5.1

### Patch Changes

- Add async render types ([#529](https://github.com/seek-oss/sku/pull/529))

## 10.5.0

### Minor Changes

- Add client side hot module reloading ([#527](https://github.com/seek-oss/sku/pull/527))

  Hot module reloading (HMR) is updating JS and CSS assets without requiring a full page refresh. This allows you to retain app state between code changes. This change introduces hot reloading to React components, treat files and CSS modules.

  **React fast-refresh**

  For fast-refresh to work there are a few gotchas to watch out. For components to succesfully hot reload, they must:
  - Have a display name. Avoid using `export default` with anonymous functions.
  - The file must only export React components (excluding types as they are not runtime exports)

  We're considering adding lint rules for these scenarios in future.

  **NOTE:** React >16.9 is required for fast-refresh to work

  In some cases a change cannot be hot reloaded, in these situations sku should fallback to performing a full page refresh. You should **never** need to manually refresh your browser.

  If your app is not hot reloading when you would expect it to or you are being forced to manually refresh the page, please contact #sku-support.

  You can disable HMR by setting `SKU_HOT=false`.

## 10.4.1

### Patch Changes

- Fix empty style tags in rendered HTML when `cspEnabled` is set to `true` ([#525](https://github.com/seek-oss/sku/pull/525))

## 10.4.0

### Minor Changes

- Add ability to turn on HTTPS on the local development server with `httpsDevServer` and define express middleware with a `dev-middleware.js` file in the root of the SKU project. ([#523](https://github.com/seek-oss/sku/pull/523))

## 10.3.6

### Patch Changes

- Playroom: Add passthrough support for `paramType` via `playoomParamType` config option. ([#517](https://github.com/seek-oss/sku/pull/517))

## 10.3.5

### Patch Changes

- Validate that there is only a single copy of react-treat ([#514](https://github.com/seek-oss/sku/pull/514))

## 10.3.4

### Patch Changes

- Add contenthash to storybook/playroom assets in production mode ([#512](https://github.com/seek-oss/sku/pull/512))

## 10.3.3

### Patch Changes

- Automatically identify Buildkite agents as CI ([#510](https://github.com/seek-oss/sku/pull/510))

## 10.3.2

### Patch Changes

- Fix ReferenceError in compilePackages validation ([#508](https://github.com/seek-oss/sku/pull/508))

## 10.3.1

### Patch Changes

- Only target internal images/svgs with loaders ([#505](https://github.com/seek-oss/sku/pull/505))

## 10.3.0

### Minor Changes

- Remove usage of [`assert`](https://nodejs.org/api/assert.html) in production ([#503](https://github.com/seek-oss/sku/pull/503))

  If you use [Node's `assert` library](https://nodejs.org/api/assert.html) or its [browser port](https://www.npmjs.com/package/assert), your assertions will now be automatically removed in production via [`babel-plugin-unassert`](https://github.com/unassert-js/babel-plugin-unassert). This allows you to perform more expensive checks during development without worrying about the perfomance impacts on users.

  For example, let's assume you wrote the following code:

  ```js
  import React from 'react';
  import assert from 'assert';

  export const Rating = ({ rating }) => {
    assert(rating >= 0 && rating <= 5, 'Rating must be between 0 and 5');

    return <div>...</div>;
  };
  ```

  In production, the code above would be logically equivalent to this:

  ```js
  import React from 'react';

  export const Rating = ({ rating }) => <div>...</div>;
  ```

- Add Content Security Policy generation for the `script-src` directive ([#502](https://github.com/seek-oss/sku/pull/502))

  See the [Content Security Policy](https://seek-oss.github.io/sku/#/./docs/csp) section of the sku docs for setup instructions.

## 10.2.0

### Minor Changes

- Add environment arg support to `sku start` ([#498](https://github.com/seek-oss/sku/pull/498))

  `sku start` defaults to using the first environment in your `environments` array. You can now specify any environment via the `--environment` argument, mimicking the `sku serve` behaviour.

  ```bash
  $ sku start --environment production
  ```

## 10.1.2

### Patch Changes

- Add support for `@seek/sku-telemetry`. ([#495](https://github.com/seek-oss/sku/pull/495))

  To help improve sku, you should add this as a dev dependency:

  ```bash
  $ yarn add --dev @seek/sku-telemetry
  ```

  or

  ```bash
  $ npm install --save-dev @seek/sku-telemetry
  ```

## 10.1.1

### Patch Changes

- Add missing dependency for `sku serve` ([#490](https://github.com/seek-oss/sku/pull/490))

## 10.1.0

### Minor Changes

- Add sku serve command ([#487](https://github.com/seek-oss/sku/pull/487))

  The `sku serve` command adds the abilty to view the output of `sku build` without deploying to an environment. This is helpful for:
  - Debugging production build only issues
  - Running integration tests
  - Viewing the app on legacy browsers (that require `sku build` only features)
  - Performance testing

  [Site/host routing](https://seek-oss.github.io/sku/#/./docs/multi-site?id=switching-site-by-host) works the same as `sku start`. However, you can set your preferred site via the `--site` argument. e.g. `sku serve --site seekAnz`. By default the first site is used.

  You can specify which [environment](https://seek-oss.github.io/sku/#/./docs/configuration?id=environments) you want to serve via the `--environment` argument. e.g. `sku serve --environment production`. By default the first environment is used.

  **Note**: `sku serve` does not work for apps that use a different domain for their [publicPath](https://seek-oss.github.io/sku/#/./docs/configuration?id=publicpath).

### Patch Changes

- Introduce new dynamic route syntax ([#487](https://github.com/seek-oss/sku/pull/487))

  Dynamic routes should now be indicated by a `# sku character rather than`:`.

  Usage of `:` for dynamic routes is now deprecated and will not work with the new `sku serve` command. However, `sku start` and `sku build` will continue to work.

  **MIGRATION GUIDE**

  Update your routes in `sku.config.js` to use the new `# sku syntax.

  ```diff
  {
  - routes: ['/job/:id'],
  + routes: ['/job/$id'],
  }
  ```

  **Warning**: This will cause the affected routes to output a different folder structure. Make sure to update your web server route rules for the affected routes before releasing this change.

  Please reach out to #sku-support if you have any questions.

## 10.0.2

### Patch Changes

- Fix template formatting ([#484](https://github.com/seek-oss/sku/pull/484))

  This updates the template files to be in line with new linting rules

- Fix memory leak in sku start ([#486](https://github.com/seek-oss/sku/pull/486))

## 10.0.1

### Patch Changes

- Run eslint fix on init template ([#482](https://github.com/seek-oss/sku/pull/482))

  This ensures correct import ordering in the template.

## 10.0.0

### Major Changes

- Remove deprecated react-treat re-exports from `sku/treat` ([#471](https://github.com/seek-oss/sku/pull/471))

  **BREAKING CHANGES**

  `react-treat` APIs (`useStyles`, `TreatProvider` & `useClassName`) can no longer be imported from `sku/treat`

  **MIGRATION GUIDE**

  Update all imports of `useStyles`, `TreatProvider` & `useClassName` to `sku/react-treat`.

  e.g.

  ```diff
  -import { useStyles } from 'sku/treat';
  +import { useStyles } from 'sku/react-treat';
  ```

- Remove SSR react-hot-loader support ([#472](https://github.com/seek-oss/sku/pull/472))

  **BREAKING CHANGE**

  Previously, sku featured partial setup for `react-hot-loader` v3 in SSR apps. It was not complete and still required tricky wiring code from the consumer app. The `react-hot-loader` dependency and `react-hot-loader/patch` client entry has now been removed from sku.

  If you want to continue using `react-hot-loader` with sku, you'll need to use `dangerouslySetWebpackConfig` to set the required `react-hot-loader` config. This approach is not recommended and will be very difficult to maintain.

  **Note**: We plan on looking into proper hot reload support (for static and SSR app) once the [react fast-refresh](https://github.com/facebook/react/issues/16604) project has a stable implementation for webpack.

- Update minimum required node version to >=10.13.0 ([#463](https://github.com/seek-oss/sku/pull/463))

  **BREAKING CHANGE**

  Node versions < 10.13.0 no longer supported.

- Remove support for `.css.js` files ([#470](https://github.com/seek-oss/sku/pull/470))

  **BREAKING CHANGE**

  `.css.js` ([css-in-js-loader](https://github.com/naistran/css-in-js-loader)) files are no longer supported.

  **MIGRATION GUIDE**

  Any existing `.css.js` files will need to be removed. Ideally, replace these styles with Braid components. If that's not possible you can re-create the styles using [css-modules](https://seek-oss.github.io/sku/#/./docs/styling?id=locally-scoped-css) or [treat files](https://seek-oss.github.io/sku/#/./docs/styling?id=treat).

  **Note**: It is our understanding that there is very limited use of this feature. If you have many `.css.js` files in your project please contact #sku-support for help.

### Minor Changes

- Update Prettier to v2 ([#463](https://github.com/seek-oss/sku/pull/463))

  **MIGRATION GUIDE**

  Prettier update will require running `sku format`.

  The `arrowParens` option is now set to `always`.

  See [Prettier 2.0.0](https://prettier.io/blog/2020/03/21/2.0.0.html) for more info on the changes.

- Add import order linting ([#477](https://github.com/seek-oss/sku/pull/477))

  You can now optionally enable linting of import order by adding `orderImports: true` to your sku config. This rule supports auto-fix.

  **WARNING**

  Changing import order can affect the behaviour of your application. After enabling `orderImports`, please ensure your app still works and looks as expected.

  Also, any existing comments (e.g. `@ts-ignore`) above imports will **not** be moved as part of the autofix. If your app has a lot of `@ts-ignore` comments then please be very wary when applying this rule.

- Update to [Jest 25](https://jestjs.io/blog/2020/01/21/jest-25) ([#468](https://github.com/seek-oss/sku/pull/468))

### Patch Changes

- Update dependencies ([#440](https://github.com/seek-oss/sku/pull/440))

  See PR for more info.

- Update all babel deps to 7.9+ ([#471](https://github.com/seek-oss/sku/pull/471))

- Update min typescript version to 3.8.3 ([#471](https://github.com/seek-oss/sku/pull/471))

- Update eslint-config-seek to v6 ([#440](https://github.com/seek-oss/sku/pull/440))

  **MIGRATION GUIDE**

  Run `sku lint` to check if any new rules are breaking. Running `sku format` first will fix any auto-fixable rules. See the [eslint-config-seek release notes](https://github.com/seek-oss/eslint-config-seek/releases) for more info on changes.

- Improve error messages for incorrect client entries ([#467](https://github.com/seek-oss/sku/pull/467))

- Update `html-render-webpack-plugin` to v2 ([#474](https://github.com/seek-oss/sku/pull/474))
