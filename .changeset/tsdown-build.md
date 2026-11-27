---
"mongoose-utility-kit": patch
---

The package is now built with tsdown instead of tsup, with the same entry points (`dist/index.js` and `dist/index.d.ts` for ESM, `dist/index.cjs` and `dist/index.d.cts` for CommonJS) and exports. The published package now contains only the build output, the README, the license and the changelog: sources, tests and repository configuration are no longer included.
