/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { media as nativeMedia, sourceAudio, requestClip } from '../library.js?v=87ea9d91c8d4';
/* The three beds are already-recorded, edited excerpts from the same Sound score.
   Only the current movement is requested. The outgoing movement keeps playing
   during a slow download. The reader can silence music and keep voices audible. */
const scoreBytes = sourceAudio;
function scorePart(n) {
  return n === 'film' || n === 'mute' || n === 'room' || n === 'back' || n === 11 || n === 12
    ? 'paper'
    : n >= 5
      ? 'dusk'
      : 'day';
}
function scoreLevel(where, busy, on, amount) {
  // Both family video tracks have quiet production sound. Preserve the original contrast.
  const scale = busy === 'reel' ? 0 : busy ? 0.07 : where === 'film' ? 0.43 :
    where === 'back' ? 0.32 : where === 'room' ? 0.5 :
    where === 11 ? 0.54 : where === 12 ? 0.66 : 1;
  return !on || where === 'mute' || amount === 0 ? 0 : amount * scale;
}
// One real media element per reader on iOS, including iPad desktop mode.
// Start it synchronously in the tap. It never routes through an AudioContext.
const appleMobile =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform + ' ' + navigator.userAgent));
function nativeAlbumScore(report) {
  const player = new Audio();
  player.id = 'album-music';
  player.preload = 'none';
  player.loop = true;
  player.setAttribute('playsinline', '');
  player.setAttribute('webkit-playsinline', '');
  player.setAttribute('aria-hidden', 'true');
  document.body.appendChild(player);
  let fixed = true;
  try {
    player.volume = 0.75;
    fixed = Math.abs(player.volume - 0.75) > 0.01;
    player.volume = 1;
  } catch {}
  let cueFile = '',
    makingCopy = false;
  let borrowedPlayer = false,
    rolling = false,
    accentClock = 0,
    lastProbe = 0,
    cueBlocked = false;
  let track = '',
    goal = 0,
    serial = 0,
    fade = 0,
    probe = 0,
    blocked = false,
    live = false;
  let lastAt = 0,
    lastTime = 0,
    waiting = false,
    watchStart = 0;
  function volumeTo() {
    cancelAnimationFrame(fade);
    if (fixed) return;
    const delta = goal - player.volume;
    try {
      player.volume = Math.abs(delta) < 0.008 ? goal : player.volume + delta * 0.18;
      if (Math.abs(delta) >= 0.008) fade = requestAnimationFrame(volumeTo);
    } catch {
      fixed = true;
    }
  }
  function stop() {
    ++serial;
    clearTimeout(probe);
    cancelAnimationFrame(fade);
    live = false;
    waiting = false;
    if (!player.paused) player.pause();
  }
  function fail(reason) {
    if (!goal || blocked || document.hidden) return;
    blocked = true;
    stop();
    report('retry', reason);
  }
  function monitor() {
    clearTimeout(probe);
    if (!goal || blocked || document.hidden) return;
    const t = player.currentTime,
      now = performance.now();
    if (
      !player.paused &&
      !player.muted &&
      player.readyState >= 2 &&
      t > 0 &&
      (t > lastTime + 0.015 || t < lastTime - 0.06)
    ) {
      lastTime = t;
      lastAt = now;
      live = true;
      waiting = false;
      document.documentElement.dataset.score = track;
      report('playing');
    } else if (now - lastAt > (live ? 1700 : 1400)) {
      live = false;
      if (!waiting) {
        waiting = true;
        watchStart = now;
        report('loading');
      }
      if (now - watchStart > (player.src.startsWith('data:') ? 4300 : 30000)) {
        fail(player.src.startsWith('data:') ? 'embedded' : 'timeout');
        return;
      }
    }
    probe = setTimeout(monitor, live ? 850 : 110);
  }
  function play() {
    if (!goal || blocked || document.hidden) return;
    const requestId = ++serial;
    live = false;
    waiting = true;
    lastTime = player.currentTime || 0;
    watchStart = lastAt = performance.now();
    report('loading');
    try {
      const request = player.play();
      if (request)
        request.catch((e) => {
          if (requestId === serial && goal) fail(e.name);
        });
      monitor();
    } catch (e) {
      if (requestId === serial) fail(e.name);
    }
  }
  // On devices without Web Audio the final scene borrows the already
  // authorised music element. Its file is an edit of the exact same Foley.
  function releaseCue() {
    if (!borrowedPlayer) return;
    stop();
    borrowedPlayer = false;
    rolling = false;
    cueBlocked = false;
    player.loop = true;
    player.preload = 'none';
    track = '';
    delete player.dataset.cue;
    player.removeAttribute('src');
    player.load();
  }
  function prepareCue() {
    if (borrowedPlayer || goal || document.hidden) return;
    stop();
    borrowedPlayer = true;
    track = '';
    blocked = false;
    rolling = false;
    cueBlocked = false;
    player.loop = false;
    player.preload = 'auto';
    player.dataset.cue = 'closing';
    if (!fixed)
      try {
        player.volume = 1;
      } catch {}
    player.src = cueFile || nativeMedia.closing;
    player.load();
  }
  function enableCueSeeking() {
    if (cueFile || makingCopy || nativeMedia.closing.startsWith('data:')) return;
    makingCopy = true;
    requestClip('closing')
      .then((url) => {
        cueFile = url;
        makingCopy = false;
        if (!borrowedPlayer || document.hidden) return;
        const playing = rolling;
        releaseCue();
        prepareCue();
        if (playing) cue(accentClock);
      })
      .catch(() => {
        makingCopy = false;
        lastProbe = performance.now() + 2000;
      });
  }
  function cue(seconds) {
    if (seconds == null || seconds >= 17.82) {
      releaseCue();
      return;
    }
    if (document.hidden || goal) return;
    accentClock = seconds;
    prepareCue();
    if (cueBlocked) return;
    if (seconds > 17.12 && !fixed) {
      try { player.volume = Math.min(1, Math.max(0, (17.82 - seconds) / .70)); } catch {}
    }
    if (rolling) {
      const now = performance.now();
      if (
        now - lastProbe > 430 &&
        player.readyState >= 2 &&
        !player.paused &&
        !player.seeking &&
        Math.abs(seconds - player.currentTime) > 0.36
      ) {
        lastProbe = now;
        if (!cueFile && player.seekable.length && player.seekable.end(0) === 0) enableCueSeeking();
        else
          try {
            player.currentTime = seconds;
          } catch {}
      }
      return;
    }
    rolling = true;
    const take = ++serial;
    const failCue = () => {
      if (take !== serial || !borrowedPlayer || document.hidden) return;
      rolling = false;
      cueBlocked = true;
      report('retry', 'NotAllowedError');
    };
    const locate = () => {
      if (take !== serial || !borrowedPlayer) return;
      if (!cueFile && player.seekable.length && player.seekable.end(0) === 0) enableCueSeeking();
      else
        try {
          player.currentTime = accentClock;
        } catch {}
    };
    if (seconds > 0.06) {
      if (player.readyState) locate();
      else player.addEventListener('loadedmetadata', locate, { once: true });
    }
    lastProbe = performance.now();
    try {
      const req = player.play();
      if (req) req.catch(failCue);
    } catch {
      failCue();
    }
  }
  function sync(where, busy, on, amount) {
    if (!on || where !== 'mute') releaseCue();
    const name = scorePart(where),
      before = goal;
    goal = 0.9 * scoreLevel(where, busy, on, amount);
    // Hardware-only volume controls cannot duck. Leave room for the recording.
    if (fixed && busy) goal = 0;
    if (!goal) {
      if (before || live || waiting) stop();
      blocked = false;
      report(!on ? 'off' : !amount ? 'effects' : 'held');
      return;
    }
    const change = track !== name;
    if (change) {
      stop();
      blocked = false;
      track = name;
      player.src = nativeMedia[name];
    }
    if (blocked) return;
    if (!fixed) {
      if (change || !before) player.volume = goal;
      else volumeTo();
    }
    if (change || !before || (!live && !waiting)) play();
  }
  function retry() {
    if (borrowedPlayer) {
      releaseCue();
      report('held');
      cue(accentClock);
      return;
    }
    const broken = !!player.error || blocked;
    blocked = false;
    stop();
    if (broken && track) {
      const url = nativeMedia[track];
      player.src = url.startsWith('data:')
        ? url
        : url + (url.includes('?') ? '&' : '?') + 'replay=' + serial;
    }
    if (goal) play();
  }
  function reset() {
    releaseCue();
    goal = 0;
    stop();
    blocked = false;
    track = '';
    player.removeAttribute('src');
    player.load();
    delete document.documentElement.dataset.score;
  }
  // A slow transfer that still delivers audio is not a failed play gesture.
  player.addEventListener('progress', () => {
    if (waiting && !live && !blocked && player.buffered.length) watchStart = performance.now();
  });
  player.addEventListener('playing', monitor);
  player.addEventListener('timeupdate', () => {
    if (!live && waiting) monitor();
  });
  player.addEventListener('error', () => {
    if (player.error && track) fail('media');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (goal && !blocked) play();
  });
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', () => {
    if (goal && !blocked && !live && !waiting) play();
  });
  return {
    sync,
    reset,
    retry,
    cue,
    prepareCue,
    inCue: () => borrowedPlayer,
    fixed: () => fixed,
    native: true,
  };
}
function albumScore(ctx, bus, volumeChanged, report, backup) {
  const master = ctx.createGain(),
    pending = new Map(),
    cache = new Map(),
    tracks = new Set();
  master.gain.value = 0;
  master.connect(bus);
  let playing = null,
    want = '',
    generation = 0,
    lastLevel = -1,
    retry = 0,
    active = true;
  const level = (p, v, s) => p.setTargetAtTime(v, ctx.currentTime, s);
  function get(name) {
    if (cache.has(name)) return Promise.resolve(cache.get(name));
    if (!pending.has(name)) {
      const req = Promise.resolve()
        .then(() => scoreBytes(name))
        .then((buf) => ctx.decodeAudioData(buf))
        .then((buffer) => {
          if (!buffer.duration) throw Error('Empty score');
          cache.set(name, buffer);
          if (cache.size > 2) cache.delete(cache.keys().next().value);
          return buffer;
        })
        .finally(() => pending.delete(name));
      pending.set(name, req);
    }
    return pending.get(name);
  }
  function fadeOut(item, speed = 0.42) {
    if (!item) return;
    level(item.v.gain, 0, speed);
    try {
      item.player.stop(ctx.currentTime + speed * 7);
    } catch {}
  }
  function begin(name, buffer) {
    const v = ctx.createGain(),
      player = ctx.createBufferSource();
    player.buffer = buffer;
    player.loop = true;
    v.gain.value = 0;
    player.connect(v);
    v.connect(master);
    const now = { name, player, v };
    tracks.add(now);
    player.onended = () => {
      player.disconnect();
      v.disconnect();
      tracks.delete(now);
    };
    player.start();
    fadeOut(playing);
    level(v.gain, 1, playing ? 0.54 : 0.22);
    playing = now;
    document.documentElement.dataset.score = name;
    checkClock();
  }
  let clockTimer = 0;
  function checkClock() {
    clearTimeout(clockTimer);
    if (!active || !playing || document.hidden) return;
    const base = ctx.currentTime;
    clockTimer = setTimeout(() => {
      if (!active || !playing || document.hidden) return;
      if (ctx.state === 'running' && ctx.currentTime > base + 0.01) report('playing');
      else
        clockTimer = setTimeout(() => {
          if (!active || !playing || document.hidden) return;
          if (ctx.state === 'running' && ctx.currentTime > base + 0.01) report('playing');
          else backup();
        }, 900);
    }, 115);
  }
  function load(name, sequence, attempt = 0) {
    get(name)
      .then((buffer) => {
        if (
          sequence !== generation ||
          name !== want ||
          !active ||
          (playing ? playing.name : undefined) === name
        )
          return;
        begin(name, buffer);
      })
      .catch(() => {
        if (sequence !== generation || !active) return;
        if (attempt === 0) {
          retry = setTimeout(() => load(name, sequence, 1), 1300);
          return;
        }
        want = '';
        document.documentElement.dataset.score =
          (playing ? playing.name : undefined) || 'unavailable';
        if (!playing) backup();
      });
  }
  function sync(where, busy, on, amount) {
    const muted = where === 'mute' || busy === 'reel',
      name = scorePart(where);
    const target = scoreLevel(where, busy, on, amount);
    if (lastLevel !== target) {
      level(
        master.gain,
        target,
        muted ? 0.022 : busy || !on || !amount ? 0.06 : lastLevel < 0 ? 0.2 : 0.36,
      );
      lastLevel = target;
    }
    active = on && amount > 0;
    if (!active) {
      generation++;
      want = '';
      clearTimeout(retry);
      clearTimeout(clockTimer);
      report(on ? 'effects' : 'off');
      return;
    }
    if (want === name) return;
    want = name;
    clearTimeout(retry);
    const sequence = ++generation;
    if ((playing ? playing.name : undefined) !== name) {
      if (!playing) report('loading');
      load(name, sequence);
    } else checkClock();
  }
  function reset() {
    ++generation;
    want = '';
    active = false;
    clearTimeout(retry);
    clearTimeout(clockTimer);
    lastLevel = -1;
    for (const item of tracks) fadeOut(item, 0.05);
    playing = null;
    delete document.documentElement.dataset.score;
  }
  window.addEventListener('online', () => {
    if (active && !want) volumeChanged();
  });
  return { sync, reset };
}

export { appleMobile, nativeAlbumScore, albumScore, scoreBytes };
