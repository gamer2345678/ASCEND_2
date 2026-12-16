// Local repository contract. Session IDs identify fixture workouts. A Home
// snapshot contains a plan week, today's session (nullable), the next slot,
// weekly target and completed session IDs. Fixtures never enter training history.
const upper = { id: 'demo-upper', title: 'Upper body', minutes: 30, exerciseCount: 5 };
const lower = { id: 'demo-lower', title: 'Lower body', minutes: 30, exerciseCount: 4 };
const scheduled = {
  weekday: 'Monday', week: 2, today: upper, next: { workout: lower, weekday: 'Wednesday' },
  target: 3, completedIds: ['demo-week2-a', 'demo-week2-b'], activeId: null, offline: false,
};
const fixtures = {
  scheduled,
  new: { ...scheduled, week: 1, completedIds: [] },
  rest: { ...scheduled, weekday: 'Tuesday', today: null },
  active: { ...scheduled, activeId: upper.id },
  completed: { ...scheduled, completedIds: [...scheduled.completedIds, upper.id] },
  offline: { ...scheduled, offline: true },
};

export function readHome(scenario = 'new') {
  if (scenario === 'error') throw Error('Home could not load.');
  return fixtures[Object.hasOwn(fixtures, scenario) ? scenario : 'new'];
}

export function homeState(snapshot) {
  if (!snapshot.today) return 'rest';
  if (snapshot.completedIds.includes(snapshot.today.id)) return 'completed';
  if (snapshot.activeId === snapshot.today.id) return 'active';
  return 'ready';
}

export function startSession(snapshot) {
  if (homeState(snapshot) !== 'ready') return snapshot;
  return { ...snapshot, activeId: snapshot.today.id };
}

export function insight(snapshot) {
  switch (homeState(snapshot)) {
    case 'rest': return 'Leave room for recovery before your next session.';
    case 'active': return 'Pick up the session you already started.';
    case 'completed': return 'Today’s session is complete. Your next training day is ahead.';
    default: return snapshot.completedIds.length ? 'Keep your next planned training day in view.' : 'Start with a comfortable pace for your first session.';
  }
}

// Training days determine the next available slot. Workout contents stay fixed.
export function scheduledHome(preferences, date, results) {
  const today = (date.getDay() + 6) % 7;
  const week = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const names = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const selected = week.filter(id => preferences.days.includes(id));
  const planned = index => selected.indexOf(week[index]) % 2 === 0 ? upper : lower;
  const workout = selected.includes(week[today]) ? planned(today) : null;
  let next = (today + 1) % 7;
  while (selected.length && !selected.includes(week[next])) next = (next + 1) % 7;
  const completedIds = results.map(s => new Date(s.ended).toDateString() === date.toDateString() &&
    s.workoutId === workout?.id ? workout.id : s.id);
  return { weekday: names[today], today: workout, target: selected.length, completedIds,
    next: { weekday: names[next], workout: planned(next) }, offline: false, activeId: null };
}
