---
'sku': major
---

Update `path-to-regexp` dependency from `^8.4.2` to `^9.0.1`

**BREAKING CHANGE**

Routes with multiple parameters in a single path segment are now matched differently. Previously the first parameter was greedy, now the last one is.
For example, given the route `/:file.:ext` and the path `/foo.json.html`, `file` was previously `foo.json` and `ext` was `html`. Now, `file` is `foo` and `ext` is `json.html`.

Review any routes that have two or more parameters in a single segment.
See the [`path-to-regexp` v9.0.0 release notes](https://github.com/pillarjs/path-to-regexp/releases/tag/v9.0.0) for more details.
