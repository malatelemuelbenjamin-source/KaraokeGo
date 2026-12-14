import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, forwardRef } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type SearchFieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  hint?: string;
};

export const SearchField = forwardRef<ComponentRef<typeof TextInput>, SearchFieldProps>(function SearchField(
  { label, icon = 'search', hint, value, ...rest },
  ref,
) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.field}>
        <Ionicons name={icon} size={18} color={colors.textMuted} />
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          value={value}
          style={styles.input}
          {...rest}
        />
        {value ? (
          <Ionicons name="close-circle" size={17} color={colors.textMuted} />
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 50,
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    paddingVertical: spacing.md,
  },
  hint: { color: colors.textMuted, fontSize: 12 },
});
