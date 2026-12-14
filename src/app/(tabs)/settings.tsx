import Constants from 'expo-constants';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FadeIn } from '@/components/ui/FadeIn';
import { IconButton } from '@/components/ui/IconButton';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { usePreferences } from '@/store/preferences';
import { colors, lyricsSizes, radius, spacing } from '@/theme';
import type { LyricsSize } from '@/theme';

const SIZE_SEGMENTS = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

export default function SettingsScreen() {
  const { preferences, setLyricsSize, setSyncOffset, setReduceMotion, resetPreferences } = usePreferences();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const sdk = Constants.expoConfig?.sdkVersion ?? '58';
  const offsetSteps = Math.round(preferences.syncOffset * 10);

  const changeOffset = (step: number) => {
    const next = Math.min(Math.max(preferences.syncOffset + step * 0.1, -2), 2);
    setSyncOffset(Math.round(next * 10) / 10);
  };

  return (
    <Screen bottomSpace={spacing.xl}>
      <FadeIn>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Appearance, lyrics and audio preferences.</Text>
        </View>

        <SectionHeader title="Appearance" />
        <Card style={styles.card}>
          <ListRow icon="color-palette-outline" title="Theme" subtitle="Dark navy is the only theme in this build" value="Dark" />
          <View style={styles.divider} />
          <ListRow
            icon="sparkles-outline"
            title="Reduce motion"
            subtitle="Turns off entrance and splash animations"
            right={
              <Switch
                accessibilityLabel="Reduce motion"
                value={preferences.reduceMotion}
                onValueChange={setReduceMotion}
                trackColor={{ false: colors.cardBorder, true: colors.accent }}
                thumbColor={preferences.reduceMotion ? colors.background : colors.textSecondary}
              />
            }
          />
        </Card>

        <SectionHeader title="Lyrics" caption="Used by the karaoke screen" />
        <Card style={styles.card}>
          <Text style={styles.fieldLabel}>Lyrics size</Text>
          <SegmentedControl
            segments={SIZE_SEGMENTS}
            value={preferences.lyricsSize}
            onChange={(value) => setLyricsSize(value as LyricsSize)}
            accessibilityLabel="Lyrics size"
          />
          <View style={styles.preview}>
            <Text style={[styles.previewLine, { fontSize: lyricsSizes[preferences.lyricsSize] }]}>
              Lyric preview
            </Text>
            <Text style={styles.previewCaption}>Sample size only. It holds no song text.</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.stepperRow}>
            <View style={styles.stepperTexts}>
              <Text style={styles.fieldLabel}>Lyrics sync offset</Text>
              <Text style={styles.stepperValue}>
                {preferences.syncOffset > 0 ? '+' : ''}
                {preferences.syncOffset.toFixed(1)} s
              </Text>
            </View>
            <View style={styles.stepperButtons}>
              <IconButton icon="remove" accessibilityLabel="Move lyrics earlier" size={40} disabled={offsetSteps <= -20} onPress={() => changeOffset(-1)} />
              <IconButton icon="add" accessibilityLabel="Move lyrics later" size={40} disabled={offsetSteps >= 20} onPress={() => changeOffset(1)} />
            </View>
          </View>
          <Text style={styles.hint}>Applies to synchronized lyrics in karaoke mode.</Text>
        </Card>

        <SectionHeader title="Audio" />
        <Card style={styles.card}>
          <ListRow
            icon="volume-high-outline"
            title="Background playback"
            subtitle="Needs a development build. Planned for Phase 7"
            value="Off"
            disabled
          />
          <View style={styles.divider} />
          <ListRow
            icon="folder-open-outline"
            title="Audio files"
            subtitle="KARAOKEGO plays files you import from this device"
            value="On device"
            disabled
          />
        </Card>

        <SectionHeader title="Data" />
        <Card style={styles.card}>
          <ListRow
            icon="shield-checkmark-outline"
            title="Private by default"
            subtitle="No account. No uploads. Songs, favorites and history stay on this phone."
          />
        </Card>

        <SectionHeader title="App information" />
        <Card style={styles.card}>
          <ListRow icon="information-circle-outline" title="Version" value={version} />
          <View style={styles.divider} />
          <ListRow icon="cube-outline" title="Expo SDK" value={sdk} />
          <View style={styles.divider} />
          <ListRow icon="phone-portrait-outline" title="Android package" value="com.karaokego.app" />
          <View style={styles.divider} />
          <ListRow icon="construct-outline" title="Build stage" value="Phase 4 of 9" />
        </Card>

        <View style={styles.footer}>
          <Chip label="Lyrics by LRCLIB" icon="document-text-outline" tone="muted" />
          <Button label="Reset preferences" variant="ghost" size="sm" icon="refresh" onPress={resetPreferences} />
        </View>

        <Text style={styles.credit}>
          KARAOKEGO is a local karaoke player. Lyrics come from the public LRCLIB catalog. The lyrics engine
          follows the playback position that Phase 5 will supply.
        </Text>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  card: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  divider: { height: 1, backgroundColor: colors.cardBorder },
  fieldLabel: { color: colors.textPrimary, fontSize: 14, fontWeight: '700', paddingTop: spacing.md },
  preview: {
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  previewLine: { color: colors.accent, fontWeight: '800' },
  previewCaption: { color: colors.textMuted, fontSize: 11.5 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  stepperTexts: { gap: 2 },
  stepperValue: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  stepperButtons: { flexDirection: 'row', gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17, paddingBottom: spacing.sm },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  credit: { color: colors.textMuted, fontSize: 11.5, lineHeight: 17, marginTop: spacing.lg },
});
