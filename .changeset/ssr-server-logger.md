---
'sku': minor
---

Managed Data Mode SSR: Add optional `logger` to `defineServerEntry`

Pass a Pino-compatible `logger` (`info` and `error`) to `defineServerEntry` to route sku's SSR server runtime logs through your structured logger on both `sku start` and the production server:

- Readiness state transitions (`logger.info({ previous, next }, 'readiness <previous> -> <next>')`)
- Production shutdown errors (`logger.error({ error }, message)`)
- React render stream errors (`logger.error({ error }, 'Render stream error')`)

When `logger` is omitted, sku falls back to `console.info` and `console.error`.
Also exports `SkuServerLogger` and `SkuServerLogFields` types from `sku/runtime`.
