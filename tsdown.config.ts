import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    // Separate entry point: `dataloader` is an optional peer dependency
    dataloader: 'src/dataloader/index.ts',
  },
  format: ['esm', 'cjs'],
  platform: 'node',
  // Keep the file names of the package "exports": index.js and index.d.ts (ESM),
  // index.cjs and index.d.cts (CommonJS)
  fixedExtension: false,
  dts: {
    // Declarations from the TypeScript 6 compiler API (the `typescript` package): the native
    // TypeScript 7 compiler exposes a declaration API only from 7.1
    generator: 'tsc',
  },
  checks: {
    // CommonJS is kept on purpose: Node.js >= 24 can require() the ESM build, but Jest without
    // --experimental-vm-modules and CommonJS projects with TypeScript <= 5.7 cannot
    legacyCjs: false,
  },
  outDir: 'dist',
  clean: true,
});
