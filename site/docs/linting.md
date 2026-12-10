# Linting and Formatting

(via [ESLint](http://eslint.org/) and [Prettier](https://github.com/prettier/prettier))

`sku lint` runs the ESLint rules over the code in your `src` directory.
The ESLint rules for sku projects are in [eslint-config-seek](https://github.com/seek-oss/eslint-config-seek). sku supports JavaScript and TypeScript files.

Add paths to the [`eslintIgnore`] sku config option to exclude files from linting.
By default, `sku` ignores these files and directories:

```js
[
  '**/*.vocab/index.ts', // If `languages` is configured in your sku config
  '**/.eslintcache',
  '**/eslint.config.mjs',
  '**/.prettierrc',
  '**/coverage/',
  '**/dist/', // Or your custom configured `target`
  '**/report/',
  '**/tsconfig.json',
  '**/pnpm-lock.yaml',
];
```

`sku format` formats all JavaScript and TypeScript files in your project with [Prettier](https://github.com/prettier/prettier).
It also fixes [ESLint](http://eslint.org/) errors where possible.
Formatting changes are not breaking.
Run `sku format` after you upgrade `sku`.

Add paths to the `.prettierignore` file to exclude files from formatting.

## Path alias imports

When you configure the [`pathAliases`] sku option, sku mirrors the aliases to your `package.json#imports` field so Node resolves them natively.

`sku lint` fails when `package.json#imports` is out of sync with `pathAliases`, reporting the drift without modifying the file.
`sku format` fixes the drift by rewriting `package.json#imports` to match `pathAliases`, removing the field when no aliases are configured.

Commands that resolve `#` imports at runtime will fail when out of sync with `pathAliases` and direct you to run `sku format`.

## `pnpm-workspace.yaml` synchronization

In pnpm projects, sku keeps the recommended settings in `pnpm-workspace.yaml` up to date.
`sku lint` checks the file and `sku format` fixes it.

Sku marks the entries it manages with a `[sku_managed]` comment.
The marker can sit next to an explanatory comment, for example `minimumReleaseAge: 4320 # 3 days [sku_managed]`.

`sku lint` and `sku format` do not create `pnpm-workspace.yaml`.
If your project has no file, sku does nothing.
`@sku-lib/create` creates the file for new projects.
[`sku configure workspace`](#syncing-the-workspace-root) creates it at the workspace root.

- **`sku lint`** checks the file and does not write to it.
  The check fails if any of these conditions is true:
  - A managed setting is missing.
  - A marked value differs from the sku default.
  - A marked value has a comment that `sku format` would replace.
  - A marked entry is no longer in the sku defaults.
  - An unmarked value matches a sku default and is not yet marked.
  - `pnpm-plugin-sku` is in `configDependencies`.

  Unmarked values that differ from the sku defaults do not fail the check.
  Sku shows them as information.

- **`sku format`** fixes the file.
  It adds missing managed settings and updates marked values that differ from the defaults.
  It marks unmarked values that match a default.
  It removes marked entries that sku no longer manages.
  It removes `pnpm-plugin-sku` from `configDependencies`.

### User-managed settings and opt-outs

To manage a setting yourself, remove its `[sku_managed]` comment.
Sku does not change or remove unmarked entries.
This also keeps an entry that sku no longer manages.

To make a user-managed setting follow the sku default again, do one of these actions:

- Change the value to match the sku default.
  The next `sku format` marks it.
- Remove the setting and run `sku format`.
  Sku adds it again as a managed setting.

To stop sku from managing the file, set [`managedWorkspace: false`](./configuration.md#managedworkspace) in your sku config.
Then `sku lint` does not check the file and `sku format` does not change it.
This option does not affect `sku configure workspace`.

### Syncing the workspace root

`sku lint` and `sku format` only use the `pnpm-workspace.yaml` in the directory where you run them.
In a monorepo, this file is often in a parent directory.
Run `sku configure workspace` to sync the file at the workspace root.
The command works the same from the workspace root and from any package directory.

```sh
sku configure workspace
```

If the workspace root has no `pnpm-workspace.yaml`, the command creates it with the sku recommended settings.

To avoid adding sku to the root `package.json`, run the command with `pnpm dlx`:

```sh
pnpm dlx sku configure workspace
```

#### `sku configure workspace --check`

This option checks the `pnpm-workspace.yaml` at the workspace root and does not write to it.
The check fails if the file is missing or if any setting differs from the sku recommendations.
When the check fails, run `sku configure workspace` to fix the file.

```sh
sku configure workspace --check
```

## Dependency issues

`sku lint` warns when `react`, `react-dom`, `braid-design-system`, `@vanilla-extract/css` or one of your [`compilePackages`] resolves to more than one version in your dependency graph.
It also warns when `react` and `react-dom` are not installed with matching versions, and when a peer dependency between these packages resolves outside its range.
Each warning shows how each copy got into your dependencies, and the command to investigate it, such as `pnpm why -r`.

These warnings never make `sku lint` fail, and they only appear when you run `sku lint` without file paths.

To turn them off, set `skuSkipValidatePeerDeps` in your `package.json`:

```json
{
  "skuSkipValidatePeerDeps": true
}
```

[`eslintIgnore`]: ./configuration#eslintignore
[`pathAliases`]: ./configuration#pathaliases
[`compilePackages`]: ./configuration#compilepackages
