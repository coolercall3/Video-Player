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
const queueItems = [...document.querySelectorAll('.queue-item')];

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
};

const setPlayingState = (isPlaying) => {
  player.classList.toggle('playing', isPlaying);
  playButton.classList.toggle('pause', isPlaying);
  playButton.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  playButton.title = isPlaying ? 'Pause' : 'Play';
};

const togglePlayback = () => video.paused ? video.play() : video.pause();

playButton.addEventListener('click', togglePlayback);
centerPlay.addEventListener('click', togglePlayback);
video.addEventListener('play', () => setPlayingState(true));
video.addEventListener('pause', () => setPlayingState(false));
video.addEventListener('loadedmetadata', () => { duration.textContent = formatTime(video.duration); });
video.addEventListener('timeupdate', () => {
  const percent = video.duration ? (video.currentTime / video.duration) * 100 : 0;
  progress.value = percent;
  progressFill.style.width = `${percent}%`;
  currentTime.textContent = formatTime(video.currentTime);
});
video.addEventListener('ended', () => setPlayingState(false));
progress.addEventListener('input', () => { video.currentTime = (progress.value / 100) * video.duration; });
volume.addEventListener('input', () => { video.volume = volume.value; video.muted = video.volume === 0; });
muteButton.addEventListener('click', () => { video.muted = !video.muted; muteButton.textContent = video.muted ? '○' : '◖'; });
document.querySelector('#backButton').addEventListener('click', () => { video.currentTime = Math.max(0, video.currentTime - 10); });
document.querySelector('#forwardButton').addEventListener('click', () => { video.currentTime = Math.min(video.duration || 0, video.currentTime + 10); });
document.querySelector('#speed').addEventListener('change', (event) => { video.playbackRate = Number(event.target.value); });
document.querySelector('#fullscreenButton').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else player.requestFullscreen?.();
});
document.querySelector('#uploadButton').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (event) => loadLocalVideo(event.target.files[0]));

const loadLocalVideo = (file) => {
  if (!file || !file.type.startsWith('video/')) return;
  video.src = URL.createObjectURL(file);
  videoTitle.textContent = file.name.replace(/\.[^/.]+$/, '');
  videoMeta.innerHTML = `Local file <span>•</span> Ready to watch <span>•</span> Just added`;
  mediaType.textContent = `LOCAL / ${file.name.split('.').pop().toUpperCase()}`;
  video.load();
  video.play().catch(() => {});
};

['dragenter', 'dragover'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
  event.preventDefault();
  player.classList.add('dragging');
}));
['dragleave', 'drop'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
  event.preventDefault();
  player.classList.remove('dragging');
}));
dropZone.addEventListener('drop', (event) => loadLocalVideo(event.dataTransfer.files[0]));

queueItems.forEach((item) => item.addEventListener('click', () => {
  queueItems.forEach((queueItem) => queueItem.classList.remove('active'));
  item.classList.add('active');
  video.src = item.dataset.src;
  videoTitle.textContent = item.dataset.title;
  videoMeta.innerHTML = item.dataset.meta.replaceAll('•', '<span>•</span>');
  mediaType.textContent = 'SAMPLE / MP4';
  video.load();
  video.play().catch(() => {});
}));

document.querySelector('#saveButton').addEventListener('click', (event) => {
  const button = event.currentTarget;
  button.classList.toggle('saved');
  button.innerHTML = button.classList.contains('saved') ? '<span>★</span> SAVED' : '<span>☆</span> SAVE';
});
document.querySelector('#clearQueue').addEventListener('click', () => {
  queueItems.slice(1).forEach((item) => item.remove());
  document.querySelector('#queueCount').textContent = '01';
  document.querySelector('.queue-footer span:last-child').textContent = '1 VIDEO';
});

video.volume = 0.8;
setPlayingState(false);
setInterval(() => { document.querySelector('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 1000);
