import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SongCard } from '@/features/search/SongCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useFavorites } from '@/store/favorites';
import { colors, spacing } from '@/theme';
import type { SongSummary } from '@/types/song';

type LibrarySection = 'imported' | 'favorites' | 'playlists' | 'recent';

const SEGMENTS = [
  { value: 'imported', label: 'Imported' },
  { value: 'favorites', label: 'Favorites' },
  { value: 'playlists', label: 'Playlists' },
  { value: 'recent', label: 'Recent' },
];

export default function LibraryScreen() {
  const router = useRouter();
  const [section, setSection] = useState<LibrarySection>('imported');
  const { favorites } = useFavorites();

  const openSong = (song: SongSummary) => {
    router.push({ pathname: '/song', params: { id: String(song.id) } });
  };

  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <Text style={styles.title}>My Library</Text>
          <Text style={styles.subtitle}>Imported music, favorites and recent songs.</Text>
        </View>

        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard} padded={false}>
            <Text style={styles.summaryValue}>0</Text>
            <Text style={styles.summaryLabel}>Songs</Text>
          </Card>
          <Card style={styles.summaryCard} padded={false}>
            <Text style={styles.summaryValue}>{favorites.length}</Text>
            <Text style={styles.summaryLabel}>Favorites</Text>
          </Card>
          <Card style={styles.summaryCard} padded={false}>
            <Text style={styles.summaryValue}>0</Text>
            <Text style={styles.summaryLabel}>Playlists</Text>
          </Card>
        </View>

        <SegmentedControl
          segments={SEGMENTS}
          value={section}
          onChange={(value) => setSection(value as LibrarySection)}
          accessibilityLabel="Library sections"
        />

        <View style={styles.panel}>
          {section === 'imported' ? (
            <>
              <EmptyState
                icon="cloud-upload-outline"
                title="No imported songs"
                message="Audio files you import from this device appear here. Import arrives in Phase 5."
                action={<Button label="Import audio" icon="cloud-upload-outline" variant="secondary" disabled />}
              />
              <Text style={styles.footnote}>KARAOKEGO plays audio files that you own. It never downloads songs.</Text>
            </>
          ) : null}

          {section === 'favorites' ? (
            favorites.length === 0 ? (
              <EmptyState
                icon="heart-outline"
                title="No favorites yet"
                message="Open a song and tap Add to favorites. It stays on this phone."
                action={
                  <Button label="Open favorites" icon="heart" variant="secondary" onPress={() => router.push('/favorites')} />
                }
              />
            ) : (
              <>
                <View style={styles.list}>
                  {favorites.slice(0, 3).map((song) => (
                    <SongCard key={song.id} song={song} onPress={openSong} />
                  ))}
                </View>
                <Button
                  label={`Open all ${favorites.length} favorites`}
                  icon="heart"
                  variant="secondary"
                  onPress={() => router.push('/favorites')}
                />
              </>
            )
          ) : null}

          {section === 'playlists' ? (
            <EmptyState
              icon="albums-outline"
              title="No playlists yet"
              message="Make a set for karaoke night. Playlist creation arrives in Phase 6."
              action={
                <Button label="Open playlists" icon="albums" variant="secondary" onPress={() => router.push('/playlists')} />
              }
            />
          ) : null}

          {section === 'recent' ? (
            <EmptyState
              icon="time-outline"
              title="Nothing played yet"
              message="Songs you play show up here, newest first."
              action={
                <Button
                  label="Open history"
                  icon="time"
                  variant="secondary"
                  onPress={() => router.push('/recently-played')}
                />
              }
            />
          ) : null}
        </View>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  summaryCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, gap: 2 },
  summaryValue: { color: colors.accent, fontSize: 20, fontWeight: '800' },
  summaryLabel: { color: colors.textMuted, fontSize: 11.5 },
  panel: { marginTop: spacing.lg, gap: spacing.md },
  list: { gap: spacing.md },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
