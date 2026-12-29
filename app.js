const video = document.querySelector('#video');
const player = document.querySelector('.player-wrap');
const playButton = document.querySelector('#playButton');
const centerPlay = document.querySelector('#centerPlay');
const progress = document.querySelector('#progress');
const progressFill = document.querySelector('.progress-fill');
const currentTime = document.querySelector('#currentTime');
const duration = document.querySelector('#duration');
const volume = document.querySelector('#volume');
const muteButton = document.querySelector('#muteButton');
const fileInput = document.querySelector('#fileInput');
const dropZone = document.querySelector('#dropZone');
const videoTitle = document.querySelector('#videoTitle');
const videoMeta = document.querySelector('#videoMeta');
const mediaType = document.querySelector('#mediaType');
const queueList = document.querySelector('#queueList');
const queueCount = document.querySelector('#queueCount');
const queueFooterCount = document.querySelector('.queue-footer span:last-child');
const backButton = document.querySelector('#backButton');
const forwardButton = document.querySelector('#forwardButton');
const fullscreenButton = document.querySelector('#fullscreenButton');
const saveButton = document.querySelector('#saveButton');
const playerStatus = document.querySelector('#playerStatus');
const localUrls = new Set();
const savedSources = new Set();
let activeItem = queueList.querySelector('.queue-item.active');
let sourceRevision = 0;

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = Math.floor(seconds % 60);
  const time = `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  return hours ? `${hours}:${time}` : time;
};

const status = (message = '') => { playerStatus.textContent = message; };
const hasDuration = () => Number.isFinite(video.duration) && video.duration > 0;

const updateTimeline = () => {
  const ready = hasDuration();
  const percent = ready && Number.isFinite(video.currentTime)
    ? Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100)) : 0;
  progress.value = percent;
  progressFill.style.width = `${percent}%`;
  progress.disabled = backButton.disabled = forwardButton.disabled = !ready;
  currentTime.textContent = formatTime(video.currentTime);
  duration.textContent = formatTime(video.duration);
};

const setPlayingState = (isPlaying) => {
  player.classList.toggle('playing', isPlaying);
  playButton.classList.toggle('pause', isPlaying);
  playButton.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  playButton.title = isPlaying ? 'Pause' : 'Play';
  centerPlay.disabled = isPlaying;
};

const tryPlay = async () => {
  const revision = sourceRevision;
  try {
    await video.play();
  } catch (error) {
    if (revision !== sourceRevision || error.name === 'AbortError') return;
    status(error.name === 'NotAllowedError'
      ? 'Playback was blocked. Press Play to start.'
      : 'Unable to play this file. Try another video or a browser-supported format.');
    setPlayingState(false);
  }
};
const togglePlayback = () => { if (video.paused) void tryPlay(); else video.pause(); };
const seek = (seconds) => {
  if (!hasDuration() || !Number.isFinite(seconds)) return;
  video.currentTime = Math.min(video.duration, Math.max(0, seconds));
};
const updateVolume = () => {
  const silent = video.muted || video.volume === 0;
  volume.value = video.volume;
  muteButton.textContent = silent ? '○' : '◖';
  muteButton.setAttribute('aria-label', silent ? 'Unmute' : 'Mute');
  muteButton.setAttribute('aria-pressed', String(silent));
  muteButton.title = silent ? 'Unmute' : 'Mute';
};

const setMeta = (value) => {
  const parts = value.split('•');
  videoMeta.replaceChildren();
  parts.forEach((part, index) => {
    if (index) {
      const bullet = document.createElement('span');
      bullet.textContent = '•';
      videoMeta.append(bullet);
    }
    videoMeta.append(document.createTextNode(part.trim() + ' '));
  });
};

const updateSave = () => {
  const saved = Boolean(activeItem && savedSources.has(activeItem.dataset.src));
  saveButton.classList.toggle('saved', saved);
  saveButton.setAttribute('aria-pressed', String(saved));
  saveButton.replaceChildren();
  const star = document.createElement('span');
  star.textContent = saved ? '★' : '☆';
  saveButton.append(star, document.createTextNode(saved ? ' SAVED' : ' SAVE'));
};
const updateQueue = () => {
  const items = [...queueList.querySelectorAll('.queue-item')];
  items.forEach((item, index) => {
    item.querySelector('.queue-number').textContent = String(index + 1).padStart(2, '0');
    item.classList.toggle('active', item === activeItem);
    item.setAttribute('aria-pressed', String(item === activeItem));
  });
  queueCount.textContent = String(items.length).padStart(2, '0');
  queueFooterCount.textContent = `${items.length} VIDEO${items.length === 1 ? '' : 'S'}`;
};

const selectItem = (item, autoplay = true) => {
  if (!item) return;
  sourceRevision += 1;
  activeItem = item;
  status();
  video.pause();
  video.removeAttribute('poster');
  video.src = item.dataset.src;
  videoTitle.textContent = item.dataset.title;
  setMeta(item.dataset.meta);
  mediaType.textContent = item.dataset.type || 'SAMPLE / MP4';
  video.load();
  updateTimeline();
  updateQueue();
  updateSave();
  if (autoplay) void tryPlay();
};

const isVideoFile = (file) => Boolean(file && (
  file.type.startsWith('video/') ||
  (!file.type && /\.(mp4|m4v|webm|ogv|ogg|mov|mkv|avi)$/i.test(file.name))
));

const loadLocalVideo = (file) => {
  if (!file) return;
  if (!isVideoFile(file)) {
    status('Please pick a video file.');
    return;
  }
  const objectUrl = URL.createObjectURL(file);
  localUrls.add(objectUrl);
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'queue-item';
  const ext = file.name.includes('.') ? file.name.split('.').pop().toUpperCase() : 'VIDEO';
  item.dataset.src = objectUrl;
  item.dataset.title = file.name.replace(/\.[^/.]+$/, '');
  item.dataset.meta = 'Local file • Ready to watch • This session';
  item.dataset.type = `LOCAL / ${ext}`;
  const number = document.createElement('span');
  number.className = 'queue-number';
  const thumb = document.createElement('span');
  thumb.className = 'queue-thumb thumb-local';
  thumb.textContent = '▶';
  const copy = document.createElement('span');
  copy.className = 'queue-copy';
  const title = document.createElement('strong');
  title.textContent = item.dataset.title;
  const detail = document.createElement('small');
  detail.textContent = `LOCAL / ${ext}`;
  copy.append(title, detail);
  const more = document.createElement('span');
  more.className = 'queue-more';
  more.textContent = '···';
  item.append(number, thumb, copy, more);
  queueList.append(item);
  selectItem(item);
};

playButton.addEventListener('click', togglePlayback);
centerPlay.addEventListener('click', togglePlayback);
video.addEventListener('play', () => { status(); setPlayingState(true); });
video.addEventListener('pause', () => setPlayingState(false));
video.addEventListener('ended', () => setPlayingState(false));
['loadedmetadata', 'durationchange', 'timeupdate', 'emptied'].forEach(event => {
  video.addEventListener(event, updateTimeline);
});
video.addEventListener('error', () => {
  setPlayingState(false);
  updateTimeline();
  status('This video is unavailable or uses an unsupported codec. Try opening a local MP4 or WebM.');
});
progress.addEventListener('input', () => seek((Number(progress.value) / 100) * video.duration));
backButton.addEventListener('click', () => seek(video.currentTime - 10));
forwardButton.addEventListener('click', () => seek(video.currentTime + 10));

volume.addEventListener('input', () => {
  video.volume = Number(volume.value);
  video.muted = video.volume === 0;
  updateVolume();
});
muteButton.addEventListener('click', () => {
  if (video.volume === 0) { video.volume = 0.8; video.muted = false; }
  else video.muted = !video.muted;
  updateVolume();
});
video.addEventListener('volumechange', updateVolume);

document.querySelector('#speed').addEventListener('change', (event) => {
  video.playbackRate = Number(event.target.value);
});
fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (player.requestFullscreen) await player.requestFullscreen();
    else status('Fullscreen is not supported by this browser.');
  } catch {
    status('Fullscreen could not be opened.');
  }
});
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  fullscreenButton.setAttribute('aria-label', label);
  fullscreenButton.title = label;
});

document.querySelector('#uploadButton').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (event) => {
  loadLocalVideo(event.target.files[0]);
  fileInput.value = '';
});

['dragenter', 'dragover'].forEach((event) => dropZone.addEventListener(event, (e) => {
  e.preventDefault();
  player.classList.add('dragging');
}));
['dragleave', 'drop'].forEach((event) => dropZone.addEventListener(event, (e) => {
  e.preventDefault();
  player.classList.remove('dragging');
}));
dropZone.addEventListener('drop', (event) => loadLocalVideo(event.dataTransfer.files[0]));

queueList.addEventListener('click', (event) => {
  const item = event.target.closest('.queue-item');
  if (item && item !== activeItem) selectItem(item);
  else if (item && video.paused) void tryPlay();
});
saveButton.addEventListener('click', () => {
  if (!activeItem) return;
  const src = activeItem.dataset.src;
  if (savedSources.has(src)) savedSources.delete(src);
  else savedSources.add(src);
  updateSave();
});
document.querySelector('#clearQueue').addEventListener('click', () => {
  [...queueList.querySelectorAll('.queue-item')].forEach(item => {
    if (item === activeItem) return;
    const src = item.dataset.src;
    if (localUrls.delete(src)) URL.revokeObjectURL(src);
    savedSources.delete(src);
    item.remove();
  });
  updateQueue();
});
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  localUrls.forEach(url => URL.revokeObjectURL(url));
  localUrls.clear();
});

video.volume = 0.8;
setPlayingState(false);
updateTimeline();
updateVolume();
updateQueue();
updateSave();
const updateClock = () => {
  document.querySelector('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
updateClock();
setInterval(updateClock, 1000);
