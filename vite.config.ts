import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = resolve(import.meta.dirname);

export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';

  return {
    root: resolve(root, 'src'),
    base: './',
    publicDir: false,
    build: {
      outDir: resolve(root, 'dist'),
      emptyOutDir: false,
      minify: !isDev,
      sourcemap: isDev ? 'inline' : false,
      target: 'chrome116',
      rollupOptions: {
        input: {
          popup: resolve(root, 'src/popup/popup.html'),
          options: resolve(root, 'src/options/options.html'),
          'background/service-worker': resolve(root, 'src/background/service-worker.ts'),
        },
        output: {
          entryFileNames: '[name].js',
          chunkFileNames: 'shared/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
  };
});
