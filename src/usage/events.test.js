import { describe, expect, it } from 'vitest';
import { safeProperties, sanitizeEvent } from './events';
import { pageName } from './pages';

describe('analytics privacy boundary', () => {
  it('drops arbitrary strings, user identifiers, raw queries and extra nested data', () => {
    expect(safeProperties('sebu_search_submitted', { has_keyword: true, result_count: 0, filter_count: 2, keyword: 'private text', email: 'private@example.com', user: { id: 5 } })).toEqual({ has_keyword: true, result_count: 0, filter_count: 2 });
    expect(safeProperties('sebu_action_failed', { action: 'login', error_code: 'account=12345678' })).toBeNull();
    expect(safeProperties('sebu_login_succeeded', {})).toBeNull();
    expect(safeProperties('sebu_bookmark_added', { laboratory_id: '42' })).toEqual({ laboratory_id: 42 });
    expect(safeProperties('sebu_bookmark_added', { laboratory_id: 'private' })).toEqual({});
  });
  it('removes SDK-added URLs/referrers and profile data at the final send boundary', () => {
    const result = sanitizeEvent({ event: 'sebu_search_submitted', properties: { result_count: 25, page_name: 'search', device_layout: 'mobile', '$current_url': 'https://www.sebu.kr/?keyword=private', '$referrer': 'private', '$set': { email: 'private@example.com' }, distinct_id: 'anonymous-id', '$session_id': 'session' } });
    expect(result.properties).toEqual({ result_count: 25, distinct_id: 'anonymous-id', '$session_id': 'session', '$process_person_profile': false, '$geoip_disable': true });
    for (const event of ['$pageview', 'sebu_page_viewed', 'sebu_pageview_total']) expect(sanitizeEvent({ event, properties: {} })).toBeNull();
    expect(sanitizeEvent({ event: '$autocapture', properties: {} })).toBeNull();
    expect(sanitizeEvent({ event: '$snapshot', properties: { private: 'text' } })).toBeNull();
  });
  it('normalizes dynamic routes without transmitting route ids or query strings', () => {
    expect(pageName('/community/labs/42')).toBe('review_detail');
    expect(pageName('/community/labs/42/write')).toBe('review_write');
    expect(pageName('/', true)).toBe('search');
    expect(pageName('/', false)).toBe('home');
  });
  it('preserves the required public ingestion token while removing user credentials', () => {
    const properties = { token: 'phc_public_project', distinct_id: 'anonymous', access_token: 'private', authorization: 'private', cookie: 'private', email: 'private' };
    const normal = sanitizeEvent({ event: 'sebu_search_submitted', properties });
    expect(normal.properties).toEqual({ token: 'phc_public_project', distinct_id: 'anonymous', $process_person_profile: false, $geoip_disable: true });
    const replay = sanitizeEvent({ event: '$snapshot', properties: { ...properties, $snapshot_data: [] } }, true);
    expect(replay).toBeNull();
  });
  it('removes login and location properties and disables server location enrichment', () => {
    const result = sanitizeEvent({ event: 'sebu_search_submitted', properties: { is_authenticated: true, $ip: '127.0.0.1', $geoip_country_name: 'private', $geoip_disable: false, $device_type: 'unexpected', device_type: 'mobile' } });
    expect(result.properties).toEqual({ device_type: 'mobile', $device_type: 'Mobile', $process_person_profile: false, $geoip_disable: true });
  });
});
