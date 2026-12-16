import { View } from 'react-native';
import { Action, Label, layout, modes, useTheme } from './foundation';

export default function Appearance() {
  const { colors, mode, select, error } = useTheme();
  return <>
    <Label heading style={{ fontSize: 24, marginVertical: layout.gap }}>Appearance</Label>
    <View accessibilityRole="radiogroup">
      {modes.map(option => <Action key={option} accessibilityRole="radio" accessibilityState={{ checked: mode === option }}
        onPress={() => select(option)} style={{ minHeight: 64, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line }}>
        <Label style={{ fontWeight: mode === option ? '700' : '400' }}>{option}</Label>
        {mode === option && <Label accessible={false} style={{ color: colors.accent }}>✓</Label>}
      </Action>)}
    </View>
    {!!error && <Label accessibilityRole="alert">{error}</Label>}
  </>;
}
