---
'sku': major
---

`vite`: Rename `vitePlugins` to `dangerouslySetVitePlugins`

The `vitePlugins` config option has been renamed to `dangerouslySetVitePlugins` to signal that custom Vite plugins are an escape hatch.
Its behaviour is unchanged: it accepts an array of Vite plugins and is still not supported for SSR.

**MIGRATION GUIDE**

```diff
 export default {
   bundler: 'vite',
-  vitePlugins: [myPlugin()],
+  dangerouslySetVitePlugins: [myPlugin()],
 } satisfies SkuConfig;
```
