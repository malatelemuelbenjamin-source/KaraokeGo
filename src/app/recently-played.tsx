import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, spacing } from '@/theme';

export default function RecentlyPlayedScreen() {
  return (
    <Screen>
      <ScreenHeader
        title="Recently Played"
        subtitle="Newest first"
        right={<IconButton icon="trash-outline" accessibilityLabel="Clear history. Available in Phase 6" disabled />}
      />

      <View style={styles.chips}>
        <Chip label="All" tone="accent" />
        <Chip label="Today 0" tone="muted" />
        <Chip label="Earlier 0" tone="muted" />
      </View>

      <EmptyState
        icon="time-outline"
        title="No playback history"
        message="Songs you play appear here with the time you played them. The list is stored only on this phone."
      />
      <Text style={styles.footnote}>History starts to fill when playback and the local database are ready.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: spacing.lg },
});
