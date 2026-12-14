import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { colors, radius, spacing } from '@/theme';
import type { SongSummary } from '@/types/song';
import { formatDuration } from '@/utils/format';

type SongCardProps = {
  song: SongSummary;
  onPress: (song: SongSummary) => void;
  /** Shows a small remove button, used in Favorites. */
  onRemove?: (song: SongSummary) => void;
};

/** One real LRCLIB record. It shows only the fields the API returned. */
export function SongCard({ song, onPress, onRemove }: SongCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${song.trackName} by ${song.artistName}`}
      accessibilityHint="Opens the song details"
      onPress={() => onPress(song)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.artwork, song.instrumental && styles.artworkInstrumental]}>
        <Ionicons
          name={song.instrumental ? 'musical-notes-outline' : 'mic-outline'}
          size={20}
          color={colors.accent}
        />
      </View>

      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1}>
          {song.trackName}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {song.artistName}
        </Text>
        {song.albumName ? (
          <Text style={styles.album} numberOfLines={1}>
            {song.albumName}
          </Text>
        ) : null}
        <View style={styles.chips}>
          {song.hasSyncedLyrics ? <Chip label="Synced" icon="pulse-outline" tone="accent" /> : null}
          {song.hasPlainLyrics ? <Chip label="Plain" icon="document-text-outline" tone="neutral" /> : null}
          {song.instrumental ? <Chip label="Instrumental" icon="musical-notes-outline" tone="muted" /> : null}
          {!song.hasSyncedLyrics && !song.hasPlainLyrics && !song.instrumental ? (
            <Chip label="No lyrics" icon="close-circle-outline" tone="muted" />
          ) : null}
        </View>
      </View>

      <View style={styles.side}>
        <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
        {onRemove ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${song.trackName} from favorites`}
            onPress={() => onRemove(song)}
            hitSlop={8}
            style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={16} color={colors.textMuted} />
          </Pressable>
        ) : (
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  pressed: { opacity: 0.77 },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkInstrumental: { backgroundColor: colors.backgroundElevated },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  artist: { color: colors.textSecondary, fontSize: 13 },
  album: { color: colors.textMuted, fontSize: 11.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  side: { alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.sm, alignSelf: 'stretch' },
  duration: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
  remove: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundElevated,
  },
});
