import { byId } from './workouts.mjs';

export function newSession(workout, slots, now) {
  return { version: 1, id: workout.id + '-' + now, workoutId: workout.id, title: workout.name,
    slots: slots.map(slot => ({ ...slot })), index: 0, set: 1, phase: 'work', paused: false,
    deadline: null, remaining: null, rest: 60, log: [], skipped: [], started: now, pausedMs: 0,
    ended: null, reason: null, difficulty: null, pain: false };
}
export function secondsLeft(s, now) {
  return s.deadline === null ? s.remaining : Math.max(0, Math.ceil((s.deadline - now) / 1000));
}
function pauseTotal(s, now) {
  return (s.pausedMs ?? 0) + (s.pausedAt == null ? 0 : Math.max(0, now - s.pausedAt));
}
function finish(s, now, reason) {
  return { ...s, phase: 'summary', pausedMs: pauseTotal(s, now), pausedAt: null, paused: false, deadline: null, remaining: null, ended: now, reason };
}
function ready(s) {
  return { ...s, phase: 'work', deadline: null, remaining: null };
}

// All clock inputs use epoch milliseconds. Rest expiry makes the next set
// ready; a timed exercise starts only when the user starts its timer.
export function advance(s, action, now) {
  if (s.phase === 'summary') {
    if (action.type === 'pain') return { ...s, pain: !s.pain };
    if (action.type === 'difficulty' && ['Too easy','Just right','Too difficult'].includes(action.value))
      return { ...s, difficulty: action.value };
    return s;
  }
  if (action.type === 'exit') return finish(s, now, 'ended early');
  if (action.type === 'pause' && !s.paused)
    return { ...s, paused: true, pausedAt: now, remaining: secondsLeft(s, now), deadline: null };
  if (action.type === 'resume' && s.paused)
    return { ...s, paused: false, pausedMs: pauseTotal(s, now), pausedAt: null, deadline: s.remaining === null ? null : now + s.remaining * 1000, remaining: null };
  if (s.paused) return s;
  if (action.type === 'adjust' && [-15,15].includes(action.delta)) {
    const rest = Math.min(300, Math.max(0, s.rest + action.delta));
    const next = { ...s, rest };
    if (s.phase !== 'rest') return next;
    const seconds = Math.max(0, secondsLeft(s, now) + rest - s.rest);
    return seconds ? { ...next, deadline: now + seconds * 1000 } : ready(next);
  }
  if (s.phase === 'rest') {
    if (action.type === 'endRest' || (action.type === 'tick' && secondsLeft(s, now) === 0)) return ready(s);
    return s;
  }
  const slot = s.slots[s.index];
  const timed = byId[slot.exerciseId].unit === 'seconds';
  if (action.type === 'timer' && timed && s.deadline === null) return { ...s, deadline: now + slot.target * 1000 };
  if (action.type === 'skip') {
    const next = ready({ ...s, skipped: [...s.skipped, { index: s.index, fromSet: s.set }], index: s.index + 1, set: 1 });
    return next.index === s.slots.length ? finish(next, now, 'finished') : next;
  }
  if (action.type !== 'complete') return s;
  if (timed && secondsLeft(s, now) !== 0) return s;
  const amount = timed ? slot.target : action.reps ?? slot.target;
  const kg = action.kg ?? null;
  if (!Number.isSafeInteger(amount) || amount < 0 || (kg !== null && (!Number.isFinite(kg) || kg < 0)))
    throw Error('Enter whole reps and a non-negative weight in kg.');
  const log = [...s.log, { exerciseId: slot.exerciseId, set: s.set, amount, unit: byId[slot.exerciseId].unit, kg }];
  const lastSet = slot.sets === s.set;
  const next = ready({ ...s, log, index: s.index + Number(lastSet), set: lastSet ? 1 : s.set + 1 });
  if (next.index === s.slots.length) return finish(next, now, 'finished');
  return s.rest ? { ...next, phase: 'rest', deadline: now + s.rest * 1000 } : next;
}
