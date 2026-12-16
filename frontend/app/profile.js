import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Label, layout, useTheme } from '../src/foundation';

export default function Profile() {
  const router = useRouter();
  const { colors } = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, paddingHorizontal: layout.inset }}>
    <Action onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
      <Label style={{ color: colors.accent }}>‹ Home</Label>
    </Action>
    <Label heading>PROFILE</Label>
  </SafeAreaView>;
}
