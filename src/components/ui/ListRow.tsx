import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type ListRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  disabled?: boolean;
  showChevron?: boolean;
};

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  onPress,
  right,
  disabled = false,
  showChevron = false,
}: ListRowProps) {
  const body = (
    <View style={styles.row}>
      <View style={[styles.iconWrap, disabled && styles.iconWrapDisabled]}>
        <Ionicons name={icon} size={18} color={disabled ? colors.textMuted : colors.accent} />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, disabled && styles.titleDisabled]}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {right}
      {showChevron && onPress ? (
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      ) : null}
    </View>
  );

  if (!onPress || disabled) {
    return <View style={disabled && styles.disabled}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 56,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapDisabled: { backgroundColor: colors.backgroundElevated },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 14.5, fontWeight: '600' },
  titleDisabled: { color: colors.textSecondary },
  subtitle: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  value: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.55 },
});
