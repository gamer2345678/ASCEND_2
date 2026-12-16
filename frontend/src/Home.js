import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Action, Label, layout, useTheme } from './foundation';
import { homeState, insight, readHome } from './home.mjs';

const labels = { ready: 'YOUR NEXT SESSION', active: 'IN PROGRESS', completed: 'SESSION COMPLETE', rest: 'RECOVERY' };

export default function Home({ openProgress, openWorkouts, begin, completedId }) {
  const { colors } = useTheme();
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState(false);


  function load(scenario) {
    try {
      const sample = readHome(scenario);
      setSnapshot(completedId && sample.today?.id === completedId && !sample.completedIds.includes(completedId)
        ? { ...sample, completedIds: [...sample.completedIds, completedId] } : sample);
      setError(false);
    } catch { setError(true); }
  }
  useEffect(() => { load(process.env.EXPO_PUBLIC_HOME_SCENARIO); }, []);
  if (error) return <View>
    <Label heading>Home could not load</Label>
    <Action onPress={() => load('new')}><Label>Retry</Label></Action>
  </View>;
  if (!snapshot) return <Label accessibilityLiveRegion="polite">Loading Home…</Label>;

  const state = homeState(snapshot);
  const { today, next } = snapshot;
  const cta = { ready: 'Start workout', active: 'Resume workout', rest: 'View workouts', completed: 'View progress' }[state];
  function act() {
    if (state === 'completed') return openProgress();
    if (state === 'rest') return openWorkouts();
    begin(today.id);
  }
  const row = { paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.line };
  const button = { minHeight: layout.buttonHeight, marginVertical: 16, borderRadius: layout.radius,
    alignItems: 'center', backgroundColor: '#6D28D9' };
  return <>
    <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
      <Label heading>TODAY IS YOURS</Label>
      <Label style={{ color: colors.secondary }}>{snapshot.weekday} · Week {snapshot.week} · Sample plan</Label>
      {snapshot.offline && <Label accessibilityRole="alert" style={row}>Offline · showing the local sample plan</Label>}
      <View style={{ marginTop: layout.gap, padding: 16, minHeight: 128, borderRadius: layout.radius,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
        <Label heading>{today?.title ?? 'Rest day'}</Label>
        <Label style={{ marginTop: 12, fontSize: 13, fontWeight: '700', color: colors.accent }}>{labels[state]}</Label>
      </View>
      {today && <Label style={[row, { fontWeight: '700' }]}>{today.minutes} min  ·  {today.exerciseCount} exercises</Label>}
      <Label style={row}>This week   {snapshot.completedIds.length} / {snapshot.target} sessions</Label>
      <Label style={row}>Next: {next.workout.title} · {next.weekday}</Label>
      <Label style={{ marginTop: 16, color: colors.secondary }}>{insight(snapshot)}</Label>
    </ScrollView>
    <Action style={button} onPress={act}><Label style={{ color: '#FFFFFF', fontWeight: '700' }}>{cta}</Label></Action>
  </>;
}
