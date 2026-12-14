/**
 * Import of local audio files.
 *
 * The picker gives a temporary copy. The file is checked, copied into the app
 * document directory, and only then saved in the database. A duplicate file
 * name and size is refused before the copy.
 */
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { findDuplicateSong, insertSong } from '@/services/database';
import type { ImportedSong } from '@/types/audio';
import {
  buildStoredFileName,
  formatFileSize,
  readNameFromFileName,
  validateAudioAsset,
  type AudioValidationError,
} from '@/utils/audioFile';

const AUDIO_FOLDER = 'karaokego-audio';

export type ImportResult =
  | { status: 'canceled' }
  | { status: 'imported'; song: ImportedSong }
  | { status: 'duplicate'; song: ImportedSong }
  | { status: 'invalid'; reason: AudioValidationError }
  | { status: 'error'; message: string };

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function audioDirectory(): Directory {
  return new Directory(Paths.document, AUDIO_FOLDER);
}

function ensureAudioDirectory(): Directory {
  const directory = audioDirectory();
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

/** Opens the Android document picker and imports one audio file. */
export async function importAudioFile(): Promise<ImportResult> {
  let result: DocumentPicker.DocumentPickerResult;
  try {
    result = await DocumentPicker.getDocumentAsync({
      type: ['audio/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });
  } catch (error) {
    return { status: 'error', message: describeError(error) };
  }

  if (result.canceled) {
    return { status: 'canceled' };
  }

  const asset = result.assets[0];
  if (!asset) {
    return { status: 'invalid', reason: 'missing-file' };
  }

  const validation = validateAudioAsset(asset);
  if (!validation.ok) {
    return { status: 'invalid', reason: validation.reason };
  }

  const fileName = asset.name || 'audio';
  const fileSize = typeof asset.size === 'number' ? asset.size : null;

  try {
    const duplicate = await findDuplicateSong(fileName, fileSize);
    if (duplicate) {
      return { status: 'duplicate', song: duplicate };
    }

    const id = createId();
    let storedUri: string;
    let storedSize: number | null;

    if (Platform.OS === 'web') {
      // The web preview has no native file system. A blob URL plays in the
      // browser for this page session; a phone build copies the real file.
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      storedUri = URL.createObjectURL(blob);
      storedSize = blob.size;
    } else {
      const directory = ensureAudioDirectory();
      const storedName = buildStoredFileName(id, validation.extension);
      const destination = new File(directory, storedName);
      const source = new File(asset.uri);
      await source.copy(destination);
      storedUri = destination.uri;
      storedSize = destination.size ?? fileSize;
    }

    if (storedSize !== null && storedSize <= 0) {
      return { status: 'error', message: 'The copied audio file is empty. Try another file.' };
    }

    const names = readNameFromFileName(fileName);
    const song: ImportedSong = {
      id,
      title: names.title,
      artist: names.artist,
      album: null,
      durationMs: null,
      fileUri: storedUri,
      fileName,
      fileSize: storedSize,
      mimeType: validation.mimeType,
      importedAt: Date.now(),
      lastPlayedAt: null,
      playCount: 0,
    };

    await insertSong(song);
    return { status: 'imported', song };
  } catch (error) {
    return { status: 'error', message: describeError(error) };
  }
}

/** True when the stored audio file still exists. Web always returns true. */
export function audioFileExists(fileUri: string): boolean {
  if (Platform.OS === 'web') {
    // Browser blob URLs are valid for this session; the native check is meaningless.
    return true;
  }
  try {
    return new File(fileUri).exists;
  } catch {
    return true;
  }
}

/** Deletes the stored audio file. Missing files are not an error. */
export async function removeAudioFile(fileUri: string): Promise<void> {
  try {
    const file = new File(fileUri);
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.warn('[karaokego] Could not delete the audio file.', error);
  }
}

export function importErrorMessage(reason: AudioValidationError): string {
  switch (reason) {
    case 'unsupported-type':
      return 'That file is not an audio file. Choose an MP3, M4A, AAC, WAV, OGG, OPUS or FLAC file.';
    case 'empty-file':
      return 'That file is empty. Choose another file.';
    case 'too-large':
      return 'That file is larger than 250 MB. Choose a smaller file.';
    case 'missing-file':
      return 'The file could not be read. Try again.';
    default:
      return 'The file could not be imported.';
  }
}

export function describeImportResult(result: ImportResult): string | null {
  if (result.status === 'duplicate') {
    return `Already in your library: ${result.song.title}. ${formatFileSize(result.song.fileSize)}`;
  }
  return null;
}

function describeError(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'The file could not be imported.';
}
