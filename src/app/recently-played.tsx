import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePlayer } from '@/features/player/PlayerProvider';
import { listRecentSongs } from '@/services/database';
import { colors, radius, spacing } from '@/theme';
import type { ImportedSong } from '@/types/audio';

type RecentItem = { song: ImportedSong; playedAt: number };

/** Real playback history. Only songs that actually started are here. */
export default function RecentlyPlayedScreen() {
  const router = useRouter();
  const { playSong } = usePlayer();
  const [items, setItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const rows = await listRecentSongs(50);
      setItems(rows);
    } catch (error) {
      console.warn('[karaokego] Could not read the playback history.', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const plays = items.length;
  const today = items.filter((item) => {
    const day = new Date(item.playedAt);
    const now = new Date();
    return day.toDateString() === now.toDateString();
  }).length;

  return (
    <Screen>
      <ScreenHeader title="Recently Played" subtitle="Newest first" />

      <View style={styles.chips}>
        <Chip label={`All ${plays}`} tone="accent" />
        <Chip label={`Today ${today}`} tone="muted" />
        <Chip label={`Earlier ${Math.max(plays - today, 0)}`} tone="muted" />
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : items.length === 0 ? (
        <>
          <EmptyState
            icon="time-outline"
            title="No playback history"
            message="Songs you play appear here with the time you played them. The list is stored only on this phone."
          />
          <Text style={styles.footnote}>Play a song from your library to start the history.</Text>
        </>
      ) : (
        <View style={styles.list}>
          {items.map((item, index) => (
            <Pressable
              key={`${item.song.id}-${item.playedAt}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Play ${item.song.title}`}
              onPress={() => {
                playSong(item.song);
                router.push('/player');
              }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <Ionicons name="play" size={16} color={colors.accent} />
              </View>
              <View style={styles.texts}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.song.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.song.artist ?? 'Unknown artist'} · {formatWhen(item.playedAt)}
                </Text>
              </View>
              <Text style={styles.count}>{item.song.playCount}×</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

function formatWhen(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `Today ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
  }
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: spacing.lg },
  loading: { paddingVertical: spacing.xl, alignItems: 'center' },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  pressed: { opacity: 0.78 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 14.5, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 11.5 },
  count: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
});
