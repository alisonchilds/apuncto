import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/auto.ts'),
      name: 'pinpointUi',
      formats: ['iife'],
      fileName: () => 'pinpoint.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    minify: true,
    target: 'es2020',
  },
});
