// Public, write-only token: this value is intentionally shipped in the browser.
// An environment override selects another project; an empty override disables capture.
export function projectToken() {
  return import.meta.env.VITE_POSTHOG_KEY ?? 'phc_zUzhxUrpcxUHEwkrckSjYqZzQUbfKyQDxKm96Nuppssn';
}
