import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SeekBar } from '@/components/ui/SeekBar';
import { StatusNote } from '@/components/ui/StatusNote';
import { colors, layout, radius, spacing } from '@/theme';
import { formatFileSize, validateAudioAsset } from '@/utils/audioFile';
import { formatDuration } from '@/utils/format';

type PickedFile = {
  name: string;
  uri: string;
  size: number | null;
  mimeType: string | null;
};

/**
 * Audio test screen.
 *
 * It uses one real expo-audio player and one real user-selected file.
 * Nothing here is simulated: every number comes from the native player.
 */
export default function AudioTestScreen() {
  const router = useRouter();
  const player = useAudioPlayer(undefined, { updateInterval: 200, keepAudioSessionActive: true });
  const status = useAudioPlayerStatus(player);

  const [file, setFile] = useState<PickedFile | null>(null);
  const [volume, setVolume] = useState(1);
  const [message, setMessage] = useState('No file selected yet.');
  const [error, setError] = useState<string | null>(null);
  const [fileExists, setFileExists] = useState<boolean | null>(null);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    }).catch((modeError: unknown) => {
      setError(modeError instanceof Error ? modeError.message : 'Audio mode could not be set.');
    });
  }, []);

  useEffect(() => {
    if (!status.error) {
      return;
    }
    const message = status.error;
    const timer = setTimeout(() => setError(message), 0);
    return () => clearTimeout(timer);
  }, [status.error]);

  const checkExists = (uri: string) => {
    if (Platform.OS === 'web') {
      setFileExists(true);
      return;
    }
    try {
      setFileExists(new File(uri).exists);
    } catch {
      setFileExists(false);
    }
  };

  const pick = async () => {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) {
        setMessage('Selection canceled.');
        return;
      }
      const asset = result.assets[0];
      if (!asset) {
        setMessage('No file returned by the picker.');
        return;
      }
      const check = validateAudioAsset(asset);
      if (!check.ok) {
        setMessage(`Refused (${check.reason}). Choose an audio file.`);
        return;
      }
      const picked: PickedFile = {
        name: asset.name || 'audio file',
        uri: asset.uri,
        size: typeof asset.size === 'number' ? asset.size : null,
        mimeType: asset.mimeType ?? check.mimeType,
      };
      setFile(picked);
      checkExists(picked.uri);
      player.replace({ uri: picked.uri });
      setMessage(`Loaded ${picked.name}. Press Play.`);
    } catch (pickError) {
      setError(pickError instanceof Error ? pickError.message : 'The file could not be opened.');
    }
  };

  const play = () => {
    setError(null);
    try {
      // expo-audio exposes volume as a writable property on the player.
      // eslint-disable-next-line react-hooks/immutability
      player.volume = volume;
      player.play();
      setMessage('play() sent to the native player.');
    } catch (playError) {
      setError(playError instanceof Error ? playError.message : 'Playback could not start.');
    }
  };

  const pause = () => {
    player.pause();
    setMessage('pause() sent.');
  };

  const stop = () => {
    player.pause();
    void Promise.resolve(player.seekTo(0)).catch(() => undefined);
    setMessage('Stopped and returned to 0:00.');
  };

  const skip = (seconds: number) => {
    const next = Math.max(0, status.currentTime + seconds);
    void Promise.resolve(player.seekTo(next)).catch(() => undefined);
    setMessage(`seekTo(${next.toFixed(1)} s).`);
  };

  const setFullVolume = () => {
    setVolume(1);
    // eslint-disable-next-line react-hooks/immutability
    player.volume = 1;
    setMessage('Player volume set to 100%.');
  };

  const positionMs = Math.max(0, Math.round((status.currentTime ?? 0) * 1000));
  const durationMs = status.duration > 0 ? Math.round(status.duration * 1000) : 0;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close audio test" onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="chevron-down" size={24} color={colors.textSecondary} />
            </Pressable>
            <Text style={styles.title}>Audio test</Text>
            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.lead}>
            Pick one of your own audio files. Every value below comes from the real player.
          </Text>

          <Button label="Select audio file" icon="folder-open-outline" onPress={() => void pick()} />
          <Button
            label="Play"
            icon="play"
            variant="secondary"
            onPress={play}
            disabled={!file}
            accessibilityHint="Starts the real audio file"
          />

          <View style={styles.chips}>
            <Chip label={file ? file.name : 'No file'} icon="musical-note-outline" tone="accent" />
            {file ? <Chip label={formatFileSize(file.size)} tone="muted" /> : null}
            {file ? <Chip label={file.mimeType ?? 'unknown type'} tone="muted" /> : null}
            {fileExists === false ? <Chip label="File missing" icon="alert-circle-outline" tone="muted" /> : null}
          </View>

          <SeekBar
            value={durationMs > 0 ? positionMs / durationMs : 0}
            currentLabel={formatDuration(positionMs / 1000)}
            totalLabel={durationMs > 0 ? formatDuration(durationMs / 1000) : '--:--'}
            onSeek={(ratio) => {
              if (durationMs > 0) {
                const target = (ratio * durationMs) / 1000;
                void Promise.resolve(player.seekTo(target)).catch(() => undefined);
                setMessage(`seekTo(${target.toFixed(1)} s).`);
              }
            }}
            disabled={durationMs <= 0}
          />

          <View style={styles.controls}>
            <Button label="Pause" icon="pause" size="sm" variant="secondary" onPress={pause} disabled={!file} />
            <Button label="Stop" icon="stop" size="sm" variant="ghost" onPress={stop} disabled={!file} />
            <Button label="-10 s" size="sm" variant="ghost" onPress={() => skip(-10)} disabled={!file} />
            <Button label="+10 s" size="sm" variant="ghost" onPress={() => skip(10)} disabled={!file} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Native player status</Text>
            <Row label="Loaded" value={String(status.isLoaded)} />
            <Row label="Playing" value={String(status.playing)} />
            <Row label="Buffering" value={String(status.isBuffering)} />
            <Row label="Playback state" value={status.playbackState ?? 'unknown'} />
            <Row label="Duration" value={durationMs > 0 ? formatDuration(durationMs / 1000) : 'unknown'} />
            <Row label="Position" value={formatDuration(positionMs / 1000)} />
            <Row label="Player volume" value={`${Math.round(volume * 100)}%`} />
            <Row label="Rate" value={`${status.playbackRate ?? 1}x`} />
            <Row label="Error" value={status.error ?? 'none'} />
            {file ? <Row label="File URI" value={file.uri} small /> : null}
          </View>

          <Button label="Player volume 100%" icon="volume-high" variant="ghost" size="sm" onPress={setFullVolume} />
          <Text style={styles.note}>
            If the position moves but you hear nothing, raise the phone media volume with the volume buttons.
            The volume above is the app volume, not the phone volume.
          </Text>

          <StatusNote icon="information-circle-outline" message={message} />
          {error ? <StatusNote icon="alert-circle-outline" title="Audio error" message={error} /> : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Row({ label, value, small = false }: { label: string; value: string; small?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, small && styles.rowValueSmall]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  scroll: {
    padding: layout.screenPadding,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm },
  headerSpacer: { width: 24 },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
  lead: { color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '800', marginBottom: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rowLabel: { color: colors.textMuted, fontSize: 12.5 },
  rowValue: { color: colors.textSecondary, fontSize: 12.5, textAlign: 'right', flexShrink: 1 },
  rowValueSmall: { fontSize: 10.5, flex: 1 },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
