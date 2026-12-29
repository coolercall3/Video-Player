const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

// Small DOM/media doubles for deterministic exercise of the actual player code.
// Browser codec and rendering behavior is deliberately outside these unit tests.
class Element {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.handlers = new Map();
    this.attrs = {};
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.disabled = false;
    this.value = '';
    this.textContent = '';
    this.className = '';
    this.classes = new Set();
    this.classList = {
      toggle: (name, condition) => {
        const enabled = condition === undefined ? !this.classes.has(name) : condition;
        if (enabled) this.classes.add(name); else this.classes.delete(name);
        return enabled;
      },
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      contains: name => this.classes.has(name) || this.className.split(' ').includes(name),
    };
  }
  addEventListener(type, handler) {
    const list = this.handlers.get(type) || [];
    list.push(handler);
    this.handlers.set(type, list);
  }
  fire(type, extra = {}) {
    const e = { target: this, currentTarget: this, preventDefault() {}, ...extra };
    return Promise.all((this.handlers.get(type) || []).map(f => f(e)));
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  removeAttribute(name) { delete this.attrs[name]; }
  append(...items) {
    for (const item of items) {
      if (item instanceof Element) item.parent = this;
      this.children.push(item);
    }
  }
  replaceChildren(...items) { this.children = []; this.textContent = ''; this.append(...items); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); }
  querySelectorAll(selector) {
    return this.children.filter(c => c instanceof Element && c.classList.contains(selector.slice(1)));
  }
  querySelector(selector) {
    return this.children.find(c => c instanceof Element && selector.slice(1).split('.').every(x => c.classList.contains(x))) || null;
  }
  closest(selector) {
    return this.classList.contains(selector.slice(1)) ? this : this.parent?.closest(selector);
  }
}

function setup() {
  const map = new Map();
  const ids = [
    '#video','.player-wrap','#playButton','#centerPlay','#progress','.progress-fill',
    '#currentTime','#duration','#volume','#muteButton','#fileInput','#dropZone',
    '#videoTitle','#videoMeta','#mediaType','#queueList','#queueCount',
    '.queue-footer span:last-child','#backButton','#forwardButton','#fullscreenButton',
    '#saveButton','#playerStatus','#speed','#uploadButton','#clearQueue','#clock',
  ];
  ids.forEach(id => map.set(id, new Element()));
  const el = selector => map.get(selector);
  const queue = el('#queueList');
  const video = el('#video');
  const revoked = [];
  let num = 0;
  for (const [index, title] of ['One','Two','Three'].entries()) {
    const item = new Element('button');
    item.className = 'queue-item';
    if (index === 0) item.classes.add('active');
    item.dataset = { src: `sample-${index}.mp4`, title, meta: 'Sample • Ready' };
    const number = new Element('span');
    number.className = 'queue-number';
    item.append(number);
    queue.append(item);
  }
  Object.assign(video, {
    paused: true, currentTime: 0, duration: NaN, volume: .8, muted: false, playbackRate: 1,
    play: async function () { this.paused = false; await this.fire('play'); },
    pause: function () { this.paused = true; void this.fire('pause'); },
    load: function () { this.currentTime = 0; this.duration = NaN; void this.fire('emptied'); },
  });
  const document = new Element('document');
  document.querySelector = el;
  document.createElement = tag => new Element(tag);
  document.createTextNode = value => String(value);
  const window = new Element('window');
  const context = {
    document, window, setInterval() {}, Date,
    URL: {
      createObjectURL: () => `blob:test-${++num}`,
      revokeObjectURL: url => revoked.push(url),
    },
  };
  vm.runInNewContext(app, context);
  return { el, queue, video, revoked, window };
}

test('seeking cannot write NaN before metadata; time display handles long videos', async () => {
  const { el, video } = setup();
  assert.equal(el('#progress').disabled, true);
  el('#progress').value = '75';
  await el('#progress').fire('input');
  assert.equal(video.currentTime, 0);
  video.duration = 3723;
  video.currentTime = 3661;
  await video.fire('loadedmetadata');
  assert.equal(el('#duration').textContent, '1:02:03');
  assert.equal(el('#currentTime').textContent, '1:01:01');
  assert.equal(el('#progress').disabled, false);
  await el('#forwardButton').fire('click');
  assert.equal(video.currentTime, 3671);
  video.currentTime = 2;
  await el('#backButton').fire('click');
  assert.equal(video.currentTime, 0);
});

test('valid local files become queue items; switching resets timeline and save state', async () => {
  const { el, queue, video } = setup();
  const input = el('#fileInput');
  input.files = [{ name: 'my<movie>.webm', type: 'video/webm' }];
  await input.fire('change');
  assert.equal(el('#queueCount').textContent, '04');
  assert.equal(el('#videoTitle').textContent, 'my<movie>');
  assert.equal(video.src, 'blob:test-1');
  assert.equal(input.value, '');
  assert.equal(el('#duration').textContent, '00:00');
  await el('#saveButton').fire('click');
  assert.equal(el('#saveButton').attrs['aria-pressed'], 'true');
  const first = queue.children[0];
  await queue.fire('click', {target: first});
  assert.equal(video.src, 'sample-0.mp4');
  assert.equal(el('#saveButton').attrs['aria-pressed'], 'false');
  await queue.fire('click', {target: queue.children[3]});
  assert.equal(el('#saveButton').attrs['aria-pressed'], 'true');
});

test('clear queue keeps active item and releases other local object URLs', async () => {
  const { el, queue, video, revoked, window } = setup();
  const input = el('#fileInput');
  input.files = [{name: 'one.mp4', type: 'video/mp4'}];
  await input.fire('change');
  input.files = [{name: 'two.webm', type: ''}];
  await input.fire('change');
  await el('#clearQueue').fire('click');
  assert.equal(queue.children.length, 1);
  assert.equal(queue.children[0].dataset.src, 'blob:test-2');
  assert.equal(video.src, 'blob:test-2');
  assert.equal(el('#queueCount').textContent, '01');
  assert.deepEqual(revoked, ['blob:test-1']);
  await window.fire('pagehide', {persisted: true});
  assert.deepEqual(revoked, ['blob:test-1']);
  await window.fire('pagehide', {persisted: false});
  assert.deepEqual(revoked, ['blob:test-1', 'blob:test-2']);
});

test('invalid files are rejected with visible feedback', async () => {
  const { el, queue } = setup();
  el('#fileInput').files = [{name: 'report.txt', type: 'text/plain'}];
  await el('#fileInput').fire('change');
  assert.equal(queue.children.length, 3);
  assert.match(el('#playerStatus').textContent, /video file/i);
});

test('playback and mute states stay in sync and report failures', async () => {
  const { el, video } = setup();
  await el('#playButton').fire('click');
  assert.equal(el('#playButton').attrs['aria-label'], 'Pause');
  await el('#playButton').fire('click');
  assert.equal(el('#playButton').attrs['aria-label'], 'Play');
  el('#volume').value = '0';
  await el('#volume').fire('input');
  assert.equal(video.muted, true);
  assert.equal(el('#muteButton').attrs['aria-label'], 'Unmute');
  await el('#muteButton').fire('click');
  assert.equal(video.muted, false);
  assert.equal(video.volume, .8);
  video.play = async () => { const err = new Error('blocked'); err.name = 'NotAllowedError'; throw err; };
  await el('#playButton').fire('click');
  await new Promise(resolve => setImmediate(resolve));
  assert.match(el('#playerStatus').textContent, /blocked/i);
  await video.fire('error');
  assert.match(el('#playerStatus').textContent, /unavailable|unsupported/i);
});
