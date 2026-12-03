import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const dist = path.resolve('dist');
const required = [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  'precache-manifest.json',
  'iconasto192.png',
  'iconasto512.png',
];
for (const file of required) {
  if (!fs.existsSync(path.join(dist, file))) {
    throw new Error(`PWA build is missing required file: dist/${file}`);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'precache-manifest.json'), 'utf8'));
if (!Array.isArray(manifest) || manifest.length === 0) {
  throw new Error('PWA precache manifest must contain production assets');
}
if (!manifest.every(file => typeof file === 'string' && file.startsWith('/') && !file.includes('..'))) {
  throw new Error('PWA precache manifest contains an invalid asset path');
}
const manifestSource = JSON.stringify([...new Set(manifest)].sort());
const cacheVersion = createHash('sha256').update(manifestSource).digest('hex').slice(0, 12);
const workerSource = fs.readFileSync(path.join(dist, 'sw.js'), 'utf8');
const expectedCacheName = 'const CACHE_NAME = \'astroday-shell-' + cacheVersion + '\';';
if (!workerSource.includes(expectedCacheName)) {
  throw new Error('Service worker cache version does not match the current production asset manifest');
}
const javascriptChunks = manifest.filter(file => /\.js(?:$|\?)/.test(file));
if (javascriptChunks.length < 2) {
  throw new Error(`Expected the entry point and lazy-loaded JavaScript chunks, found ${javascriptChunks.length}`);
}
const missing = manifest.filter(file => !fs.existsSync(path.join(dist, file.slice(1))));
if (missing.length) {
  throw new Error(`PWA precache manifest references missing files: ${missing.join(', ')}`);
}
console.log(`PWA precache manifest verified: ${manifest.length} assets, ${javascriptChunks.length} JavaScript chunks`);
