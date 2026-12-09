---
'sku': major
---

`sku test`: Use the `threads` pool by default

**BREAKING CHANGE**

Vitest now runs tests in worker threads (`pool: 'threads'`) instead of the Vitest default, `forks`. This applies to both `dom` and `node` tests.

`threads` is expected to be slightly more performant than `forks`, and the tradeoffs between the two are unlikely to be relevant to consumers.

To continue using the previous behavior, pass `--pool=forks` or set `pool` with `dangerouslySetVitestConfig`.

See the Vitest [`pool` documentation](https://vitest.dev/config/pool) for the differences between the options.
