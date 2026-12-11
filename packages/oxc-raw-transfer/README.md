# @sku-lib/oxc-raw-transfer

A private wrapper around `parseSync` from `oxc-parser`.
It uses the experimental raw transfer of `oxc-parser` when the OS can support it.
Otherwise, it parses without raw transfer.

The sku Rolldown plugins inline this package at build time.

## Usage

```ts
import { parse } from '@sku-lib/oxc-raw-transfer';

const result = parse('file.ts', code, { lang: 'ts' }, rawTransfer);
```

If `rawTransfer` is `false`, `parse` does not use raw transfer.

## Why

Raw transfer builds the JS AST without a JSON round trip, so it is much faster.
For each parse buffer, it allocates a 6 GiB `ArrayBuffer`.
The parser writes to only a small part of the buffer, but the OS must agree to reserve all of it.

By default, Linux refuses an allocation larger than the total RAM and swap.
Thus on a machine with 4 GiB of RAM and no swap, such as a small CI instance, every raw transfer parse fails with `RangeError: Array buffer allocation failed`.

## Behaviour

The first time `parse` is called, it checks whether raw transfer can work:

- `oxc-parser` must support raw transfer on the runtime.
- On Linux, the [overcommit policy](https://www.kernel.org/doc/html/latest/mm/overcommit-accounting.html) in `/proc/sys/vm/overcommit_memory` must allow the allocation:
  - `0` (heuristic, the default): `MemTotal` plus `SwapTotal` in `/proc/meminfo` must be at least 6 GiB.
  - `1` (always): the allocation always succeeds.
  - `2` (strict): `CommitLimit` minus `Committed_AS` in `/proc/meminfo` must be at least 6 GiB.
- The package does not check other OSes.
  macOS allows the allocation.
  On Windows, the allocation counts against the commit limit (RAM plus page file), and Node has no cheap way to read it.

If the check passes but the allocation still fails, `parse` parses that file without raw transfer.
It then does not try raw transfer again in the process.
`parse` rethrows all other errors.

The package does not use `experimentalLazy`.
It is faster still, but it exposes the internal node types of oxc instead of ESTree.
