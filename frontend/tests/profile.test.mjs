import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, restore, validate } from '../src/onboarding.mjs';
import { homeState, scheduledHome } from '../src/home.mjs';

const setup = { ...blank, step: 7, complete: true, days: ['mon', 'wed'], minutes: '30', primary: 'strength' };

test('existing onboarding records keep completion and gain local preference defaults', () => {
  const { displayName, guidance, reminders, reduceMotion, ...legacy } = setup;
  assert.deepEqual(restore(legacy), setup);
});
test('profile saves use the onboarding contract and preserve personal choices', () => {
  const changed = { ...setup, displayName: 'Sam', age: '24', secondary: 'fitness', notes: 'Quiet movements',
    equipment: ['dumbbells'], guidance: false, reminders: true, reduceMotion: true };
  assert.deepEqual(restore(JSON.parse(JSON.stringify(changed))), changed);
  assert.ok(validate({ ...changed, primary: 'fitness' }, 1));
  assert.ok(validate({ ...changed, days: [] }, 4));
});
test('Home follows chosen training days including rest days and weekly wrap', () => {
  const monday = new Date(2026, 2, 9);
  const scheduled = scheduledHome(setup, monday, []);
  assert.equal(scheduled.target, 2);
  assert.equal(scheduled.next.weekday, 'Wednesday');
  assert.equal(homeState(scheduledHome({ days: ['wed'] }, monday, [])), 'rest');
  const wednesday = scheduledHome(setup, new Date(2026, 2, 11), []);
  assert.equal(wednesday.next.weekday, 'Monday');
  assert.equal(wednesday.today.id, scheduled.next.workout.id);
  const result = { ended: monday.getTime(), workoutId: scheduled.today.id, id: 'saved' };
  assert.equal(homeState(scheduledHome(setup, monday, [result])), 'completed');
  assert.equal(homeState(scheduledHome(setup, new Date(2026, 2, 11), [result])), 'ready');
});
