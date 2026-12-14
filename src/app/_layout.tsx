import { ErrorBoundaryProps, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PlayerProvider } from '@/features/player/PlayerProvider';
import { FavoritesProvider } from '@/store/favorites';
import { LibraryProvider } from '@/store/library';
import { PreferencesProvider } from '@/store/preferences';
import { colors, radius, spacing } from '@/theme';

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <FavoritesProvider>
        <LibraryProvider>
          <PlayerProvider>
            <SafeAreaProvider>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.background },
                  animation: 'slide_from_right',
                }}
              >
                <Stack.Screen name="index" options={{ animation: 'fade' }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen name="search-results" />
                <Stack.Screen name="song" />
                <Stack.Screen name="player" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="karaoke" options={{ animation: 'fade' }} />
                <Stack.Screen name="favorites" />
                <Stack.Screen name="recently-played" />
                <Stack.Screen name="audio-test" />
                <Stack.Screen name="+not-found" />
              </Stack>
            </SafeAreaProvider>
          </PlayerProvider>
        </LibraryProvider>
      </FavoritesProvider>
    </PreferencesProvider>
  );
}

/** A readable screen instead of a blank page if a screen throws an error. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.errorRoot}>
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Something went wrong</Text>
        <Text style={styles.errorMessage}>{error.message}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={retry}
          style={({ pressed }) => [styles.errorButton, pressed && styles.errorButtonPressed]}
        >
          <Text style={styles.errorButtonLabel}>Try again</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  errorRoot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  errorTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
  errorMessage: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  errorButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xl,
    minHeight: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorButtonPressed: { opacity: 0.8 },
  errorButtonLabel: { color: colors.background, fontSize: 14, fontWeight: '700' },
});
