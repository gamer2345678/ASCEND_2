// Offline catalogue contract. Exercises have stable IDs and a target unit.
// Workout slots retain their position when a preparation draft substitutes an exercise.
function exercise(id, name, muscle, equipment, description, unit = 'reps') {
  return { id, name, muscle, equipment, description, unit };
}
export const exercises = [
  exercise('push-up', 'Push-ups', 'Chest', 'Bodyweight', 'A horizontal pushing movement.'),
  exercise('floor-press', 'Floor press', 'Chest', 'Dumbbells', 'A chest press performed from the floor.'),
  exercise('row', 'Dumbbell row', 'Back', 'Dumbbells', 'A pulling movement using a dumbbell.'),
  exercise('pull-up', 'Pull-up', 'Back', 'Pull-up bar', 'A vertical pulling movement using a fixed bar.'),
  exercise('press', 'Shoulder press', 'Shoulders', 'Dumbbells', 'An overhead pressing movement.'),
  exercise('arm-circle', 'Arm circles', 'Shoulders', 'Bodyweight', 'A shoulder mobility movement.', 'seconds'),
  exercise('plank', 'Plank', 'Core', 'Bodyweight', 'A stationary trunk hold.', 'seconds'),
  exercise('squat', 'Squat', 'Legs', 'Bodyweight', 'A standing knee and hip bending movement.'),
  exercise('goblet', 'Goblet squat', 'Legs', 'Dumbbells', 'A squat with a dumbbell held at the chest.'),
  exercise('lunge', 'Reverse lunge', 'Legs', 'Bodyweight', 'A stepping movement for the lower body.'),
  exercise('ankle', 'Ankle circles', 'Legs', 'Bodyweight', 'A seated ankle mobility movement.', 'seconds'),
];
export const byId = Object.fromEntries(exercises.map(item => [item.id, item]));
function slot(exerciseId, sets, target) { return { exerciseId, sets, target }; }
export const workouts = [
  { id: 'demo-upper', name: 'Upper body', slots: [slot('push-up',3,8), slot('row',3,10), slot('press',2,8), slot('arm-circle',1,20), slot('plank',2,20)] },
  { id: 'demo-lower', name: 'Lower body', slots: [slot('squat',3,8), slot('lunge',2,8), slot('ankle',1,20), slot('plank',2,20)] },
];
export function searchExercises(query, muscle, equipment) {
  const term = query.trim().toLowerCase();
  return exercises.filter(item => item.name.toLowerCase().includes(term) &&
    (!muscle || item.muscle === muscle) && (!equipment || item.equipment === equipment));
}
export function alternatives(workout, index) {
  const original = byId[workout.slots[index].exerciseId];
  return exercises.filter(item => item.muscle === original.muscle && item.unit === original.unit);
}
export function validSlot(workout, index, entry) {
  if (!entry || !alternatives(workout, index).some(item => item.id === entry.exerciseId)) return false;
  const max = byId[entry.exerciseId].unit === 'seconds' ? 600 : 100;
  return Number.isInteger(entry.sets) && entry.sets >= 1 && entry.sets <= 10 &&
    Number.isInteger(entry.target) && entry.target >= 1 && entry.target <= max;
}
export function restoreSlots(workout, saved) {
  return workout.slots.map((base, index) => validSlot(workout, index, saved?.[index]) ? saved[index] : base);
}
export function targets(entry) {
  return entry.sets + ' × ' + entry.target + ' ' + byId[entry.exerciseId].unit;
}
