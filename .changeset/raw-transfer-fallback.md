---
'@sku-lib/rolldown-plugin-display-name': patch
---

Fix `RangeError: Array buffer allocation failed` errors on machines with less than 6 GiB of memory

oxc-parser's raw transfer allocates 6 GiB of virtual memory for each parse buffer. Linux refuses this allocation by default when the machine's RAM and swap total less than 6 GiB, for example on a CI instance with 4 GiB of RAM.

The plugin now checks the overcommit policy and memory of Linux before it uses raw transfer. On every OS, if the allocation fails, it parses without raw transfer for the rest of the build.
