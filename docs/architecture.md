# Technical Architecture

[Back to project README](../README.md) · [User guide](user-guide.md) · [Testing and troubleshooting](testing.md)

## 1. Design goals and scope

The implementation is a lightweight browser-side video player. The main design goals are a dependency-free runtime, direct use of native media APIs, responsive controls, local file privacy, and understandable code suitable for portfolio review.

The code checked into this repository is not a Python, OpenCV, VLC, or FFmpeg desktop application. Browser media decoding is delegated to the installed browser and its supported codecs.

## 2. Runtime architecture

```mermaid
flowchart TD
    A[User actions: file picker, drag and drop, queue, controls] --> B[app.js: event handlers and UI state]
    B --> C[Native HTMLVideoElement]
    C --> D[Browser media decoder and playback]
    C -->|Media events| B
    B --> E[index.html: title, queue, timeline and status]
    E --> F[styles.css: layout, controls and responsive styling]
    A -->|Local file| G[Browser object URL]
    G --> C
```

No HTTP backend, relational database, or server-side decoding is involved.

## 3. Repository map

| File | Responsibility |
| --- | --- |
| `index.html` | Page structure, video element, custom controls, sample queue, and accessible status region. |
| `styles.css` | Visual identity, responsive grid, overlay, controls, queue, disabled and focus styling. |
| `app.js` | DOM bindings, selected media lifecycle, playback state, timeline, volume, fullscreen, queue, and object URL ownership. |
| `tests/player.test.cjs` | Node-based regression tests exercising application JavaScript against small DOM and media doubles. |
| `.github/workflows/tests.yml` | Runs syntax and regression checks for pushes to main and pull requests. |

## 4. Core state model

The DOM and browser media element are the primary state sources.

| State | Meaning |
| --- | --- |
| `video` | Native HTML video element. Owns current time, duration, playback rate, mute, volume, and source. |
| `activeItem` | Queue button for the currently selected media. Its dataset holds source, title, metadata, and optional type. |
| `localUrls` | Set of object URLs owned by the current queue. It is used to revoke URLs no longer needed. |
| `savedSources` | Set of saved source identifiers for the current page session. |
| `sourceRevision` | Incremented when changing sources so a stale asynchronous playback rejection cannot replace the newer selection's status. |

The save state is associated with a source, not a global toggle. Neither the queue nor saved sources persist across reloads.

## 5. File selection sequence

```mermaid
sequenceDiagram
    participant User
    participant UI as app.js
    participant Browser as Browser URL API
    participant Video as HTMLVideoElement
    User->>UI: Select or drop a file
    UI->>UI: Validate video MIME or fallback extension
    UI->>Browser: createObjectURL(file)
    Browser-->>UI: Object URL
    UI->>UI: Add queue item and clear transient status
    UI->>Video: Pause, set source, load
    Video-->>UI: emptied / loadedmetadata / durationchange
    UI->>UI: Update timeline and selected-item labels
    UI->>Video: Request playback
    Video-->>UI: play or rejected playback promise
    UI->>UI: Update play state or show error
```

The local file validator accepts a `video/*` MIME type or, when MIME is missing, a recognized video filename extension. Browser decoding is still the authoritative format check. A filename is rendered with `textContent` rather than interpreted as HTML.

## 6. Playback and event contracts

| Event / action | Current behavior |
| --- | --- |
| Media `play` | Clears transient status, marks the player playing, and updates the play button label and overlay state. |
| Media `pause` / `ended` | Returns the UI to its non-playing presentation. |
| `loadedmetadata`, `durationchange`, `timeupdate`, `emptied` | Recalculates timeline text, slider percentage, and seek availability. |
| Media `error` | Resets playing UI, updates the timeline, and reports an unavailable/unsupported video. |
| Progress / skip controls | Calls guarded seeking; valid time is restricted to 0 through the media duration. |
| Volume input / mute / `volumechange` | Updates native volume/mute and synchronizes the range and accessible button state. |
| Speed selector | Assigns the chosen value to `video.playbackRate`. |
| Fullscreen action / `fullscreenchange` | Uses browser fullscreen methods, handles failures, and updates the control label. |
| Queue selection | Loads the selected source and requests playback; clicking the active paused item requests play. |
| Clear Queue | Removes all non-active items and revokes their owned local URLs. |
| `pagehide` | Revokes remaining local URLs unless the page is being retained in back-forward cache. |

`formatTime` safely formats non-finite or invalid time as 00:00, and formats longer media with hours. The application distinguishes a valid finite duration from unloaded or unsupported media. Progress and skip controls remain disabled until seeking is meaningful.

## 7. Function reference

| Function | Role |
| --- | --- |
| `formatTime(seconds)` | Formats elapsed and total time, including hour-long files. |
| `hasDuration()` / `updateTimeline()` | Rejects invalid duration and synchronizes timeline and seek controls. |
| `setPlayingState(isPlaying)` | Reflects media playback in class names and accessible labels. |
| `tryPlay()` / `togglePlayback()` | Performs playback with rejection handling, or pauses current media. |
| `seek(seconds)` | Clamps valid seek targets and ignores invalid input. |
| `updateVolume()` | Synchronizes volume slider and mute presentation. |
| `setMeta(value)` | Safely renders metadata with text nodes and separators. |
| `updateSave()` / `updateQueue()` | Maintains saved state, selected item styling, labels, and item count. |
| `selectItem(item, autoplay)` | Switches source, reloads media, updates view, and optionally starts playback. |
| `isVideoFile(file)` / `loadLocalVideo(file)` | Validates local selection, creates its object URL and queue entry, and selects it. |

## 8. Engineering trade-offs

- **Native browser media API:** avoids external runtime dependencies, but decoding support depends on browser/OS.
- **Object URLs:** play local files without uploading them. Explicit revocation is necessary to release resources; active URLs remain valid until their queue item is removed or the page is discarded.
- **Session-only state:** simple and private; persistence would require careful permission and storage design.
- **Event-driven controls:** UI follows actual media lifecycle instead of assuming playback success.
- **Test doubles:** deterministic tests reproduce state/control paths quickly but cannot verify codec support, layout, or real-time decoding; those require browser testing.
- **External sample assets:** useful for demonstration, not dependable offline; missing resources are handled as recoverable errors.

## 9. Portfolio interview discussion

Be prepared to explain why native video events are an appropriate source of truth, why seeking must wait for metadata, how the queue owns object URLs, and how asynchronous failures are handled. The repository was maintained with AI assistance; review, run and understand the implementation before describing your own contributions.