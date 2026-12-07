---
'sku': minor
---

Managed Data Mode SSR: Add optional `logger` to `defineServerEntry`

Pass a structured `logger` (`SkuServerLogger`, with `info(fields, message)` and `error(fields, message)` methods) to `defineServerEntry` to route sku's SSR server runtime logs through your logger on both `sku start` and the production server:

- Readiness state transitions (`logger.info({ previous, next }, 'readiness <previous> -> <next>')`)
- Production shutdown errors (`logger.error({ error }, message)`)
- React render stream errors (`logger.error({ error }, 'Render stream error')`)

Works directly with `@seek/logger`, Pino (with `errorKey: 'error'`), or any custom adapter matching `SkuServerLogger`.
When `logger` is omitted, sku falls back to `console.info` and `console.error`.
Also exports `SkuServerLogger` and `SkuServerLogFields` types from `sku/runtime`.
