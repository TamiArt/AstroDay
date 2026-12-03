type QueryValue = string | string[] | undefined;

interface VercelRequest {
  method?: string;
  query?: Record<string, QueryValue>;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

interface CacheEntry {
  expiresAt: number;
  body: unknown;
}

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
const APP_USER_AGENT = 'AstroDay/1.0 (https://github.com/TamiArt/AstroDay)';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

const responseCache = new Map<string, CacheEntry>();
let upstreamQueue: Promise<void> = Promise.resolve();
let lastUpstreamRequestAt = 0;

function getQueryValue(value: QueryValue): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function sendError(res: VercelResponse, status: number, message: string): void {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json({ error: message });
}

async function fetchNominatim(url: string): Promise<Response> {
  let releaseQueue!: () => void;
  const previousRequest = upstreamQueue;
  upstreamQueue = new Promise<void>((resolve) => {
    releaseQueue = resolve;
  });

  await previousRequest;
  try {
    // Best-effort pacing for concurrent requests handled by the same warm
    // function instance. CDN caching below also prevents repeated lookups.
    const waitMs = Math.max(0, 1_100 - (Date.now() - lastUpstreamRequestAt));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastUpstreamRequestAt = Date.now();

    return await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'ru,en;q=0.8',
        'User-Agent': APP_USER_AGENT,
      },
      signal: AbortSignal.timeout(10_000),
    });
  } finally {
    releaseQueue();
  }
}

function getCached(key: string): unknown | undefined {
  const cached = responseCache.get(key);
  if (!cached) return undefined;
  if (cached.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return undefined;
  }
  return cached.body;
}

function setCached(key: string, body: unknown): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { body, expiresAt: Date.now() + CACHE_TTL_MS });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendError(res, 405, 'Метод не поддерживается');
    return;
  }

  const mode = getQueryValue(req.query?.mode);
  const params = new URLSearchParams();

  if (mode === 'search') {
    const query = getQueryValue(req.query?.q).trim();
    if (!query || query.length > 120) {
      sendError(res, 400, 'Введите название места (не более 120 символов)');
      return;
    }
    params.set('q', query);
    params.set('format', 'jsonv2');
    params.set('limit', '5');
    params.set('addressdetails', '1');
  } else if (mode === 'reverse') {
    const latitude = Number(getQueryValue(req.query?.lat));
    const longitude = Number(getQueryValue(req.query?.lon));
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      sendError(res, 400, 'Переданы некорректные координаты');
      return;
    }
    params.set('lat', String(latitude));
    params.set('lon', String(longitude));
    params.set('format', 'jsonv2');
    params.set('zoom', '10');
    params.set('addressdetails', '1');
  } else {
    sendError(res, 400, 'Неизвестный режим геокодирования');
    return;
  }

  const upstreamUrl = `${NOMINATIM_BASE_URL}/${mode}?${params.toString()}`;
  const cacheKey = upstreamUrl;
  const cached = getCached(cacheKey);
  if (cached !== undefined) {
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(cached);
    return;
  }

  try {
    const upstream = await fetchNominatim(upstreamUrl);
    if (!upstream.ok) {
      if (upstream.status === 429 || upstream.status === 503) {
        sendError(res, 503, 'Сервис поиска временно ограничил запросы. Подождите немного и попробуйте снова.');
      } else if (upstream.status === 403) {
        sendError(res, 503, 'Сервис геокодирования временно отклонил запрос. Попробуйте позже.');
      } else {
        sendError(res, 502, 'Сервис геокодирования временно недоступен.');
      }
      return;
    }

    const body: unknown = await upstream.json();
    if (mode === 'search' && !Array.isArray(body)) {
      sendError(res, 502, 'Сервис геокодирования вернул некорректный ответ.');
      return;
    }
    if (mode === 'reverse' && (!body || typeof body !== 'object')) {
      sendError(res, 502, 'Сервис геокодирования вернул некорректный ответ.');
      return;
    }

    setCached(cacheKey, body);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(body);
  } catch {
    sendError(res, 502, 'Не удалось связаться с сервисом геокодирования. Проверьте подключение и попробуйте снова.');
  }
}
