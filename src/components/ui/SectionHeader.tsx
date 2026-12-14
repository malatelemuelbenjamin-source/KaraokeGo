import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

type SectionHeaderProps = {
  title: string;
  caption?: string;
  actionLabel?: string;
  onPressAction?: () => void;
  style?: object;
};

export function SectionHeader({ title, caption, actionLabel, onPressAction, style }: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
      </View>
      {actionLabel && onPressAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onPressAction}
          hitSlop={8}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  textBlock: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 17, fontWeight: '700' },
  caption: { color: colors.textMuted, fontSize: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 2 },
  pressed: { opacity: 0.7 },
  actionLabel: { color: colors.accent, fontSize: 13, fontWeight: '700' },
});
