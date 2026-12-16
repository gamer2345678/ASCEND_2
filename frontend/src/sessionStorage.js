import { File, Paths } from 'expo-file-system';
import { byId, restoreSlots } from './workouts.mjs';

export function preparationFile(workout) {
  return new File(Paths.document, workout.id + '-preparation-v1.json');
}
export function preparedSlots(workout) {
  const file = preparationFile(workout);
  return file.exists ? restoreSlots(workout, JSON.parse(file.textSync())) : workout.slots;
}
function sessionFile() { return new File(Paths.document, 'current-session-v1.json'); }
function backupFile() { return new File(Paths.document, 'previous-session-v1.json'); }

function decode(text) {
  const session = JSON.parse(text);
  if (session?.version !== 1 || !['work', 'rest', 'summary'].includes(session.phase) ||
      !Array.isArray(session.log) || !Array.isArray(session.skipped) || !session.slots?.length ||
      !session.slots.every(slot => Object.hasOwn(byId, slot.exerciseId)) ||
      (session.phase !== 'summary' && !session.slots[session.index])) throw Error('Invalid session record');
  return session;
}

export function recoverSession() {
  let unreadable = false;
  for (const file of [sessionFile(), backupFile()]) {
    if (file.exists) {
      try { return decode(file.textSync()); }
      catch { unreadable = true; }
    }
  }
  if (unreadable) throw Error('Session data could not be recovered');
  return null;
}

export function saveSession(session) {
  const previous = recoverSession();
  if (previous) backupFile().write(JSON.stringify(previous));
  sessionFile().write(JSON.stringify(session));
}

export function archiveSession(session) {
  // Stable filename makes a retry after an interrupted archive idempotent.
  new File(Paths.document, session.id + '-result.json').write(JSON.stringify(session));
  const backup = backupFile();
  if (backup.exists) backup.delete();
  const current = sessionFile();
  if (current.exists) current.delete();
}
