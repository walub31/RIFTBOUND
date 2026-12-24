import { defineConfig } from 'vite';

// Relative asset URLs let the exact same build run at a domain root (Netlify)
// and under the /RIFTBOUND/ project path (GitHub Pages).
export default defineConfig({
  base: './',
  build: { target: 'es2022', sourcemap: true },
  server: { host: '0.0.0.0' }
});