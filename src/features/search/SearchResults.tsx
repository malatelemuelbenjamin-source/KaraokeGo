import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusNote } from '@/components/ui/StatusNote';
import { colors, radius, spacing } from '@/theme';
import type { SongSummary } from '@/types/song';

import { SongCard } from './SongCard';
import type { SearchErrorInfo, SearchStatus } from './useSongSearch';

type SearchResultsProps = {
  status: SearchStatus;
  results: SongSummary[];
  error: SearchErrorInfo | null;
  onRetry: () => void;
  onPressSong: (song: SongSummary) => void;
  /** Shows only the first records and a total count. */
  limit?: number;
  emptyTitle?: string;
  emptyMessage?: string;
};

/** Loading, error, empty and result states for a LRCLIB search. */
export function SearchResults({
  status,
  results,
  error,
  onRetry,
  onPressSong,
  limit,
  emptyTitle = 'No songs found',
  emptyMessage = 'LRCLIB has no record for this search. Try another title or artist, or check the spelling.',
}: SearchResultsProps) {
  if (status === 'idle') {
    return null;
  }

  if (status === 'loading') {
    return (
      <View style={styles.list} accessibilityLabel="Searching">
        {[0, 1, 2].map((row) => (
          <View key={row} style={styles.skeletonRow}>
            <Skeleton height={48} width={48} radiusValue={radius.md} />
            <View style={styles.skeletonTexts}>
              <Skeleton height={13} width="65%" />
              <Skeleton height={10} width="40%" />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.errorBlock}>
        <StatusNote icon="alert-circle-outline" title={error?.title ?? 'Search failed'} message={error?.message ?? 'Try again.'} />
        {error?.canRetry !== false ? (
          <Button label="Try again" icon="refresh" variant="secondary" onPress={onRetry} />
        ) : null}
      </View>
    );
  }

  if (status === 'empty') {
    return <EmptyState icon="search-outline" title={emptyTitle} message={emptyMessage} />;
  }

  const shown = typeof limit === 'number' ? results.slice(0, limit) : results;

  return (
    <View style={styles.list}>
      {shown.map((song) => (
        <SongCard key={song.id} song={song} onPress={onPressSong} />
      ))}
      {typeof limit === 'number' && results.length > limit ? (
        <Text style={styles.more}>And {results.length - limit} more results.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  skeletonTexts: { flex: 1, gap: spacing.sm },
  errorBlock: { gap: spacing.md, alignItems: 'flex-start' },
  more: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});
