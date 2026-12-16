# @sku-lib/vite

## 3.0.0

### Major Changes

- Drop support for React 18.x ([#1767](https://github.com/seek-oss/sku/pull/1767))

  **BREAKING CHANGE**

  React 18 is no longer supported. Consumers must upgrade to React 19. Follow the [React 19 upgrade guide] and make sure any dependencies that rely on React are compatible with React 19.

  The "React 18 or below detected" warning shown by `sku configure` has been removed.

  [React 19 upgrade guide]: https://react.dev/blog/2024/04/25/react-19-upgrade-guide

### Patch Changes

- Update `obug` dependency from `^2.1.3` to `^3.0.0` ([#1807](https://github.com/seek-oss/sku/pull/1807))

## 2.0.4

### Patch Changes

- Skip preload links for manifest assets that aren't images or fonts ([#1746](https://github.com/seek-oss/sku/pull/1746))

  Fixes malformed `<link rel="preload" as="undefined" type="undefined">` tags for Vocab language chunks when using Vite 8.3 or later.

## 2.0.3

### Patch Changes

- Mark required chunks with `data-required-chunk` ([#1707](https://github.com/seek-oss/sku/pull/1707))

## 2.0.2

### Patch Changes

- `deps`: Replace `debug` with `obug` ([#1651](https://github.com/seek-oss/sku/pull/1651))

## 2.0.1

### Patch Changes

- `vite`: Fixed a bug that caused apps using loadable components to sometimes emit incorrectly ordered CSS chunks resulting in broken styles ([#1585](https://github.com/seek-oss/sku/pull/1585))

## 2.0.0

### Major Changes

- Dropped vite@7 support. Minimum version bumped to vite@8. ([#1526](https://github.com/seek-oss/sku/pull/1526))

## 1.0.1

### Patch Changes

- Migrate package bundling to use tsdown ([#1464](https://github.com/seek-oss/sku/pull/1464))

## 1.0.0

### Major Changes

- Drop support for Node.js versions below 22.19.0 ([#1419](https://github.com/seek-oss/sku/pull/1419))

  BREAKING CHANGE:

  The minimum supported Node.js version is now 22.19.0. Consumers must upgrade to Node.js v22.19.0 or later.

## 0.1.2

### Patch Changes

- Experimental vite bundler now requires vite v7. ([#1346](https://github.com/seek-oss/sku/pull/1346))

  This is a breaking peer dependency change for projects that use the experimental vite bundler. Since this is an experimental feature, we are not bumping the major version.

- Bump peer dependencies to support React 19 ([#1307](https://github.com/seek-oss/sku/pull/1307))

## 0.1.1

### Patch Changes

- `loadable`: The factory type now sets `default` as optional. Not all components loaded will have a `default` export. ([#1291](https://github.com/seek-oss/sku/pull/1291))

## 0.1.0

### Minor Changes

- Initial release. ([#1265](https://github.com/seek-oss/sku/pull/1265))

  This has been split from the core sku code. New changes:
  - Adds a `resolveComponent` option to the `loadable` function. The `loadable` function returns the `default` export by default. By using the `resolveComponent` function you can specify the correct component for `loadable` to use.

  **EXAMPLE USAGE:**

  ```typescript
  // src/MyComponent.tsx
  export const MyComponent = () => {
    return <div>Hello, world!</div>;
  };

  // src/App.tsx
  import { loadable } from '@sku-lib/vite/loadable';

  const MyComponent = loadable(() => import('./MyComponent'), {
    resolveComponent: (module) => module.MyComponent,
  });

  export const App = () => {
    return (
      <div>
        <MyComponent />
      </div>
    );
  };
  ```
