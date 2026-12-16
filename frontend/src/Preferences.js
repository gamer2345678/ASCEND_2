import { createContext, useContext, useState } from 'react';
import { loadDraft, saveDraft } from './onboardingStorage';

const Preferences = createContext(null);
export const usePreferences = () => useContext(Preferences);

export function PreferencesProvider({ children }) {
  const [saved, setSaved] = useState(() => {
    try { return loadDraft(); } catch { return null; }
  });
  function save(next) {
    saveDraft(next);
    setSaved(next);
  }
  return <Preferences.Provider value={{ saved, save }}>{children}</Preferences.Provider>;
}
