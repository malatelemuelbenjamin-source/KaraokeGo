import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type StatusNoteProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title?: string;
  message: string;
};

export function StatusNote({ icon = 'information-circle-outline', title, message }: StatusNoteProps) {
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={18} color={colors.warning} />
      <View style={styles.texts}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  message: { color: colors.textSecondary, fontSize: 12.5, lineHeight: 18 },
});
