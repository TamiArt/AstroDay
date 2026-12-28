import assert from 'node:assert/strict';
import handler from '../../../api/geocoding';

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  setHeader(name: string, value: string): void;
  status(code: number): MockResponse;
  json(body: unknown): void;
}

function createResponse(): MockResponse {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
}

async function run(): Promise<void> {
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; userAgent: string | null }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    requests.push({ url: String(input), userAgent: headers.get('User-Agent') });
    return new Response(JSON.stringify([
      { lat: '51.5072', lon: '-0.1276', display_name: 'London, UK' },
    ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;

  try {
    const request = { method: 'GET', query: { mode: 'search', q: 'London' } };
    const firstResponse = createResponse();
    await handler(request, firstResponse);

    assert.equal(firstResponse.statusCode, 200);
    assert.ok(Array.isArray(firstResponse.body));
    assert.match(firstResponse.headers['cache-control'], /s-maxage=86400/);
    assert.equal(requests.length, 1);
    assert.match(requests[0].url, /^https:\/\/nominatim\.openstreetmap\.org\/search\?/);
    assert.match(requests[0].userAgent ?? '', /^AstroDay\/1\.0/);

    const cachedResponse = createResponse();
    await handler(request, cachedResponse);
    assert.equal(cachedResponse.statusCode, 200);
    assert.equal(requests.length, 1, 'repeated search should use the server cache');

    const invalidResponse = createResponse();
    await handler({ method: 'GET', query: { mode: 'reverse', lat: '999', lon: '0' } }, invalidResponse);
    assert.equal(invalidResponse.statusCode, 400);
    assert.equal(requests.length, 1, 'invalid coordinates must not reach Nominatim');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

run()
  .then(() => console.log('Geocoding API handler tests passed'))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
