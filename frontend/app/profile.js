import { useState } from 'react';
import { ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Appearance from '../src/Appearance';
import { Action, Label, layout, useTheme } from '../src/foundation';
import { SetupFields } from '../src/OnboardingGate';
import { validate } from '../src/onboarding.mjs';
import { usePreferences } from '../src/Preferences';

const sections = ['Personal information', 'Fitness goals', 'Ability and experience', 'Equipment',
  'Training days', 'Session duration', 'Limitations and preferences'];

export default function Profile() {
  const router = useRouter();
  const { colors } = useTheme();
  const { saved, save } = usePreferences();
  const [draft, setDraft] = useState(saved);
  const [expanded, expand] = useState(null);
  const [message, setMessage] = useState('');
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  if (!draft?.complete) return <SafeAreaView><Action onPress={back}><Label>Return to setup</Label></Action></SafeAreaView>;
  function change(patch) {
    setDraft(current => ({ ...current, ...patch }));
    setMessage('');
  }
  function submit() {
    for (let step = 0; step < sections.length; step++) {
      const error = validate(draft, step);
      if (error) {
        expand(step);
        setMessage(error);
        return;
      }
    }
    try {
      save({ ...draft, displayName: draft.displayName.trim() });
      back();
    } catch { setMessage('Could not save your settings. Try again.'); }
  }
  function setting(key, label) {
    return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }}>
      <Label style={{ flex: 1 }}>{label}</Label>
      <Switch accessibilityLabel={label} value={draft[key]} onValueChange={value => change({ [key]: value })} />
    </View>;
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, paddingHorizontal: layout.inset }}>
    <Action onPress={back}><Label style={{ color: colors.accent }}>‹ Home</Label></Action>
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <Label heading>YOUR SETTINGS</Label>
      <Label>Training preferences · saved on this device</Label>
      <Appearance />
      <Label style={{ color: colors.secondary, marginVertical: 12 }}>Appearance changes immediately. Save below to apply other edits.</Label>
      {sections.map((title, step) => <View key={title}>
        <Action accessibilityState={{ expanded: expanded === step }} onPress={() => expand(expanded === step ? null : step)}
          style={{ minHeight: 56, borderBottomWidth: 1, borderColor: colors.line }}>
          <Label style={{ fontWeight: '700' }}>{title} {expanded === step ? '−' : '+'}</Label>
        </Action>
        {expanded === step && <>
          {step === 0 && <>
            <Label>Display name (optional)</Label>
            <TextInput accessibilityLabel="Display name" value={draft.displayName} maxLength={48}
              onChangeText={displayName => change({ displayName })}
              style={{ minHeight: 48, padding: 12, color: colors.text, backgroundColor: colors.surface }} />
          </>}
          <SetupFields step={step} draft={draft} change={change} profile />
        </>}
      </View>)}
      <Label style={{ marginVertical: 16 }}>Your schedule and goals appear on Home. The library can filter by your equipment. Review your notes before training. Sample workouts stay fixed until you edit them.</Label>
      {setting('guidance', 'Show exercise descriptions during workouts')}
      {setting('reduceMotion', 'Reduce tab motion')}
      {setting('reminders', 'Training reminders')}
      <Label style={{ color: colors.secondary }}>Reminder preference only. Notification delivery is unavailable.</Label>
      <Label style={{ marginVertical: 16 }}>Local profile · Account sync unavailable</Label>
    </ScrollView>
    {!!message && <Label accessibilityRole="alert">{message}</Label>}
    <Action onPress={submit} style={{ minHeight: layout.buttonHeight, borderRadius: layout.radius, marginVertical: 12,
      backgroundColor: '#6D28D9', alignItems: 'center' }}>
      <Label style={{ color: 'white', fontWeight: '700' }}>Save preferences</Label>
    </Action>
  </SafeAreaView>;
}
