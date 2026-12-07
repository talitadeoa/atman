import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5178, host: true },
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // MediaPipe carrega o runtime wasm por fetch; não tentar pré-bundlear.
  optimizeDeps: { exclude: ['@mediapipe/tasks-vision'] },
});
