// Local draft contract v1. Choice IDs are stable keys; optional numeric inputs
// stay strings so partially typed values can be edited before validation.
export const goals = { strength: 'Build strength', fitness: 'Improve fitness', consistency: 'Build a routine' };
export const equipment = { bodyweight: 'Bodyweight', dumbbells: 'Dumbbells', bar: 'Pull-up bar' };
export const days = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const history = { new: 'New to training', returning: 'Returning to training', regular: 'Training regularly' };
export const titles = ['Welcome', 'Goals', 'Ability', 'Equipment', 'Training days', 'Session length', 'Preferences', 'Plan preview'];
export const blank = {
  displayName: '', guidance: true, reminders: false, reduceMotion: false,
  version: 1, step: 0, complete: false, age: '', height: '', weight: '', primary: '', secondary: '',
  history: '', pushups: '', squats: '', plank: '', equipment: ['bodyweight'], days: [], minutes: '', notes: '',
};
export function toggle(list, id) {
  return list.includes(id) ? list.filter(item => item !== id) : [...list, id];
}
const bounds = {
  age: ['Age', 1, 120], height: ['Height', 30, 275], weight: ['Weight', 1, 650],
  pushups: ['Push-ups', 0, 999], squats: ['Squats', 0, 999], plank: ['Plank seconds', 0, 3600],
};
function numericError(draft, keys) {
  for (const key of keys) {
    const value = draft[key];
    const [label, min, max] = bounds[key];
    const pattern = ['height', 'weight'].includes(key) ? /^\d+(\.\d+)?$/ : /^\d+$/;
    if (value && (!pattern.test(value) || Number(value) < min || Number(value) > max))
      return `Enter ${label.toLowerCase()} between ${min} and ${max}, or leave it blank.`;
  }
  return '';
}
export function validate(draft, step) {
  switch (step) {
    case 0: return numericError(draft, ['age', 'height', 'weight']);
    case 1: return Object.hasOwn(goals, draft.primary) && (!draft.secondary ||
      (Object.hasOwn(goals, draft.secondary) && draft.secondary !== draft.primary)) ? '' : 'Choose a primary goal and a different secondary goal if desired.';
    case 2: return numericError(draft, ['pushups', 'squats', 'plank']);
    case 3: return draft.equipment.length ? '' : 'Choose at least one equipment option.';
    case 4: return draft.days.length ? '' : 'Choose at least one training day.';
    case 5: return ['15','30','45','60'].includes(draft.minutes) ? '' : 'Choose a session length.';
    default: return '';
  }
}

export function restore(data) {
  if (!data || data.version !== 1 || !Number.isInteger(data.step) || data.step < 0 || data.step >= titles.length)
    throw Error('Invalid onboarding draft');
  const draft = { ...blank, step: data.step };
  for (const key of Object.keys(blank)) {
    if (typeof blank[key] === 'string' && typeof data[key] === 'string') draft[key] = data[key];
  }
  for (const key of ['guidance', 'reminders', 'reduceMotion']) {
    if (typeof data[key] === 'boolean') draft[key] = data[key];
  }
  for (const [key, choices] of [['equipment', equipment], ['days', days]]) {
    draft[key] = Object.keys(choices).filter(id => Array.isArray(data[key]) && data[key].includes(id));
  }
  for (let i = 0; i < draft.step; i++) {
    if (validate(draft, i)) { draft.step = i; break; }
  }
  draft.complete = data.complete === true && draft.step === titles.length - 1;
  return draft;
}
