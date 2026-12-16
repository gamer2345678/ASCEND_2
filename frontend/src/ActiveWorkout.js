import { usePreferences } from './Preferences';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Label, layout, useTheme } from './foundation';
import { secondsLeft } from './session.mjs';
import { byId } from './workouts.mjs';

function Button({ children, onPress, primary, disabled, selected }) {
  const { colors } = useTheme();
  return <Action disabled={disabled} accessibilityState={{ disabled: !!disabled, selected }}
    onPress={onPress} style={{ minHeight: primary ? 54 : 44, paddingHorizontal: 12, marginVertical: 4,
      justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, opacity: disabled ? 0.5 : 1,
      borderColor: selected ? colors.accent : colors.line, backgroundColor: primary ? '#6D28D9' : colors.surface }}>
    <Label style={{ fontWeight: '700', color: primary ? 'white' : colors.text }}>{children}</Label>
  </Action>;
}

function SetControls({ s, act, timed, remaining }) {
  const { colors } = useTheme();
  const [edit, setEdit] = useState(false);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');
  const slot = s.slots[s.index];
  function field(title, value, update, numeric) {
    return <View><Label>{title}</Label><TextInput accessibilityLabel={title} keyboardType={numeric}
      style={{ minHeight: 48, color: colors.text, borderBottomWidth: 1, borderColor: colors.line }}
      value={value} onChangeText={update} /></View>;
  }
  function complete() {
    if ((reps && !/^\d+$/.test(reps)) || (weight && !/^\d+([.,]\d+)?$/.test(weight))) {
      setError('Use whole reps and a non-negative weight.');
      return;
    }
    act({ type: 'complete', reps: reps ? Number(reps) : undefined, kg: weight ? Number(weight.replace(',', '.')) : null });
  }
  return <>
    <Button onPress={() => setEdit(!edit)}>{edit ? 'Hide adjustments' : 'Adjust set details'}</Button>
    {edit && <>
      {!timed && field('Actual reps (default ' + slot.target + ')', reps, setReps, 'number-pad')}
      {field('Weight in kg (optional)', weight, setWeight, 'decimal-pad')}
    </>}
    {!!error && <Label accessibilityRole="alert">{error}</Label>}
    {timed && remaining === null ? <Button primary onPress={() => act({ type: 'timer' })}>Start timer</Button> :
      <Button primary disabled={timed && remaining > 0} onPress={complete}>Complete set</Button>}
  </>;
}

export default function ActiveWorkout({ session: s, act, done }) {
  const { colors } = useTheme();
  const { saved } = usePreferences();
  const [now, setNow] = useState(Date.now);
  const remaining = secondsLeft(s, Math.max(now, Date.now()));
  const summary = s.phase === 'summary';
  useEffect(() => {
    if (s.deadline === null || s.paused) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [s.deadline, s.paused]);
  useEffect(() => {
    if (s.phase === 'rest' && !s.paused && remaining === 0) act({ type: 'tick' });
  }, [s.phase, s.paused, remaining, act]);
  function exit() {
    Alert.alert('End this workout?', 'Your logged sets will be kept in the summary.', [
      { text: 'Keep training', style: 'cancel' }, { text: 'End workout', onPress: () => act({ type: 'exit' }) },
    ]);
  }
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!summary) exit();
      return true;
    });
    return () => handler.remove();
  });
  const slot = s.slots[s.index];
  const exercise = slot && byId[slot.exerciseId];
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, paddingHorizontal: layout.inset }}>
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingVertical: 16, gap: 8 }}>
      <Label style={{ fontWeight: '800' }}>ASCEND</Label>
      {summary ? <>
        <Label heading>Workout summary</Label>
        <Label>{s.title} · {s.reason}</Label>
        <Label>{s.log.length} sets logged · {s.skipped.length} exercises skipped</Label>
        {s.log.map((entry, index) => <Label key={index}>{byId[entry.exerciseId].name} · Set {entry.set} · {entry.amount} {entry.unit}{entry.kg !== null ? ' · ' + entry.kg + ' kg' : ''}</Label>)}
        <Label heading style={{ fontSize: 20 }}>How difficult was it?</Label>
        {['Too easy', 'Just right', 'Too difficult'].map(value => <Button key={value} selected={s.difficulty === value}
          onPress={() => act({ type: 'difficulty', value })}>{value}</Button>)}
        <Button selected={s.pain} onPress={() => act({ type: 'pain' })}>{s.pain ? '✓ Pain or discomfort reported' : 'Report pain or discomfort'}</Button>
        <Button primary onPress={done}>Save and finish</Button>
      </> : <>
        <Label heading>{s.phase === 'rest' ? 'Rest' : exercise.name}</Label>
        <Label>{s.phase === 'rest' ? 'Up next: ' + exercise.name + ' · ' : ''}Exercise {s.index + 1} of {s.slots.length} · Set {s.set} of {slot.sets}</Label>
        {s.phase === 'work' && <>
          <View style={{ padding: 20, backgroundColor: colors.surface, borderRadius: 12 }}>
            <Label>Start / finish demonstration pending review</Label>
          </View>
          {saved.guidance && <Label>{exercise.description}</Label>}
          <Label>Target · {slot.target} {exercise.unit}</Label>
        </>}
        {remaining !== null && <Label heading>{remaining} s{s.paused ? ' · paused' : ''}</Label>}
        {s.paused ? <Button primary onPress={() => act({ type: 'resume' })}>Resume workout</Button> : <>
          {s.phase === 'rest' ? <Button primary onPress={() => act({ type: 'endRest' })}>End rest</Button> :
            <SetControls key={s.index + '-' + s.set} s={s} timed={exercise.unit === 'seconds'} remaining={remaining} act={act} />}
          <Label>Rest after sets · {s.rest} s</Label>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button disabled={s.rest === 0} onPress={() => act({ type: 'adjust', delta: -15 })}>−15 s</Button>
            <Button disabled={s.rest === 300} onPress={() => act({ type: 'adjust', delta: 15 })}>+15 s</Button>
          </View>
          <Button onPress={() => act({ type: 'pause' })}>Pause</Button>
          {s.phase === 'work' && <Button onPress={() => act({ type: 'skip' })}>Skip remaining sets of this exercise</Button>}
        </>}
        <Label style={{ color: colors.secondary }}>Stop the exercise if you feel pain.</Label>
        <Button onPress={exit}>Exit workout</Button>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
