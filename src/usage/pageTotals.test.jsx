// @vitest-environment jsdom
import { StrictMode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { countPageView, usePageTotals } from './pageTotals';

const state = vi.hoisted(() => ({ location: { pathname: '/search', key: 'first' } }));
vi.mock('react-router-dom', () => ({ useLocation: () => state.location }));
beforeEach(() => {
  vi.stubEnv('PROD', true);
  vi.stubGlobal('window', { location: { hostname: 'www.sebu.kr' } });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  state.location = { pathname: '/search', key: 'first' };
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it.each(['unset', 'declined', 'accepted'])('counts under %s consent without touching identifiers or sending cookies', async (consent) => {
  if (consent !== 'unset') localStorage.setItem('sebu.analytics-consent.v1', consent);
  expect(await countPageView('/community/labs/42')).toBe(true);
  expect(fetch).toHaveBeenCalledWith('/sebu-pulse/total/', expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer', body: '{"page_name":"review_detail"}' }));
  expect(Object.keys(localStorage)).toEqual(consent === 'unset' ? [] : ['sebu.analytics-consent.v1']);
});

it('counts once under StrictMode, ignores query-state changes, and counts a later return', async () => {
  const { rerender } = renderHook(usePageTotals, { wrapper: StrictMode });
  await act(async () => {});
  expect(fetch).toHaveBeenCalledTimes(1);
  state.location = { pathname: '/search', key: 'second', search: '?keyword=private' };
  rerender();
  expect(fetch).toHaveBeenCalledTimes(1);
  state.location = { pathname: '/colleges', key: 'third' };
  rerender();
  state.location = { pathname: '/search', key: 'fourth' };
  rerender();
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('does not count previews and contains network errors', async () => {
  window.location.hostname = 'preview.vercel.app';
  expect(await countPageView('/')).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
  window.location.hostname = 'www.sebu.kr';
  fetch.mockRejectedValue(new Error('unavailable'));
  expect(await countPageView('/')).toBe(false);
});
