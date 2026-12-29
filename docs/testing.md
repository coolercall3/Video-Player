# Testing and Troubleshooting

[Back to project README](../README.md) · [User guide](user-guide.md) · [Architecture](architecture.md)

## 1. Automated checks

From the repository root, with Node.js 20 or later:

```bash
node --check app.js
node --test tests/player.test.cjs
```

These checks need no package installation. The tests use Node's built-in runner and VM to execute the actual application code using deterministic DOM and media doubles.

The [GitHub Actions workflow](../.github/workflows/tests.yml) runs both checks on pushes to main and on pull requests.

### Regression coverage

| Test | Expected behavior |
| --- | --- |
| Seek before metadata and long-video display | Invalid duration does not cause NaN seeks; hour-long times display properly; skip is bounded. |
| Local queue entry and source switching | Valid local media creates a queue item; switching resets the timeline and restores per-video save state. |
| Clear queue and object URL lifecycle | Current selection is retained; removed local URLs are revoked; persisted pagehide does not revoke active URLs. |
| Invalid file selection | Non-video input is rejected with feedback. |
| Playback and mute states | Play/pause and mute labels synchronize; blocked or unsupported playback produces a status message. |

All five tests passed in the maintenance commit. This is not a claim that every device or codec has been browser-tested.

## 2. Manual browser smoke-test checklist

Use known-good, non-sensitive test clips whose codecs are supported by your browser. These cases are planned manual verification steps, not additional recorded test results.

- [ ] Open `index.html`; verify that title, queue, controls, and status area render.
- [ ] Select a local MP4/WebM. Confirm the queue increments and the local file name appears.
- [ ] Play and pause with both play controls. Confirm accessible labels reflect the state.
- [ ] After metadata loads, drag progress to the middle. Confirm elapsed time and playback position move.
- [ ] Skip backward from near the start and forward from near the end; confirm time stays within valid bounds.
- [ ] Change volume, mute/unmute, and restore volume from zero.
- [ ] Change speed and enter/exit fullscreen if supported.
- [ ] Add a second local file; switch between both; verify independent saved markers.
- [ ] Clear the queue while the second file is selected; confirm the current item remains playable.
- [ ] Try a non-video file via drag-and-drop; look for helpful feedback.
- [ ] Try loading an unsupported video or disconnect network access for a sample; confirm error feedback and local recovery.
- [ ] Resize to desktop and phone-width viewports; confirm core controls and queue remain usable.
- [ ] Tab through buttons and inputs; verify a visible focus indicator and meaningful labels.

## 3. Troubleshooting

| Symptom | Likely explanation | What to try |
| --- | --- | --- |
| Blank player or sample fails | Remote example URL or codec unavailable. | Use Add Video and choose a working local MP4/WebM. |
| Video won't start automatically | Browser autoplay policy or media error. | Press Play; if unsuccessful, choose a supported file. |
| Duration shows 00:00 and seek controls disabled | Metadata not loaded, file unsupported, or duration invalid. | Wait for metadata; try another file if it remains unavailable. |
| Volume slider hidden | Narrow-screen responsive layout. | Use mute control; widen browser or change orientation to access volume slider. |
| Fullscreen fails | Browser or embedded page restricts fullscreen. | Open in a normal browser tab and use the browser's supported fullscreen control. |
| A local file isn't saved after refresh | Queue and save flag are session-only. | Reopen the original local file after reloading. |
| Running from local server returns 404 | Terminal is not in project root or server stopped. | Run `python -m http.server 8000` in the directory containing index.html. |
| Node tests cannot start | Node missing or command run in wrong folder. | Install Node.js 20+ and run from the project root. |

## 4. Bug reports

When reporting a problem, include:

1. Browser version and operating system.
2. Which control or workflow failed.
3. Steps to reproduce, expected behavior and actual behavior.
4. A screenshot or error message if useful.
5. For media issues, container and codec information of a non-sensitive test clip.

Do not upload personal videos, credentials, or private browser data to the public repository.

## 5. Scope of verification

The repository's automated regression tests validate JavaScript interaction paths. Real video decoding, fullscreen availability, responsiveness and browser accessibility should be verified manually against the environments that matter to you.