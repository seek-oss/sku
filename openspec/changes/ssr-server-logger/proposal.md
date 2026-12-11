# Proposal

## Why

Managed Data Mode SSR servers log readiness transitions, shutdown errors, and React render stream errors directly with `console.info` and `console.error`. Apps that use a structured logger (such as Pino) end up with mixed plain-text and JSON output, causing sku's runtime logs to miss structured fields, log routing metadata, or error serialisation.

## What Changes

- Add an optional `logger` option to `defineServerEntry` (`SkuServerEntry`) and export its `SkuServerLogger` and `SkuServerLogFields` types from `sku/runtime`.
- Accept a minimal structured logger interface (`SkuServerLogger`, with `info` and `error` taking `(fields, message)`) using explicit safe field names (`previous`, `next`, `error`) so `@seek/logger`, Pino (with `errorKey: 'error'`), stricter Pino wrappers, and custom adapters type-check directly without a wrapper.
- Route sku's SSR server runtime logs through `logger` when provided, on both `sku start` and the production server:
  - readiness state transitions (`info` with `{ previous, next }`)
  - production shutdown errors (`error` with `{ error }`)
  - React render stream `onError` callbacks (`error` with `{ error }`)
- Fall back to the existing `console.info` and `console.error` output when `logger` is omitted.
- Document `logger` in the SSR entries, logging, and middleware docs, and add a sku minor changeset.

## Non-goals

- Adding a logger runtime dependency to sku.
- Request access logging or per-request child loggers (apps already own Express middleware).
- Routing development-only module-id warnings through `logger`.
- Flushing or closing `logger` automatically (apps continue to flush from `onShutdown`).
- Webpack SSR logging changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ssr`: optional structured `logger` on the SSR server entry for sku's server runtime logs.

## Impact

- Public API (additive, non-breaking): `logger?: SkuServerLogger` on `defineServerEntry` / `SkuServerEntry`, plus `SkuServerLogger` and `SkuServerLogFields` type exports from `sku/runtime`.
- SSR server runtime: `ssr-server.tsx`, `startProductionSsrServer.ts`, `listen.ts`, `createProbeMiddleware.ts`, `createHtmlRenderMiddleware.ts`, and `createDevSsrServer.ts`.
- Docs (`site/docs/ssr/entries.md`, `site/docs/ssr/logging.md`, `site/docs/ssr/middleware.md`) and a sku minor changeset.
