export const tabs = ['Home', 'Workouts', 'Progress'];

export function boundedPage(page) {
  return Math.max(0, Math.min(tabs.length - 1, page));
}

export function swipeDestination(page, distance, velocity, width) {
  const commit = Math.abs(distance) > width / 5 || Math.abs(velocity) > 0.45;
  return boundedPage(commit ? page - Math.sign(distance) : page);
}

export function usesDarkPalette(preference, system) {
  return preference === 'Dark' || (preference === 'System' && system === 'dark');
}
