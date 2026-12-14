import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useReducedMotion } from '../../store/preferences';
import { colors, layout, radius, spacing } from '../../theme';
import type { LyricLine, LyricsDocument } from '../../types/lyrics';
import { useActiveLyricIndex } from './useLyricsSync';

type KaraokeLyricsProps = {
  document: LyricsDocument;
  /** Playback position in milliseconds. Phase 5 supplies the real value. */
  positionMs: number;
  /** User offset in seconds from Settings. Positive shows the lyrics later. */
  syncOffsetSeconds?: number;
  /** Base size of a lyric line, from the Lyrics size setting. */
  fontSize: number;
  /** Room for the top bar. */
  topPadding?: number;
  /** Room for the bottom controls. */
  bottomPadding?: number;
};

type LineState = 'previous' | 'active' | 'upcoming' | 'plain';

/** Line height as a part of the font size. */
const LINE_HEIGHT_RATIO = 1.35;
/** A row holds at most three text lines. */
const MAX_LINES = 3;

/**
 * Full-screen lyrics view.
 *
 * Synced: the active line is yellow, earlier lines are muted, later lines are
 * light. The view follows the active line until the user scrolls by hand.
 * Plain: the text keeps its own order and no line is called current.
 *
 * Every row has the same height, so the scroll offset of a line is exact even
 * on long files. A row fits up to three text lines; a much longer line ends
 * with an ellipsis.
 *
 * The component only shows text from the document. It never adds a line.
 */
export function KaraokeLyrics({
  document,
  positionMs,
  syncOffsetSeconds = 0,
  fontSize,
  topPadding = 0,
  bottomPadding = 0,
}: KaraokeLyricsProps) {
  const listRef = useRef<FlatList<LyricLine>>(null);
  const reduceMotion = useReducedMotion();
  const [following, setFollowing] = useState(true);
  const [viewportHeight, setViewportHeight] = useState(0);
  /** The offset of the last scroll this component made, to tell it from a drag. */
  const programmaticOffsetRef = useRef<number | null>(null);
  /** True while a follow animation moves the list toward that offset. */
  const autoScrollingRef = useRef(false);

  const synced = document.kind === 'synced';
  const lines = document.lines;
  const activeIndex = useActiveLyricIndex(lines, synced ? positionMs : -1, synced ? syncOffsetSeconds : 0);

  // Room for three lines at the active size, plus the quiet gap.
  const rowHeight = useMemo(
    () => Math.ceil(fontSize * LINE_HEIGHT_RATIO * MAX_LINES) + spacing.sm,
    [fontSize],
  );

  // Rows have one known height, so the target offset needs no measurement.
  const scrollToLine = useCallback(
    (index: number, animated: boolean) => {
      if (index < 0 || viewportHeight <= 0) {
        return;
      }
      const paddingTop = spacing.md;
      const contentHeight = lines.length * rowHeight + paddingTop + spacing.xl;
      const maxOffset = Math.max(0, contentHeight - viewportHeight);
      const target = index * rowHeight + paddingTop - viewportHeight * 0.35;
      const offset = Math.min(Math.max(0, target), maxOffset);
      programmaticOffsetRef.current = offset;
      autoScrollingRef.current = animated;
      listRef.current?.scrollToOffset({ offset, animated });
    },
    [lines.length, rowHeight, viewportHeight],
  );

  // Follow the active lyric after each change. A manual drag turns this off.
  useEffect(() => {
    if (!synced || !following || activeIndex < 0) {
      return;
    }
    scrollToLine(activeIndex, !reduceMotion);
  }, [activeIndex, following, reduceMotion, scrollToLine, synced]);

  /**
   * A manual scroll stops the follow. A wheel or a finger drag both count;
   * only the scrolls made here are ignored.
   */
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const known = programmaticOffsetRef.current;

    // Arrived at the follow offset: the animation is done, not a drag.
    if (known !== null && Math.abs(y - known) < 2) {
      autoScrollingRef.current = false;
      return;
    }
    // A smooth follow is still on its way.
    if (autoScrollingRef.current) {
      return;
    }
    // A scroll that differs from the follow offset is the user's.
    setFollowing((previous) => (previous ? false : previous));
  }, []);

  const returnToCurrent = useCallback(() => {
    setFollowing(true);
    scrollToLine(activeIndex, !reduceMotion);
  }, [activeIndex, reduceMotion, scrollToLine]);

  const getItemLayout = useCallback(
    (_data: ArrayLike<LyricLine> | null | undefined, index: number) => ({
      length: rowHeight,
      offset: rowHeight * index,
      index,
    }),
    [rowHeight],
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<LyricLine>) => {
      const state: LineState = !synced
        ? 'plain'
        : index < activeIndex
          ? 'previous'
          : index === activeIndex
            ? 'active'
            : 'upcoming';

      if (!item.text) {
        // A timed empty line marks an instrumental gap. It keeps its space.
        return <View style={{ height: rowHeight }} />;
      }

      const size = state === 'active' ? fontSize : fontSize * (state === 'previous' ? 0.84 : 0.92);

      return (
        <View style={[styles.row, { height: rowHeight }]}>
          <Text
            numberOfLines={MAX_LINES}
            style={[
              styles.line,
              { fontSize: size, lineHeight: Math.round(size * LINE_HEIGHT_RATIO) },
              state === 'previous' && styles.linePrevious,
              (state === 'upcoming' || state === 'plain') && styles.lineUpcoming,
              state === 'active' && styles.lineActive,
            ]}
          >
            {item.text}
          </Text>
        </View>
      );
    },
    [activeIndex, fontSize, rowHeight, synced],
  );

  const keyExtractor = useCallback((item: LyricLine) => String(item.index), []);

  const showReturn = synced && !following && activeIndex >= 0;

  return (
    <View style={styles.root}>
      <View
        style={styles.listWrap}
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
      >
        <FlatList
          ref={listRef}
          data={lines}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          extraData={activeIndex}
          getItemLayout={getItemLayout}
          initialNumToRender={24}
          maxToRenderPerBatch={16}
          windowSize={7}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onScrollBeginDrag={() => setFollowing(false)}
          contentContainerStyle={{
            paddingTop: topPadding + spacing.md,
            // The return button floats here; do not let it cover the last line.
            paddingBottom: bottomPadding + (showReturn ? 72 : spacing.xl),
          }}
          style={styles.list}
          accessibilityLabel={synced ? 'Synchronized lyrics' : 'Plain lyrics'}
        />
      </View>

      {showReturn ? (
        <View style={styles.returnWrap} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to the current lyric"
            onPress={returnToCurrent}
            style={({ pressed }) => [styles.returnButton, pressed && styles.returnButtonPressed]}
          >
            <Ionicons name="locate" size={16} color={colors.background} />
            <Text style={styles.returnLabel}>Back to current line</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  listWrap: { flex: 1 },
  list: { flex: 1 },
  row: {
    justifyContent: 'center',
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  line: { fontWeight: '700', textAlign: 'center' },
  lineActive: { color: colors.accent, fontWeight: '800' },
  linePrevious: { color: colors.textMuted, fontWeight: '600' },
  lineUpcoming: { color: colors.textSecondary, fontWeight: '700' },
  returnWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    alignItems: 'center',
  },
  returnButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  returnButtonPressed: { backgroundColor: colors.accentPressed },
  returnLabel: { color: colors.background, fontSize: 13.5, fontWeight: '700' },
});
