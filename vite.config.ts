import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: { input: 'app.html' }
  },
  server: { host: '0.0.0.0', open: '/app.html' }
});
