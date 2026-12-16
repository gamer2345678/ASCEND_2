import { usePreferences } from '../src/Preferences';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Label, layout, useTheme } from '../src/foundation';

import Home from '../src/Home';
import Progress from '../src/Progress';
import SessionGate from '../src/SessionGate';
import Workouts from '../src/Workouts';
import OnboardingGate from '../src/OnboardingGate';
import { boundedPage, swipeDestination, tabs } from '../src/navigation.mjs';
const icons = ['⌂', '≡', '▥'];


export default function Foundation() {
  return <OnboardingGate><SessionGate>{(begin, completedId) =>
    <FoundationTabs begin={begin} completedId={completedId} />}</SessionGate></OnboardingGate>;
}

function FoundationTabs({ begin, completedId }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [systemReduce, setReduce] = useState(true);
  const reduce = systemReduce || usePreferences().saved.reduceMotion;
  const position = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduce(value); });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { mounted = false; sub.remove(); };
  }, []);
  function go(next) {
    const target = boundedPage(next);
    setIndex(target);
    if (reduce) position.setValue(target);
    else Animated.timing(position, { toValue: target, duration: 330, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }
  const horizontal = (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > 2 * Math.abs(g.dy);
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: horizontal,
    onPanResponderMove: (_, g) => {
      if (!reduce) position.setValue(boundedPage(index - g.dx / width));
    },
    onPanResponderRelease: (_, g) => go(swipeDestination(index, g.dx, g.vx, width)),
    onPanResponderTerminate: () => go(index),
  });
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: layout.inset, minHeight: 64 }}>
      <Label style={{ fontSize: 22, fontWeight: '800' }}>ASCEND</Label>
      {index === 0 && <Action accessibilityLabel="Open profile" onPress={() => router.push('/profile')} style={{ alignItems: 'center' }}>
        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: colors.accent }} />
      </Action>}
    </View>
    <View {...pan.panHandlers} style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View style={{ flex: 1, width: width * tabs.length, flexDirection: 'row', transform: [{ translateX: Animated.multiply(position, -width) }] }}>
        {tabs.map((name, i) => <View key={name} accessibilityElementsHidden={index !== i} importantForAccessibility={index === i ? 'auto' : 'no-hide-descendants'}
          style={{ width, paddingHorizontal: layout.inset }}>
          {i === 0 ? <Home begin={begin} completedId={completedId} openWorkouts={() => go(1)} openProgress={() => go(2)} /> : i === 1 ? <Workouts begin={begin} /> :
            <Progress visible={index === 2} />}
        </View>)}
      </Animated.View>
    </View>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.line }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 24, height: 3, left: width / 6 - 12, backgroundColor: colors.accent, transform: [{ translateX: Animated.multiply(position, width / 3) }] }} />
      {tabs.map((name, i) => <Action key={name} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: i === index }}
        onPress={() => go(i)} style={{ flex: 1, minHeight: 64, alignItems: 'center', paddingVertical: 4 }}>
        <Label style={{ fontSize: 22, color: index === i ? colors.accent : colors.secondary }}>{icons[i]}</Label>
        <Label style={{ fontSize: 12, color: index === i ? colors.accent : colors.secondary }}>{name}</Label>
      </Action>)}
    </View>
  </SafeAreaView>;
}
