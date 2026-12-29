import { handlePageTotal } from './src/usage/pageTotalsServer.js';

// SDK clicks require consent; /total/ accepts only an identifier-free page category.
export const config = { matcher: '/sebu-pulse/:path*', runtime: 'nodejs' };

export default async function middleware(request) {
  const incoming = new URL(request.url);
  const incomingPath = incoming.pathname.slice('/sebu-pulse'.length);
  if (incomingPath === '/total/') return handlePageTotal(request);
  const path = ({ '/submit/': '/i/v0/e/', '/submit-legacy/': '/e/' })[incomingPath] || incomingPath;
  const assets = /^\/array\/ph[csx]_[\w-]+\/config\/?$/.test(path);
  const ingestion = /^\/(?:e|i\/v\d+\/e)\/?$/.test(path);
  if ((!assets && !ingestion) || !['GET', 'POST', 'OPTIONS'].includes(request.method)) {
    return new Response('Not found', { status: 404 });
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== incoming.origin) return new Response('Forbidden', { status: 403 });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });

  const target = new URL(assets ? 'https://us-assets.i.posthog.com' : 'https://us.i.posthog.com');
  target.pathname = path;
  target.search = incoming.search;
  // Build a new allowlisted header set. Never forward SEBU cookies or credentials.
  const headers = new Headers();
  for (const name of ['content-type', 'content-encoding', 'posthog-sdk-info', 'posthog-attempt', 'posthog-request-id', 'posthog-request-timestamp']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const publicAuth = request.headers.get('authorization');
  if (!assets && /^Bearer ph[csx]_/.test(publicAuth || '')) headers.set('authorization', publicAuth);

  try {
    const body = request.method === 'POST' ? await request.arrayBuffer() : undefined;
    if (body && body.byteLength > 3 * 1024 * 1024) return new Response('Too large', { status: 413 });
    const upstream = await fetch(target, { method: request.method, headers, body, redirect: 'error', signal: AbortSignal.timeout(10000) });
    const responseHeaders = new Headers();
    for (const name of ['content-type', 'cache-control', 'etag', 'last-modified', 'retry-after']) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    // fetch decodes compressed upstream responses; omit their original content-encoding/length.
    // Also omit set-cookie so analytics never changes the site's authentication cookies.
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return new Response('Analytics temporarily unavailable', { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
