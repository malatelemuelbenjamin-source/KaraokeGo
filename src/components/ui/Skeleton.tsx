import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, ViewStyle } from 'react-native';

import { colors, radius } from '@/theme';

type SkeletonProps = {
  height?: number;
  width?: number | `${number}%`;
  radiusValue?: number;
  style?: ViewStyle;
};

/** Placeholder shape for a loading state. It holds no data. */
export function Skeleton({ height = 16, width = '100%', radiusValue = radius.sm, style }: SkeletonProps) {
  const [opacity] = useState(() => new Animated.Value(0.4));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.block, { height, width, borderRadius: radiusValue, opacity }, style]}
    />
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.cardAlt },
});
