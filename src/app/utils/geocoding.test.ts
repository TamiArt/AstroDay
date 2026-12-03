import assert from 'node:assert/strict';
import { geocodePlace, reverseGeocode } from './geocoding';

const originalFetch = globalThis.fetch;

async function run(): Promise<void> {
  const requestedUrls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requestedUrls.push(url);

    if (url.includes('mode=search')) {
      return new Response(JSON.stringify([
        { lat: '55.7558', lon: '37.6173', display_name: 'Москва, Россия' },
      ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ display_name: 'Москва, Россия' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const results = await geocodePlace('Москва');
    assert.equal(results.length, 1);
    assert.equal(results[0].displayName, 'Москва, Россия');
    assert.equal(results[0].latitude, 55.7558);

    const place = await reverseGeocode(55.7558, 37.6173);
    assert.equal(place, 'Москва, Россия');

    assert.equal(requestedUrls.length, 2);
    assert.ok(requestedUrls.every((url) => url.startsWith('/api/geocoding?')));
    assert.ok(requestedUrls.every((url) => !url.includes('nominatim.openstreetmap.org')));

    globalThis.fetch = (async () => new Response(JSON.stringify({
      error: 'Сервис поиска временно ограничил запросы.',
    }), { status: 503, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;

    await assert.rejects(
      () => geocodePlace('Санкт-Петербург'),
      /Сервис поиска временно ограничил запросы/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
}

run()
  .then(() => console.log('Geocoding API client tests passed'))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
