// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Analytics from './Analytics';
import Footer from '../components/layout/Footer';
import { setConsent } from './client';

const state = vi.hoisted(() => ({ consent: 'unset', listeners: new Set() }));
vi.mock('./client', () => ({
  getConsent: () => state.consent,
  isAnalyticsAvailable: () => true,
  subscribeConsent: (listener) => { state.listeners.add(listener); return () => state.listeners.delete(listener); },
  setConsent: vi.fn((accepted) => { state.consent = accepted ? 'accepted' : 'declined'; state.listeners.forEach(listener => listener()); }),
}));
vi.mock('./pageTotals', () => ({ usePageTotals: vi.fn() }));

function Settings() {
  const [open, setOpen] = useState(false);
  return <MemoryRouter><Analytics settingsOpen={open} onClose={() => setOpen(false)} /><Footer onOpenUsageSettings={() => setOpen(true)} /></MemoryRouter>;
}
beforeEach(() => {
  state.consent = 'unset';
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

it('offers equally accessible allow and reject choices without a modal or recording option', () => {
  render(<Settings />);
  const banner = screen.getByRole('region', { name: '선택적 사용 통계' });
  expect(banner.className).not.toMatch(/fixed|absolute/);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(screen.getByRole('button', { name: '허용' })).toBeDefined();
  expect(screen.getByText('더 편리한 SEBU를 위해 검색·클릭 통계를 활용해도 될까요?')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: '허용 안 함' }));
  expect(setConsent).toHaveBeenCalledWith(false);
  expect(screen.queryByRole('region', { name: '선택적 사용 통계' })).toBeNull();
});

it('remembers an existing choice and lets the footer reopen settings and withdraw', () => {
  state.consent = 'accepted';
  render(<Settings />);
  expect(screen.queryByRole('region', { name: '선택적 사용 통계' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '사용 통계 설정' }));
  expect(document.activeElement).toBe(screen.getByRole('region', { name: '선택적 사용 통계' }));
  fireEvent.click(screen.getByRole('button', { name: '동의 철회' }));
  expect(setConsent).toHaveBeenCalledWith(false);
  expect(screen.queryByRole('region', { name: '선택적 사용 통계' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '사용 통계 설정' }));
  act(() => fireEvent.click(screen.getByRole('button', { name: '허용' })));
  expect(setConsent).toHaveBeenLastCalledWith(true);
});
