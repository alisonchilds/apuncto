import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const indexEntry = resolve(__dirname, 'src/index.ts');

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/react.ts'),
      formats: ['es'],
      fileName: () => 'react.js',
    },
    rollupOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', indexEntry],
      output: {
        paths: {
          [indexEntry]: './index.js',
        },
      },
    },
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    minify: true,
    target: 'es2020',
  },
});
