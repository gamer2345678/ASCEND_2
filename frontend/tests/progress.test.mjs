import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, newSession } from '../src/session.mjs';
import { dayNumber, duration, localDate, overview, period, progression, readResults } from '../src/progress.mjs';
import { workouts } from '../src/workouts.mjs';

const today = dayNumber(new Date(2026, 2, 11));
const week = period(today, false);
function result(day, reps = 8, kg = null) {
  const start = localDate(day).getTime();
  const s = newSession(workouts[0], [{ exerciseId: 'push-up', sets: 1, target: 8 }], start);
  return advance(s, { type: 'complete', reps, kg }, start + 60000);
}
function file(s) {
  return { name: s.id + '-result.json', textSync: () => JSON.stringify(s) };
}

test('existing local archives reload in chronological order, skipping duplicates, drafts and broken files', () => {
  const older = result(today - 1);
  delete older.pausedMs;
  const files = [file(result(today)), file(older), file(older), { name: 'current-session-v1.json' },
    { name: 'bad-result.json', textSync: () => '{' }];
  const { results, errors } = readResults(files);
  assert.equal(errors, 1);
  assert.equal(results.length, 2);
  assert.deepEqual(results[0], older);
  assert.equal(duration(older), 60000);
});
test('weekly overview counts unique days, runs and positive logged sets only', () => {
  const data = [result(today - 3), result(today - 2), result(today - 1), result(today, 0),
    { ...result(today), reason: 'ended early' }, { ...result(today - 1), id: 'other' }];
  const stats = overview(data, week, today);
  assert.equal(stats.history.length, 5);
  assert.equal(stats.sessions.length, 3);
  assert.equal(stats.time, 180000);
  assert.equal(stats.elapsed, 3);
  assert.equal(stats.days.size, 2);
  assert.equal(stats.streak, 2);
  assert.deepEqual([...stats.muscles], [['Chest', 3]]);
});
test('weeks start Monday and months handle leap years and year rollover', () => {
  assert.equal(localDate(week.start).getDay(), 1);
  const feb = period(dayNumber(new Date(2024, 2, 31)), true, -1);
  assert.equal(feb.end - feb.start, 29);
  assert.equal(localDate(period(dayNumber(new Date(2025, 0, 1)), true, -1).start).getFullYear(), 2024);
  assert.equal(overview([], week, today).exercises.length, 0);
});
test('load, reps and hold records use independent session maxima and ignore missing weights', () => {
  const a = result(today - 1, 10);
  const b = result(today, 5, 8);
  b.log.push({ exerciseId: 'push-up', amount: 9, kg: 4, unit: 'reps' },
    { exerciseId: 'plank', amount: 30, unit: 'seconds' });
  assert.deepEqual(progression([a,b], 'push-up', 'kg').map(p => p.best), [8]);
  assert.deepEqual(progression([a,b], 'push-up', 'amount').map(p => p.best), [10,9]);
  assert.equal(progression([a,b], 'plank', 'amount')[0].best, 30);
});
test('explicit pauses are excluded after recovery and on exit while paused', () => {
  const s = newSession(workouts[0], workouts[0].slots, 0);
  const paused = JSON.parse(JSON.stringify(advance(s, { type: 'pause' }, 5000)));
  assert.equal(duration(advance(paused, { type: 'exit' }, 9000)), 5000);
  const resumed = advance(paused, { type: 'resume' }, 9000);
  assert.equal(duration(advance(resumed, { type: 'exit' }, 12000)), 8000);
});
