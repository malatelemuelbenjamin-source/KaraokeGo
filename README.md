# KARAOKEGO

**Your Music. Your Lyrics. Your Karaoke.**

A personal karaoke app for Android. Built with React Native, Expo and TypeScript.
Lyrics come from the public [LRCLIB](https://lrclib.net) API. Playback uses audio
files that the user imports from the device.

- App name: KARAOKEGO
- Android package: `com.karaokego.app`
- Expo SDK: 58 · React Native 0.88 · React 19.3 · TypeScript 6

## Status

Phase 1 (foundation), Phase 2 (UI/UX and navigation), Phase 3 (LRCLIB search), Phase 4 (LRC parser and lyrics engine) and Phase 5 (playback engine, local import, queue) are complete. Later phases are not implemented yet.

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Foundation, navigation, design tokens | Done |
| 2 | UI/UX, all screens | Done |
| 3 | LRCLIB service | Done |
| 4 | LRC parser and lyrics engine | Done |
| 5 | Audio engine, local import, queue | Done |
| 6 | Playlists, history screens | Not started |
| 7 | Full-screen karaoke, queue, mini player | Not started |
| 8 | Tests and fixes | Not started |
| 9 | Release build | Not started |

## Run with Expo Go on Android

Expo Go is enough for every dependency in this project. No development build
is needed yet.

1. Install **Expo Go** from the Play Store on the Android phone.
2. Install the Node dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npx expo start
   ```

4. Scan the QR code shown in the terminal with Expo Go. The phone and the
   computer must be on the same network.

## Checks

```bash
npm run typecheck                       # TypeScript, strict mode
npm run lint                            # ESLint with the Expo config
npm test                                # Jest, LRCLIB service tests
npm run doctor                          # dependency and config checks
npx expo export --platform android      # builds the real Android JS bundle
```

## Project layout

```
src/
  app/                 expo-router routes
    index.tsx          splash screen
    _layout.tsx        root stack, dark theme, preferences provider
    (tabs)/            Home, Search, Library, Playlists, Settings
    search-results.tsx results list, loading and empty states
    song.tsx           song details
    player.tsx         music player
    karaoke.tsx        full-screen karaoke with timed lyrics
    favorites.tsx      favorites list
    recently-played.tsx playback history
  components/
    brand/             KARAOKEGO wordmark
    song/              artwork placeholder
    ui/                buttons, cards, inputs, chips, list rows,
                       progress bar, skeleton, headers, empty states
  features/
    lyrics/            LRC display, sync engine, playback seam
      KaraokeLyrics.tsx lyrics list, auto-scroll, return-to-current
      sync.ts          active line search, offset, progress (pure)
      useLyricsSync.ts memoized active line hook
      useTrackLyrics.ts exact LRCLIB match for a local file
      playback.ts      real player position (expo-audio)
    player/            playback engine and queue
      PlayerProvider.tsx expo-audio player, controls, repeat, shuffle
      queue.ts         queue rules (pure, tested)
    search/            search screen, result list, song card, search hook
    song/              song details hook
  services/
    lrclib.ts          LRCLIB client: /api/search, /api/get, /api/get/{id}
    searchHistory.ts   search history in AsyncStorage
    audioImport.ts     document picker, file checks, copy into app storage
    audioSources.ts    online provider seam (no provider configured)
    database.ts        SQLite: songs, play events, playlist tables, preferences
    __tests__/         Jest tests for the LRCLIB client
  store/               preferences and favorites (AsyncStorage), library (SQLite)
  theme/               colors, gradients, spacing, type scale, motion
  types/song.ts        LRCLIB record and song types
  types/lyrics.ts      parsed lyric and metadata types
  utils/format.ts      duration and text helpers
  utils/lrcParser.ts   LRC parser, plain parser, document builder
```

## LRCLIB integration (Phase 3)

- `GET /api/search` with `track_name` and `artist_name`, or `q` for an artist-only search.
  LRCLIB needs one of `q` or `track_name`; an artist alone returns nothing.
- `GET /api/get/{id}` for the full record of a search result.
- `GET /api/get` with `track_name`, `artist_name`, optional `album_name` and `duration`.
- Every request sends the `Lrclib-Client` header, as the LRCLIB docs ask.
- The client handles 404, 429 with `Retry-After`, 5xx, timeouts, network loss and
  unreadable answers. The search waits 500 ms while the user types, cancels the
  old request, and skips a query it already sent.
- Search history and favorites are saved in AsyncStorage. Only song metadata is
  saved, never lyrics text or audio.

## Lyrics engine (Phase 4)

- `parseLrc()` reads `[mm:ss]`, `[mm:ss.xx]` and `[mm:ss:xx]` timestamps, many
timestamps on one line, `[ti:]`, `[ar:]`, `[al:]`, `[by:]`, `[offset:]`,
empty lines, duplicate times, untimed lines and broken timestamps. It sorts by
time and never throws. A positive `[offset:]` moves the lyrics earlier.
- `parseLyrics()` prefers synchronized text with usable timestamps. A record
with plain text only gets `kind: 'plain'`, and the karaoke screen says that the
timing is not available. No lyrics get invented.
- `findActiveLineIndex()` is the sync engine. It is a pure binary search over
the parsed lines and the position in milliseconds. It returns `-1` before the
first line and keeps the last line to the end of the song. There is no timer
anywhere in the engine.
- The Settings sync offset follows the stepper labels: "+" moves the lyrics
later and "−" moves them earlier. `applySyncOffset()` turns that setting into
the position the engine reads. An `[offset:]` tag inside an LRC file keeps the
LRC rule instead: a positive value moves the lyrics earlier.
- The karaoke screen loads the song by id from LRCLIB, parses the lyrics, and
shows the active line in yellow, past lines in muted gray and next lines in
light gray. It scrolls to the active line. A manual drag or wheel scroll stops
the follow and shows a **Back to current line** button.
- A lyric row has one fixed height and shows up to three wrapped lines. A much
longer line ends with an ellipsis. The fixed height keeps the scroll offset
exact on long files.
- Lyrics size, sync offset and Reduce motion come from the saved Settings.

## Playback engine (Phase 5)

- `expo-audio` plays the audio. `PlayerProvider` holds one native player and a
  status subscription that updates every 250 ms. The lyric engine reads that
  position; there is no timer in the app as a playback clock.
- Controls: play, pause, resume, stop, seek by tapping the bar, seek ±10 s,
  previous and next track, volume, speed (0.75–1.5×), repeat off/one/all and
  shuffle. End of a track moves the queue by the repeat mode. With shuffle and
  repeat off, each queued song plays once and then the player stops.
- Import: the Android document picker returns one audio file. The app accepts
  MP3, M4A, AAC, WAV, OGG, OPUS and FLAC up to 250 MB, copies the file into the
  app document directory, and saves the path and metadata in SQLite. A second
  import of the same name and size is refused.
- The library marks a song whose file is gone and keeps the record until the
  user removes it. Play counts and history come only from real play events.
- A local file has no LRCLIB id. The karaoke screen searches LRCLIB by its title
  and artist and accepts only an exact name match. It shows "No lyrics
  available" when there is no match; it never shows the words of another song.
- Playback preferences (volume, speed, repeat, shuffle, queue) are saved in the
  `player_state` table of `karaokego.db` and restored on the next start.
- Online streaming has a provider interface in `services/audioSources.ts`. No
  provider is configured, so online playback is off and local files work as
  they are.
- Background playback stays off in this phase. Expo Go does not include the
  media foreground service; the config plugin value is documented below.

### Audio test screen

Open **Player → Audio test**, or go to `/audio-test`.

1. Tap **Select audio file** and choose one MP3 from the phone.
2. The screen shows the file name, size and URI.
3. Tap **Play**. The status card must show `Loaded true`, `Playing true` and a
   moving position.
4. Use **Pause**, **Stop**, **-10 s** and **+10 s**.
5. If the position moves but you hear nothing, check the phone media volume
   with the phone volume buttons. The app volume is a separate value; the
   screen has a **Player volume 100%** button.

The screen prints the native error text when the player reports one.

### Why playback can look silent

- The phone media volume is 0. The progress bar moves, but the speaker is off.
- Android refuses audio focus for a moment, for example while a call or another
  player holds it. The app retries once without audio focus after two seconds.
- The app volume was saved at 0%. Set it back to 100% in the player.
- The file is not real audio, or its codec is not supported. The status card
  shows the error and the duration stays unknown.

### Expo Go and development builds

`expo-audio` is included in Expo Go for SDK 58, so local playback needs no
development build. Only background playback and lock-screen controls need one:
set `enableBackgroundPlayback` to `true` in `app.json`, then run
`npx expo run:android` or `eas build --profile development`.

The karaoke screen passes the player position to `<KaraokeLyrics>`, which calls
`useActiveLyricIndex(lines, positionMs, syncOffsetSeconds)`. Only the real
player may move that number.

## Screens in Phase 2

All 12 screens exist with working navigation:
Splash, Home, Search, Search Results, Song Details, Music Player,
Full-Screen Karaoke, My Library, Favorites, Playlists, Recently Played,
Settings.

Settings has three saved preferences: lyrics size, lyrics sync offset and
Reduce motion. They are stored on the device with AsyncStorage.
The screens show honest empty states. No song, lyric or audio data is invented.

## Build the Android APK and AAB

Local build needs Java 17 and the Android SDK. They are not present in this
cloud environment, so no APK or AAB is produced here.

With an Expo account, use EAS Build:

```bash
npx eas-cli login
npx eas-cli build --platform android --profile preview   # APK for testing
npx eas-cli build --platform android --profile production # AAB for Play Store
```

`eas.json` does not exist yet. It is added in Phase 9.

## Test the player on Android

1. `npm install`, then `npx expo start`.
2. Open the QR code in Expo Go on the phone.
3. Open **Library** and tap **Import**. Choose an MP3 from the phone.
   Name it `Artist - Title.mp3` so the title and artist are read.
4. The song appears with its size. Tap it to open the player.
5. Check play, pause, resume, stop, both ±10 s buttons, a tap on the
   progress bar, volume, speed, previous and next.
6. Add a second song with the + button on its row. Check the queue, remove an
   item, then turn on shuffle and repeat.
7. Open **Karaoke mode**. The lyric line must move with the audio, hold when
   paused, and jump with a seek. A file with no exact LRCLIB match shows
   **No lyrics available**.
8. Close the app completely and open it again. The imported songs, the queue
   and the volume, speed, repeat and shuffle settings come back.
9. Rename or delete the audio file with a file manager. The library marks the
   song **Audio file missing**.

Background playback is off in this phase. To try it later, set
`enableBackgroundPlayback` to `true` in the `expo-audio` plugin, build a
development build, and enable lock-screen controls.

## Known limits

- No Android device, Java JDK or Android SDK in the build environment, so the
  app is verified by typecheck, lint, expo-doctor, the Jest suites and an
  Android bundle export only. It was not launched on a phone here.
- Audio playback, import and the queue are built, but no Android device was
  available here. Playback was checked in the web preview only, so real phone
  playback and background audio are not verified.
- The web preview has no SQLite. It falls back to memory storage, so imported
  songs last only for the page session there. A phone build uses
  `karaokego.db`.
- Background playback and lock-screen controls need a development build. Set
  `enableBackgroundPlayback` to `true` in the `expo-audio` plugin and turn on
  `shouldPlayInBackground` with `setActiveForLockScreen` when Phase 7 adds it.
- Playlists exist as tables only. Playlist editing is Phase 6.
- The v1 `/api/search` answer includes full lyrics text, so a search downloads
  more data than the list shows (up to about 350 KB). The beta v2 search is
  lighter, but it is not in this phase.
- Background playback and lock-screen controls need a development build. Expo Go
  cannot run those native parts. This is handled in Phase 7.
- LRCLIB has no paid tier. Some songs have no synchronized lyrics. The app shows
  plain lyrics and says so; it never makes lyrics up.
- The app does not rip audio from YouTube or any other streaming service. It
  only plays audio the user imports or an authorized URL the user gives it.
