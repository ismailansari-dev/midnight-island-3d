import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5194,
    strictPort: true,
    host: true,
    proxy: {
      '/ws': {
        target: 'ws://127.0.0.1:5195',
        ws: true,
      },
    },
    watch: {
      ignored: ['**/docs/**', '**/public/**'],
    },
  },
  preview: {
    port: 5194,
    strictPort: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
  },
});
