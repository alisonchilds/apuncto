import { defineConfig } from 'vite';

export default defineConfig({
  root: 'demo',
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: '../demo-dist',
    emptyOutDir: true,
  },
});
