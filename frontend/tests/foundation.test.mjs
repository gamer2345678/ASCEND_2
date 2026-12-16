import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeDestination, usesDarkPalette } from '../src/navigation.mjs';

test('short drags settle, deliberate drags and flicks advance one page', () => {
  assert.equal(swipeDestination(0, -20, -0.1, 400), 0);
  assert.equal(swipeDestination(0, -120, -0.1, 400), 1);
  assert.equal(swipeDestination(2, 24, 0.7, 400), 1);
});

test('swiping past either end stays on the current page', () => {
  assert.equal(swipeDestination(2, -200, -1, 400), 2);
  assert.equal(swipeDestination(0, 200, 1, 400), 0);
});

test('System follows the phone while explicit choices take precedence', () => {
  for (const system of ['light', 'dark', null]) {
    assert.equal(usesDarkPalette('System', system), system === 'dark');
    assert.equal(usesDarkPalette('Dark', system), true);
    assert.equal(usesDarkPalette('Light', system), false);
  }
});
