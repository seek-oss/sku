# Compilation

## Modern Javascript

You can use `import`, `const`, `=>`, rest/spread operators, destructuring, classes with class properties, and [JSX](https://facebook.github.io/react/docs/jsx-in-depth.html) in your code.

With `bundler: 'webpack'`, sku uses [Babel](https://babeljs.io/) to compile your code.
With `bundler: 'vite'`, these transformations are supported natively, so Babel isn't used.

### Babel macros <Badge type="info" text="Webpack only" />

> [!WARNING]
> Babel macros are deprecated and are not supported with `bundler: 'vite'`.
> Avoid depending on packages that require them.

If you want to use a package that needs a Babel plugin, try [Babel Macros](https://github.com/kentcdodds/babel-plugin-macros).
Macros apply the configuration changes for you when you import the package.
For example, to use [Emotion](https://emotion.sh/):

```ts
import styled from 'react-emotion/macro';
import { css } from 'emotion/macro';
```

Many packages support macros.
Check the package documentation for help.

## TypeScript

TypeScript files (`.ts` and `.tsx`) are supported as part of your source code.
You can also mix JavaScript with TypeScript.
This lets you convert the project to TypeScript over time.
The `sku lint` script reports type errors in your code.
