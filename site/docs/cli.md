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

In pnpm projects, `sku lint` and `sku format` also keep `pnpm-workspace.yaml` up to date with the sku recommended settings.
See the [`pnpm-workspace.yaml` synchronization documentation] for more information.

[`pnpm-workspace.yaml` synchronization documentation]: ./linting.md#pnpm-workspaceyaml-synchronization

#### Opt-outs

- Set `"skuSkipConfigure": true` in `package.json` to skip configuration during regular sku commands.
- Invoking `sku configure` directly always runs the configuration step, even if `skuSkipConfigure` is enabled.

### `configure workspace`

Sync the sku recommended pnpm settings into the `pnpm-workspace.yaml` at the workspace root.
Use this command in monorepos where the file is above the package directories.

```sh
sku configure workspace
```

Add `--check` to check the file without writing to it.
See the [workspace root documentation] for more information.

[workspace root documentation]: ./linting.md#syncing-the-workspace-root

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

### `translations validate`

Validate translations defined in `.vocab` directories.

```sh
sku translations validate
```

[stats preset]: https://webpack.js.org/configuration/stats/#stats-presets
