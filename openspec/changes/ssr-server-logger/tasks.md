# Tasks

## 1. Public API and types

- [ ] 1.1 Define `SkuServerLogFields` and `SkuServerLogger` in `packages/sku/src/services/vite/ssr/types.ts`, add `logger?: SkuServerLogger` to `SkuServerEntry` and `ServerEntryBody` (`defineEntry.ts`), and export `SkuServerLogger` and `SkuServerLogFields` from `packages/sku/src/runtime.ts`. Verify: type tests in `defineEntry.test.ts` pass for both a plain Pino-shaped logger and a strict logger forbidding `err`/`env`/`service` via `never`, and `pnpm --filter sku typecheck` passes.

## 2. SSR server runtime wiring

- [ ] 2.1 Thread optional `logger` into `createProbeMiddleware` so readiness transitions call `logger.info({ previous, next }, 'readiness <previous> -> <next>')` when provided and fall back to `console.info` when omitted. Verify: unit tests in `createProbeMiddleware.test.ts` and `listenProbes.test.ts` confirm both `logger.info` and `console.info` fallback paths, and confirm individual 200 probe responses are not logged.
- [ ] 2.2 Thread optional `logger` into `createHtmlRenderMiddleware` so React's `onError` calls `logger.error({ error }, 'Render stream error')` when provided and falls back to `console.error(error)` when omitted. Verify: tests in `ssrServerShared.test.ts` cover both `logger.error` and `console.error` fallback.
- [ ] 2.3 Thread optional `logger` through `listen.ts`, `startProductionSsrServer.ts`, `createDevSsrServer.ts`, and `packages/sku/src/services/vite/entries/ssr-server.tsx` (including `SsrServerModule`), routing production shutdown errors to `logger.error({ error }, ...)` and ensuring `clearTimeout(deadline)` and `exit(code)` still run in `finally` if `logger.error` throws. Verify: tests in `listenProbes.test.ts`, `ssrServerShared.test.ts`, and `createDevSsrServer.test.ts` pass, including a failing `onShutdown` whose `logger.error` throws synchronously.

## 3. Docs and release

- [ ] 3.1 Document `logger` on the server entry in `site/docs/ssr/entries.md`, `site/docs/ssr/logging.md`, and `site/docs/ssr/middleware.md`. Verify: the docs build (`pnpm --filter site build`) passes.
- [ ] 3.2 Add a sku minor changeset describing `defineServerEntry({ logger })`. Verify: `pnpm changeset status` lists the changeset, and sku lint, typecheck, and Vitest SSR suites pass.
