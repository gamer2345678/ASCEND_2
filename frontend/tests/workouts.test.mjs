import assert from 'node:assert/strict';
import test from 'node:test';
import { alternatives, byId, exercises, restoreSlots, searchExercises, validSlot, workouts } from '../src/workouts.mjs';

test('all sample slots use known exercises and valid targets', () => {
  assert.equal(Object.keys(byId).length, exercises.length);
  for (const workout of workouts) workout.slots.forEach((entry, i) => assert.ok(validSlot(workout, i, entry)));
});
test('exercise search combines equipment, muscle and case-insensitive text', () => {
  assert.deepEqual(searchExercises(' ROW ', 'Back', 'Dumbbells').map(e => e.id), ['row']);
  assert.deepEqual(searchExercises('row', 'Chest', 'Dumbbells'), []);
  assert.equal(searchExercises('', '', '').length, exercises.length);
});
test('substitutions preserve muscle group and target unit', () => {
  const upper = workouts[0];
  assert.deepEqual(alternatives(upper, 0).map(e => e.id), ['push-up', 'floor-press']);
  assert.ok(!validSlot(upper, 2, { exerciseId: 'arm-circle', sets: 1, target: 20 }));
});
test('restore keeps valid saved slots and repairs invalid or missing entries independently', () => {
  const workout = workouts[0];
  const change = { exerciseId: 'floor-press', sets: 2, target: 12 };
  const slots = restoreSlots(workout, JSON.parse(JSON.stringify([change, { ...workout.slots[1], sets: -2 }])));
  assert.deepEqual(slots, [change, ...workout.slots.slice(1)]);
  assert.equal(workout.slots[0].exerciseId, 'push-up');
  for (const target of [0, 101, 1.5, '8']) assert.ok(!validSlot(workout, 0, { ...change, target }));
});
