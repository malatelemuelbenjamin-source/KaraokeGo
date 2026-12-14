import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';

import { colors, layout, radius } from '@/theme';

type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: number;
  iconSize?: number;
  variant?: 'surface' | 'ghost' | 'accent';
  disabled?: boolean;
  style?: ViewStyle;
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 44,
  iconSize = 20,
  variant = 'surface',
  disabled = false,
  style,
}: IconButtonProps) {
  const iconColor =
    variant === 'accent' ? colors.background : variant === 'ghost' ? colors.textPrimary : colors.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        { width: Math.max(size, layout.minTouch), height: Math.max(size, layout.minTouch) },
        variant === 'surface' && styles.surface,
        variant === 'ghost' && styles.ghost,
        variant === 'accent' && styles.accent,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Ionicons name={icon} size={iconSize} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  surface: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
  },
  ghost: { backgroundColor: colors.transparent },
  accent: { backgroundColor: colors.accent },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
