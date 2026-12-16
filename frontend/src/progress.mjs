import { byId } from './workouts.mjs';

// Day numbers use local calendar dates, independent of DST and time of day.
export function dayNumber(time) {
  const date = new Date(time);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export function localDate(day) {
  const utc = new Date(day * 86400000);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}
export function period(anchor, monthly, offset = 0) {
  const date = localDate(anchor);
  if (!monthly) {
    const start = anchor - (date.getDay() + 6) % 7 + offset * 7;
    return { start, end: start + 7 };
  }
  const month = date.getMonth() + offset;
  return {
    start: dayNumber(new Date(date.getFullYear(), month, 1)),
    end: dayNumber(new Date(date.getFullYear(), month + 1, 1)),
  };
}

export function readResults(files) {
  const records = new Map();
  let errors = 0;
  for (const file of files) {
    if (!file.name.endsWith('-result.json')) continue;
    try {
      const s = JSON.parse(file.textSync());
      if (s.version !== 1 || s.phase !== 'summary' || !['finished','ended early'].includes(s.reason) ||
          typeof s.id !== 'string' || typeof s.title !== 'string' || !Number.isFinite(dayNumber(s.ended)) ||
          !Number.isFinite(s.started) || !Number.isFinite(s.ended) || s.ended < s.started ||
          !Array.isArray(s.log) || !s.log.every(set => Object.hasOwn(byId, set.exerciseId) &&
            set.unit === byId[set.exerciseId].unit && Number.isFinite(set.amount) && set.amount >= 0 &&
            (set.kg == null || (Number.isFinite(set.kg) && set.kg >= 0)))) {
        errors++;
        continue;
      }
      records.set(s.id, s);
    } catch { errors++; }
  }
  return { results: [...records.values()].sort((a, b) => a.ended - b.ended), errors };
}

export function completed(s) {
  return s.reason === 'finished' && s.log.some(entry => entry.amount > 0);
}
export function duration(s) {
  return Math.max(0, s.ended - s.started - (s.pausedMs ?? 0));
}
export function overview(results, range, today) {
  const history = results.filter(s => dayNumber(s.ended) >= range.start && dayNumber(s.ended) < range.end);
  const sessions = history.filter(completed);
  const days = new Set(sessions.map(s => dayNumber(s.ended)));
  let streak = 0;
  let run = 0;
  const muscles = new Map();
  const exercises = new Set();
  const elapsed = Math.max(0, Math.min(today + 1, range.end) - range.start);
  for (let i = 0; i < elapsed; i++) {
    run = days.has(range.start + i) ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  for (const session of sessions) {
    for (const set of session.log) {
      if (set.amount <= 0) continue;
      exercises.add(set.exerciseId);
      const muscle = byId[set.exerciseId].muscle;
      muscles.set(muscle, (muscles.get(muscle) ?? 0) + 1);
    }
  }
  return { history, sessions, days, elapsed, streak, muscles, exercises: [...exercises],
    time: sessions.reduce((total, session) => total + duration(session), 0) };
}

// Each point is an independent session maximum, never a synthetic weight × rep pair.
export function progression(results, exerciseId, metric) {
  const points = [];
  for (const s of results) {
    if (!completed(s)) continue;
    const values = s.log.filter(set => set.exerciseId === exerciseId && set.amount > 0 && set[metric] != null)
      .map(set => set[metric]);
    if (values.length) points.push({ id: s.id, ended: s.ended, best: Math.max(...values) });
  }
  return points;
}
