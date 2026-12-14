import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { SongCard } from '@/features/search/SongCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusNote } from '@/components/ui/StatusNote';
import { usePlayer } from '@/features/player/PlayerProvider';
import { useFavorites } from '@/store/favorites';
import { useLibrary } from '@/store/library';
import { colors, radius, spacing } from '@/theme';
import type { ImportedSong } from '@/types/audio';
import { formatFileSize } from '@/utils/audioFile';
import { formatDuration } from '@/utils/format';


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
  const { songs, ready, missingIds, importing, storageKind, lastMessage, importSong, deleteSong, clearMessage } =
    useLibrary();
  const { playSong, addToQueue, currentSong } = usePlayer();

  const openSong = (song: { id: number }) => {
    router.push({ pathname: '/song', params: { id: String(song.id) } });
  };

  const handleImport = async () => {
    const result = await importSong();
    if (result.status === 'imported') {
      Alert.alert('Imported', `${result.song.title} is in your library.`);
    }
  };

  const handlePlay = (song: ImportedSong) => {
    playSong(song);
    router.push('/player');
  };

  const confirmDelete = (song: ImportedSong) => {
    Alert.alert(
      'Remove song?',
      `${song.title} and its audio file are removed from this phone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => void deleteSong(song.id) },
      ],
    );
  };

  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>My Library</Text>
            <Text style={styles.subtitle}>Imported music, favorites and recent songs.</Text>
          </View>
          <Button
            label={importing ? 'Importing' : 'Import'}
            icon="cloud-upload-outline"
            size="sm"
            onPress={() => void handleImport()}
            disabled={importing}
            accessibilityHint="Choose an audio file from this device"
          />
        </View>

        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard} padded={false}>
            <Text style={styles.summaryValue}>{songs.length}</Text>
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

        {lastMessage ? (
          <View style={styles.message}>
            <StatusNote
              icon="information-circle-outline"
              message={lastMessage}
              action={<Button label="Dismiss" variant="ghost" size="sm" onPress={clearMessage} />}
            />
          </View>
        ) : null}

        <SegmentedControl
          segments={SEGMENTS}
          value={section}
          onChange={(value) => setSection(value as LibrarySection)}
          accessibilityLabel="Library sections"
        />

        <View style={styles.panel}>
          {section === 'imported' ? (
            !ready ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.accent} />
                <Text style={styles.footnote}>Reading your library…</Text>
              </View>
            ) : songs.length === 0 ? (
              <>
                <EmptyState
                  icon="cloud-upload-outline"
                  title="No imported songs"
                  message="Import an MP3 or another audio file from this device. The file is copied into the app, so it plays after a restart."
                  action={
                    <Button
                      label={importing ? 'Importing…' : 'Import audio'}
                      icon="cloud-upload-outline"
                      variant="secondary"
                      onPress={() => void handleImport()}
                      disabled={importing}
                    />
                  }
                />
                <Text style={styles.footnote}>KARAOKEGO plays audio files that you own. It never downloads songs.</Text>
              </>
            ) : (
              <View style={styles.list}>
                {songs.map((song) => {
                  const missing = missingIds.includes(song.id);
                  const active = currentSong?.id === song.id;
                  return (
                    <Pressable
                      key={song.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Play ${song.title}`}
                      accessibilityHint={missing ? 'The audio file is missing' : 'Starts playback'}
                      disabled={missing}
                      onPress={() => handlePlay(song)}
                      onLongPress={() => addToQueue(song)}
                      style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && styles.pressed]}
                    >
                      <View style={[styles.artwork, active && styles.artworkActive]}>
                        <Ionicons
                          name={active ? 'musical-notes' : 'musical-note-outline'}
                          size={20}
                          color={colors.accent}
                        />
                      </View>
                      <View style={styles.texts}>
                        <Text style={styles.songTitle} numberOfLines={1}>
                          {song.title}
                        </Text>
                        <Text style={styles.songArtist} numberOfLines={1}>
                          {song.artist ?? 'Unknown artist'}
                        </Text>
                        <Text style={styles.songMeta} numberOfLines={1}>
                          {missing ? 'Audio file missing' : `${formatFileSize(song.fileSize)} · ${song.durationMs ? formatDuration(song.durationMs / 1000) : 'Duration unknown'}`}
                        </Text>
                      </View>
                      <View style={styles.rowActions}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Add ${song.title} to the queue`}
                          hitSlop={8}
                          onPress={() => addToQueue(song)}
                          style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
                        >
                          <Ionicons name="add" size={18} color={colors.accent} />
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Delete ${song.title}`}
                          hitSlop={8}
                          onPress={() => confirmDelete(song)}
                          style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
                        >
                          <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                        </Pressable>
                      </View>
                    </Pressable>
                  );
                })}
                <Text style={styles.footnote}>
                  {storageKind === 'sqlite'
                    ? 'Your library is stored in the app database on this phone.'
                    : 'This preview keeps the library in memory only. A phone build uses SQLite.'}
                </Text>
              </View>
            )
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
              title="Playback history"
              message="Every real playback event is saved on this phone. Open the history to see the songs."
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  headerText: { flex: 1, gap: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  summaryCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, gap: 2 },
  summaryValue: { color: colors.accent, fontSize: 20, fontWeight: '800' },
  summaryLabel: { color: colors.textMuted, fontSize: 11.5 },
  message: { marginBottom: spacing.md },
  panel: { marginTop: spacing.lg, gap: spacing.md },
  list: { gap: spacing.md },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  loading: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  rowActive: { borderColor: colors.accent },
  pressed: { opacity: 0.78 },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkActive: { backgroundColor: 'rgba(255, 212, 59, 0.24)' },
  texts: { flex: 1, gap: 2 },
  songTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  songArtist: { color: colors.textSecondary, fontSize: 13 },
  songMeta: { color: colors.textMuted, fontSize: 11.5 },
  rowActions: { flexDirection: 'row', gap: spacing.xs },
  smallButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundElevated,
  },
});
