export const PAGE_NAMES = ['home', 'search', 'colleges', 'login', 'mypage', 'reviews', 'review_detail', 'review_write', 'privacy', 'terms', 'other'];

export function pageName(pathname, mobile = false) {
  if (pathname === '/') return mobile ? 'search' : 'home';
  if (/^\/community\/labs\/\d+\/write\/?$/.test(pathname)) return 'review_write';
  if (/^\/community\/labs\/\d+\/?$/.test(pathname)) return 'review_detail';
  const names = { '/search': 'search', '/colleges': 'colleges', '/login': 'login', '/mypage': 'mypage', '/community/labs': 'reviews', '/privacy': 'privacy', '/terms': 'terms' };
  return names[pathname] || 'other';
}
