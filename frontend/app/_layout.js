import { PreferencesProvider } from '../src/Preferences';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '../src/foundation';

function Navigation() {
  const { dark, colors } = useTheme();
  return <>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />
  </>;
}

export default function RootLayout() {
  return <ThemeProvider><PreferencesProvider><Navigation /></PreferencesProvider></ThemeProvider>;
}
