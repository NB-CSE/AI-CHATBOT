import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;

export default defineConfig({
  base: nodeEnv?.VITE_BASE_PATH || '/',
  plugins: [react()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          markdown: ['marked', 'dompurify', 'highlight.js'],
          math: ['mathjs'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
