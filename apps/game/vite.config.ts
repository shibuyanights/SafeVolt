import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths: the static build runs from any sub-path (e.g. a school server).
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    // Phaser alone is ~1.2 MB minified; the bundle budget is < 15 MB (TESTING_STRATEGY §8).
    chunkSizeWarningLimit: 2000,
  },
});
