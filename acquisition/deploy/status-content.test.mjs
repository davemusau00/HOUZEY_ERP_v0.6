import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPublicLanding } from './status-content.mjs';

test('status recognizes the landing headline across line breaks and emphasis tags', () => {
  assert.equal(hasPublicLanding('<h1>Collect rent.<br>Reconcile cash.<br><em>Close the month.</em></h1>'), true);
  assert.equal(hasPublicLanding('<h1>Another site</h1>'), false);
});
