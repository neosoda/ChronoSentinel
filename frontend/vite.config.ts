/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le moteur cartographique (MapLibre) est fourni par une branche dédiée :
// il s'enregistre via src/features/map/engines/registry.ts (voir ce fichier).
// Aucun moteur cartographique n'est développé ici.
export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: ['..'] },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
