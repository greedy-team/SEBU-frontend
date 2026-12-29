// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import middleware from '../../middleware';

const request = (body = { page_name: 'search' }, headers = {}, url = 'https://www.sebu.kr/sebu-pulse/total/') => new Request(url, {
  method: 'POST', headers: { origin: 'https://www.sebu.kr', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
});
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-29T15:05:42Z')); vi.stubEnv('VITE_POSTHOG_KEY', 'phc_test_public'); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('counts a page without forwarding any visitor identity, device, credentials or exact time', async () => {
  const send = vi.fn().mockResolvedValue(new Response('{"status":"Ok"}', { status: 200 }));
  vi.stubGlobal('fetch', send);
  expect((await middleware(request(undefined, { cookie: 'access_token=private', authorization: 'Bearer private', 'x-forwarded-for': '127.0.0.1', 'user-agent': 'private device', referer: 'https://www.sebu.kr/?keyword=private' }))).status).toBe(204);
  const [target, options] = send.mock.calls[0];
  expect(target).toBe('https://us.i.posthog.com/i/v0/e/');
  expect(options.headers).toEqual({ 'content-type': 'application/json' });
  const event = JSON.parse(options.body);
  expect(event).toEqual({ api_key: 'phc_test_public', event: 'sebu_pageview_total', distinct_id: 'sebu-pageview-counter-v1', timestamp: '2026-12-30T00:00:00+09:00', properties: { page_name: 'search', day_kst: '2026-12-30', $process_person_profile: false, $geoip_disable: true, $is_server: true } });
  expect(options.body).not.toMatch(/private|127\.0\.0\.1|session|device_id/);
  expect((await middleware(request({ page_name: 'home' }, { 'x-forwarded-for': '127.0.0.2' }))).status).toBe(204);
  expect(JSON.parse(send.mock.calls[1][1].body).distinct_id).toBe(event.distinct_id);
});

it.each([{ page_name: 'search', distinct_id: 'private' }, { page_name: '/search?keyword=private' }, { page_name: 'search', email: 'private' }, null, ['search']])('rejects anything other than a page category: %j', async (body) => {
  const send = vi.fn(); vi.stubGlobal('fetch', send);
  expect((await middleware(request(body))).status).toBe(400);
  expect(send).not.toHaveBeenCalled();
});

it('rejects cross-origin, preview and query-string requests', async () => {
  const send = vi.fn(); vi.stubGlobal('fetch', send);
  expect((await middleware(request(undefined, { origin: 'https://other.example' }))).status).toBe(403);
  expect((await middleware(request(undefined, { origin: 'https://preview.vercel.app' }, 'https://preview.vercel.app/sebu-pulse/total/'))).status).toBe(403);
  expect((await middleware(request(undefined, {}, 'https://www.sebu.kr/sebu-pulse/total/?email=private'))).status).toBe(404);
  expect(send).not.toHaveBeenCalled();
});

it('contains transport failures without echoing request data or logging it', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private request')));
  const response = await middleware(request());
  expect(response.status).toBe(502);
  expect(await response.text()).toBe('');
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});
