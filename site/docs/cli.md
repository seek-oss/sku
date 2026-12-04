# CLI

The `sku` command line interface (CLI) is the primary way to interact with your project.
Use it to develop, test, and build your application.

## CLI Options

| Option              | Description                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `--debug, -D`       | Enable debug logging <br> `sku start --debug`                                                                                |
| `--config, -c`      | Specify a custom path to your sku config <br> `sku build --config path/to/custom/config`                                     |
| `--environment, -e` | Specify the [environment] to use (only valid for [`start`] and [`serve`] commands) <br> `sku start --environment production` |
| `--help, -h`        | Show help output for the current command <br> `sku --help`                                                                   |
| `--version, -v`     | Show the version of `sku` that is currently installed <br> `sku --version`                                                   |

[environment]: ./configuration.md#environments
[`start`]: #start
[`serve`]: #serve

## CLI Commands

### `start`

Start the `sku` development server for a [Static](./static-rendering.md) or [SSR](./ssr/) app (`sku start`).

```sh
sku start
```

This command supports the following options:

| Option                                    | Description                                                                      | Defaults to |
| ----------------------------------------- | -------------------------------------------------------------------------------- | ----------- |
| `--stats, -s`                             | Override the default webpack [stats preset] <br> `sku build --stats=errors-only` | `summary`   |
| `--port`                                  | The port for the development server.                                             |             |
| `--strict-port`                           | Make sku throw an error if the given port is already in use.                     | `false`     |
| `--list-urls, -l`                         | List all dev server URLs that can open the app.                                  |
| If false, show only the first found host. | `false`                                                                          |

### `start-ssr`

**Webpack SSR Only**

Start the development server for a [Webpack SSR](./ssr/webpack-ssr.md) app (`renderCallback` path).
[SSR](./ssr/) apps (`buildType: 'ssr'`) use [`start`](#start) instead.

```sh
sku start-ssr
```

This command supports the following options:

| Option                                    | Description                                                                      | Defaults to |
| ----------------------------------------- | -------------------------------------------------------------------------------- | ----------- |
| `--stats, -s`                             | Override the default webpack [stats preset] <br> `sku build --stats=errors-only` | `summary`   |
| `--list-urls, -l`                         | List all dev server URLs that can open the app.                                  |
| If false, show only the first found host. | `false`                                                                          |

### `build`

Create a production build of a [Static](./static-rendering.md) or [SSR](./ssr/) app (`sku build`).
Webpack static apps also use this command.

```sh
sku build
```

This command supports the following options:

| Option        | Description                                                                      | Defaults to   |
| ------------- | -------------------------------------------------------------------------------- | ------------- |
| `--stats, -s` | Override the default webpack [stats preset] <br> `sku build --stats=errors-only` | `errors-only` |

### `build-ssr`

**Webpack SSR Only**

Create a production build of a [Webpack SSR](./ssr/webpack-ssr.md) app.
[SSR](./ssr/) apps (`buildType: 'ssr'`) use [`build`](#build) instead.

```sh
sku build-ssr
```

This command supports the following options:

| Option        | Description                                                                      | Defaults to   |
| ------------- | -------------------------------------------------------------------------------- | ------------- |
| `--stats, -s` | Override the default webpack [stats preset] <br> `sku build --stats=errors-only` | `errors-only` |

### `serve`

Serve a production build of a [Static](./static-rendering.md) app from your local machine.
Run [`sku build`] first.

```sh
sku serve
```

This command supports the following options:

| Option                                    | Description                                                            | Defaults to |
| ----------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `--port`                                  | The `port` to serve the application on <br> `sku serve --port=8080`    |
| `--site`                                  | The `site` to serve the application on <br> `sku serve --site=seekAnz` |
| `--list-urls, -l`                         | List all dev server URLs that can open the app.                        |
| If false, show only the first found host. | `false`                                                                |

[`sku build`]: #sku-build

### `test`

Run unit tests.
See the [testing documentation] for more information.

```sh
sku test
```

[testing documentation]: ./testing.md

### `lint`

Run lint tools on your code.
See the [linting/formatting documentation] for more information.

```sh
sku lint
```

[linting/formatting documentation]: ./linting.md

### `format`

Apply all available lint and formatting fixes.
See the [linting/formatting documentation] for more information.

```sh
sku format
```

[linting/formatting documentation]: ./linting.md

### `setup-hosts`

Update your hosts file so configured [`hosts`] point to your local machine.

We recommend `*.localhost` hostnames for local development.
They usually resolve automatically.
They also act as a secure context for browsers.

Run `setup-hosts` for other custom hosts.
You can also run it if you still want explicit `.localhost` entries.

```sh
sudo sku setup-hosts
```

On Windows, run `sku setup-hosts` without `sudo` from a terminal opened with "Run as administrator".

[`hosts`]: ./configuration.md#hosts

### `configure`

Emit and update configuration files for your project.
Sku runs this command before most other `sku` CLI commands.
You should not need to run it by hand.

```sh
sku configure
```

#### Opt-outs

- Set `"skuSkipConfigure": true` in `package.json` to skip configuration during regular sku commands.
- Invoking `sku configure` directly always runs the configuration step, even if `skuSkipConfigure` is enabled.

#### `pnpm-workspace.yaml` synchronization

In pnpm projects with an existing `pnpm-workspace.yaml`, sku manages recommended workspace settings statically.
Sku tracks entries it manages with a `[sku_managed]` comment marker, which can sit alongside an explanatory comment (for example `minimumReleaseAge: 4320 # 3 days [sku_managed]`).

On `sku lint` and `sku format`, the sync does not create `pnpm-workspace.yaml` in an existing project (absence of the file serves as an opt-out); `@sku-lib/create` creates it for newly scaffolded projects, and [`sku configure workspace`](#configure-workspace) creates it at the workspace root on demand.

- **Lint check (`sku lint`)**: Performs a read-only check.
  Fails if managed settings are missing, marked values differ from defaults, marked values carry comments `sku format` would replace, marked retired entries remain, matching values are pending adoption, or `pnpm-plugin-sku` is present in `configDependencies`.
  Differing user-managed (unmarked) settings are logged as informational advisories without failing the run.
- **Enforcing format (`sku format`)**: Applies and enforces sku's recommended settings: adds missing managed settings, rewrites outdated marked values in both directions, adopts matching unmarked values, removes retired marked entries, and removes `pnpm-plugin-sku` from `configDependencies`.

#### User-managed settings and opt-outs

To manage a setting yourself or retain an entry sku has retired, delete its `[sku_managed]` comment marker.
Unmarked entries are considered user-managed and are preserved by `sku format`.

To re-align a user-managed setting with sku's recommendations:

- Edit the value to match sku's default (the next `sku format` adopts it), or
- Delete the setting entirely and run `sku format` to re-add it as sku-managed.

To opt out of workspace management entirely set [`managedWorkspace: false`](./configuration.md#managedworkspace) in your sku config.
This skips the `sku lint` check and the `sku format` sync.
It does not affect the explicit `sku configure workspace` subcommand.

### `configure workspace`

Sync sku's recommended pnpm settings into the `pnpm-workspace.yaml` at the workspace root.

While `sku lint` and `sku format` only ever check or write the `pnpm-workspace.yaml` in the directory they run in, this subcommand targets the workspace root, making the sync accessible to monorepos where the file lives above the package directories.
It works identically from the workspace root and from any package directory within the workspace.

```sh
sku configure workspace
```

When the workspace root has no `pnpm-workspace.yaml`, the subcommand creates it with sku's recommended settings.

Monorepos can run it via `pnpm dlx` to avoid adding sku to the root package.json:

```sh
pnpm dlx sku configure workspace
```

#### `--check`

Perform a read-only check of the workspace root's `pnpm-workspace.yaml`.
The check fails on any drift from sku's recommended settings or when the file is missing entirely, and directs you to `sku configure workspace` to fix it.

```sh
sku configure workspace --check
```

## Translations

Translation-specific commands.
These commands are useful only if your application is a [multi-language application].

[multi-language application]: ./multi-language.md

### `translations compile`

Compile translations defined in `.vocab` directories.

```sh
sku translations compile
```

This command supports the following options:

| Option        | Description                                                                           |
| ------------- | ------------------------------------------------------------------------------------- |
| `--watch, -w` | Compile translations again when files change <br> `sku translations compile  --watch` |

### `translations push`

Push translations to Phrase.
See the documentation on [phrase-specific features] for more information.

```sh
sku translations push
```

This command supports the following options:

| Option                 | Description                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--auto-translate`     | Tell Phrase to translate any missing keys with machine translation. `sku translations push --auto-translate` |
| `--delete-unused-keys` | Delete keys that the upload did not reference <br> `sku translations push --delete-unused-keys`              |

### `translations pull`

Pull translations from Phrase.
See the documentation on [phrase-specific features] for more information.

```sh
sku translations pull
```

[phrase-specific features]: ./multi-language.md#phrase-specific-features

### `translations validate`

Validate translations defined in `.vocab` directories.

```sh
sku translations validate
```

[stats preset]: https://webpack.js.org/configuration/stats/#stats-presets
