import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TrackArtwork } from '@/components/song/TrackArtwork';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusNote } from '@/components/ui/StatusNote';
import { colors, gradients, layout, radius, spacing } from '@/theme';

/**
 * Music player. The audio engine arrives in Phase 5,
 * so every playback control stays off.
 */
export default function PlayerScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ title?: string; artist?: string }>();
  const title = (params.title ?? '').trim();
  const artist = (params.artist ?? '').trim();
  // Keep the controls on screen on short Android phones.
  const artworkSize = Math.min(width - spacing.xxl * 2, height * 0.3, 300);
  const hasSong = title.length > 0 || artist.length > 0;

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.karaoke} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <IconButton icon="chevron-down" accessibilityLabel="Close player" variant="ghost" onPress={close} />
          <Text style={styles.headerLabel}>NOW PLAYING</Text>
          <IconButton icon="ellipsis-horizontal" accessibilityLabel="More options. Available later" variant="ghost" disabled />
        </View>

        <View style={styles.artwork}>
          <TrackArtwork size={artworkSize} empty={!hasSong} />
        </View>

        <View style={styles.trackInfo}>
          <Text style={styles.title} numberOfLines={2}>
            {hasSong ? title || 'Untitled song' : 'No track loaded'}
          </Text>
          <Text style={styles.artist}>{hasSong ? artist || 'Unknown artist' : 'Import a song to begin'}</Text>
        </View>

        <View style={styles.chips}>
          <Chip label="Audio not loaded" icon="volume-mute-outline" tone="muted" />
        </View>

        <View style={styles.progress}>
          <ProgressBar value={0} disabled />
        </View>

        <View style={styles.controls}>
          <IconButton icon="play-skip-back" accessibilityLabel="Previous track" disabled variant="ghost" iconSize={24} />
          <View style={styles.playButton}>
            <Ionicons name="play" size={30} color={colors.background} />
          </View>
          <IconButton icon="play-skip-forward" accessibilityLabel="Next track" disabled variant="ghost" iconSize={24} />
        </View>

        <View style={styles.bottom}>
          <IconButton icon="heart-outline" accessibilityLabel="Favorite. Available in Phase 6" disabled />
          <Button
            label="Karaoke mode"
            icon="mic"
            variant="secondary"
            size="sm"
            onPress={() => router.push({ pathname: '/karaoke', params: { title, artist } })}
          />
          <IconButton icon="list-outline" accessibilityLabel="Queue. Available in Phase 7" variant="ghost" disabled />
        </View>

        <View style={styles.note}>
          <StatusNote message="Playback starts in Phase 5. The audio controls are off until then." />
        </View>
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
  chips: { alignItems: 'center', marginTop: spacing.sm },
  progress: { marginTop: spacing.lg },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    marginTop: spacing.sm,
  },
  playButton: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  note: { marginTop: spacing.lg, marginBottom: spacing.sm },
});
