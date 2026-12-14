import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TrackArtwork } from '@/components/song/TrackArtwork';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SeekBar } from '@/components/ui/SeekBar';
import { StatusNote } from '@/components/ui/StatusNote';
import { PLAYBACK_RATES, usePlayer } from '@/features/player/PlayerProvider';
import { useLibrary } from '@/store/library';
import { colors, gradients, layout, radius, spacing } from '@/theme';
import { formatDuration } from '@/utils/format';

const REPEAT_LABEL: Record<'off' | 'one' | 'all', string> = {
  off: 'Repeat off',
  one: 'Repeat one',
  all: 'Repeat all',
};

/** The real music player. Every control below works on the audio engine. */
export default function PlayerScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ title?: string; artist?: string }>();
  const {
    currentSong,
    queue,
    positionMs,
    durationMs,
    progress,
    isPlaying,
    isLoading,
    isBuffering,
    hasTrack,
    ended,
    error,
    volume,
    rate,
    repeat,
    shuffle,
    togglePlay,
    stop,
    seekToMs,
    skipBySeconds,
    next,
    previous,
    removeFromQueue,
    clearQueue,
    selectQueueItem,
    cycleRepeatMode,
    toggleShuffle,
    setVolume,
    setRate,
    dismissError,
  } = usePlayer();
  const { songs, missingIds } = useLibrary();

  const artworkSize = Math.min(width - spacing.xxl * 2, height * 0.28, 280);
  const title = currentSong?.title ?? (params.title ?? '').trim();
  const artist = currentSong?.artist ?? (params.artist ?? '').trim();
  const missing = currentSong ? missingIds.includes(currentSong.id) : false;
  const queueSongs = queue.ids
    .map((id) => songs.find((song) => song.id === id))
    .filter((song): song is NonNullable<typeof song> => Boolean(song));
  const rateIndex = PLAYBACK_RATES.findIndex((value) => value === rate);

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const cycleRate = () => {
    const nextIndex = rateIndex < 0 ? 1 : (rateIndex + 1) % PLAYBACK_RATES.length;
    setRate(PLAYBACK_RATES[nextIndex] ?? 1);
  };

  const openKaraoke = () => {
    router.push({
      pathname: '/karaoke',
      params: {
        ...(currentSong ? { songId: currentSong.id } : {}),
        title,
        artist,
      },
    });
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.karaoke} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <IconButton icon="chevron-down" accessibilityLabel="Close player" variant="ghost" onPress={close} />
            <Text style={styles.headerLabel}>NOW PLAYING</Text>
            <IconButton icon="library-outline" accessibilityLabel="Open library" variant="ghost" onPress={() => router.push('/library')} />
          </View>

          <View style={styles.artwork}>
            <TrackArtwork size={artworkSize} empty={!hasTrack} />
          </View>

          <View style={styles.trackInfo}>
            <Text style={styles.title} numberOfLines={2}>
              {hasTrack ? title || 'Untitled song' : 'No track loaded'}
            </Text>
            <Text style={styles.artist}>{hasTrack ? artist || 'Unknown artist' : 'Import a song to begin'}</Text>
          </View>

          <View style={styles.chips}>
            {currentSong ? <Chip label="Local audio" icon="musical-notes-outline" tone="accent" /> : null}
            {isBuffering ? <Chip label="Buffering" icon="hourglass-outline" tone="muted" /> : null}
            {isLoading ? <Chip label="Loading" icon="cloud-download-outline" tone="muted" /> : null}
            {ended ? <Chip label="Track ended" icon="checkmark-circle-outline" tone="muted" /> : null}
            {!currentSong ? <Chip label="Audio not loaded" icon="volume-mute-outline" tone="muted" /> : null}
          </View>

          <View style={styles.progress}>
            <SeekBar
              value={progress}
              disabled={!currentSong || durationMs === null}
              onSeek={(ratio) => {
                if (durationMs) {
                  seekToMs(ratio * durationMs);
                }
              }}
              currentLabel={formatDuration(positionMs / 1000)}
              totalLabel={durationMs ? formatDuration(durationMs / 1000) : '--:--'}
            />
          </View>

          <View style={styles.controls}>
            <IconButton
              icon={shuffle ? 'shuffle' : 'shuffle-outline'}
              accessibilityLabel={shuffle ? 'Shuffle is on' : 'Turn shuffle on'}
              variant="ghost"
              iconSize={22}
              onPress={toggleShuffle}
              disabled={!hasTrack}
            />
            <IconButton
              icon="play-skip-back"
              accessibilityLabel="Previous track"
              variant="ghost"
              iconSize={26}
              onPress={previous}
              disabled={!hasTrack}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
              onPress={togglePlay}
              style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
            >
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={30} color={colors.background} />
            </Pressable>
            <IconButton
              icon="play-skip-forward"
              accessibilityLabel="Next track"
              variant="ghost"
              iconSize={26}
              onPress={next}
              disabled={!hasTrack}
            />
            <IconButton
              icon={repeat === 'one' ? 'repeat' : repeat === 'all' ? 'repeat' : 'repeat-outline'}
              accessibilityLabel={REPEAT_LABEL[repeat]}
              variant="ghost"
              iconSize={22}
              onPress={cycleRepeatMode}
              disabled={!hasTrack}
            />
          </View>

          <View style={styles.secondaryControls}>
            <IconButton icon="play-back" accessibilityLabel="Seek back 10 seconds" variant="ghost" onPress={() => skipBySeconds(-10)} disabled={!hasTrack} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Stop and return to the start"
              onPress={stop}
              disabled={!hasTrack}
              style={({ pressed }) => [styles.pillButton, pressed && styles.pressed, !hasTrack && styles.disabled]}
            >
              <Ionicons name="stop" size={16} color={colors.textPrimary} />
              <Text style={styles.pillLabel}>Stop</Text>
            </Pressable>
            <IconButton icon="play-forward" accessibilityLabel="Seek forward 10 seconds" variant="ghost" onPress={() => skipBySeconds(10)} disabled={!hasTrack} />
          </View>

          <View style={styles.settingsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Playback speed ${rate}x`}
              onPress={cycleRate}
              disabled={!hasTrack}
              style={({ pressed }) => [styles.settingChip, pressed && styles.pressed, !hasTrack && styles.disabled]}
            >
              <Ionicons name="speedometer-outline" size={15} color={colors.accent} />
              <Text style={styles.settingLabel}>{rate}x speed</Text>
            </Pressable>
            <View style={styles.volumeChip}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Turn the volume down"
                onPress={() => setVolume(volume - 0.1)}
                hitSlop={6}
                style={({ pressed }) => [styles.volumeButton, pressed && styles.pressed]}
              >
                <Ionicons name="volume-low" size={15} color={colors.textSecondary} />
              </Pressable>
              <Text style={styles.settingLabel}>{Math.round(volume * 100)}%</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Turn the volume up"
                onPress={() => setVolume(volume + 0.1)}
                hitSlop={6}
                style={({ pressed }) => [styles.volumeButton, pressed && styles.pressed]}
              >
                <Ionicons name="volume-high" size={15} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          {missing ? (
            <View style={styles.note}>
              <StatusNote
                icon="alert-circle-outline"
                title="Audio file missing"
                message="The file was moved or deleted. Remove the song from the library and import it again."
              />
            </View>
          ) : null}

          {error ? (
            <View style={styles.note}>
              <StatusNote
                icon="alert-circle-outline"
                title="Playback error"
                message={error}
                action={<Button label="Dismiss" variant="ghost" size="sm" onPress={dismissError} />}
              />
            </View>
          ) : null}

          <View style={styles.queueSection}>
            <View style={styles.queueHeader}>
              <Text style={styles.queueTitle}>Queue · {queueSongs.length}</Text>
              {queueSongs.length > 0 ? (
                <Button label="Clear" variant="ghost" size="sm" onPress={clearQueue} accessibilityHint="Empty the queue and stop" />
              ) : null}
            </View>

            {queueSongs.length === 0 ? (
              <EmptyState
                compact
                icon="list-outline"
                title="The queue is empty"
                message="Add songs from the library. The next song plays when this one ends."
                action={<Button label="Open library" icon="library-outline" variant="secondary" size="sm" onPress={() => router.push('/library')} />}
              />
            ) : (
              <View style={styles.queueList}>
                {queueSongs.map((song, index) => {
                  const active = queue.index === index;
                  return (
                    <Pressable
                      key={`${song.id}-${index}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Play ${song.title} from the queue`}
                      onPress={() => selectQueueItem(index)}
                      style={({ pressed }) => [styles.queueRow, active && styles.queueRowActive, pressed && styles.pressed]}
                    >
                      <Text style={[styles.queueIndex, active && styles.queueIndexActive]}>
                        {active ? '▶' : index + 1}
                      </Text>
                      <View style={styles.queueTexts}>
                        <Text style={[styles.queueSong, active && styles.queueSongActive]} numberOfLines={1}>
                          {song.title}
                        </Text>
                        <Text style={styles.queueArtist} numberOfLines={1}>
                          {song.artist ?? 'Unknown artist'}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${song.title} from the queue`}
                        hitSlop={8}
                        onPress={() => removeFromQueue(index)}
                        style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
                      >
                        <Ionicons name="close" size={16} color={colors.textMuted} />
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.bottom}>
            <Button
              label="Karaoke mode"
              icon="mic"
              variant="secondary"
              onPress={openKaraoke}
              disabled={!hasTrack}
              accessibilityHint="Opens the full-screen lyrics"
            />
            <Button
              label="Audio test"
              icon="pulse-outline"
              variant="ghost"
              size="sm"
              onPress={() => router.push('/audio-test')}
              accessibilityHint="Opens a screen that tests one audio file"
            />
          </View>

          <Text style={styles.footnote}>
            {shuffle ? 'Shuffle is on. ' : ''}
            {REPEAT_LABEL[repeat]}. Playback uses expo-audio and the audio file on this phone.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.lg,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm },
  headerLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1.6 },
  artwork: { alignItems: 'center', marginTop: spacing.xs },
  trackInfo: { gap: spacing.xs, marginTop: spacing.lg, alignItems: 'center' },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  artist: { color: colors.textSecondary, fontSize: 15, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.sm },
  progress: { marginTop: spacing.lg },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  playButton: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.45 },
  secondaryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    minHeight: 40,
  },
  pillLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  settingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  volumeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  volumeButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { color: colors.textSecondary, fontSize: 12.5, fontWeight: '700' },
  note: { marginTop: spacing.md },
  queueSection: { marginTop: spacing.xl, gap: spacing.md },
  queueHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  queueTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
  queueList: { gap: spacing.xs },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
  },
  queueRowActive: { borderColor: colors.accent, backgroundColor: 'rgba(255, 212, 59, 0.08)' },
  queueIndex: { color: colors.textMuted, fontSize: 12, fontWeight: '700', width: 18 },
  queueIndexActive: { color: colors.accent },
  queueTexts: { flex: 1, gap: 1 },
  queueSong: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  queueSongActive: { color: colors.accent },
  queueArtist: { color: colors.textMuted, fontSize: 11.5 },
  smallButton: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundElevated,
  },
  bottom: { marginTop: spacing.xl },
  footnote: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17, marginTop: spacing.md, textAlign: 'center' },
});
