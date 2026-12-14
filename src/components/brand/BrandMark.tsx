import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

/** KARAOKEGO wordmark: yellow mic badge plus the product name. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  const badge = compact ? 36 : 48;
  return (
    <View style={styles.row}>
      <View style={[styles.badge, { width: badge, height: badge, borderRadius: badge / 3 }]}>
        <Ionicons name="mic" size={compact ? 20 : 26} color={colors.background} />
      </View>
      <View>
        <Text style={[styles.wordmark, compact && styles.wordmarkCompact]}>
          KARAOKE<Text style={styles.wordmarkAccent}>GO</Text>
        </Text>
        {!compact ? <Text style={styles.tagline}>Your Music. Your Lyrics. Your Karaoke.</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: {
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  wordmark: { color: colors.textPrimary, fontSize: 26, fontWeight: '800', letterSpacing: 1 },
  wordmarkCompact: { fontSize: 19 },
  wordmarkAccent: { color: colors.accent },
  tagline: { color: colors.textSecondary, fontSize: 12, letterSpacing: 0.3, marginTop: 2 },
});
