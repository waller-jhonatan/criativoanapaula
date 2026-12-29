import { defineConfig } from 'vite';

// base relativo: o site funciona em qualquer pasta (GitHub Pages, Vercel, Netlify...)
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 12000 },
});
