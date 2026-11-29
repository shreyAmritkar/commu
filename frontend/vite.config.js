import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Lives in <repo>/frontend. `npm run build` writes straight into the Spring Boot static folder,
// replacing the old plain-JS frontend. `npm run dev` serves on :5173 and proxies /api (incl. SSE) to :8080.
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  build: {
    outDir: '../backend/src/main/resources/static',
    emptyOutDir: true,          // removes the old index.html, css/ and js/
    assetsDir: 'assets',        // permitted in SecurityConfig: "/assets/**"
    assetsInlineLimit: 0,       // never inline fonts as data: URIs — the CSP has font-src 'self'
  },
});
