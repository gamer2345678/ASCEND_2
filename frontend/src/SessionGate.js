import { useState } from 'react';
import { Alert } from 'react-native';
import { Action, Label } from './foundation';
import { advance, newSession } from './session.mjs';
import { archiveSession, preparedSlots, recoverSession, saveSession } from './sessionStorage';
import { workouts } from './workouts.mjs';
import ActiveWorkout from './ActiveWorkout';

function load() {
  try { return { session: recoverSession() }; }
  catch { return { failed: true }; }
}
export default function SessionGate({ children }) {
  const [state, setState] = useState(load);
  const [last, setLast] = useState(null);
  const s = state.session;
  function persist(next) {
    saveSession(next);
    setState({ session: next });
  }
  function begin(id, slots) {
    try {
      const workout = workouts.find(item => item.id === id);
      persist(newSession(workout, slots ?? preparedSlots(workout), Date.now()));
    } catch { Alert.alert('Could not start workout', 'Check local storage and try again.'); }
  }
  function act(action) {
    try {
      const next = advance(s, action, Date.now());
      if (next !== s) persist(next);
    } catch (error) { Alert.alert('Set could not be saved', error.message); }
  }
  function done() {
    try {
      archiveSession(s);
      if (s.log.length && s.reason === 'finished') setLast(s.workoutId);
      setState({ session: null });
    } catch { Alert.alert('Could not save summary', 'Your session is still open. Try again.'); }
  }
  if (state.failed) return <><Label>Saved workout could not be read.</Label><Action onPress={() => setState(load())}><Label>Retry</Label></Action></>;
  return s ? <ActiveWorkout session={s} act={act} done={done} /> : children(begin, last);
}
