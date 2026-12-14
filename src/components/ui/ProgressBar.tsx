import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type ProgressBarProps = {
  /** 0 to 1. */
  value?: number;
  currentLabel?: string;
  totalLabel?: string;
  disabled?: boolean;
};

export function ProgressBar({ value = 0, currentLabel = '0:00', totalLabel = '0:00', disabled = false }: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), 1);

  return (
    <View style={styles.wrap} accessibilityLabel={`Progress ${currentLabel} of ${totalLabel}`}>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      >
        <View style={[styles.fill, disabled && styles.fillDisabled, { width: `${clamped * 100}%` }]} />
        <View style={[styles.thumb, disabled && styles.thumbDisabled, { left: `${clamped * 100}%` }]} />
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{currentLabel}</Text>
        <Text style={styles.time}>{totalLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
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
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  thumbDisabled: { backgroundColor: colors.cardBorder, borderColor: colors.backgroundElevated },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
});
