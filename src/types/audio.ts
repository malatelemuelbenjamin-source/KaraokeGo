/** Types for Phase 5: local audio, playback and the queue. */

/** One audio file that the user imported and that stays in app storage. */
export type ImportedSong = {
  id: string;
  title: string;
  artist: string | null;
  album: string | null;
  /** Track length in milliseconds. Null until the player reports it. */
  durationMs: number | null;
  /** Persistent `file://` URI inside the app document directory. */
  fileUri: string;
  /** Original file name, kept to stop duplicate imports. */
  fileName: string;
  fileSize: number | null;
  mimeType: string | null;
  importedAt: number;
  lastPlayedAt: number | null;
  playCount: number;
};

/** One real playback event. Only written when audio really starts. */
export type PlayEvent = {
  id: number;
  songId: string;
  playedAt: number;
};

export type RepeatMode = 'off' | 'one' | 'all';

/** Player settings that survive an app restart. */
export type PlaybackPreferences = {
  volume: number;
  rate: number;
  repeat: RepeatMode;
  shuffle: boolean;
};

export type AudioSourceKind = 'local' | 'online';

/** A track that the engine can hand to expo-audio. */
export type PlayableTrack = {
  id: string;
  title: string;
  artist: string | null;
  uri: string;
  durationMs: number | null;
  kind: AudioSourceKind;
};
