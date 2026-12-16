import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, restore, toggle, validate } from '../src/onboarding.mjs';

test('optional measurements allow blanks and decimal measurements but reject invalid input', () => {
  assert.equal(validate(blank, 0), '');
  assert.equal(validate({ ...blank, height: '172.5' }, 0), '');
  for (const age of ['-1', '20.5', '200', 'abc']) assert.ok(validate({ ...blank, age }, 0));
});

test('goals require a primary goal and the secondary goal must differ', () => {
  assert.ok(validate(blank, 1));
  assert.equal(validate({ ...blank, primary: 'strength' }, 1), '');
  assert.ok(validate({ ...blank, primary: 'strength', secondary: 'strength' }, 1));
});

test('assessment supports skipping, zero reps and positive whole-number estimates', () => {
  assert.equal(validate(blank, 2), '');
  assert.equal(validate({ ...blank, pushups: '0', plank: '120' }, 2), '');
  assert.ok(validate({ ...blank, squats: '-2' }, 2));
});

test('equipment, training days and supported session length are required', () => {
  assert.deepEqual(toggle(toggle(['bodyweight'], 'bar'), 'bar'), ['bodyweight']);
  assert.ok(validate({ ...blank, equipment: [] }, 3));
  assert.ok(validate(blank, 4));
  assert.ok(validate({ ...blank, minutes: '20' }, 5));
});

test('draft and completion round-trip, invalid prerequisites resume at their step', () => {
  const completed = { ...blank, primary: 'strength', days: ['mon'], minutes: '15', step: 7, complete: true };
  assert.deepEqual(restore(JSON.parse(JSON.stringify(completed))), completed);
  assert.deepEqual(restore({ ...blank, step: 1 }), { ...blank, step: 1 });
  const damaged = restore({ ...completed, days: ['unknown'] });
  assert.equal(damaged.step, 4);
  assert.equal(damaged.complete, false);
  assert.throws(() => restore({ version: 2 }));
});
