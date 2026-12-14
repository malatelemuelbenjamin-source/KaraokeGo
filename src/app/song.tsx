import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { buildLyricsPreview } from '@/utils/lyrics';
import { StyleSheet, Text, View } from 'react-native';

import { useSongDetails } from '@/features/song/useSongDetails';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusNote } from '@/components/ui/StatusNote';
import { useFavorites } from '@/store/favorites';
import { colors, radius, spacing } from '@/theme';
import { formatDuration, joinMeta } from '@/utils/format';

/** Song details from LRCLIB. The lyrics text is shown, never invented. */
export default function SongDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const parsedId = Number.parseInt(params.id ?? '', 10);
  const songId = Number.isFinite(parsedId) && parsedId > 0 ? parsedId : null;

  const { status, song, error, reload } = useSongDetails(songId);
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = song ? isFavorite(song.id) : false;

  const preview = useMemo(() => buildLyricsPreview(song?.plainLyrics, song?.syncedLyrics), [song]);

  return (
    <Screen>
      <ScreenHeader
        title="Song Details"
        right={
          song ? (
            <IconButton
              icon={favorite ? 'heart' : 'heart-outline'}
              accessibilityLabel={favorite ? 'Remove from favorites' : 'Add to favorites'}
              variant={favorite ? 'accent' : 'surface'}
              onPress={() => toggleFavorite(song)}
            />
          ) : null
        }
      />

      {songId === null ? (
        <EmptyState
          icon="musical-note-outline"
          title="No song selected"
          message="Open a song from search results. This screen shows its real title, artist, album, duration and lyrics."
          action={<Button label="Go to search" variant="secondary" icon="search" onPress={() => router.push('/search')} />}
        />
      ) : null}

      {songId !== null && status === 'loading' ? (
        <View style={styles.loading}>
          <Skeleton height={96} width={96} radiusValue={radius.lg} />
          <Skeleton height={20} width="70%" />
          <Skeleton height={14} width="45%" />
          <Skeleton height={14} width="35%" />
          <Skeleton height={120} />
        </View>
      ) : null}

      {songId !== null && status === 'error' ? (
        <View style={styles.errorBlock}>
          <StatusNote icon="alert-circle-outline" title={error?.title ?? 'Could not load'} message={error?.message ?? 'Try again.'} />
          {error?.canRetry !== false ? (
            <Button label="Try again" icon="refresh" variant="secondary" onPress={reload} />
          ) : null}
          <Button label="Back to search" variant="ghost" onPress={() => router.push('/search')} />
        </View>
      ) : null}

      {song && status === 'success' ? (
        <View style={styles.content}>
          <View style={styles.headerCard}>
            <View style={[styles.artwork, song.instrumental && styles.artworkInstrumental]}>
              <Ionicons name={song.instrumental ? 'musical-notes' : 'mic'} size={38} color={colors.accent} />
            </View>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{song.trackName}</Text>
              <Text style={styles.artist}>{song.artistName}</Text>
              <Text style={styles.meta}>{joinMeta([song.albumName, formatDuration(song.duration)])}</Text>
            </View>
          </View>

          <View style={styles.chips}>
            {song.hasSyncedLyrics ? <Chip label="Synced lyrics" icon="pulse-outline" tone="accent" /> : null}
            {song.hasPlainLyrics ? <Chip label="Plain lyrics" icon="document-text-outline" /> : null}
            {song.instrumental ? <Chip label="Instrumental" icon="musical-notes-outline" tone="muted" /> : null}
            {!song.hasSyncedLyrics && !song.hasPlainLyrics && !song.instrumental ? (
              <Chip label="No lyrics" icon="close-circle-outline" tone="muted" />
            ) : null}
          </View>

          <Card style={styles.lyricsCard}>
            <Text style={styles.cardTitle}>Lyrics preview</Text>
            {preview.lines.length > 0 ? (
              <>
                <View style={styles.lyricLines}>
                  {preview.lines.map((line, index) => (
                    <Text key={`${index}-${line.slice(0, 12)}`} style={styles.lyricLine}>
                      {line}
                    </Text>
                  ))}
                </View>
                <Text style={styles.cardCaption}>
                  {preview.source === 'plain'
                    ? 'Plain lyrics from LRCLIB. The full text appears in the karaoke screen.'
                    : 'Preview from synchronized lyrics. Timestamps are hidden here.'}
                </Text>
              </>
            ) : (
              <Text style={styles.cardCaption}>
                {song.instrumental
                  ? 'LRCLIB marks this track as instrumental. It has no lyrics.'
                  : 'LRCLIB has no lyrics text for this record.'}
              </Text>
            )}
          </Card>

          <View style={styles.actions}>
            <Button
              label={favorite ? 'In favorites' : 'Add to favorites'}
              icon={favorite ? 'heart' : 'heart-outline'}
              onPress={() => toggleFavorite(song)}
              fullWidth
            />
            <Button
              label="Karaoke mode"
              icon="mic"
              variant="secondary"
              fullWidth
              onPress={() =>
                router.push({
                  pathname: '/karaoke',
                  params: { id: String(song.id), title: song.trackName, artist: song.artistName },
                })
              }
            />
          </View>

          <Text style={styles.footnote}>
            Lyrics from LRCLIB. Karaoke mode shows the timed lines. Play your own audio file in the player.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  loading: { gap: spacing.md },
  errorBlock: { gap: spacing.md, alignItems: 'flex-start' },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  artwork: {
    width: 96,
    height: 96,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkInstrumental: { backgroundColor: colors.backgroundElevated },
  titleBlock: { flex: 1, gap: 3 },
  title: { color: colors.textPrimary, fontSize: 19, fontWeight: '800' },
  artist: { color: colors.textSecondary, fontSize: 14 },
  meta: { color: colors.textMuted, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  lyricsCard: { gap: spacing.md },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  lyricLines: { gap: 6 },
  lyricLine: { color: colors.textSecondary, fontSize: 14, lineHeight: 21 },
  cardCaption: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17 },
  actions: { gap: spacing.md },
  footnote: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17 },
});
