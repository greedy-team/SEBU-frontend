import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { getConsent, subscribeConsent, track } from './client';

const recordedSearches = new Set();

export function useViewEvent(event, properties, ready = true) {
  const location = useLocation();
  const sent = useRef('');
  const consent = useSyncExternalStore(subscribeConsent, getConsent);
  const payload = JSON.stringify(properties);
  const view = location.key;
  useEffect(() => {
    const key = `${view}:${event}:${JSON.parse(payload).laboratory_id ?? ''}`;
    if (!ready) return;
    // Do not replay an interaction that happened before consent or while opted out.
    if (consent !== 'accepted') { sent.current = key; return; }
    if (sent.current === key) return;
    if (event === 'sebu_search_submitted' && recordedSearches.has(key)) return;
    sent.current = key;
    if (event === 'sebu_search_submitted') recordedSearches.add(key);
    void track(event, JSON.parse(payload)).then((success) => {
      if (!success) {
        recordedSearches.delete(key);
        if (sent.current === key) sent.current = '';
      }
    });
  }, [view, event, ready, consent, payload]);
}
