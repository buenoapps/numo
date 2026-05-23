import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

/**
 * One-shot confetti burst. Drop on top of any screen with `pointerEvents="none"`
 * so it doesn't block taps. Use the `triggerKey` prop with a counter — every
 * change re-mounts each particle and re-randomises its trajectory.
 */
type Props = {
  triggerKey: number | string;
  count?: number;
  /** ms — total duration of the burst before particles are off-screen. */
  duration?: number;
};

const COLORS = ['#FACC15', '#22C55E', '#3B82F6', '#EC4899', '#F97316', '#7C3AED', '#FFFFFF'];

export function Confetti({ triggerKey, count = 128, duration = 2200 }: Props) {
  // Stable list of indices — the random work happens inside each Particle's
  // lazy useState initializer so the React Compiler-aware lint stays happy.
  // A new triggerKey remounts the particles (different keys) which re-runs
  // the lazy initializers and so re-randomises everything.
  const indices = Array.from({ length: count }, (_, i) => i);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {indices.map((i) => (
        <Particle key={`${triggerKey}-${i}`} duration={duration} />
      ))}
    </View>
  );
}

type Plan = {
  leftPct: number;
  size: number;
  color: string;
  drift: number;
  rotateEnd: number;
  delay: number;
  particleDuration: number;
};

function buildPlan(duration: number): Plan {
  return {
    leftPct: Math.random() * 100,
    size: 8 + Math.floor(Math.random() * 8),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    drift: -40 + Math.random() * 80,
    rotateEnd: -360 + Math.random() * 720,
    delay: Math.floor(Math.random() * 250),
    particleDuration: Math.floor(duration * (0.7 + Math.random() * 0.5)),
  };
}

function Particle({ duration }: { duration: number }) {
  // useState's lazy initializer runs once per mount — that's where the
  // randoms live so they're stable for the life of this particle but fresh
  // whenever the parent remounts us via a new `triggerKey`.
  const [plan] = useState<Plan>(() => buildPlan(duration));
  const { height } = useWindowDimensions();

  const y = useSharedValue(-40);
  const x = useSharedValue(0);
  const rot = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    y.value = withDelay(
      plan.delay,
      withTiming(height + 40, { duration: plan.particleDuration, easing: Easing.in(Easing.cubic) }),
    );
    x.value = withDelay(plan.delay, withTiming(plan.drift, { duration: plan.particleDuration }));
    rot.value = withDelay(plan.delay, withTiming(plan.rotateEnd, { duration: plan.particleDuration }));
    opacity.value = withDelay(
      plan.delay + plan.particleDuration - 400,
      withTiming(0, { duration: 400 }),
    );
    return () => {
      cancelAnimation(y);
      cancelAnimation(x);
      cancelAnimation(rot);
      cancelAnimation(opacity);
    };
    // Animation parameters are stable for a single particle (lazy-state-init).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: y.value },
      { translateX: x.value },
      { rotate: `${rot.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: `${plan.leftPct}%`,
          width: plan.size,
          height: plan.size * 0.5,
          backgroundColor: plan.color,
          borderRadius: 2,
        },
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  particle: {
    position: 'absolute',
    top: 0,
  },
});
