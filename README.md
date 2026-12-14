# KARAOKEGO

**Your Music. Your Lyrics. Your Karaoke.**

A personal karaoke app for Android. Built with React Native, Expo and TypeScript.
Lyrics come from the public [LRCLIB](https://lrclib.net) API. Playback uses audio
files that the user imports from the device.

- App name: KARAOKEGO
- Android package: `com.karaokego.app`
- Expo SDK: 58 · React Native 0.88 · React 19.3 · TypeScript 6

## Status

Phase 1 (foundation), Phase 2 (UI/UX and navigation) and Phase 3 (LRCLIB search) are complete. Later phases are not implemented yet.

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Foundation, navigation, design tokens | Done |
| 2 | UI/UX, all screens | Done |
| 3 | LRCLIB service | Done |
| 4 | LRC parser and lyrics engine | Not started |
| 5 | Audio engine and import | Not started |
| 6 | SQLite library, playlists, history | Not started |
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
    karaoke.tsx        full-screen karaoke
    favorites.tsx      favorites list
    recently-played.tsx playback history
  components/
    brand/             KARAOKEGO wordmark
    song/              artwork placeholder
    ui/                buttons, cards, inputs, chips, list rows,
                       progress bar, skeleton, headers, empty states
  features/
    search/            search screen, result list, song card, search hook
    song/              song details hook
  services/
    lrclib.ts          LRCLIB client: /api/search, /api/get, /api/get/{id}
    searchHistory.ts   search history in AsyncStorage
    __tests__/         Jest tests for the LRCLIB client
  store/               preferences and favorites (AsyncStorage)
  theme/               colors, gradients, spacing, type scale, motion
  types/song.ts        LRCLIB record and song types
  utils/format.ts      duration and text helpers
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

## Known limits

- No Android device, Java JDK or Android SDK in the build environment, so the
  app is verified by typecheck, lint, expo-doctor and an Android bundle export
  only. It was not launched on a phone here.
- Playback, lyrics display with timing, playlists, import and playback history
  come in later phases. Their controls stay off, so no control pretends to work.
- The v1 `/api/search` answer includes full lyrics text, so a search downloads
  more data than the list shows (up to about 350 KB). The beta v2 search is
  lighter, but it is not in this phase.
- Background playback and lock-screen controls need a development build. Expo Go
  cannot run those native parts. This is handled in Phase 7.
- LRCLIB has no paid tier. Some songs have no synchronized lyrics. The app shows
  plain lyrics and says so; it never makes lyrics up.
- The app does not rip audio from YouTube or any other streaming service. It
  only plays audio the user imports or an authorized URL the user gives it.
