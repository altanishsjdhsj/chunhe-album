/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { root, announce } from '../session.js?v=e23dab39df8d';
import { media } from '../library.js?v=87ea9d91c8d4';
import { appleMobile, nativeAlbumScore, albumScore } from './score.js?v=c74615580c75';
/* Playback of the recorded mechanism, dialogue, audiovisual reels and score. */
export function createMixer({ showPreferences }) {
  const samples = {},
    active = new Map();
  let ctx,
    bus,
    on = false,
    where = 0,
    bed = null,
    busy = false;
  let music = null,
    levelMusic = 0.62,
    decided = false,
    phase = 'off',
    oldSession,
    watch = 0;
  // Stream from the first playable bytes on touch devices and slow connections.
  // Keep the crossfading Web Audio player when desktop loading is fast.
  function preferStream() {
    if (appleMobile || matchMedia('(pointer: coarse)').matches) return true;
    const network = navigator.connection;
    if (network && (network.saveData || ['slow-2g', '2g', '3g'].includes(network.effectiveType)))
      return true;
    const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    return ((nav && nav.responseEnd) || 0) > 1000 || ((nav && nav.domInteractive) || 0) > 1800;
  }
  function mediaSession(want) {
    if (!appleMobile) return;
    try {
      const session = navigator.audioSession;
      if (!session) return;
      if (want) {
        if (oldSession === undefined) oldSession = session.type || 'auto';
        if (session.type !== 'playback') session.type = 'playback';
      } else if (oldSession !== undefined) {
        if (session.type === 'playback') session.type = oldSession;
        oldSession = undefined;
      }
    } catch {}
  }
  function report(next, reason) {
    if (!on) next = 'off';
    if (phase === next) return;
    phase = next;
    root.dataset.soundState = next;
    if (next === 'playing' || next === 'effects' || next === 'held') queueMicrotask(warmEffects);
    clearTimeout(watch);
    if (next === 'loading' && !(music && music.native)) watch = setTimeout(nativeBackup, 22000);
    if (next === 'retry')
      announce(
        reason === 'embedded' ? '离线音频未能播放。可从「双端试读」打开网页版。' :
          reason === 'NotAllowedError' ? '请轻点「重试」开始播放。' : '配乐没有播放，请轻点「重试」。',
      );
    Promise.resolve().then(showPreferences);
  }
  function nativeBackup() {
    clearTimeout(watch);
    if (!on || !levelMusic || (music && music.native) || document.hidden) return;
    if (music) music.reset();
    try {
      music = nativeAlbumScore(report);
      volume();
    } catch {
      music = null;
      report('retry');
    }
  }
  const gain = (param, value, speed = 0.035) => param.setTargetAtTime(value, ctx.currentTime, speed);
  function volume() {
    if (music) music.sync(where, busy, on, levelMusic);
    if (!bed) return;
    const level =
      busy || where === 'mute' ? 0 : where === 'film' ? 0.133 : where >= 6 && where <= 11 ? 0.064 : 0;
    gain(bed.gain, level, where === 'mute' || busy ? 0.024 : 0.39);
  }
  function setup() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    bus = ctx.createGain();
    bus.gain.value = 0.6;
    bus.connect(ctx.destination);
    if (!music) music = albumScore(ctx, bus, volume, report, nativeBackup);
    if (on && phase !== 'loading' && phase !== 'off') queueMicrotask(warmEffects);
  }

  // Reserve the first request for music. Fetch at most two background cues at
  // a time and isolate failures so a missing click cannot suppress the tape hiss.
  const pendingEffects = new Map();
  const effectOrder = [
    'key',
    'release',
    'wood',
    'shutter',
    'leaf',
    'rap',
    'snap',
    'latch',
    'wind',
    'hiss',
    'ash',
  ];
  let warming = false;
  async function loadEffect(name) {
    if (!ctx || samples[name]) return;
    if (pendingEffects.has(name)) return pendingEffects.get(name);
    const promise = (async () => {
      try {
        const response = await fetch(media[name], {
          priority: 'low',
          mode: 'same-origin',
          credentials: 'omit',
          redirect: 'error',
        });
        if (!response.ok) return;
        const sample = await ctx.decodeAudioData(await response.arrayBuffer());
        samples[name] = sample;
        if (name === 'hiss' && !bed) {
          const s = ctx.createBufferSource();
          s.buffer = sample;
          s.loop = true;
          bed = ctx.createGain();
          bed.gain.value = 0;
          s.connect(bed);
          bed.connect(bus);
          s.start();
          volume();
        }
      } catch {
        // Retry on a later interaction rather than delaying playback.
      } finally {
        pendingEffects.delete(name);
      }
    })();
    pendingEffects.set(name, promise);
    return promise;
  }
  async function warmEffects() {
    if (!on || !ctx || warming || document.hidden) return;
    warming = true;
    const queue = effectOrder.filter((name) => !samples[name]);
    async function worker() {
      while (on && !document.hidden && phase !== 'loading' && queue.length)
        await loadEffect(queue.shift());
    }
    try {
      await Promise.all([worker(), worker()]);
    } finally {
      warming = false;
    }
  }
  function shot(name, level = 1, speed = 1, delay = 0, length = 0, throughPaper = false) {
    if (on && ctx && !samples[name] && !document.hidden && phase !== 'loading') {
      loadEffect(name);
      return;
    }
    if (!ctx || !on || !samples[name] || document.hidden) return;
    const s = ctx.createBufferSource(),
      v = ctx.createGain();
    s.buffer = samples[name];
    s.playbackRate.value = speed;
    v.gain.value = level;
    // A knock from this side of the print loses the sharp transients of the room.
    const filter = throughPaper && ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.value = 1120;
      filter.Q.value = .56;
      s.connect(filter);
      filter.connect(v);
    } else s.connect(v);
    v.connect(bus);
    active.set(s,v.gain);
    s.onended = () => {
      active.delete(s);
      s.disconnect();
      if (filter) filter.disconnect();
      v.disconnect();
    };
    const t = ctx.currentTime + delay;
    if (length) {
      gainAtEnd(v.gain, t + length);
      s.start(t, 0, length * speed);
    } else s.start(t);
  }
  // Bind the long burn cue to the scene clock. It resumes from the
  // same frame after a scroll, a visibility change or unmuting the album.
  let crackle = null;
  function fire(seconds) {
    if (
      seconds == null ||
      !on ||
      !ctx ||
      !samples.ash ||
      busy ||
      document.hidden ||
      seconds < 0 ||
      seconds >= 8.17
    ) {
      if (crackle) {
        releaseShot(crackle);
        crackle = null;
      }
      return;
    }
    if (crackle) return;
    const s = ctx.createBufferSource(),
      v = ctx.createGain();
    crackle = s;
    s.buffer = samples.ash;
    v.gain.value = 0;
    s.connect(v);
    v.connect(bus);
    active.set(s,v.gain);
    const last = ctx.currentTime + 8.17 - seconds;
    const enter = Math.min(last - .0001, ctx.currentTime + .035);
    const initial = .84 * Math.min(1, Math.max(0, (8.17 - seconds) / .70));
    v.gain.linearRampToValueAtTime(initial,enter);
    v.gain.setValueAtTime(initial,Math.max(enter,last-.70));
    v.gain.linearRampToValueAtTime(0,last);
    s.onended = () => {
      if (crackle === s) crackle = null;
      active.delete(s);
      s.disconnect();
      v.disconnect();
    };
    s.start(ctx.currentTime, seconds, 8.17 - seconds);
  }
  function coda(seconds) {
    if (seconds == null || seconds >= 17.82 || !on || document.hidden || busy || where !== 'mute') {
      if (music && music.cue) music.cue(null);
      fire(null);
      return;
    }
    if (
      music &&
      music.native &&
      (music.inCue() || !ctx || ctx.state !== 'running' || (seconds >= 9.65 && !samples.ash))
    ) {
      fire(null);
      music.cue(seconds);
      return;
    }
    if (seconds >= 9.65) fire(seconds - 9.65);
  }
  function gainAtEnd(a, t) {
    a.setValueAtTime(a.value, t - 0.06);
    a.linearRampToValueAtTime(0, t);
  }
  const previous = new Map();
  const spacing = { paper: 270, fan: 1700, knock: 1050, rap: 875, inside: 260, press: 840, tap: 110 };
  function play(name) {
    if (!on || !ctx || document.hidden || (busy && !['wind', 'stop', 'tap'].includes(name))) return;
    if (music && music.inCue && music.inCue() && ['rap', 'latch', 'leaf'].includes(name)) return;
    if (spacing[name]) {
      const at = performance.now();
      if (previous.has(name) && at - previous.get(name) < spacing[name]) return;
      previous.set(name,at);
    }
    switch (name) {
      case 'paper':
        shot('release', 0.33, 0.82);
        break;
      case 'leaf':
        shot('leaf', 0.52, 0.96);
        break;
      case 'rap':
        shot('rap', 0.65, 0.92, 0, 0, true);
        shot('rap', 0.71, 0.81, 0.43, 0, true);
        break;
      case 'inside':
        shot('rap', 0.57, 0.68, 0, 0, true);
        break;
      case 'press':
        shot('wood', 0.82, 0.68, 0, 0, true);
        shot('wood', 0.72, 0.65, 0.41, 0, true);
        break;
      case 'latch':
        shot('latch', 0.55, 0.85);
        break;
      case 'tick':
        shot('wood', 0.33, 1.53);
        break;
      case 'knock':
        shot('wood', 0.7, 0.74);
        shot('wood', 0.61, 0.72, 0.41);
        break;
      case 'cut':
        shot('shutter', 0.46);
        break;
      case 'fan':
        shot('release', 0.22, 0.74);
        break;
      case 'hit':
        shot('snap', 0.83, 0.71);
        shot('shutter', 0.56, 1.09);
        break;
      case 'wind':
        shot('wind', 0.66, 1.25, 0, 0.65);
        break;
      case 'stop':
        shot('release', 0.56);
        break;
      case 'tap':
        shot('key', 0.55);
        break;
    }
  }
  function releaseShot(node) {
    // A one-shot can outlive a paused reel. Fade it over a few samples before
    // stopping the source, including a second knock that is still scheduled.
    const param = active.get(node);
    active.delete(node);
    if (!param || !ctx) return;
    const t=ctx.currentTime;
    try {
      if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(t);
      else {
        const v=param.value;
        param.cancelScheduledValues(t);
        param.setValueAtTime(v,t);
      }
      param.linearRampToValueAtTime(0,t+.018);
      node.stop(t+.021);
    } catch {
      try { node.stop(); } catch {}
    }
  }
  function stop() {
    coda(null);
    previous.clear();
    for (const source of active.keys()) releaseShot(source);
  }
  function enable(value) {
    decided = true;
    on = value;
    mediaSession(value);
    if (value && !music) {
      // play() runs on this exact tap, before the asynchronous sample decoding.
      if (preferStream() && typeof Audio === 'function') {
        try {
          music = nativeAlbumScore(report);
          volume();
        } catch {
          music = null;
        }
      }
      if (!ctx)
        try {
          setup();
        } catch {
          ctx = null;
          bus = null;
        }
      if (!music && typeof Audio === 'function') nativeBackup();
    }
    if (ctx && value) {
      resume();
      gain(bus.gain, 0.6);
    }
    volume();
    if (!value) {
      report('off');
      if (ctx) {
        stop();
        gain(bus.gain, 0);
        setTimeout(() => {
          if (!on) ctx.suspend().catch(() => {});
        }, 160);
      }
    } else if (!music) report('retry');
    for (const el of document.querySelectorAll('[data-media],#print-film')) el.muted = !value;
    return on;
  }
  function again() {
    if (!on || !music) return enable(true);
    mediaSession(true);
    if (music.retry) music.retry();
    resume();
    volume();
    return true;
  }
  function space(n) {
    if (n === where) return;
    where = n;
    volume();
    if (n === 'mute' && on && !ctx && music && music.prepareCue) music.prepareCue();
  }
  function musicLevel(value) {
    if (!Number.isFinite(value)) return;
    levelMusic = Math.max(0, Math.min(1, value));
    if (!on && levelMusic > 0) enable(true);
    else volume();
  }
  function enter() {
    if (!decided) enable(true);
    else if (phase === 'retry') again();
  }
  function resume() {
    if (!on || document.hidden) return;
    mediaSession(true);
    if (ctx && ctx.state !== 'running') {
      try {
        const r = ctx.resume();
        if (r) r.catch(nativeBackup);
      } catch {
        nativeBackup();
      }
    }
  }
  document.addEventListener('pointerup', resume, { passive: true });
  window.addEventListener('pagehide', () => {
    mediaSession(false);
    if (ctx) {
      stop();
      ctx.suspend().catch(() => {});
    }
  });
  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) {
      stop();
      if (ctx) ctx.suspend().catch(() => {});
      mediaSession(false);
    } else resume();
  });
  return {
    play,
    space,
    stop,
    coda,
    enter,
    musicLevel,
    musicAmount: () => levelMusic,
    status: () => phase,
    deviceVolume: () => (music ? !!(music.fixed && music.fixed()) : appleMobile),
    restartMusic() {
      if (music) music.reset();
      where = 0;
      volume();
    },
    enabled: () => on,
    toggle: () => (phase === 'retry' ? again() : enable(!on)),
    enable,
    busy(v) {
      if (v === busy) return;
      if (v) stop();
      busy = v;
      volume();
    },
  };
}
