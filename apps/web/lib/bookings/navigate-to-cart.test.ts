import assert from 'node:assert/strict';
import test from 'node:test';
import {
  navigateToBookingCart,
  shouldUseHardBookingNavigation,
} from './navigate-to-cart';

test('shouldUseHardBookingNavigation is false without window', () => {
  assert.equal(shouldUseHardBookingNavigation(), false);
});

test('navigateToBookingCart uses soft push when hard nav is not required', () => {
  const pushes: string[] = [];
  navigateToBookingCart('/booking/cart?kind=activity_schedule', {
    push: (href) => {
      pushes.push(href);
    },
  });
  assert.deepEqual(pushes, ['/booking/cart?kind=activity_schedule']);
});
