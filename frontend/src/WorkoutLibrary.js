import { usePreferences } from './Preferences';
import { equipment as equipmentNames } from './onboarding.mjs';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Action, Label, useTheme } from './foundation';
import { exercises, searchExercises } from './workouts.mjs';

export function Options({ title, values, selected, choose }) {
  const { colors } = useTheme();
  return <View style={{ marginVertical: 8 }}>
    {title && <Label style={{ fontWeight: '700' }}>{title}</Label>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      {values.map(value => <Action key={value} accessibilityState={{ selected: selected === value }} onPress={() => choose(value)}
        style={{ paddingHorizontal: 10, borderBottomWidth: selected === value ? 3 : 1, borderColor: selected === value ? colors.accent : colors.line }}>
        <Label>{value || 'All'}</Label>
      </Action>)}
    </View>
  </View>;
}
export function ExerciseDetails({ item }) {
  const { colors } = useTheme();
  return <>
    <Label heading>{item.name}</Label>
    <Label>{item.muscle} · {item.equipment}</Label>
    <Label style={{ marginVertical: 16 }}>{item.description}</Label>
    <View style={{ padding: 20, borderRadius: 12, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 }}>
      <Label style={{ color: colors.secondary }}>Demonstration media pending review</Label>
    </View>
  </>;
}
export default function WorkoutLibrary({ open }) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('');
  const { saved } = usePreferences();
  const [equipment, setEquipment] = useState('My equipment');
  const matches = equipment === 'My equipment'
    ? searchExercises(query, muscle, '').filter(item => saved.equipment.some(id => equipmentNames[id] === item.equipment))
    : searchExercises(query, muscle, equipment);
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
    <TextInput accessibilityLabel="Search exercises" placeholder="Search exercises" placeholderTextColor={colors.secondary}
      style={{ minHeight: 48, color: colors.text, borderBottomWidth: 1, borderColor: colors.line }}
      value={query} onChangeText={setQuery} />
    <Options title="Muscle" values={['', ...new Set(exercises.map(e => e.muscle))]} selected={muscle} choose={setMuscle} />
    <Options title="Equipment" values={['', 'My equipment', ...new Set(exercises.map(e => e.equipment))]} selected={equipment} choose={setEquipment} />
    {matches.map(item => <Action key={item.id} onPress={() => open(item)} style={{ minHeight: 56, borderBottomWidth: 1, borderColor: colors.line }}>
      <Label>{item.name}</Label><Label style={{ fontSize: 13, color: colors.secondary }}>{item.muscle} · {item.equipment}</Label>
    </Action>)}
    {!matches.length && <Label accessibilityLiveRegion="polite">No exercises match these filters.</Label>}
  </ScrollView>;
}
