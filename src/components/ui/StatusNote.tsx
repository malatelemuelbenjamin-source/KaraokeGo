import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type StatusNoteProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title?: string;
  message: string;
  /** An optional small control, for example a Dismiss button. */
  action?: ReactNode;
};

export function StatusNote({ icon = 'information-circle-outline', title, message, action }: StatusNoteProps) {
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={18} color={colors.warning} />
      <View style={styles.texts}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <Text style={styles.message}>{message}</Text>
        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  message: { color: colors.textSecondary, fontSize: 12.5, lineHeight: 18 },
  action: { marginTop: spacing.xs, alignSelf: 'flex-start' },
});
