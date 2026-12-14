import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { colors, gradients, radius, shadows } from '@/theme';

type TrackArtworkProps = {
  size?: number;
  style?: ViewStyle;
  /** Shows a muted look when no track is loaded. */
  empty?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function TrackArtwork({ size = 260, style, empty = false, icon = 'musical-notes' }: TrackArtworkProps) {
  return (
    <View
      accessibilityLabel={empty ? 'No artwork. No track loaded' : 'Track artwork placeholder'}
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: radius.xl },
        shadows.floating,
        style,
      ]}
    >
      <LinearGradient
        colors={empty ? gradients.card : gradients.accent}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <Ionicons name={icon} size={size * 0.22} color={empty ? colors.textMuted : colors.background} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
