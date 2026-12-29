// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import middleware, { config } from '../../middleware';
import { rewriteIngestionPath } from './project';

afterEach(() => vi.unstubAllGlobals());

it('forwards event bodies while stripping school credentials and response cookies', async () => {
  const transport = vi.fn().mockResolvedValue(new Response('ok', { status: 200, headers: { 'content-type': 'application/json', 'set-cookie': 'private=1', 'content-encoding': 'gzip' } }));
  vi.stubGlobal('fetch', transport);
  const response = await middleware(new Request('https://www.sebu.kr/sebu-pulse/submit/?retry_count=1', { method: 'POST', headers: { 'content-type': 'application/json', cookie: 'access_token=private', authorization: 'Bearer private-school-token', origin: 'https://www.sebu.kr', 'x-forwarded-for': '127.0.0.1', 'x-vercel-forwarded-for': '127.0.0.2' }, body: '{"event":"test"}' }));
  const [target, options] = transport.mock.calls[0];
  expect(target.href).toBe('https://us.i.posthog.com/i/v0/e/?retry_count=1');
  expect(options.headers.has('cookie')).toBe(false);
  expect(options.headers.has('authorization')).toBe(false);
  expect(options.headers.has('x-forwarded-for')).toBe(false);
  expect(options.headers.has('x-vercel-forwarded-for')).toBe(false);
  expect(options.headers.get('content-type')).toBe('application/json');
  expect(new TextDecoder().decode(options.body)).toBe('{"event":"test"}');
  expect(response.status).toBe(200);
  expect(response.headers.has('set-cookie')).toBe(false);
  expect(response.headers.has('content-encoding')).toBe(false);
  expect(config.matcher).toBe('/sebu-pulse/:path*');
});

it('uses the asset origin for config and only forwards PostHog public authorization', async () => {
  const transport = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', transport);
  await middleware(new Request('https://www.sebu.kr/sebu-pulse/array/phc_public/config', { headers: { authorization: 'Bearer phc_public', cookie: 'private=1' } }));
  expect(transport.mock.calls[0][0].origin).toBe('https://us-assets.i.posthog.com');
  expect(transport.mock.calls[0][1].headers.has('authorization')).toBe(false);
  await middleware(new Request('https://www.sebu.kr/sebu-pulse/e/', { method: 'POST', headers: { authorization: 'Bearer phc_public' }, body: '{}' }));
  expect(transport.mock.calls[1][1].headers.get('authorization')).toBe('Bearer phc_public');
});

it('rejects unknown paths and cross-origin posts without touching upstream', async () => {
  const transport = vi.fn();
  vi.stubGlobal('fetch', transport);
  expect((await middleware(new Request('https://www.sebu.kr/sebu-pulse/api/users'))).status).toBe(404);
  expect((await middleware(new Request('https://www.sebu.kr/sebu-pulse/e/', { method: 'POST', headers: { origin: 'https://other.example' } }))).status).toBe(403);
  expect(transport).not.toHaveBeenCalled();
});

it.each(['/s/', '/i/v0/s/', '/frames/', '/static/recorder.js', '/flags/'])('rejects recording and unused SDK endpoint %s', async (path) => {
  const transport = vi.fn();
  vi.stubGlobal('fetch', transport);
  expect((await middleware(new Request(`https://www.sebu.kr/sebu-pulse${path}`, { method: 'POST' }))).status).toBe(404);
  expect(transport).not.toHaveBeenCalled();
});

it('handles upstream errors with a bounded failure response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('upstream unavailable')));
  expect((await middleware(new Request('https://www.sebu.kr/sebu-pulse/e/', { method: 'POST', body: '{}' }))).status).toBe(502);
});

it('rewrites SDK paths while preserving query parameters and upstream protocol', () => {
  const rewritten = rewriteIngestionPath(new URL('https://www.sebu.kr/sebu-pulse/i/v0/e/?retry_count=1'));
  expect(rewritten.href).toBe('https://www.sebu.kr/sebu-pulse/submit/?retry_count=1');
  expect(rewriteIngestionPath(new URL('https://www.sebu.kr/sebu-pulse/e/')).pathname).toBe('/sebu-pulse/submit-legacy/');
  expect(rewriteIngestionPath(new URL('https://www.sebu.kr/sebu-pulse/array/phc_public/config')).pathname).toBe('/sebu-pulse/array/phc_public/config');
});
