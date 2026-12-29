import process from 'node:process';
import { PAGE_NAMES } from './pages.js';
import { DEFAULT_PROJECT_TOKEN } from './token.js';

const response = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

export async function handlePageTotal(request) {
  const url = new URL(request.url);
  if (request.method !== 'POST' || url.search) return response(404);
  if (url.hostname !== 'www.sebu.kr' || request.headers.get('origin') !== url.origin) return response(403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return response(415);
  if (Number(request.headers.get('content-length')) > 128) return response(413);
  try {
    const text = await request.text();
    if (text.length > 128) return response(413);
    const body = JSON.parse(text);
    if (!body || Array.isArray(body) || Object.keys(body).length !== 1 || !PAGE_NAMES.includes(body.page_name)) return response(400);
    const token = process.env.VITE_POSTHOG_KEY ?? DEFAULT_PROJECT_TOKEN;
    if (!token) return response(503);

    const day = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    // One shared counter label for everyone, deliberately NOT a visitor ID.
    // The timestamp is bucketed to KST midnight, not the visitor's access time.
    const event = {
      api_key: token,
      event: 'sebu_pageview_total',
      distinct_id: 'sebu-pageview-counter-v1',
      timestamp: `${day}T00:00:00+09:00`,
      properties: { page_name: body.page_name, day_kst: day, $process_person_profile: false, $geoip_disable: true, $is_server: true },
    };
    // Construct a new body and headers. Never forward IP, UA, referrer, cookies,
    // credentials, browser IDs, raw URLs or the incoming request to PostHog.
    const upstream = await fetch('https://us.i.posthog.com/i/v0/e/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(event),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    return response(upstream.ok ? 204 : 502);
  } catch (error) {
    return response(error instanceof SyntaxError ? 400 : 502);
  }
}
