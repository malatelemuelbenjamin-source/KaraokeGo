import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type EmptyStateProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  action?: ReactNode;
  /** Smaller padding for empty states inside a dashboard section. */
  compact?: boolean;
};

export function EmptyState({ icon, title, message, action, compact = false }: EmptyStateProps) {
  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact]}>
        <Ionicons name={icon} size={compact ? 20 : 26} color={colors.accent} />
      </View>
      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  containerCompact: { padding: spacing.lg },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  iconWrapCompact: { width: 38, height: 38, marginBottom: 2 },
  title: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  titleCompact: { fontSize: 14.5 },
  message: { color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 },
  action: { marginTop: spacing.sm },
});
