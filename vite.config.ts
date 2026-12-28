import { defineConfig, type Plugin } from 'vite'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function offlinePrecacheManifest(): Plugin {
  return {
    name: 'astroday-offline-precache-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.values(bundle)
        .filter((output) => output.type === 'chunk' || /\.(css|png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf|wasm)$/i.test(output.fileName))
        .map((output) => `/${output.fileName}`);
      const manifestSource = JSON.stringify([...new Set(assets)].sort());
      const cacheVersion = createHash('sha256').update(manifestSource).digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'precache-manifest.json',
        source: manifestSource,
      });

      const workerTemplate = fs.readFileSync(path.resolve(__dirname, 'public/sw.js'), 'utf8');
      const cacheNamePattern = /const CACHE_NAME = 'astroday-shell-[^']+';/;
      if (!cacheNamePattern.test(workerTemplate)) {
        throw new Error('Service worker cache-name placeholder is missing');
      }
      const workerSource = workerTemplate.replace(
        cacheNamePattern,
        'const CACHE_NAME = \'astroday-shell-' + cacheVersion + '\';',
      );
      const existingWorker = bundle['sw.js'];
      if (existingWorker?.type === 'asset') {
        existingWorker.source = workerSource;
      } else {
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: workerSource });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    offlinePrecacheManifest(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
