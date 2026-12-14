import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusNote } from '@/components/ui/StatusNote';
import { KaraokeLyrics } from '@/features/lyrics/KaraokeLyrics';
import { usePlaybackPosition } from '@/features/lyrics/playback';
import { playbackProgress } from '@/features/lyrics/sync';
import { useSongDetails } from '@/features/song/useSongDetails';
import { usePreferences } from '@/store/preferences';
import { colors, gradients, layout, lyricsSizes, radius, spacing } from '@/theme';
import { parseLyrics } from '@/utils/lrcParser';

/**
 * Full-screen karaoke.
 * Lyrics come from the LRCLIB record and are shown as they are.
 * Audio is not connected yet, so the lyric engine has no moving position.
 */
export default function KaraokeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; title?: string; artist?: string }>();
  const { preferences } = usePreferences();
  const playback = usePlaybackPosition();

  const parsedId = Number.parseInt(params.id ?? '', 10);
  const songId = Number.isFinite(parsedId) && parsedId > 0 ? parsedId : null;

  const { status, song, error, reload } = useSongDetails(songId);

  const lyrics = useMemo(
    () => parseLyrics({ plainLyrics: song?.plainLyrics, syncedLyrics: song?.syncedLyrics }),
    [song?.plainLyrics, song?.syncedLyrics],
  );

  const title = song?.trackName ?? (params.title ?? '').trim();
  const artist = song?.artistName ?? (params.artist ?? '').trim();
  const lyricSize = lyricsSizes[preferences.lyricsSize];
  const durationMs = playback.durationMs ?? (song ? song.duration * 1_000 : null);
  const progress = playbackProgress(playback.positionMs, durationMs);
  const audioConnected = playback.source !== 'none';

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const offsetLabel =
    preferences.syncOffset === 0
      ? 'Sync 0.0s'
      : `Sync ${preferences.syncOffset > 0 ? '+' : ''}${preferences.syncOffset.toFixed(1)}s`;

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.karaoke} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.topBar}>
          <IconButton icon="chevron-down" accessibilityLabel="Exit karaoke" variant="ghost" onPress={close} />
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {title || 'Karaoke'}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {artist || 'No track loaded'}
            </Text>
          </View>
          <IconButton icon="heart-outline" accessibilityLabel="Favorite. Available in Phase 6" variant="ghost" disabled />
        </View>

        <View style={styles.body}>
          {songId === null ? (
            <View style={styles.stateBlock}>
              <EmptyState
                icon="musical-note-outline"
                title="No song loaded"
                message="Open a song from search results, then choose Karaoke mode. The lyrics come from that song's LRCLIB record."
                action={<Button label="Go to search" icon="search" variant="secondary" onPress={() => router.push('/search')} />}
              />
            </View>
          ) : null}

          {songId !== null && status === 'loading' ? (
            <View style={styles.loading} accessibilityLabel="Loading lyrics">
              <Skeleton height={18} width="80%" />
              <Skeleton height={26} width="70%" />
              <Skeleton height={16} width="60%" />
              <Skeleton height={16} width="65%" />
              <Skeleton height={16} width="55%" />
            </View>
          ) : null}

          {songId !== null && status === 'error' ? (
            <View style={styles.stateBlock}>
              <StatusNote
                icon="alert-circle-outline"
                title={error?.title ?? 'Could not load the lyrics'}
                message={error?.message ?? 'Try again.'}
              />
              {error?.canRetry !== false ? (
                <Button label="Try again" icon="refresh" variant="secondary" onPress={reload} />
              ) : null}
              <Button label="Back" variant="ghost" onPress={close} />
            </View>
          ) : null}

          {song && status === 'success' ? (
            <>
              <View style={styles.sourceRow}>
                {lyrics.kind === 'synced' ? (
                  <Chip label="Synced lyrics" icon="pulse-outline" tone="accent" />
                ) : null}
                {lyrics.kind === 'plain' ? <Chip label="Plain lyrics" icon="document-text-outline" /> : null}
                {lyrics.kind === 'plain' ? (
                  <Text style={styles.sourceNote}>Timing is not available</Text>
                ) : null}
              </View>

              {lyrics.kind === 'empty' ? (
                <View style={styles.stateBlock}>
                  <EmptyState
                    icon="musical-notes-outline"
                    title="No lyrics available"
                    message={
                      song.instrumental
                        ? 'LRCLIB marks this track as instrumental. It has no lyric text.'
                        : 'LRCLIB has no lyrics for this record. KARAOKEGO does not invent lyrics.'
                    }
                  />
                  <Button label="Back" variant="ghost" onPress={close} />
                </View>
              ) : (
                <KaraokeLyrics
                  key={song.id}
                  document={lyrics}
                  positionMs={playback.positionMs}
                  syncOffsetSeconds={preferences.syncOffset}
                  fontSize={lyricSize}
                  bottomPadding={spacing.sm}
                />
              )}

              {lyrics.kind === 'synced' && !audioConnected ? (
                <View style={styles.notice}>
                  <StatusNote
                    icon="information-circle-outline"
                    message="Audio comes in Phase 5. The timed lyrics are ready and will follow the player position then."
                  />
                </View>
              ) : null}

              {lyrics.kind === 'plain' ? (
                <View style={styles.notice}>
                  <StatusNote
                    icon="document-text-outline"
                    message="This record has plain lyrics only. The lines keep their original order; the app does not guess their timing."
                  />
                </View>
              ) : null}
            </>
          ) : null}
        </View>

        <View style={styles.bottom}>
          <ProgressBar value={progress} disabled />
          <View style={styles.controls}>
            <IconButton icon="play-skip-back" accessibilityLabel="Previous line. Needs audio from Phase 5" disabled iconSize={22} />
            <View style={styles.playButton}>
              <Ionicons name="play" size={28} color={colors.background} />
            </View>
            <IconButton icon="play-skip-forward" accessibilityLabel="Next line. Needs audio from Phase 5" disabled iconSize={22} />
          </View>
          <Text style={styles.offset}>{offsetLabel} · Audio not connected</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: layout.screenPadding },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  titleBlock: { flex: 1, alignItems: 'center', gap: 2 },
  title: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  artist: { color: colors.textMuted, fontSize: 12 },
  body: { flex: 1, paddingTop: spacing.md },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  sourceNote: { color: colors.textMuted, fontSize: 11.5 },
  stateBlock: { gap: spacing.md, paddingTop: spacing.lg },
  loading: { gap: spacing.md, paddingTop: spacing.xl },
  notice: { paddingTop: spacing.sm },
  bottom: { gap: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  playButton: {
    width: 62,
    height: 62,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.5,
  },
  offset: { color: colors.textMuted, fontSize: 11, textAlign: 'center', letterSpacing: 0.4 },
});
