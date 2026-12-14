/**
 * Audio file checks and small helpers.
 *
 * These functions are pure, so the import rules are easy to test.
 */

/** The player accepts these containers on Android (ExoPlayer) and on web. */
export const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac', 'mp4'] as const;

export const AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/opus',
  'audio/flac',
  'audio/x-flac',
] as const;

/** Files above this size are refused, so an import cannot fill the phone. */
export const MAX_AUDIO_FILE_BYTES = 250 * 1024 * 1024;

/** The part of a picked document that the import checks. */
export type PickedAudioAsset = {
  name?: string | null;
  uri?: string | null;
  size?: number | null;
  mimeType?: string | null;
};

export type AudioValidationError =
  | 'missing-file'
  | 'unsupported-type'
  | 'empty-file'
  | 'too-large';

export type AudioValidation =
  | { ok: true; extension: string; mimeType: string }
  | { ok: false; reason: AudioValidationError };

export function getFileExtension(name: string): string {
  const clean = name.split(/[?#]/)[0] ?? '';
  const dot = clean.lastIndexOf('.');
  if (dot < 0 || dot === clean.length - 1) {
    return '';
  }
  return clean.slice(dot + 1).toLowerCase();
}

export function isAllowedAudioExtension(extension: string): boolean {
  return (AUDIO_EXTENSIONS as readonly string[]).includes(extension);
}

export function isAllowedAudioMimeType(mimeType: string | null | undefined): boolean {
  if (!mimeType) {
    return false;
  }
  const normalised = mimeType.toLowerCase().split(';')[0]?.trim() ?? '';
  if ((AUDIO_MIME_TYPES as readonly string[]).includes(normalised)) {
    return true;
  }
  // Some pickers report the container only, for example `audio/x-ogg`.
  return normalised.startsWith('audio/');
}

/**
 * Checks the picked file before it is copied.
 * A known audio MIME type or a known audio extension is enough.
 */
export function validateAudioAsset(asset: PickedAudioAsset): AudioValidation {
  if (!asset.uri) {
    return { ok: false, reason: 'missing-file' };
  }

  const extension = getFileExtension(asset.name ?? asset.uri);
  const mimeType = (asset.mimeType ?? '').toLowerCase().split(';')[0]?.trim() ?? '';
  const extensionOk = isAllowedAudioExtension(extension);
  const mimeOk = isAllowedAudioMimeType(mimeType);

  if (!extensionOk && !mimeOk) {
    return { ok: false, reason: 'unsupported-type' };
  }

  if (typeof asset.size === 'number') {
    if (asset.size <= 0) {
      return { ok: false, reason: 'empty-file' };
    }
    if (asset.size > MAX_AUDIO_FILE_BYTES) {
      return { ok: false, reason: 'too-large' };
    }
  }

  const finalExtension = extensionOk ? extension : extensionFromMimeType(mimeType);
  return { ok: true, extension: finalExtension || 'mp3', mimeType: mimeType || mimeTypeForExtension(extension) };
}

export function extensionFromMimeType(mimeType: string): string {
  const map: Record<string, string> = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/m4a': 'm4a',
    'audio/aac': 'aac',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/wave': 'wav',
    'audio/ogg': 'ogg',
    'audio/opus': 'opus',
    'audio/flac': 'flac',
    'audio/x-flac': 'flac',
  };
  return map[mimeType] ?? '';
}

export function mimeTypeForExtension(extension: string): string {
  const map: Record<string, string> = {
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    mp4: 'audio/mp4',
    aac: 'audio/aac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    opus: 'audio/opus',
    flac: 'audio/flac',
  };
  return map[extension] ?? 'audio/mpeg';
}

/**
 * Reads a title and an artist from a file name.
 * `Artist - Title.mp3` gives both. `Title.mp3` gives the title only.
 */
export function readNameFromFileName(fileName: string): { title: string; artist: string | null } {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '');
  const cleaned = withoutExtension.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = cleaned.split(' - ');
  if (parts.length >= 2) {
    const artist = parts[0]?.trim() ?? '';
    const title = parts.slice(1).join(' - ').trim();
    if (artist.length > 0 && title.length > 0) {
      return { title, artist };
    }
  }
  return { title: cleaned.length > 0 ? cleaned : 'Untitled audio', artist: null };
}

/** A safe stored file name. The id keeps it unique; the extension keeps the type. */
export function buildStoredFileName(id: string, extension: string): string {
  const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : 'mp3';
  return `${id}.${safeExtension}`;
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) {
    return 'Unknown size';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
