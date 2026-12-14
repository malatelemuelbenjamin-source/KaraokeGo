import { ReactNode, useEffect, useState } from 'react';
import { Animated, Platform, StyleProp, ViewStyle } from 'react-native';

import { motion } from '@/theme';
import { useReducedMotion } from '@/store/preferences';

type FadeInProps = {
  children: ReactNode;
  delay?: number;
  offset?: number;
  style?: StyleProp<ViewStyle>;
};

/** One quiet fade and lift on mount. It is skipped when Reduce motion is on. */
export function FadeIn({ children, delay = 0, offset = 10, style }: FadeInProps) {
  const reduceMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.base,
      delay,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, reduceMotion]);

  return (
    <Animated.View
      style={[
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] }) }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
