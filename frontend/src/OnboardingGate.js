import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Label, layout, useTheme } from './foundation';
import { blank, days, equipment, goals, history, titles, toggle, validate } from './onboarding.mjs';
import { loadDraft } from './onboardingStorage';
import { usePreferences } from './Preferences';

function Choices({ title, options, selected, onSelect, multiple }) {
  const { colors } = useTheme();
  return <View style={{ marginBottom: 16 }}>
    <Label heading style={{ fontSize: 20, marginVertical: 12 }}>{title}</Label>
    {Object.entries(options).map(([id, name]) => {
      const checked = multiple ? selected.includes(id) : selected === id;
      return <Action key={id} accessibilityRole={multiple ? 'checkbox' : 'radio'} accessibilityState={{ checked }}
        onPress={() => onSelect(id)} style={{ minHeight: 60, borderBottomWidth: 1, borderColor: colors.line }}>
        <Label style={{ fontWeight: checked ? '700' : '400' }}>{name}{checked ? '  ✓' : ''}</Label>
      </Action>;
    })}
  </View>;
}

function Field({ title, value, onChangeText, keyboardType, multiline }) {
  const { colors } = useTheme();
  return <View style={{ marginTop: 16 }}>
    <Label>{title}</Label>
    <TextInput accessibilityLabel={title} value={value} onChangeText={onChangeText} multiline={multiline}
      keyboardType={keyboardType} maxLength={multiline ? 500 : 8} placeholderTextColor={colors.secondary}
      style={{ color: colors.text, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1,
        borderRadius: layout.radius, minHeight: multiline ? 96 : 48, padding: 12, marginTop: 4, fontSize: 16 }} />
  </View>;
}

function read() {
  try { return loadDraft(); } catch { return null; }
}

export default function OnboardingGate({ children }) {
  const { colors } = useTheme();
  const { saved, save } = usePreferences();
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState('');
  function persist(next) {
    try {
      save(next);
      setDraft(next);
      setError('');
    } catch { setError('Could not save on this device. Please try again.'); }
  }
  if (saved?.complete || draft?.complete) return children;
  if (!draft) return <SafeAreaView style={{ flex: 1, padding: layout.inset, backgroundColor: colors.canvas }}>
    <Label heading>Setup could not be opened</Label>
    <Action onPress={() => { const next = read(); if (next) persist(next); }}><Label>Retry</Label></Action>
    <Action onPress={() => persist({ ...blank })}><Label>Replace saved setup and start again</Label></Action>
    {!!error && <Label accessibilityRole="alert">{error}</Label>}
  </SafeAreaView>;

  const { step } = draft;
  function change(patch) {
    setDraft({ ...draft, ...patch });
    setError('');
  }
  function advance() {
    const message = validate(draft, step);
    if (message) return setError(message);
    persist(step === 7 ? { ...draft, complete: true } : { ...draft, step: step + 1 });
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, paddingHorizontal: layout.inset }}>
      <View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label style={{ fontSize: 22, fontWeight: '800' }}>ASCEND</Label>
        {step > 0 && <Action onPress={() => persist({ ...draft, step: step - 1 })}><Label>Back</Label></Action>}
      </View>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
        <Label heading>MAKE IT YOURS</Label>
        <Label style={{ color: colors.secondary }}>Step {step + 1} of 8 · {titles[step]}</Label>
        <View style={{ height: 4, backgroundColor: colors.line, marginVertical: 12 }}>
          <View style={{ height: 4, width: ((step + 1) * 12.5) + '%', backgroundColor: colors.accent }} />
        </View>
        <SetupFields {...{ step, draft, change, persist }} />
      </ScrollView>
      {!!error && <Label accessibilityRole="alert" style={{ paddingVertical: 8 }}>{error}</Label>}
      <Action onPress={advance} style={{ minHeight: layout.buttonHeight, backgroundColor: '#6D28D9', alignItems: 'center',
        borderRadius: layout.radius, marginVertical: 12 }}>
        <Label style={{ color: 'white', fontWeight: '700' }}>{step === 7 ? 'Finish setup' : 'Continue'}</Label>
      </Action>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function SetupFields({ step, draft, change, persist, profile }) {
  const { colors } = useTheme();
  function numeric(key, title, decimal = false) {
    return <Field title={title} value={draft[key]} keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      onChangeText={value => change({ [key]: value.replace(',', '.') })} />;
  }
  const secondary = Object.fromEntries(Object.entries(goals).filter(([id]) => id !== draft.primary));
  const multi = (key, title, options) => <Choices multiple title={title} options={options} selected={draft[key]}
    onSelect={id => change({ [key]: toggle(draft[key], id) })} />;
  let content;
  switch (step) {
    case 0: content = <>
      {!profile && <Label heading style={{ fontSize: 20 }}>Welcome to ASCEND</Label>}
      {!profile && <Label>Set up your training on this device. These details are optional.</Label>}
      {numeric('age', 'Age (years)')}{numeric('height', 'Height (cm)', true)}{numeric('weight', 'Weight (kg)', true)}
    </>; break;
    case 1: content = <>
      <Choices title="Your primary goal" options={goals} selected={draft.primary}
        onSelect={primary => change({ primary, secondary: draft.secondary === primary ? '' : draft.secondary })} />
      <Choices title="Secondary goal (optional)" options={{ '': 'None', ...secondary }} selected={draft.secondary}
        onSelect={value => change({ secondary: value })} />
    </>; break;
    case 2: content = <>
      <Choices title="Training history (optional)" options={history} selected={draft.history} onSelect={value => change({ history: value })} />
      <Label>Use comfortable estimates from past sessions. You can leave these blank.</Label>
      {numeric('pushups', 'Push-ups (reps)')}{numeric('squats', 'Squats (reps)')}{numeric('plank', 'Plank (seconds)')}
      {!profile && <Action onPress={() => persist({ ...draft, history: '', pushups: '', squats: '', plank: '', step: 3 })}>
        <Label>Skip assessment · start gently</Label>
      </Action>}
    </>; break;
    case 3: content = multi('equipment', 'What do you train with?', equipment); break;
    case 4: content = multi('days', 'Which days work for you?', days); break;
    case 5: content = <Choices title="Time per session" options={{ 15: '15 minutes', 30: '30 minutes', 45: '45 minutes', 60: '60 minutes' }}
      selected={draft.minutes} onSelect={minutes => change({ minutes })} />; break;
    case 6: content = <Field title="Limitations or preferences (optional)" multiline value={draft.notes} onChangeText={notes => change({ notes })} />; break;
    case 7: content = <>
      <Label heading style={{ fontSize: 20 }}>Your training outline</Label>
      {[goals[draft.primary], goals[draft.secondary], Object.keys(days).filter(id => draft.days.includes(id)).map(id => days[id]).join(', '),
        draft.minutes + ' minutes per session', draft.equipment.map(id => equipment[id]).join(' · '),
        history[draft.history], 'Start with comfortable sets and rest as needed.', draft.notes].filter(Boolean)
        .map((line, i) => <Label key={i} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line }}>{line}</Label>)}
    </>; break;
  }
  return content;
}
