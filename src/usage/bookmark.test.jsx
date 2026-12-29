// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { useLabBookmark } from '../hooks/useLabBookmark';
import { queryClient } from '../api/queryClient';
import { useAuthStore } from '../store/authStore';
import { addLabBookmark, removeLabBookmark } from '../api/bookmarkApi';
import { track } from './client';
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('../api/bookmarkApi', () => ({ addLabBookmark: vi.fn(), removeLabBookmark: vi.fn() }));
vi.mock('./client', () => ({ track: vi.fn().mockResolvedValue(true) }));
const wrapper = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;

beforeEach(() => {
  vi.clearAllMocks();
  queryClient.clear();
  useAuthStore.getState().setAuth({ id: 1 });
  queryClient.setQueryData(['laboratories'], [{ id: 42, bookmarked: false, bookmarkCount: 0 }]);
});

it('counts a bookmark only after the API succeeds, not during optimistic updates', async () => {
  let finish;
  addLabBookmark.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const { result } = renderHook(() => useLabBookmark({ id: 42, bookmarked: false }), { wrapper });
  act(() => result.current.toggleBookmark());
  await waitFor(() => expect(addLabBookmark).toHaveBeenCalledWith(42));
  expect(track).not.toHaveBeenCalledWith('sebu_bookmark_added', expect.anything());
  await act(async () => { finish({}); });
  await waitFor(() => expect(track).toHaveBeenCalledWith('sebu_bookmark_added', { laboratory_id: 42 }));
});

it('rolls back a failed bookmark without recording success', async () => {
  addLabBookmark.mockRejectedValue(new Error('failure containing private request text'));
  const { result } = renderHook(() => useLabBookmark({ id: 42, bookmarked: false }), { wrapper });
  act(() => result.current.toggleBookmark());
  await waitFor(() => expect(queryClient.getQueryData(['laboratories'])[0].bookmarked).toBe(false));
  expect(track).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalledWith('sebu_bookmark_added', expect.anything());
  expect(queryClient.getQueryData(['laboratories'])[0].bookmarked).toBe(false);
});

it('records removal separately and redirects anonymous users without sending a save event', async () => {
  removeLabBookmark.mockResolvedValue({});
  const { result } = renderHook(() => useLabBookmark({ id: 42, bookmarked: true }), { wrapper });
  act(() => result.current.toggleBookmark());
  await waitFor(() => expect(track).toHaveBeenCalledWith('sebu_bookmark_removed', { laboratory_id: 42 }));
  await act(async () => useAuthStore.getState().clearAuth());
  vi.clearAllMocks();
  act(() => result.current.toggleBookmark());
  expect(track).toHaveBeenCalledWith('sebu_login_prompted', { trigger: 'bookmark' });
  expect(addLabBookmark).not.toHaveBeenCalled();
  expect(removeLabBookmark).not.toHaveBeenCalled();
});
