// Public, write-only token: this value is intentionally shipped in the browser.
// An environment override selects another project; an empty override disables capture.
export function projectToken() {
  return import.meta.env.VITE_POSTHOG_KEY ?? 'phc_zUzhxUrpcxUHEwkrckSjYqZzQUbfKyQDxKm96Nuppssn';
}

export function rewriteIngestionPath(url) {
  const paths = {
    '/sebu-pulse/i/v0/e/': '/sebu-pulse/submit/',
    '/sebu-pulse/e/': '/sebu-pulse/submit-legacy/',
    '/sebu-pulse/s/': '/sebu-pulse/frames/',
  };
  url.pathname = paths[url.pathname] || url.pathname;
  return url;
}
