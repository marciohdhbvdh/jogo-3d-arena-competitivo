import { defineConfig } from 'vite';

// PULSAR — configuracao do Vite.
// base './' garante que o build gerado funcione ao abrir de qualquer caminho
// local (inclusive via file:// apos `npm run build` servindo a pasta dist).
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: '127.0.0.1',
    open: false
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200
  }
});
