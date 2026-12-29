import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { pageName } from './pages';

// Independent of the consent-gated SDK. No storage, identifiers, URL, or device data.
export async function countPageView(pathname) {
  if (!import.meta.env.PROD || window.location.hostname !== 'www.sebu.kr') return false;
  try {
    const response = await fetch('/sebu-pulse/total/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      body: JSON.stringify({ page_name: pageName(pathname) }),
    });
    return response.ok;
  } catch { return false; }
}

export function usePageTotals() {
  const { pathname } = useLocation();
  const lastPath = useRef(null);
  useEffect(() => {
    // StrictMode and query/hash changes must not count another page load.
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    void countPageView(pathname);
  }, [pathname]);
}
