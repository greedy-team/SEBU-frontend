// @vitest-environment jsdom
import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useViewEvent } from './useViewEvent';
const state = vi.hoisted(() => ({ location: { pathname: '/search', key: 'first' }, consent: 'accepted', listener: null, track: vi.fn() }));
vi.mock('react-router-dom', () => ({ useLocation: () => state.location }));
vi.mock('./client', () => ({ getConsent: () => state.consent, subscribeConsent: (listener) => { state.listener = listener; return () => {}; }, track: state.track }));

beforeEach(() => { state.track.mockReset().mockResolvedValue(true); state.consent = 'accepted'; state.location = { pathname: '/search', key: 'first' }; });

it('does not replay a pre-consent interaction when the user later opts in', async () => {
  state.consent = 'declined';
  const { rerender } = renderHook(() => useViewEvent('sebu_lab_detail_viewed', { laboratory_id: 42 }), { wrapper: StrictMode });
  await act(async () => {});
  expect(state.track).not.toHaveBeenCalled();
  state.consent = 'accepted';
  act(() => state.listener());
  expect(state.track).not.toHaveBeenCalled();
  state.location = { pathname: '/search', key: 'second' };
  rerender();
  expect(state.track).toHaveBeenCalledTimes(1);
});

it('records results once when ready, rather than recounting filter changes or refetches', async () => {
  const { rerender } = renderHook(({ count, ready }) => useViewEvent('sebu_search_submitted', { result_count: count }, ready), { initialProps: { count: 0, ready: false }, wrapper: StrictMode });
  expect(state.track).not.toHaveBeenCalled();
  rerender({ count: 5, ready: true });
  await act(async () => {});
  rerender({ count: 2, ready: true });
  expect(state.track).toHaveBeenCalledTimes(1);
  state.location = { pathname: '/search', key: 'new-search' };
  rerender({ count: 0, ready: true });
  expect(state.track).toHaveBeenCalledTimes(2);
  state.location = { pathname: '/search', key: 'first' };
  rerender({ count: 5, ready: true });
  expect(state.track).toHaveBeenCalledTimes(2);
});
