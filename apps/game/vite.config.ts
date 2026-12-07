import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { contentPlugin } from './content-plugin.ts';

export default defineConfig({
  // Relative asset paths: the static build runs from any sub-path (e.g. a school server).
  base: './',
  plugins: [react(), contentPlugin(fileURLToPath(new URL('../..', import.meta.url)))],
  resolve: {
    alias: { '@assets': fileURLToPath(new URL('../../assets', import.meta.url)) },
  },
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
