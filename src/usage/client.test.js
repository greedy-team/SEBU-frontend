// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
const sdk = vi.hoisted(() => ({ capture: vi.fn(), opt_in_capturing: vi.fn(), opt_out_capturing: vi.fn(), stopSessionRecording: vi.fn(), startSessionRecording: vi.fn() }));
const init = vi.hoisted(() => vi.fn());
vi.mock('posthog-js', () => ({ default: { init } }));
let analytics;

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  localStorage.clear();
  vi.stubEnv('PROD', true);
  vi.stubEnv('VITE_POSTHOG_KEY', 'public-project-token');
  vi.stubGlobal('window', { location: { hostname: 'www.sebu.kr', pathname: '/search' }, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('navigator', { doNotTrack: '0', globalPrivacyControl: false });
  init.mockReturnValue(sdk);
  analytics = await import('./client');
});

describe('analytics consent and environment', () => {
  it('does not initialize the SDK or send before consent or after rejection', async () => {
    expect(await analytics.track('sebu_page_viewed', { page_name: 'home' })).toBe(false);
    analytics.setConsent(false);
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    expect(init).not.toHaveBeenCalled();
    expect(sdk.capture).not.toHaveBeenCalled();
  });
  it('sends only approved fields after consent, opts out on withdrawal, and permits later reconsent', async () => {
    analytics.setConsent(true);
    expect(await analytics.track('sebu_bookmark_added', { laboratory_id: 42, email: 'private' })).toBe(true);
    expect(sdk.capture).toHaveBeenCalledWith('sebu_bookmark_added', { laboratory_id: 42, device_type: 'desktop', is_authenticated: false });
    expect(init.mock.calls[0][1]).toMatchObject({ autocapture: false, capture_pageview: false, disable_session_recording: true, person_profiles: 'never', ip: true });
    analytics.setConsent(false);
    expect(sdk.opt_out_capturing).toHaveBeenCalledOnce();
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    analytics.setConsent(true);
    expect(await analytics.track('sebu_login_succeeded')).toBe(true);
  });
  it.each(['localhost', 'preview.vercel.app', 'sebu.kr'])('excludes %s even after consent', async (hostname) => {
    window.location.hostname = hostname;
    analytics.setConsent(true);
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    expect(init).not.toHaveBeenCalled();
  });
  it('respects DNT/GPC and missing project configuration', async () => {
    analytics.setConsent(true);
    navigator.doNotTrack = '1';
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    navigator.doNotTrack = '0';
    navigator.globalPrivacyControl = true;
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    navigator.globalPrivacyControl = false;
    vi.stubEnv('VITE_POSTHOG_KEY', '');
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
    expect(init).not.toHaveBeenCalled();
  });
  it('cancels a pending initialization after consent is withdrawn', async () => {
    analytics.setConsent(true);
    const pending = analytics.track('sebu_login_succeeded');
    analytics.setConsent(false);
    expect(await pending).toBe(false);
    expect(sdk.capture).not.toHaveBeenCalled();
  });
  it('does not let SDK failures break product actions', async () => {
    init.mockImplementation(() => { throw new Error('SDK unavailable'); });
    analytics.setConsent(true);
    expect(await analytics.track('sebu_login_succeeded')).toBe(false);
  });
  it('requires separate replay consent and stops when entering a sensitive route', async () => {
    analytics.setConsent(true);
    await analytics.track('sebu_page_viewed', { page_name: 'search' });
    await analytics.syncReplay();
    expect(sdk.startSessionRecording).not.toHaveBeenCalled();
    analytics.setConsent(true, true);
    await analytics.syncReplay();
    expect(sdk.startSessionRecording).toHaveBeenCalled();
    const beforeSend = init.mock.calls[0][1].before_send;
    const snapshot = { event: '$snapshot', properties: { '$snapshot_data': [1], '$session_id': 'anonymous', '$current_url': 'private' } };
    expect(beforeSend(snapshot).properties).toEqual({ '$snapshot_data': [1], '$session_id': 'anonymous' });
    window.location.pathname = '/login';
    await analytics.syncReplay();
    expect(sdk.stopSessionRecording).toHaveBeenCalled();
    expect(beforeSend(snapshot)).toBeNull();
    window.location.pathname = '/search';
    analytics.setConsent(true, false);
    expect(beforeSend(snapshot)).toBeNull();
  });
  it('sends normalized standard pageviews for the built-in overview', async () => {
    analytics.setConsent(true);
    await analytics.track('sebu_page_viewed', { page_name: 'review_detail', email: 'private' });
    const standard = sdk.capture.mock.calls.find(([event]) => event === '$pageview');
    expect(standard).toBeDefined();
    const sanitized = init.mock.calls[0][1].before_send({ event: standard[0], properties: { ...standard[1], '$current_url': 'https://www.sebu.kr/community/labs/42?token=secret' } });
    expect(sanitized.properties.$current_url).toBe('https://www.sebu.kr/community/labs/:id');
    expect(sanitized.properties.$device_type).toBe('Desktop');
    expect(sanitized.properties.email).toBeUndefined();
  });
});
