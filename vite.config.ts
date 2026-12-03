import { defineConfig, type Plugin } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function offlinePrecacheManifest(): Plugin {
  return {
    name: 'astroday-offline-precache-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.values(bundle)
        .filter((output) => output.type === 'chunk' || /\\.(css|png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf|wasm)$/i.test(output.fileName))
        .map((output) => `/${output.fileName}`);
      this.emitFile({
        type: 'asset',
        fileName: 'precache-manifest.json',
        source: JSON.stringify([...new Set(assets)].sort()),
      });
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
