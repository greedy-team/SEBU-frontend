import { describe, expect, it } from 'vitest';
import { deviceType, maskReplayAttribute, maskReplayRequest, replayRouteAllowed } from './replay';

describe('session replay privacy', () => {
  it('allows public V1 screens and excludes account, forms and unknown routes', () => {
    for (const path of ['/', '/search', '/colleges', '/community/labs', '/community/labs/42']) expect(replayRouteAllowed(path)).toBe(true);
    for (const path of ['/login', '/mypage', '/community/labs/42/write', '/terms', '/privacy', '/unknown']) expect(replayRouteAllowed(path)).toBe(false);
  });
  it('strips URL secrets and excludes API/third-party requests from replay', () => {
    expect(maskReplayRequest({ name: 'https://www.sebu.kr/search?keyword=private#token', requestBody: 'password', requestHeaders: { authorization: 'secret' } })).toMatchObject({ name: 'https://www.sebu.kr/search', requestBody: undefined, requestHeaders: undefined });
    for (const name of ['https://www.sebu.kr/api/v1/me', 'https://www.sebu.kr/login', 'https://other.example/search', 'invalid']) expect(maskReplayRequest({ name })).toBeNull();
  });
  it('preserves layout but masks attributes that may contain private text or image URLs', () => {
    expect(maskReplayAttribute('class', 'flex p-4')).toBe('flex p-4');
    expect(maskReplayAttribute('style', 'width: 30px')).toBe('width: 30px');
    expect(maskReplayAttribute('style', 'background:url(private-image)')).toBe('');
    for (const name of ['href', 'src', 'title', 'alt', 'value', 'aria-label', 'data-email']) expect(maskReplayAttribute(name, 'private')).toBe('');
  });
  it('classifies devices without transmitting the raw user agent', () => {
    expect(deviceType('iPhone Mobile')).toBe('mobile');
    expect(deviceType('Android Tablet')).toBe('tablet');
    expect(deviceType('Windows Chrome')).toBe('desktop');
  });
});
