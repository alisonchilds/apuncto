import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/auto.ts'),
      name: 'apunctoUi',
      formats: ['iife'],
      fileName: () => 'apuncto.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    minify: true,
    target: 'es2020',
  },
});
