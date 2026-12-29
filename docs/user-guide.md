# User Guide

[Back to project README](../README.md) · [Architecture](architecture.md) · [Testing and troubleshooting](testing.md)

## 1. What Framehouse does

Framehouse is a static web video player. It opens local video files, plays sample clips when their external URLs are available, and provides playback and queue controls. There is no backend service, account, database, or installation required to use the player itself.

## 2. Getting started

1. Clone the repository with Git or download its ZIP from GitHub.
2. Unzip it if necessary and open `index.html` in a recent Chrome, Edge, Firefox, or Safari browser.
3. To run the page from a local web server instead, open a terminal inside the project directory and run:

   ```bash
   python -m http.server 8000
   ```

   Open [http://localhost:8000](http://localhost:8000). Python is optional; this command only serves static files.

4. Click **Add Video** and select a local file, or drag a video onto the player. Try an MP4 or WebM file known to work in your browser.

The initial sample depends on a third-party URL. If it does not load, open a local video instead.

## 3. Interface reference

| Area | Purpose |
| --- | --- |
| Add Video | Opens the operating system's file picker. |
| Now Playing | Shows the selected title, source type, and basic metadata. |
| Center play / Play button | Starts playback; the lower button toggles play and pause. |
| Progress slider | Seeks within a loaded video. |
| Back / Forward 10 | Moves playback 10 seconds backward or forward, bounded by the duration. |
| Volume slider / Mute | Changes volume or toggles mute. |
| Current time / Duration | Displays elapsed and total video time. |
| Speed | Selects 0.5×, 0.75×, 1×, 1.25×, 1.5×, or 2×. |
| Fullscreen | Enters or exits fullscreen if supported. |
| Save | Toggles the current video's session-only saved marker. |
| Watch next | Shows sample and local videos in the current queue. |
| Clear Queue | Removes other queued videos but keeps the active item. |
| Status message | Reports unexpected playback, file, or fullscreen errors. |

The layout adapts to narrower screens. The volume slider may be hidden on a narrow mobile viewport; the mute control remains accessible.

## 4. Common workflows

### Play a video from your computer

- Click **Add Video**, select a file, and wait for metadata to load.
- If autoplay is blocked, press Play.
- When the video duration appears, seek and skip controls become available.
- The file is also added to the queue.

### Switch between videos

Add a second file, then select either item from **Watch next**. The current video, elapsed time, title, media type, and save marker update to match the selection.

### Save and clear a queue

Mark whichever video is selected using **Save**. This is a temporary flag, not a downloaded copy or a permanent favorites list. **Clear Queue** retains the active video and removes the other queue items. Refreshing the page resets local video selections and saved flags.

## 5. File support and privacy

The browser, not Framehouse, decodes the media. A common extension may still contain an unsupported codec. Convert incompatible files to an appropriate browser-supported format using a tool you trust.

Selected local files are played through object URLs in the browser. The player does not send local video bytes to a server. The original samples, images, and fonts use third-party URLs, so these optional resources may make network requests. A local server, if used, serves the project's files; it is not a video-upload or processing API.

## 6. Known limits

- No persistent playlist, recent-file history, or user accounts.
- No video transcoding, DRM, downloading external streams, or advanced track management.
- Fullscreen and supported formats vary by browser.
- The player does not automatically advance to the next queue item when a video ends.

See [testing and troubleshooting](testing.md) for diagnostic steps.