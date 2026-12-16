import { useEffect, useState } from 'react';
import { AppState, Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Paths } from 'expo-file-system';
import { Action, Label, layout, useTheme } from './foundation';
import { Options } from './WorkoutLibrary';
import { byId } from './workouts.mjs';
import { completed, dayNumber, duration, localDate, overview, period, progression, readResults } from './progress.mjs';

function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s';
}
function Heading({ children }) {
  return <Label heading style={{ fontSize: 21, marginTop: layout.gap, marginBottom: 8 }}>{children}</Label>;
}
function Strength({ results, stats }) {
  const { colors } = useTheme();
  const [choice, setChoice] = useState(null);
  const ids = stats.exercises;
  const id = ids.includes(choice) ? choice : ids[0];
  if (!id) return null;
  return <>
    <Heading>Strength progression</Heading>
    <Options values={ids.map(key => byId[key].name)} selected={byId[id].name}
      choose={name => setChoice(ids.find(key => byId[key].name === name))} />
    {['amount', 'kg'].map(metric => {
      const points = progression(stats.sessions, id, metric);
      if (!points.length) return null;
      const all = progression(results, id, metric);
      const record = Math.max(...all.map(point => point.best));
      const unit = metric === 'kg' ? 'kg' : byId[id].unit;
      return <View key={metric} style={{ marginVertical: 8 }}>
        <Label style={{ fontSize: 24, fontWeight: '700' }}>{points.at(-1).best} {unit}</Label>
        <Label>Latest best set · All-time record {record} {unit}</Label>
        {points.map(point => <View key={point.id} style={{ paddingVertical: 8 }}>
          <Label>{new Date(point.ended).toLocaleString()} · {point.best} {unit}</Label>
          <View style={{ backgroundColor: colors.accent, height: 4, borderRadius: 2,
            width: (record ? point.best / record * 100 : 0) + '%' }} />
        </View>)}
      </View>;
    })}
  </>;
}

function Calendar({ range, history, selected, choose }) {
  const { colors } = useTheme();
  const logged = new Set(history.map(s => dayNumber(s.ended)));
  const offset = (localDate(range.start).getDay() + 6) % 7;
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {['Mo','Tu','We','Th','Fr','Sa','Su'].map(name =>
        <Label key={name} style={{ width: '14.28%', textAlign: 'center' }}>{name}</Label>)}
      {Array.from({ length: offset + range.end - range.start }, (_, i) => {
        const day = range.start + i - offset;
        if (i < offset) return <View key={day} style={{ width: '14.28%' }} />;
        const saved = logged.has(day);
        return <Action key={day} disabled={!saved} onPress={() => choose(selected === day ? null : day)}
          accessibilityLabel={localDate(day).toLocaleDateString() + (saved ? ', saved workout' : '')}
          accessibilityState={{ selected: selected === day, disabled: !saved }}
          style={{ width: '14.28%', minWidth: 0, alignItems: 'center', borderBottomWidth: saved ? 3 : 0,
            borderColor: colors.accent, backgroundColor: selected === day ? colors.surface : colors.canvas }}>
          <Label style={{ color: saved ? colors.accent : colors.secondary, fontWeight: saved ? '700' : '400' }}>{localDate(day).getDate()}</Label>
        </Action>;
      })}
    </View>
    {selected !== null && <Action onPress={() => choose(null)}><Label>Show all dates</Label></Action>}
  </>;
}

function History({ stats, range }) {
  const { colors } = useTheme();
  const [day, select] = useState(null);
  const [detail, open] = useState(null);
  const sessions = stats.history.filter(s => day === null || dayNumber(s.ended) === day).reverse();
  return <>
    <Heading>Workout history</Heading>
    <Calendar history={stats.history} range={range} selected={day} choose={select} />
    {!sessions.length && <Label>No sessions saved for this period.</Label>}
    {sessions.map(s => <Action key={s.id} onPress={() => open(s)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line }}>
      <Label style={{ fontWeight: '700' }}>{s.title} · {completed(s) ? 'Completed' : s.reason === 'ended early' ? 'Ended early' : 'No activity'}</Label>
      <Label>{new Date(s.ended).toLocaleString()} · {s.log.length} sets</Label>
    </Action>)}
    {detail && <Modal onRequestClose={() => open(null)}>
      <SafeAreaView style={{ flex: 1, paddingHorizontal: layout.inset, backgroundColor: colors.canvas }}>
        <Action onPress={() => open(null)}><Label>‹ Workout history</Label></Action>
        <ScrollView>
          <Label heading>{detail.title}</Label>
          <Label>{new Date(detail.ended).toLocaleString()}</Label>
          <Label>{detail.reason} · {clock(duration(detail))} {detail.pausedMs == null ? 'elapsed' : 'excluding pauses'}</Label>
          <Heading>Logged sets</Heading>
          {!detail.log.length && <Label>No sets logged.</Label>}
          {detail.log.map((set, i) => <Label key={i} style={{ paddingVertical: 8 }}>
            {byId[set.exerciseId].name} · Set {set.set} · {set.amount} {set.unit}{set.kg != null ? ' · ' + set.kg + ' kg' : ''}
          </Label>)}
          <Label>Exercises skipped · {detail.skipped?.length ?? 0}</Label>
          <Heading>Feedback</Heading>
          <Label>{detail.difficulty || 'Difficulty unrated'}</Label>
          <Label>{detail.pain ? 'Pain or discomfort reported' : 'No pain report recorded'}</Label>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}

export default function Progress({ visible }) {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('Week');
  const [offset, move] = useState(0);
  function load() {
    try { setData(readResults(Paths.document.list())); }
    catch { setData({ failed: true }); }
  }
  useEffect(() => {
    if (!visible) return;
    load();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') load(); });
    return () => listener.remove();
  }, [visible]);
  if (!data) return <Label>Loading saved workouts…</Label>;
  if (data.failed) return <Action onPress={load}><Label>Could not open history. Tap to retry.</Label></Action>;
  const today = dayNumber(Date.now());
  const range = period(today, filter === 'Month', offset);
  const stats = overview(data.results, range, today);
  return <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
    <Label heading>GETTING STRONGER</Label>
    <Options values={['Week', 'Month']} selected={filter} choose={value => { setFilter(value); move(0); }} />
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Action accessibilityLabel="Previous period" onPress={() => move(offset - 1)}><Label style={{ fontSize: 24 }}>‹</Label></Action>
      <Label style={{ flex: 1, textAlign: 'center' }}>{localDate(range.start).toLocaleDateString()} – {localDate(range.end - 1).toLocaleDateString()}</Label>
      <Action accessibilityLabel="Next period" disabled={!offset} onPress={() => move(offset + 1)}>
        <Label style={{ textAlign: 'right', fontSize: 24, opacity: offset ? 1 : 0.3 }}>›</Label>
      </Action>
    </View>
    {offset !== 0 && <Action onPress={() => move(0)}><Label>Return to today</Label></Action>}
    {data.errors > 0 && <Action onPress={load}><Label accessibilityRole="alert">Unreadable results · {data.errors}. Tap to retry.</Label></Action>}
    {!stats.sessions.length ? <Label>Complete and save a workout to see training trends for this period.</Label> : <>
      <Heading>Training overview</Heading>
      <Label>Workouts completed · {stats.sessions.length}</Label>
      <Label>Training duration · {clock(stats.time)}</Label>
      <Label>Includes rest. Older sessions include pauses.</Label>
      <Label>Longest streak · {stats.streak} {stats.streak === 1 ? 'day' : 'days'}</Label>
      <Label>Consistency · {stats.days.size} of {stats.elapsed} days trained</Label>
      <Strength results={data.results} stats={stats} />
      <Heading>Muscle coverage</Heading>
      {[...stats.muscles].map(([name, count]) => <Label key={name}>{name} · {count} {count === 1 ? 'set' : 'sets'}</Label>)}
    </>}
    <History key={range.start + '-' + filter} stats={stats} range={range} />
  </ScrollView>;
}
