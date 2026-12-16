import { createContext, useContext, useState } from 'react';
import { Platform, Pressable, Text, useColorScheme } from 'react-native';
import { usesDarkPalette } from './navigation.mjs';

export const modes = ['System', 'Light', 'Dark'];
function appearanceFile() {
  const { File, Paths } = require('expo-file-system');
  return new File(Paths.document, 'appearance.txt');
}

const Appearance = createContext(null);
const palettes = {
  light: { canvas: '#F7F7F5', surface: '#FFFFFF', text: '#17171B', secondary: '#575761', line: '#DDDEE2', accent: '#7C3AED' },
  dark: { canvas: '#101014', surface: '#1B1B22', text: '#F5F5F7', secondary: '#B0B0BC', line: '#35353F', accent: '#8B5CF6' },
};
export const layout = { inset: 20, gap: 24, buttonHeight: 54, radius: 12 };

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setMode] = useState(() => {
    try {
      const preference = appearanceFile();
      const saved = preference.exists && preference.textSync();
      return modes.includes(saved) ? saved : 'System';
    } catch { return 'System'; }
  });
  const [error, setError] = useState('');
  const dark = usesDarkPalette(mode, system);
  function select(next) {
    setMode(next);
    try {
      appearanceFile().write(next);
      setError('');
    } catch { setError('Appearance changed for this session. Saving failed.'); }
  }
  return <Appearance.Provider value={{ mode, dark, colors: palettes[dark ? 'dark' : 'light'], select, error }}>{children}</Appearance.Provider>;
}

export const useTheme = () => useContext(Appearance);

export function Label({ heading, style, ...props }) {
  const { colors } = useTheme();
  return <Text accessibilityRole={heading ? 'header' : undefined} {...props} style={[
    { color: colors.text, fontSize: heading ? 28 : 16 },
    heading && { fontWeight: '700', fontFamily: Platform.OS === 'android' ? 'sans-serif-condensed' : undefined },
    style,
  ]} />;
}

export function Action({ style, ...props }) {
  return <Pressable accessibilityRole="button" {...props} style={({ pressed }) => [
    { minHeight: 44, minWidth: 44, justifyContent: 'center' }, style, pressed && { opacity: 0.78, transform: [{ scale: 0.99 }] },
  ]} />;
}
