import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { Screen } from '@/components/ui/Screen';
import { SearchField } from '@/components/ui/SearchField';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatusNote } from '@/components/ui/StatusNote';
import { addSearchHistory, clearSearchHistory, loadSearchHistory } from '@/services/searchHistory';
import { colors, spacing } from '@/theme';
import type { SearchHistoryEntry, SongSummary } from '@/types/song';

import { SearchResults } from './SearchResults';
import { useSongSearch } from './useSongSearch';

/** Search tab. All results are real LRCLIB records. */
export function SearchScreen() {
  const router = useRouter();
  const artistRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [historyReady, setHistoryReady] = useState(false);

  const { status, results, error, searchNow, retry } = useSongSearch({ title, artist });
  const hasQuery = title.trim().length > 0 || artist.trim().length > 0;

  useEffect(() => {
    let active = true;
    loadSearchHistory().then((entries) => {
      if (active) {
        setHistory(entries);
        setHistoryReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const openSong = useCallback(
    (song: SongSummary) => {
      router.push({ pathname: '/song', params: { id: String(song.id) } });
    },
    [router],
  );

  const submit = async () => {
    if (!hasQuery) {
      return;
    }
    await searchNow();
    const next = await addSearchHistory({ title, artist });
    setHistory(next);
  };

  const applyHistoryEntry = async (entry: SearchHistoryEntry) => {
    setTitle(entry.title);
    setArtist(entry.artist);
    const next = await addSearchHistory(entry);
    setHistory(next);
  };

  const removeHistory = async () => {
    await clearSearchHistory();
    setHistory([]);
  };

  const openFullResults = () => {
    router.push({
      pathname: '/search-results',
      params: { title: title.trim(), artist: artist.trim() },
    });
  };

  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <Text style={styles.title}>Search</Text>
          <Text style={styles.subtitle}>Find a song, then sing it.</Text>
        </View>

        <Card style={styles.form}>
          <SearchField
            label="Song title"
            placeholder="For example: Hello"
            value={title}
            onChangeText={setTitle}
            returnKeyType="next"
            onSubmitEditing={() => artistRef.current?.focus()}
            autoCapitalize="words"
            autoCorrect={false}
          />
          <SearchField
            ref={artistRef}
            label="Artist"
            placeholder="For example: Adele"
            value={artist}
            onChangeText={setArtist}
            returnKeyType="search"
            onSubmitEditing={submit}
            autoCapitalize="words"
            autoCorrect={false}
          />
          <Button
            label="Search"
            icon="search"
            onPress={submit}
            disabled={!hasQuery}
            fullWidth
            accessibilityHint={hasQuery ? 'Searches LRCLIB now' : 'Type a song title or an artist first'}
          />
          <Text style={styles.helper}>
            {hasQuery
              ? 'Results come from the public LRCLIB catalogue.'
              : 'Type a song title, an artist, or both.'}
          </Text>
        </Card>
      </FadeIn>

      {hasQuery ? (
        <FadeIn delay={60}>
          <SectionHeader
            title={status === 'success' ? `Results (${results.length})` : 'Results'}
            caption={status === 'success' ? 'From LRCLIB' : undefined}
            actionLabel={status === 'success' && results.length > 3 ? 'See all' : undefined}
            onPressAction={openFullResults}
          />
          <SearchResults
            status={status}
            results={results}
            error={error}
            onRetry={retry}
            onPressSong={openSong}
            limit={3}
            emptyMessage="LRCLIB has no record for this search. Check the spelling, or try only one field."
          />
        </FadeIn>
      ) : (
        <FadeIn delay={60}>
          <SectionHeader
            title="Search History"
            caption="Stored on this device"
            actionLabel={history.length > 0 ? 'Clear' : undefined}
            onPressAction={history.length > 0 ? removeHistory : undefined}
          />

          {historyReady && history.length === 0 ? (
            <EmptyState
              compact
              icon="time-outline"
              title="No recent searches"
              message="Searches you run appear here, newest first."
            />
          ) : null}

          {history.length > 0 ? (
            <View style={styles.historyList}>
              {history.map((entry) => (
                <Pressable
                  key={`${entry.title}|${entry.artist}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Search again for ${[entry.title, entry.artist].filter(Boolean).join(' by ')}`}
                  onPress={() => applyHistoryEntry(entry)}
                  style={({ pressed }) => [styles.historyRow, pressed && styles.pressed]}
                >
                  <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                  <Text style={styles.historyText} numberOfLines={1}>
                    {entry.title ? entry.title : ''}
                    {entry.title && entry.artist ? ' · ' : ''}
                    {entry.artist}
                  </Text>
                  <Ionicons name="arrow-up-outline" size={14} color={colors.accent} style={styles.historyArrow} />
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={styles.note}>
            <StatusNote
              icon="information-circle-outline"
              message="Lyrics come from LRCLIB, a free public catalogue. Not every song has synchronized lyrics."
            />
          </View>
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  form: { gap: spacing.lg },
  helper: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  note: { marginTop: spacing.xl },
  historyList: { gap: spacing.sm },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.7 },
  historyText: { flex: 1, color: colors.textPrimary, fontSize: 13.5 },
  historyArrow: { transform: [{ rotate: '45deg' }] },
});
