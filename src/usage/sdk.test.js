// @vitest-environment jsdom
import { PostHog } from 'posthog-js';
import { expect, it, vi } from 'vitest';
import { sanitizeEvent } from './events';

it('passes the real SDK ingestion guard without sending private properties', () => {
  const sdk = new PostHog();
  // Exercise the actual public capture path, while replacing all network transport.
  vi.spyOn(sdk, '_send_request').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  sdk.init('phc_public_project', { api_host: 'https://invalid.example', before_send: sanitizeEvent, advanced_disable_flags: true, disable_external_dependency_loading: true, disable_session_recording: true, disable_surveys: true, autocapture: false, capture_pageview: false, capture_pageleave: false, capture_performance: false, capture_exceptions: false, person_profiles: 'never', persistence: 'memory', request_batching: false });
  const result = sdk.capture('sebu_search_submitted', { result_count: 24, keyword: 'private', access_token: 'private' });
  expect(result).not.toBeNull();
  expect(result.properties).toMatchObject({ token: 'phc_public_project', result_count: 24 });
  expect(result.properties).not.toHaveProperty('keyword');
  expect(result.properties).not.toHaveProperty('access_token');
  sdk.shutdown();
  warn.mockRestore();
});
