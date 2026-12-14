import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatusNote } from '@/components/ui/StatusNote';
import { colors, spacing } from '@/theme';

export default function PlaylistsScreen() {
  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Playlists</Text>
            <Text style={styles.subtitle}>Build a set for your karaoke night.</Text>
          </View>
          <Button label="New" icon="add" size="sm" disabled accessibilityHint="Available in Phase 6" />
        </View>

        <StatusNote
          title="Playlist editing comes in Phase 6"
          message="Playlists need the local database. Until then this screen shows its layout and its empty states only."
        />

        <SectionHeader title="Your playlists" caption="0 playlists" />
        <EmptyState
          icon="albums-outline"
          title="No playlists yet"
          message="A playlist keeps a few songs in the order you want to sing them."
        />

        <SectionHeader title="How it will work" />
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.step}>1</Text>
            <Text style={styles.stepText}>Tap New and give the playlist a name.</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.step}>2</Text>
            <Text style={styles.stepText}>Add songs from your library or from search.</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.step}>3</Text>
            <Text style={styles.stepText}>Open the playlist and sing through the set.</Text>
          </View>
        </Card>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  headerText: { flex: 1, gap: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  infoCard: { gap: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  step: {
    width: 24,
    height: 24,
    borderRadius: 12,
    textAlign: 'center',
    lineHeight: 24,
    backgroundColor: colors.accentSoft,
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  stepText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
});
