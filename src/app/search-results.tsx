import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SearchResults } from '@/features/search/SearchResults';
import { useSongSearch } from '@/features/search/useSongSearch';
import { spacing } from '@/theme';
import type { SongSummary } from '@/types/song';

/** Full result list for a query. Used for deep links and "See all". */
export default function SearchResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ title?: string; artist?: string }>();
  const title = (params.title ?? '').trim();
  const artist = (params.artist ?? '').trim();
  const hasQuery = title.length > 0 || artist.length > 0;

  const { status, results, error, retry } = useSongSearch({ title, artist, debounceMs: 0 });

  const openSong = useCallback(
    (song: SongSummary) => {
      router.push({ pathname: '/song', params: { id: String(song.id) } });
    },
    [router],
  );

  return (
    <Screen>
      <ScreenHeader title="Search Results" subtitle={[title, artist].filter(Boolean).join(' · ') || 'No query'} />

      <View style={styles.chips}>
        {title ? <Chip label={title} icon="musical-note" /> : null}
        {artist ? <Chip label={artist} icon="person" /> : null}
      </View>

      {hasQuery ? (
        <SearchResults
          status={status}
          results={results}
          error={error}
          onRetry={retry}
          onPressSong={openSong}
          emptyMessage="LRCLIB has no record for this search. Go back and try another title or artist."
        />
      ) : (
        <EmptyState
          icon="search-outline"
          title="No query"
          message="Open this screen with a title or an artist. The Search tab also shows results as you type."
          action={<Button label="Back to search" variant="secondary" icon="arrow-back" onPress={() => router.push('/search')} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
});
