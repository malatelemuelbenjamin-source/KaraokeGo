import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type ChipProps = {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: 'neutral' | 'accent' | 'muted';
  onPress?: () => void;
};

export function Chip({ label, icon, tone = 'neutral', onPress }: ChipProps) {
  const content = (
    <>
      {icon ? (
        <Ionicons name={icon} size={13} color={tone === 'accent' ? colors.background : colors.accent} />
      ) : null}
      <Text style={[styles.label, tone === 'accent' && styles.labelAccent, tone === 'muted' && styles.labelMuted]}>
        {label}
      </Text>
    </>
  );

  if (!onPress) {
    return <View style={[styles.base, styles[tone]]}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[tone], pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  neutral: { backgroundColor: colors.backgroundElevated, borderColor: colors.cardBorder },
  accent: { backgroundColor: colors.accent, borderColor: colors.accent },
  muted: { backgroundColor: colors.transparent, borderColor: colors.cardBorder },
  pressed: { opacity: 0.75 },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  labelAccent: { color: colors.background },
  labelMuted: { color: colors.textMuted },
});
