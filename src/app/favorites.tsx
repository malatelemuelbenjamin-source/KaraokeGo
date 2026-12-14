import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SongCard } from '@/features/search/SongCard';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StatusNote } from '@/components/ui/StatusNote';
import { useFavorites } from '@/store/favorites';
import { spacing } from '@/theme';
import type { SongSummary } from '@/types/song';

export default function FavoritesScreen() {
  const router = useRouter();
  const { favorites, removeFavorite } = useFavorites();

  const openSong = (song: SongSummary) => {
    router.push({ pathname: '/song', params: { id: String(song.id) } });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Favorites"
        subtitle="Songs you saved on this device"
        right={<Chip label={`${favorites.length} ${favorites.length === 1 ? 'song' : 'songs'}`} tone="muted" />}
      />

      {favorites.length === 0 ? (
        <>
          <EmptyState
            icon="heart-outline"
            title="No favorites yet"
            message="Open a song and tap Add to favorites. It stays on this phone, even offline."
            action={<Button label="Find songs" icon="search" variant="secondary" onPress={() => router.push('/search')} />}
          />
          <View style={styles.note}>
            <StatusNote
              message="Only song metadata is saved. Lyrics and audio are not copied from LRCLIB."
            />
          </View>
        </>
      ) : (
        <View style={styles.list}>
          {favorites.map((song) => (
            <SongCard key={song.id} song={song} onPress={openSong} onRemove={(item) => removeFavorite(item.id)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: spacing.lg },
  list: { gap: spacing.md },
});
