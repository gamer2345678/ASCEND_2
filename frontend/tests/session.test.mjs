import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, advance, secondsLeft } from '../src/session.mjs';
import { workouts } from '../src/workouts.mjs';

function setup() {
  return newSession(workouts[0], [
    { exerciseId: 'push-up', target: 8, sets: 2 },
    { exerciseId: 'plank', target: 20, sets: 1 },
  ], 1000);
}
const act = (s, type, at = 1000, fields = {}) => advance(s, { type, ...fields }, at);

test('preparation is snapshotted and a single tap logs the prescribed set', () => {
  const slots = [{ exerciseId: 'floor-press', target: 9, sets: 2 }];
  const s = newSession(workouts[0], slots, 1000);
  slots[0].target = 20;
  const next = act(s, 'complete');
  assert.deepEqual(next.log[0], { exerciseId: 'floor-press', set: 1, amount: 9, unit: 'reps', kg: null });
  assert.equal(next.phase, 'rest');
  assert.equal(next.set, 2);
  assert.equal(act(next, 'complete'), next);
});

test('rest can be adjusted, paused, serialized and recovered', () => {
  let s = act(setup(), 'complete');
  s = act(s, 'adjust', 11000, { delta: -15 });
  assert.equal(secondsLeft(s, 11000), 35);
  s = act(s, 'pause', 16000);
  s = JSON.parse(JSON.stringify(s));
  assert.equal(secondsLeft(s, 200000), 30);
  assert.equal(act(s, 'complete'), s);
  s = act(s, 'resume', 200000);
  assert.equal(secondsLeft(s, 201000), 29);
  assert.equal(act(s, 'tick', 231000).phase, 'work');
});

test('timed sets require an explicit start, survive relaunch and await confirmation at zero', () => {
  let s = act(setup(), 'skip');
  assert.equal(s.skipped.length, 1);
  assert.equal(s.index, 1);
  assert.equal(act(s, 'complete'), s);
  s = act(s, 'timer');
  assert.equal(secondsLeft(s, 6000), 15);
  assert.equal(act(s, 'complete', 6000), s);
  s = JSON.parse(JSON.stringify(s));
  s = act(s, 'complete', 22000);
  assert.equal(s.phase, 'summary');
  assert.equal(s.log[0].amount, 20);
  assert.equal(s.log[0].unit, 'seconds');
});

test('last set advances the exercise, corrections are recorded independently', () => {
  let s = act(setup(), 'complete', 1000, { reps: 6, kg: 2.5 });
  assert.equal(s.log[0].amount, 6);
  assert.equal(s.log[0].kg, 2.5);
  s = act(act(s, 'endRest'), 'complete');
  assert.equal(s.index, 1);
  assert.equal(s.set, 1);
  assert.equal(s.log[1].kg, null);
  assert.throws(() => act(setup(), 'complete', 1000, { reps: 1.5 }));
});

test('exit retains partial results; pain reporting does not set difficulty', () => {
  let s = act(act(setup(), 'complete'), 'exit');
  assert.equal(s.log.length, 1);
  assert.equal(s.reason, 'ended early');
  s = act(s, 'pain');
  assert.equal(s.difficulty, null);
  s = act(s, 'difficulty', 1000, { value: 'Just right' });
  assert.equal(s.pain, true);
  assert.equal(s.difficulty, 'Just right');
});
