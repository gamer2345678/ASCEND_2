import { File, Paths } from 'expo-file-system';
import { blank, restore } from './onboarding.mjs';

function draftFile() {
  return new File(Paths.document, 'onboarding-v1.json');
}

export function loadDraft() {
  const file = draftFile();
  return file.exists ? restore(JSON.parse(file.textSync())) : blank;
}

export function saveDraft(draft) {
  draftFile().write(JSON.stringify(draft));
}
