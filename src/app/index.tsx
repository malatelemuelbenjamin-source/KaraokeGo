import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, gradients, motion, radius, spacing } from '@/theme';
import { useReducedMotion } from '@/store/preferences';

/**
 * Splash screen. It shows the brand, then opens the tab navigator.
 * It carries no data and no playback.
 */
export default function SplashScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [intro] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [bar] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    // A deep link must not be replaced by the tab bar.
    if (pathname !== '/') {
      return;
    }

    if (reduceMotion) {
      intro.setValue(1);
      bar.setValue(1);
    } else {
      Animated.parallel([
        Animated.timing(intro, {
          toValue: 1,
          duration: motion.slow,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(bar, {
          toValue: 1,
          duration: 1100,
          delay: 150,
          useNativeDriver: false,
        }),
      ]).start();
    }

    const timer = setTimeout(
      () => router.replace('/(tabs)'),
      reduceMotion ? 450 : 1500,
    );
    return () => clearTimeout(timer);
  }, [bar, intro, pathname, reduceMotion, router]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.karaoke} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe}>
        <Animated.View
          style={[
            styles.brand,
            {
              opacity: intro,
              transform: [
                { scale: intro.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
              ],
            },
          ]}
        >
          <View style={styles.badge}>
            <Ionicons name="mic" size={40} color={colors.background} />
          </View>
          <Text style={styles.wordmark}>
            KARAOKE<Text style={styles.wordmarkAccent}>GO</Text>
          </Text>
          <Text style={styles.tagline}>Your Music. Your Lyrics. Your Karaoke.</Text>
        </Animated.View>

        <View style={styles.footer}>
          <View style={styles.barTrack}>
            <Animated.View
              style={[
                styles.barFill,
                {
                  width: bar.interpolate({ inputRange: [0, 1], outputRange: ['8%', '100%'] }),
                },
              ]}
            />
          </View>
          <Text style={styles.loadingText}>Starting on this device</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, justifyContent: 'space-between', paddingHorizontal: spacing.xl },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  badge: {
    width: 96,
    height: 96,
    borderRadius: radius.xl,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  wordmark: { color: colors.textPrimary, fontSize: 34, fontWeight: '800', letterSpacing: 1.4 },
  wordmarkAccent: { color: colors.accent },
  tagline: { color: colors.textSecondary, fontSize: 13, letterSpacing: 0.3 },
  footer: { paddingBottom: spacing.xxxl, gap: spacing.md, alignItems: 'center' },
  barTrack: {
    width: 148,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  barFill: { height: 4, borderRadius: radius.pill, backgroundColor: colors.accent },
  loadingText: { color: colors.textMuted, fontSize: 11.5, letterSpacing: 0.6, textTransform: 'uppercase' },
});
