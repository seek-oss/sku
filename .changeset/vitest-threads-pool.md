---
'sku': major
---

`sku test`: Use the `threads` pool by default

**BREAKING CHANGE**

Vitest now runs tests in worker threads (`pool: 'threads'`) instead of the Vitest default, `forks`. This applies to both `dom` and `node` tests.

We made this change because `threads` is a bit more performant than `forks`, and the tradeoffs between the two are rarely relevant to web app test suites.

To restore the previous behavior, pass `--pool=forks` or set `pool` with `dangerouslySetVitestConfig`.

See the Vitest [`pool` documentation](https://vitest.dev/config/pool) for the differences between the options.
