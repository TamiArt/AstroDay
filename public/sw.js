const CACHE_NAME = 'astroday-shell-v3';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/precache-manifest.json', '/iconasto192.png', '/iconasto512.png'];

async function cacheResponse(request, response) {
  if (response && response.ok && response.type !== 'opaque') {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    try {
      const manifestResponse = await fetch('/precache-manifest.json');
      const assetPaths = manifestResponse.ok ? await manifestResponse.json() : [];
      if (Array.isArray(assetPaths)) {
        await Promise.allSettled(assetPaths.filter(path => typeof path === 'string' && path.startsWith('/')).map(async path => {
          const response = await fetch(path);
          if (response.ok) await cache.put(path, response);
        }));
      }
    } catch {
      // The HTML shell remains cached; a failed optional chunk must not abort installation.
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('astroday-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('/index.html', response.clone());
        }
        return response;
      } catch {
        const fallback = await caches.match('/index.html') || await caches.match('/');
        return fallback || new Response('AstroDay недоступен офлайн. Откройте приложение после подключения к интернету.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  const isAppAsset = url.pathname.startsWith('/assets/') || APP_SHELL.includes(url.pathname);
  if (!isAppAsset) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      return await cacheResponse(request, await fetch(request));
    } catch {
      return new Response('Ресурс недоступен без подключения к интернету.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  })());
});
