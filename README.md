# Framehouse Video Player

A lightweight, browser-based video player for opening local video files and controlling playback. This repository contains an HTML/CSS/JavaScript implementation using the browser's native `HTMLVideoElement`.

## Features

- Open videos from disk or drag them onto the player.
- Play, pause, seek, skip backward/forward 10 seconds, mute, adjust volume, change playback speed, and enter fullscreen when supported.
- Add local files to a session queue; choose between local and sample videos.
- Mark individual videos as saved temporarily during the current session.
- Clear other queued videos while keeping the current selection.
- Accessible control labels, focus indicators, and helpful feedback when media fails to load.

Local files are played through browser object URLs. The player does not upload those files to a server. The queue and saved markers are in memory and reset when the page reloads.

## Documentation

- [User guide](docs/user-guide.md) — setup, controls, queue workflows and privacy.
- [Technical architecture](docs/architecture.md) — component overview, state, event flow, function reference and interview discussion.
- [Testing and troubleshooting](docs/testing.md) — regression coverage, manual smoke-test checklist and diagnostic guidance.

## Run locally

Clone the repository:

```bash
git clone https://github.com/coolercall3/Video-Player.git
cd Video-Player
```

Open `index.html` in a modern web browser. No build step, package installation, Python runtime, VLC, or FFmpeg is required to use this web version.

Alternatively, if Python 3 is already installed, serve the static files:

```bash
python -m http.server 8000
```

Visit <http://localhost:8000>. You can open your own video with **Add Video** even when the remote samples are unavailable.

## File formats and limitations

Playback depends on the browser's supported container and codec combinations. MP4 (H.264/AAC) and WebM (VP8/VP9/Opus) are common choices, but support varies by browser and operating system. A file's extension alone does not guarantee it is playable. Unsupported or inaccessible media reports an error rather than crashing the controls.

The sample videos, poster images, thumbnails and web fonts load from external URLs (MDN, Coverr, Unsplash and Google Fonts). They are examples, not required for local playback; availability and licensing are governed by their respective providers. The player does not transcode video, manage DRM or download streaming videos.

## Project structure

```text
Video-Player/
├── index.html               # player layout and controls
├── styles.css               # responsive layout and theme
├── app.js                   # media, queue and playback logic
├── tests/
│   └── player.test.cjs      # deterministic player interaction tests
└── README.md
```

### Architecture

```text
Local file picker / drag-and-drop / sample queue
                     |
              Object URL or video URL
                     |
          Native HTMLVideoElement
                     |
          Media events and playback state
                     |
        UI controls, timeline, and queue
```

`app.js` listens to browser media events. It guards seeking until metadata is available, clamps seek positions to the duration, updates accessible play/mute state, and handles rejected playback requests. Object URLs remain valid while a local video is in the queue and are revoked when removed or when the page is discarded.

## Tests

With Node.js 20 or later:

```bash
node --check app.js
node --test tests/player.test.cjs
```

The tests run the actual application JavaScript against small deterministic DOM and media doubles. They cover invalid durations, seeking, local file queueing, per-video save state, object URL disposal, unsupported files, playback rejection and mute behavior. They do not verify browser codec support or real video decoding.

For a manual smoke test, open the page in a browser, choose a known-good local MP4/WebM, check play/pause, skip and seek, add a second file, switch between items, mute/unmute, and clear the queue while keeping the active clip.

## Future improvements

- Persist queue metadata and preferences (without persisting local file contents).
- Subtitle and caption tracks.
- Keyboard playback shortcuts.
- Richer playlist management.

## Author and development notes

Original project by Anshuman Singh, with AI-assisted repository maintenance and test additions. This README documents the browser player actually checked into this repository. A separate Python/VLC/FFmpeg desktop implementation, if available, would require its own source files and setup instructions.

Educational portfolio project.
