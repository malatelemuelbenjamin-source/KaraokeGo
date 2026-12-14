import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { usePreferences } from '@/store/preferences';
import { colors, gradients, layout, lyricsSizes, radius, spacing } from '@/theme';

/**
 * Full-screen karaoke. The three lyric zones, the highlight style and the
 * controls are ready. Lyrics load in Phase 3 and audio in Phase 5.
 */
export default function KaraokeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ title?: string; artist?: string }>();
  const { preferences } = usePreferences();
  const title = (params.title ?? '').trim();
  const artist = (params.artist ?? '').trim();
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

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.karaoke} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.topBar}>
          <IconButton icon="chevron-down" accessibilityLabel="Exit karaoke" variant="ghost" onPress={close} />
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {title || 'No track loaded'}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {artist || 'Karaoke mode'}
            </Text>
          </View>
          <IconButton icon="heart-outline" accessibilityLabel="Favorite. Available in Phase 6" variant="ghost" disabled />
        </View>

        <View style={styles.lyrics}>
          <View style={styles.previousZone}>
            <Text style={styles.ghostLine}>Previous lyric line</Text>
          </View>

          <View style={styles.activeZone}>
            <View style={styles.activeHighlight}>
              <Ionicons name="mic-outline" size={22} color={colors.accent} />
              <Text style={[styles.activeLine, { fontSize: lyricSize }]}>Lyrics appear here</Text>
            </View>
            <Text style={styles.zoneCaption}>
              The active line is highlighted in yellow and follows the audio.
            </Text>
          </View>

          <View style={styles.upcomingZone}>
            <Text style={styles.ghostLine}>Next lyric line</Text>
            <Text style={styles.ghostLine}>Following lyric line</Text>
          </View>
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Timed lyric playback comes in Phase 4 and audio in Phase 5. No lyric lines are shown until then.
          </Text>
        </View>

        <View style={styles.bottom}>
          <ProgressBar value={0} disabled />
          <View style={styles.controls}>
            <IconButton icon="play-skip-back" accessibilityLabel="Previous line" disabled iconSize={22} />
            <View style={styles.playButton}>
              <Ionicons name="play" size={28} color={colors.background} />
            </View>
            <IconButton icon="play-skip-forward" accessibilityLabel="Next line" disabled iconSize={22} />
          </View>
          <Text style={styles.offset}>{offsetLabel}</Text>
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
  lyrics: { flex: 1, justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md, overflow: 'hidden' },
  previousZone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, opacity: 0.6 },
  activeZone: { gap: spacing.sm, alignItems: 'center' },
  activeHighlight: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
    borderWidth: 1,
  },
  activeLine: { color: colors.accent, fontWeight: '800', textAlign: 'center' },
  zoneCaption: { color: colors.textMuted, fontSize: 12, textAlign: 'center', maxWidth: 320 },
  upcomingZone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, opacity: 0.4 },
  ghostLine: { color: colors.textSecondary, fontSize: 17, fontWeight: '600' },
  notice: { paddingTop: spacing.md, paddingBottom: spacing.xl },
  noticeText: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17, textAlign: 'center' },
  bottom: { gap: spacing.md, paddingBottom: spacing.lg },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  playButton: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
  offset: { color: colors.textMuted, fontSize: 11, textAlign: 'center', letterSpacing: 0.6 },
});
