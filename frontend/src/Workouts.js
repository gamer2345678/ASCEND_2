import { equipment } from './onboarding.mjs';
import { usePreferences } from './Preferences';
import { useState } from 'react';
import { Modal, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { preparationFile, preparedSlots } from './sessionStorage';
import { Action, Label, layout, useTheme } from './foundation';
import WorkoutLibrary, { ExerciseDetails, Options } from './WorkoutLibrary';
import { alternatives, byId, targets, validSlot, workouts } from './workouts.mjs';

function Editor({ workout, index, entry, save }) {
  const { colors } = useTheme();
  const [exerciseId, choose] = useState(entry.exerciseId);
  const [sets, setSets] = useState(String(entry.sets));
  const [target, setTarget] = useState(String(entry.target));
  const [error, setError] = useState('');
  const choices = alternatives(workout, index);
  function field(title, value, onChangeText) {
    return <View style={{ marginVertical: 8 }}>
      <Label>{title}</Label>
      <TextInput accessibilityLabel={title} value={value} onChangeText={onChangeText} keyboardType="number-pad" maxLength={3}
        style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, padding: 12, minHeight: 48, borderRadius: 12 }} />
    </View>;
  }
  function submit() {
    const next = { exerciseId, sets: Number(sets), target: Number(target) };
    if (![sets, target].every(value => /^\d+$/.test(value)) || !validSlot(workout, index, next)) {
      setError('Enter whole numbers within the ranges shown.');
      return;
    }
    save(next);
  }
  return <>
    <Label heading>Edit exercise</Label>
    <Options title="Exercise" values={choices.map(item => item.name)} selected={byId[exerciseId].name}
      choose={name => choose(choices.find(item => item.name === name).id)} />
    {field('Sets (1–10)', sets, setSets)}
    {field(byId[exerciseId].unit === 'seconds' ? 'Seconds (1–600)' : 'Reps (1–100)', target, setTarget)}
    {!!error && <Label accessibilityRole="alert">{error}</Label>}
    <Action onPress={submit}><Label style={{ color: colors.accent }}>Save changes</Label></Action>
  </>;
}

function Plan({ workout, selectWorkout, details, begin }) {
  const { colors } = useTheme();
  const { saved } = usePreferences();
  const [slots, setSlots] = useState(() => {
    try {
      return preparedSlots(workout);
    } catch { return null; }
  });
  const [preview, setPreview] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  function save(next) {
    const updated = slots.map((entry, i) => i === editing ? next : entry);
    try {
      preparationFile(workout).write(JSON.stringify(updated));
      setSlots(updated);
      setEditing(null);
      setMessage('Preparation saved on this device.');
    } catch { setMessage('Could not save the change. Try again.'); }
  }
  function back() {
    if (editing !== null) setEditing(null);
    else setPreview(false);
    setMessage('');
  }
  function rows(editable) {
    return slots.map((entry, index) => <Action key={index} style={{ minHeight: 60, borderBottomWidth: 1, borderColor: colors.line }}
      onPress={() => {
        if (editable) { setMessage(''); setEditing(index); }
        else details(byId[entry.exerciseId]);
      }}>
      <Label>{byId[entry.exerciseId].name}   {targets(entry)}</Label>
      {!saved.equipment.some(id => equipment[id] === byId[entry.exerciseId].equipment) &&
        <Label style={{ color: colors.secondary }}>Outside your equipment · {byId[entry.exerciseId].equipment}</Label>}
      {editable && <Label style={{ color: colors.accent, fontSize: 13 }}>Edit exercise or targets</Label>}
    </Action>);
  }
  if (!slots) return <>
    <Label accessibilityRole="alert">Saved preparation could not be read.</Label>
    <Action onPress={() => setSlots(workout.slots)}><Label>Use sample targets</Label></Action>
  </>;
  return <>
    <ScrollView>
      <Options title="Workout" values={workouts.map(w => w.name)} selected={workout.name}
        choose={name => selectWorkout(workouts.find(w => w.name === name))} />
      <Label>Preferred duration · {saved.minutes} min</Label>
      {!!saved.notes && <Label>Your training notes · {saved.notes}</Label>}
      {rows(false)}
    </ScrollView>
    <Action onPress={() => setPreview(true)} style={{ backgroundColor: '#6D28D9', alignItems: 'center', minHeight: layout.buttonHeight, borderRadius: layout.radius, marginVertical: 12 }}>
      <Label style={{ color: 'white', fontWeight: '700' }}>Preview workout</Label>
    </Action>
    <Modal visible={preview} onRequestClose={back}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, paddingHorizontal: layout.inset }}>
        <Action onPress={back}><Label>‹ {editing !== null ? 'Workout preview' : 'Plan'}</Label></Action>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {editing === null ? <><Label heading>{workout.name}</Label><Label>Pre-workout preview</Label>{rows(true)}
            <Action onPress={() => { setPreview(false); begin(workout.id, slots); }}><Label style={{ color: colors.accent }}>Start workout</Label></Action></> :
            <Editor workout={workout} index={editing} entry={slots[editing]} save={save} />}
          {!!message && <Label accessibilityLiveRegion="polite">{message}</Label>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </>;
}

export default function Workouts({ begin }) {
  const { colors } = useTheme();
  const [section, setSection] = useState('Plan');
  const [workout, setWorkout] = useState(workouts[0]);
  const [detail, setDetail] = useState(null);
  return <>
    <Label heading>YOUR TRAINING</Label>
    <Label style={{ color: colors.secondary }}>Sample catalogue</Label>
    <Options values={['Plan', 'Library']} selected={section} choose={setSection} />
    {section === 'Plan' ? <Plan begin={begin} key={workout.id} workout={workout} selectWorkout={setWorkout} details={setDetail} /> :
      <WorkoutLibrary open={setDetail} />}
    <Modal visible={!!detail} onRequestClose={() => setDetail(null)}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, paddingHorizontal: layout.inset }}>
        <Action onPress={() => setDetail(null)}><Label>‹ {section}</Label></Action>
        <ScrollView>{detail && <ExerciseDetails item={detail} />}</ScrollView>
      </SafeAreaView>
    </Modal>
  </>;
}
