---
'sku': major
---

`vite`: Stop using Babel plugins for transformations

**BREAKING CHANGE**

When using `bundler: 'vite'`, sku no longer runs Babel plugins on your code. This removes the following transformations:

- `babel-plugin-macros`: Babel plugin macros are no longer supported.
- `babel-plugin-transform-react-remove-prop-types`: `propTypes` are no longer stripped from production builds. Ideally, you should not depend on React dependencies that still rely on `propTypes`.
- `@babel/plugin-transform-react-constant-elements`: The React constant elements transform has been removed, as it clashes with our planned future support for the React Compiler.

This change only affects Vite. Apps using `bundler: 'webpack'` still use Babel and are unaffected.
