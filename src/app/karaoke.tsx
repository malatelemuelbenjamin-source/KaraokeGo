import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SeekBar } from '@/components/ui/SeekBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusNote } from '@/components/ui/StatusNote';
import { KaraokeLyrics } from '@/features/lyrics/KaraokeLyrics';
import { useTrackLyrics } from '@/features/lyrics/useTrackLyrics';
import { usePlayer } from '@/features/player/PlayerProvider';
import { playbackProgress } from '@/features/lyrics/sync';
import { useLibrary } from '@/store/library';
import { usePreferences } from '@/store/preferences';
import { colors, gradients, layout, lyricsSizes, radius, spacing } from '@/theme';
import { formatDuration } from '@/utils/format';
import { parseLyrics } from '@/utils/lrcParser';

/**
 * Full-screen karaoke.
 *
 * The lyric line follows the real expo-audio position. A local MP3 gets its
 * lyric record from an exact LRCLIB title match; when there is no match the
 * screen says so and never shows the words of another song.
 */
export default function KaraokeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; songId?: string; title?: string; artist?: string }>();
  const { preferences } = usePreferences();
  const { songs, missingIds } = useLibrary();
  const player = usePlayer();

  const parsedLyricsId = Number.parseInt(params.id ?? '', 10);
  const lyricsId = Number.isFinite(parsedLyricsId) && parsedLyricsId > 0 ? parsedLyricsId : null;

  const localSong = params.songId ? songs.find((song) => song.id === params.songId) ?? null : null;
  const title = localSong?.title ?? (params.title ?? '').trim();
  const artist = localSong?.artist ?? (params.artist ?? '').trim();
  const audioActive = Boolean(localSong && player.currentSong?.id === localSong.id);
  const missing = localSong ? missingIds.includes(localSong.id) : false;

  const lyricsState = useTrackLyrics({
    songId: lyricsId,
    title,
    artist: artist || null,
    enabled: lyricsId === null && Boolean(localSong),
  });

  const song = lyricsState.status === 'ready' ? lyricsState.song : null;
  const lyrics = useMemo(
    () => parseLyrics({ plainLyrics: song?.plainLyrics, syncedLyrics: song?.syncedLyrics }),
    [song?.plainLyrics, song?.syncedLyrics],
  );

  const positionMs = audioActive ? player.positionMs : 0;
  const durationMs = (audioActive ? player.durationMs : null) ?? (song ? song.duration * 1000 : null);
  const progress = playbackProgress(positionMs, durationMs);
  const lyricSize = lyricsSizes[preferences.lyricsSize];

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

  const openPlayer = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/player');
    }
  };

  const noTrack = !localSong && lyricsId === null;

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
              {artist || (audioActive ? 'Unknown artist' : 'No track loaded')}
            </Text>
          </View>
          <IconButton icon="heart-outline" accessibilityLabel="Favorite. Available in Phase 6" variant="ghost" disabled />
        </View>

        <View style={styles.body}>
          {noTrack ? (
            <View style={styles.stateBlock}>
              <EmptyState
                icon="musical-note-outline"
                title="No song loaded"
                message="Play a song from your library, then choose Karaoke mode. The lyrics come from the LRCLIB record for that song."
                action={
                  <Button label="Open library" icon="library-outline" variant="secondary" onPress={() => router.push('/library')} />
                }
              />
            </View>
          ) : null}

          {lyricsState.status === 'loading' ? (
            <View style={styles.loading} accessibilityLabel="Loading lyrics">
              <Skeleton height={18} width="80%" />
              <Skeleton height={26} width="70%" />
              <Skeleton height={16} width="60%" />
              <Skeleton height={16} width="65%" />
              <Skeleton height={16} width="55%" />
            </View>
          ) : null}

          {lyricsState.status === 'error' ? (
            <View style={styles.stateBlock}>
              <StatusNote
                icon="alert-circle-outline"
                title="Could not load the lyrics"
                message={lyricsState.message}
              />
              <Button label="Back" variant="ghost" onPress={close} />
            </View>
          ) : null}

          {lyricsState.status === 'none' ? (
            <View style={styles.stateBlock}>
              <EmptyState
                icon="musical-notes-outline"
                title="No lyrics available"
                message={`${lyricsState.message} KARAOKEGO does not invent lyrics.`}
              />
              <Button
                label="Search lyrics"
                icon="search"
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: '/(tabs)/search', params: { query: [title, artist].filter(Boolean).join(' ') } })
                }
              />
            </View>
          ) : null}

          {song && lyricsState.status === 'ready' ? (
            <>
              <View style={styles.sourceRow}>
                {lyrics.kind === 'synced' ? (
                  <Chip label="Synced lyrics" icon="pulse-outline" tone="accent" />
                ) : null}
                {lyrics.kind === 'plain' ? <Chip label="Plain lyrics" icon="document-text-outline" /> : null}
                <Text style={styles.sourceNote} numberOfLines={1}>
                  {lyricsState.matched === 'title' ? 'LRCLIB match by title' : 'LRCLIB record'}
                </Text>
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
                  positionMs={positionMs}
                  syncOffsetSeconds={preferences.syncOffset}
                  fontSize={lyricSize}
                  bottomPadding={spacing.sm}
                />
              )}

              {!audioActive ? (
                <View style={styles.notice}>
                  <StatusNote
                    icon="information-circle-outline"
                    message="No audio is playing for this song. Open the player and play it to move the lyrics."
                    action={<Button label="Player" variant="ghost" size="sm" onPress={openPlayer} />}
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

          {missing ? (
            <View style={styles.notice}>
              <StatusNote
                icon="alert-circle-outline"
                title="Audio file missing"
                message="The file was moved or deleted. Import it again from the library."
              />
            </View>
          ) : null}
        </View>

        <View style={styles.bottom}>
          <SeekBar
            value={progress}
            disabled={!audioActive || player.durationMs === null}
            onSeek={(ratio) => {
              if (player.durationMs) {
                player.seekToMs(ratio * player.durationMs);
              }
            }}
            currentLabel={formatDuration(positionMs / 1000)}
            totalLabel={durationMs ? formatDuration(durationMs / 1000) : '--:--'}
          />
          <View style={styles.controls}>
            <IconButton
              icon="play-back"
              accessibilityLabel="Seek back 10 seconds"
              iconSize={22}
              onPress={() => player.skipBySeconds(-10)}
              disabled={!audioActive}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={player.isPlaying ? 'Pause' : 'Play'}
              onPress={player.togglePlay}
              disabled={!audioActive}
              style={({ pressed }) => [styles.playButton, pressed && styles.pressed, !audioActive && styles.disabled]}
            >
              <Ionicons name={player.isPlaying ? 'pause' : 'play'} size={28} color={colors.background} />
            </Pressable>
            <IconButton
              icon="play-forward"
              accessibilityLabel="Seek forward 10 seconds"
              iconSize={22}
              onPress={() => player.skipBySeconds(10)}
              disabled={!audioActive}
            />
          </View>
          <Text style={styles.offset}>
            {offsetLabel} · {audioActive ? `${player.rate}x · local audio` : 'Audio not connected'}
          </Text>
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
  sourceNote: { color: colors.textMuted, fontSize: 11.5, flexShrink: 1 },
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
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  offset: { color: colors.textMuted, fontSize: 11, textAlign: 'center', letterSpacing: 0.4 },
});
