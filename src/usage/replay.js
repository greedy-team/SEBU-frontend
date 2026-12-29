export function replayRouteAllowed(pathname) {
  return ['/', '/search', '/colleges', '/community/labs'].includes(pathname) || /^\/community\/labs\/\d+\/?$/.test(pathname);
}

export function maskReplayRequest(request) {
  // The SDK also calls this for page metadata; strip query/hash and unknown paths.
  try {
    const url = new URL(request.name);
    if (url.origin !== 'https://www.sebu.kr' || !replayRouteAllowed(url.pathname)) return null;
    return { ...request, name: url.origin + url.pathname, requestHeaders: undefined, responseHeaders: undefined, requestBody: undefined, responseBody: undefined };
  } catch { return null; }
}

export function maskReplayAttribute(name, value) {
  // Preserve authored layout; redact href/src/title/alt/data/aria values and form values.
  if ((name === 'class' || name === 'style') && !/url\s*\(|https?:|@import/i.test(value)) return value;
  if (['width', 'height'].includes(name) && /^\d+$/.test(value)) return value;
  return '';
}

export function deviceType(userAgent = '') {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return 'tablet';
  return /Mobi|iPhone|iPod/i.test(userAgent) ? 'mobile' : 'desktop';
}
