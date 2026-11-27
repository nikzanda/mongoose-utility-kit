import { defineConfig } from 'tsup';

export default defineConfig({
  entryPoints: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: {
    // tsup sets `baseUrl` for its declaration build, an option deprecated in TypeScript 6
    compilerOptions: {
      ignoreDeprecations: '6.0',
    },
  },
  outDir: 'dist',
  clean: true,
});
