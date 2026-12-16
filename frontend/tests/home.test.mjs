import test from 'node:test';
import assert from 'node:assert/strict';
import { homeState, insight, readHome, startSession } from '../src/home.mjs';

test('first visit shows a sample plan with no completed sessions', () => {
  const home = readHome();
  assert.equal(home.week, 1);
  assert.deepEqual(home.completedIds, []);
  assert.match(insight(home), /first session/);
  assert.notEqual(home.today.id, home.next.workout.id);
});

test('start and resume refer to the same workout without changing history or fixtures', () => {
  const home = readHome('scheduled');
  const active = startSession(home);
  assert.equal(homeState(active), 'active');
  assert.equal(active.activeId, home.today.id);
  assert.equal(startSession(active), active);
  assert.deepEqual(active.completedIds, home.completedIds);
  assert.equal(homeState(readHome('scheduled')), 'ready');
});

test('rest and completed days cannot start another session', () => {
  for (const scenario of ['rest', 'completed']) {
    const home = readHome(scenario);
    assert.equal(homeState(home), scenario);
    assert.equal(startSession(home), home);
    assert.ok(insight(home).length);
  }
  assert.equal(readHome('rest').today, null);
  assert.equal(readHome('completed').completedIds.length, 3);
});

test('offline snapshot is readable and the simulated load error is recoverable', () => {
  assert.equal(readHome('offline').offline, true);
  assert.throws(() => readHome('error'), /load/);
  assert.equal(homeState(readHome('new')), 'ready');
  assert.equal(homeState(readHome('active')), 'active');
});
