import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '@/components/brand/BrandMark';
import { EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { colors, radius, spacing } from '@/theme';

type Shortcut = {
  key: string;
  title: string;
  caption: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: '/library' | '/favorites' | '/playlists';
};

const SHORTCUTS: Shortcut[] = [
  { key: 'library', title: 'My Library', caption: 'Everything you saved', icon: 'musical-notes', href: '/library' },
  { key: 'favorites', title: 'Favorites', caption: 'Your best songs', icon: 'heart', href: '/favorites' },
  { key: 'playlists', title: 'Playlists', caption: 'Sets for the night', icon: 'albums', href: '/playlists' },
];

export default function HomeScreen() {
  const router = useRouter();

  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <BrandMark />
        </View>

        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search songs and artists"
          onPress={() => router.push('/search')}
          style={({ pressed }) => [styles.searchBar, pressed && styles.pressed]}
        >
          <Ionicons name="search" size={19} color={colors.textMuted} />
          <Text style={styles.searchPlaceholder}>Search songs, artists or albums</Text>
          <View style={styles.searchBadge}>
            <Ionicons name="mic-outline" size={14} color={colors.background} />
          </View>
        </Pressable>
      </FadeIn>

      <FadeIn delay={60}>
        <View style={styles.shortcutRow}>
          {SHORTCUTS.map((shortcut) => (
            <Pressable
              key={shortcut.key}
              accessibilityRole="button"
              accessibilityLabel={shortcut.title}
              onPress={() => router.push(shortcut.href)}
              style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
            >
              <View style={styles.shortcutIcon}>
                <Ionicons name={shortcut.icon} size={20} color={colors.accent} />
              </View>
              <Text style={styles.shortcutTitle}>{shortcut.title}</Text>
              <Text style={styles.shortcutCaption} numberOfLines={1}>
                {shortcut.caption}
              </Text>
            </Pressable>
          ))}
        </View>
      </FadeIn>

      <FadeIn delay={120}>
        <SectionHeader
          title="Recently Played"
          actionLabel="See all"
          onPressAction={() => router.push('/recently-played')}
        />
        <EmptyState
          compact
          icon="time-outline"
          title="No songs played yet"
          message="Your playback history appears here after you play a song."
        />

        <SectionHeader title="Playlists" actionLabel="See all" onPressAction={() => router.push('/playlists')} />
        <EmptyState
          compact
          icon="albums-outline"
          title="No playlists yet"
          message="Group your songs into a set for karaoke night."
        />

        <SectionHeader title="Imported Music" actionLabel="Open library" onPressAction={() => router.push('/library')} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import music"
          onPress={() => router.push('/library')}
          style={({ pressed }) => [styles.importCard, pressed && styles.pressed]}
        >
          <View style={styles.importIcon}>
            <Ionicons name="cloud-upload-outline" size={22} color={colors.accent} />
          </View>
          <View style={styles.importText}>
            <Text style={styles.importTitle}>Add your own audio files</Text>
            <Text style={styles.importSubtitle}>Import music from this device and play it with synced lyrics.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm, paddingBottom: spacing.xl },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    minHeight: 52,
  },
  searchPlaceholder: { flex: 1, color: colors.textMuted, fontSize: 14 },
  searchBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.78 },
  shortcutRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  shortcut: {
    flex: 1,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  shortcutIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  shortcutTitle: { color: colors.textPrimary, fontSize: 13.5, fontWeight: '700' },
  shortcutCaption: { color: colors.textMuted, fontSize: 11.5 },
  importCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  importIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importText: { flex: 1, gap: 3 },
  importTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  importSubtitle: { color: colors.textSecondary, fontSize: 12.5, lineHeight: 18 },
});
