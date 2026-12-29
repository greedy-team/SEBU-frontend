import { expect, it } from 'vitest';
import { deviceType } from './device';

it.each([['Mozilla Windows', 'desktop'], ['iPhone Mobile', 'mobile'], ['Android Mobile', 'mobile'], ['iPad', 'tablet'], ['Android', 'tablet']])('reduces %s to the device bucket %s', (ua, bucket) => {
  expect(deviceType(ua)).toBe(bucket);
});
