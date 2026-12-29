// Only explicitly approved, non-personal properties can leave this module.
const COMMON = { page_name: ['home', 'search', 'colleges', 'login', 'mypage', 'reviews', 'review_detail', 'review_write', 'privacy', 'terms', 'other'], device_layout: ['mobile', 'desktop'] };
const CONTEXT = { device_type: ['desktop', 'mobile', 'tablet'] };
const ID = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : undefined;
const COUNT = (value) => Number.isSafeInteger(value) && value >= 0 ? value : undefined;
const BOOL = (value) => typeof value === 'boolean' ? value : undefined;
const SCHEMAS = {
  sebu_page_viewed: COMMON,
  $pageview: COMMON,
  sebu_search_submitted: { has_keyword: BOOL, result_count: COUNT, filter_count: COUNT },
  sebu_filter_applied: { filter_type: ['colleges', 'recruitmentStatus', 'categoryIds', 'fieldIds', 'hasWebsite'], result_count: COUNT },
  sebu_lab_detail_viewed: { laboratory_id: ID },
  sebu_reviews_viewed: { laboratory_id: ID, review_count: COUNT },
  sebu_login_prompted: { trigger: ['bookmark', 'review'] },
  sebu_bookmark_added: { laboratory_id: ID },
  sebu_bookmark_removed: { laboratory_id: ID },
  sebu_review_write_started: { laboratory_id: ID },
  sebu_review_submitted: { laboratory_id: ID },
};

export function safeProperties(event, properties = {}) {
  if (!SCHEMAS[event]) return null;
  const schema = { ...CONTEXT, ...SCHEMAS[event] };
  return Object.fromEntries(Object.entries(schema).flatMap(([key, rule]) => {
    const value = typeof rule === 'function' ? rule(properties[key]) : rule.includes(properties[key]) ? properties[key] : undefined;
    return value === undefined ? [] : [[key, value]];
  }));
}

export function pageName(pathname, mobile = false) {
  if (pathname === '/') return mobile ? 'search' : 'home';
  if (/^\/community\/labs\/\d+\/write\/?$/.test(pathname)) return 'review_write';
  if (/^\/community\/labs\/\d+\/?$/.test(pathname)) return 'review_detail';
  const names = { '/search': 'search', '/colleges': 'colleges', '/login': 'login', '/mypage': 'mypage', '/community/labs': 'reviews', '/privacy': 'privacy', '/terms': 'terms' };
  return names[pathname] || 'other';
}

// Strip SDK-added URLs, titles, referrers, user profiles and unexpected events.
export function sanitizeEvent(event) {
  const approved = safeProperties(event.event, event.properties);
  if (!approved) return null;
  const internal = {};
  // `token` is the public PostHog project key, not the user's auth token.
  // The SDK drops every event if a before_send hook removes it.
  for (const key of ['token', 'distinct_id', '$device_id', '$session_id', '$window_id', '$lib', '$lib_version']) {
    if (event.properties?.[key] !== undefined) internal[key] = event.properties[key];
  }
  const properties = { ...approved, ...internal, $process_person_profile: false, $geoip_disable: true };
  const devices = { desktop: 'Desktop', mobile: 'Mobile', tablet: 'Tablet' };
  if (approved.device_type) properties.$device_type = devices[approved.device_type];
  if (event.event === '$pageview') {
    const routes = { home: '/', search: '/search', colleges: '/colleges', login: '/login', mypage: '/mypage', reviews: '/community/labs', review_detail: '/community/labs/:id', review_write: '/community/labs/:id/write', privacy: '/privacy', terms: '/terms', other: '/other' };
    properties.$pathname = routes[approved.page_name] || '/other';
    properties.$current_url = `https://www.sebu.kr${properties.$pathname}`;
    properties.$host = 'www.sebu.kr';
  }
  return { ...event, properties };
}
