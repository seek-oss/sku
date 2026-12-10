---
'sku': major
---

Remove Phrase integration (`sku translations push` and `sku translations pull`)

**BREAKING CHANGE**

The `sku translations push` and `sku translations pull` commands and the `@vocab/phrase` dependency have been removed due to lack of use.
`sku translations compile` and `sku translations validate` remain unchanged.

If you still require Phrase integration, install and invoke `@vocab/cli` directly instead (`vocab push` / `vocab pull`).
