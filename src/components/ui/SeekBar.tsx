import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type SeekBarProps = {
  /** 0 to 1. */
  value: number;
  currentLabel?: string;
  totalLabel?: string;
  disabled?: boolean;
  onSeek?: (ratio: number) => void;
  accessibilityLabel?: string;
};

type BarGeometry = { x: number; width: number };

/**
 * A progress bar that the user can tap to seek.
 * The fill shows the real player position.
 */
export function SeekBar({
  value,
  currentLabel,
  totalLabel,
  disabled = false,
  onSeek,
  accessibilityLabel = 'Playback position',
}: SeekBarProps) {
  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const [geometry, setGeometry] = useState<BarGeometry | null>(null);
  const clamped = Math.min(Math.max(value, 0), 1);
  const interactive = !disabled && typeof onSeek === 'function';

  const measure = () => {
    trackRef.current?.measureInWindow((x, _y, width) => {
      if (width > 0) {
        setGeometry({ x, width });
      }
    });
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={`${accessibilityLabel}. ${currentLabel ?? ''} of ${totalLabel ?? ''}`}
        accessibilityHint={interactive ? 'Tap a point on the bar to seek there' : undefined}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
        disabled={!interactive}
        onLayout={measure}
        onPress={(event) => {
          if (!interactive) {
            return;
          }
          const { locationX, pageX } = event.nativeEvent as { locationX?: number; pageX?: number };
          let ratio = 0;
          if (geometry && typeof pageX === 'number') {
            // pageX is in window space, like measureInWindow.
            ratio = (pageX - geometry.x) / geometry.width;
          } else if (typeof locationX === 'number' && geometry) {
            ratio = locationX / geometry.width;
          }
          if (!Number.isFinite(ratio)) {
            return;
          }
          onSeek?.(Math.min(Math.max(ratio, 0), 1));
        }}
        style={styles.hitArea}
      >
        <View ref={trackRef} style={styles.track}>
          <View style={[styles.fill, disabled && styles.fillDisabled, { width: `${clamped * 100}%` }]} />
          {interactive ? <View style={[styles.thumb, { left: `${clamped * 100}%` }]} /> : null}
        </View>
      </Pressable>
      {currentLabel || totalLabel ? (
        <View style={styles.times}>
          <Text style={styles.time}>{currentLabel ?? '0:00'}</Text>
          <Text style={styles.time}>{totalLabel ?? '0:00'}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  hitArea: { paddingVertical: spacing.sm, justifyContent: 'center' },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundElevated,
    justifyContent: 'center',
    overflow: 'visible',
  },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.accent },
  fillDisabled: { backgroundColor: colors.cardBorder },
  thumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
});
