---
'sku': patch
---

Use `tsBuildInfoFile` instead of `outDir` in the generated `tsconfig.json`

`sku`'s generated `tsconfig.json` previously set `outDir: 'node_modules'` solely to place `tsconfig.tsbuildinfo` inside `node_modules`.
Under TypeScript 6+, setting `outDir` causes `tsc` to infer `rootDir: '.'` and fail with `TS6059` when files in a monorepo app import relative paths outside the app directory (such as a shared root linter or workspace config).
Switching to `tsBuildInfoFile: 'node_modules/tsconfig.tsbuildinfo'` keeps the build-info cache in the same location without enforcing an implicit `rootDir`.
