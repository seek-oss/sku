# Design

## Context

See `proposal.md` for motivation and scope. Currently, three SSR server runtime paths write directly to `console`:

- `createProbeMiddleware.ts` logs readiness transitions with `console.info`.
- `listen.ts` logs `onShutdown` and unexpected shutdown completion errors with `console.error`.
- `createHtmlRenderMiddleware.ts` logs React streaming `onError` callbacks with `console.error`.

Development-only module-id warnings (`getModuleIds.ts`, `resolveAssets.ts`) only run when `development: true` and stay on `console.warn`.

## Goals / Non-Goals

**Goals:**

- Let apps pass a structured logger matching `SkuServerLogger` (`@seek/logger`, Pino with `errorKey: 'error'`, or a custom `{ info(fields, message), error(fields, message) }` adapter) directly into `defineServerEntry({ logger })` with no wrapper and no new sku dependency.
- Preserve exact existing `console.info` / `console.error` output when `logger` is omitted.
- Keep production shutdown exit behaviour deterministic even if a caller's logger throws.

**Non-Goals:**

- Managing logger lifecycle (initialisation, buffering, flushing).
- Providing per-request logging or replacing Express access-log middleware.

## Decisions

### 1. Narrow `SkuServerLogFields` interface for `@seek/logger` and Pino assignability

```ts
export type SkuServerLogFields = {
  error?: unknown;
  previous?: string;
  next?: string;
};

export type SkuServerLogger = {
  info: (fields: SkuServerLogFields, message: string) => void;
  error: (fields: SkuServerLogFields, message: string) => void;
};
```

**Why:** Function parameters are contravariant in TypeScript. A wide index signature such as `Record<string, unknown>` fails type-checking when a caller passes a Pino logger augmented with forbidden (`never`) reserved fields (for example `err?: never`, `env?: never`, or `service?: never`). Naming only the explicit fields sku emits — and using `error` rather than `err` — lets both plain `pino()` instances and stricter Pino wrappers assign directly to `logger` with zero adapter code, while also keeping custom adapters straightforward to type.

**Alternatives considered:**

- `Record<string, unknown>` fields: rejected because it breaks assignability with strict Pino field augmentations.
- `{ err?: unknown }`: rejected because many structured logging setups reserve `error` for error serialisation and disallow `err`.
- Separate callbacks (`onReadinessChange`, `onRenderError`, etc.): rejected because it pushes boilerplate onto every app instead of letting them pass their existing logger once.

### 2. Minimal two-method surface (`info` and `error`)

sku only emits info-level readiness transitions and error-level shutdown/render failures in the SSR server runtime. Omitting `warn` and `debug` keeps custom adapters small and avoids exposing unused contract methods.

### 3. Preserve existing console format when `logger` is omitted

When `logger` is `undefined`:

- readiness transitions call `console.info(\`readiness ${previous} -> ${next}\`)`
- shutdown and render stream errors call `console.error(error)`

When `logger` is provided:

- readiness transitions call `logger.info({ previous, next }, \`readiness ${previous} -> ${next}\`)`
- shutdown errors call `logger.error({ error }, 'Shutdown hook failed')` / `logger.error({ error }, 'Shutdown failed')`
- render stream errors call `logger.error({ error }, 'Render stream error')`

This avoids breaking existing console output or tests while giving structured loggers consistent `(fields, message)` calls.

### 4. Wiring and shutdown resilience

- `ssr-server.tsx` extracts `logger` from the server entry default export, exports `logger` alongside `middleware` and `onListen` for `createDevSsrServer.ts`, and passes it to `startProductionSsrServer`.
- `createDevSsrServer.ts` reads `serverModule.logger` at startup (matching `middleware` and `onListen`, not re-wired on HMR) and forwards it to `mountStartSsrMiddleware` (for `createProbeMiddleware`) and `createHtmlRenderMiddleware`.
- `listen.ts` passes `options.logger` to `createProbeMiddleware`, `createHtmlRenderMiddleware`, and `createProductionShutdown`.
- In `createProductionShutdown`, `finish()` guards error logging and runs `clearTimeout(deadline)` and `exit(code)` in `finally` so a logger failure (for example if `onShutdown` closed the logger before rejecting) cannot block process exit until the 25 second deadline.

## Risks / Trade-offs

- [A custom logger throws during readiness transition or render stream error] → For shutdown, `finally` guarantees exit 1 even if `logger.error` throws; for `onError` and readiness transitions, a helper that invokes `logger` safely or documents that loggers should not throw keeps behaviour predictable. Specifically, guarding `logError` inside `finish()` prevents a hung shutdown; `createProbeMiddleware` updates `state = next` before calling `logger.info` so readiness state is always updated first.
- [Plain Pino defaults to `errorKey: 'err'`] → Plain `pino()` logs `{ error: new Error(...) }` as `{"error":{}}` unless configured with `errorKey: 'error'` (or an `error` serializer). Docs use `pino({ errorKey: 'error' })` and note this requirement.
- [A future sku server log needs a new field name] → Adding an optional field to `SkuServerLogFields` is non-breaking for Pino loggers (provided it avoids common reserved keys) and custom adapters typed against `SkuServerLogFields`.
