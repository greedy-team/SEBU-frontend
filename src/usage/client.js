import { safeProperties, sanitizeEvent } from './events';
import { deviceType } from './device';
import { projectToken, rewriteIngestionPath } from './project';

const CONSENT_KEY = 'sebu.analytics-consent.v1';
let client;
let loading;
let generation = 0;
const listeners = new Set();

export function getConsent() {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'accepted' || value === 'declined' ? value : 'unset';
  } catch { return 'unset'; }
}

export function isAnalyticsAvailable() {
  return import.meta.env.PROD && window.location.hostname === 'www.sebu.kr' && Boolean(projectToken());
}

function permitted() {
  return isAnalyticsAvailable() && getConsent() === 'accepted' && navigator.doNotTrack !== '1' && navigator.globalPrivacyControl !== true;
}

async function getClient() {
  if (!permitted()) return null;
  if (client) return client;
  if (!loading) {
    const version = generation;
    loading = import('posthog-js').then(({ default: posthog }) => {
      if (version !== generation || !permitted()) return null;
      client = posthog.init(projectToken(), {
        api_host: '/sebu-pulse',
        rewriteRequestPath: rewriteIngestionPath,
        ui_host: 'https://us.posthog.com',
        persistence: 'localStorage',
        person_profiles: 'never',
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        capture_exceptions: false,
        capture_dead_clicks: false,
        capture_performance: false,
        rageclick: false,
        enable_heatmaps: false,
        disable_session_recording: true,
        disable_surveys: true,
        enable_recording_console_log: false,
        disable_external_dependency_loading: true,
        advanced_disable_feature_flags: true,
        save_referrer: false,
        save_campaign_params: false,
        respect_dnt: true,
        before_send: sanitizeEvent,
      });
      client?.opt_in_capturing({ captureEventName: false });
      return client;
    }).catch(() => null).finally(() => { loading = undefined; });
  }
  return loading;
}

export async function track(event, properties) {
  const safe = safeProperties(event, { ...properties, device_type: deviceType(navigator.userAgent) });
  if (!safe || !permitted()) return false;
  const version = generation;
  try {
    const sdk = await getClient();
    if (!sdk || version !== generation || !permitted()) return false;
    sdk.capture(event, safe);
    // Standard pageviews also populate PostHog's built-in product/web overview.
    if (event === 'sebu_page_viewed') sdk.capture('$pageview', safe);
    return true;
  } catch { return false; } // Analytics failures must not break product actions.
}

export function setConsent(accepted) {
  generation += 1;
  try { localStorage.setItem(CONSENT_KEY, accepted ? 'accepted' : 'declined'); } catch { /* fail closed */ }
  // Retire the previous recording choice. It can never enable recording again.
  try { localStorage.removeItem('sebu.replay-consent.v1'); } catch { /* optional cleanup */ }
  if (!accepted && client) {
    client.opt_out_capturing();
    client = undefined;
  }
  if (accepted && client) client.opt_in_capturing({ captureEventName: false });
  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener) {
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    generation += 1;
    if (getConsent() !== 'accepted' && client) {
      client.opt_out_capturing();
      client = undefined;
    }
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}
