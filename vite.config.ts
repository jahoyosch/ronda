import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [svelte({ configFile: fileURLToPath(new URL('./svelte.config.js', import.meta.url)) })],
  root: 'src/app',
  publicDir: '../../public',
  // Sin recursos en línea (data:), para cumplir la CSP estricta.
  build: { outDir: '../../dist/client', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0 },
  server: {
    // En `npm run dev:ui` la API la sirve `wrangler dev` en el puerto 8787.
    proxy: { '/api': { target: 'http://localhost:8787', ws: true } }
  },
  test: { root: '.', include: ['tests/**/*.test.ts'] }
});
