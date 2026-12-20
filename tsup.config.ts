import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['server/src/index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'server/dist',
  clean: true,
  sourcemap: true,
  // Node's sqlite module is доступен только как node:sqlite; не даём esbuild
  // превращать его в несуществующий пакет "sqlite".
  removeNodeProtocol: false,
});
