/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { levels } from './audio/levels.js?v=1da9ab06bb90';
import { $$, root, announce, state, save, gentle } from './session.js?v=e23dab39df8d';
import { media, requestClip } from './library.js?v=87ea9d91c8d4';
export function connectPlayers({ sounds, paintMarks, showPreferences }) {
  /* The tapes are one continuous edit per side. Word cues follow media.currentTime,
   also during scrubs, pauses and device audio interruptions. */
  const transports = [];
  const showClock = (s) =>
    [Math.floor(s / 60), Math.floor(s % 60)].map((v) => ('0' + v).slice(-2)).join(':');
  function pauseMedia(except = null) {
    for (const x of transports) if (x.el !== except) x.interrupt();
  }
  function resetMedia() {
    for (const x of transports) x.stop(true, true);
    sounds.busy(false);
  }
  function syncAudioBed() {
    const playing = transports.find((t) => !t.el.paused && !t.el.muted);
    sounds.busy(playing ? (playing.el.tagName === 'VIDEO' ? 'reel' : 'speech') : false);
  }
  function makeTransport(box) {
    const el = box.querySelector('[data-media]'),
      id = el.dataset.media,
      isTape = el.tagName === 'AUDIO';
    const reprise = id === 'echo';
    const panel = box.closest('.oral'),
      words = panel ? Array.from(panel.querySelectorAll('.phrase')) : [];
    const caption = box.querySelector('.tape-caption'),
      rail = box.querySelector('input'),
      time = box.querySelector('.counter'),
      key = box.querySelector('.switch');
    const face = id.toUpperCase(),
      info = reprise
        ? ' A 面末句'
        : isTape
          ? face + ' 面'
          : box.querySelector('figcaption span').textContent;
    let watchdog = 0,
      raf = 0,
      chosen = -1,
      loaded = false,
      autoStart = 0;
    let waitingAt = null,
      spoolId = 0,
      continueAfter = false,
      priming = false;
    // The index is also a transport. Each line works with touch, a pointer or a keyboard.
    // Its control has an accessible name but never alters the transcript text.
    const cueKeys = [];
    const lamp = isTape && !reprise ? box.querySelector('.grille i') : null;
    let bar = -1;
    function showLevel(t) {
      if (!lamp) return;
      const n = gentle() || el.paused || el.muted || document.hidden || el.readyState < 2
        ? 0 : parseInt(levels[id][Math.floor(t / .08)] || '0',16);
      if (bar === n) return;
      bar = n;
      lamp.style.setProperty('--vu', (n * 100 / 12).toFixed(1) + '%');
    }
    function keyText(i) {
      const row = words[i], btn = cueKeys[i];
      if (!row || !btn) return;
      const now = i === chosen && !el.paused;
      const label = (now ? '暂停' : '从这里听') + '，' + row.querySelector('span').textContent + '，' + showClock(+row.dataset.from);
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.classList.toggle('cue-live',now);
    }
    if (lamp) {
      lamp.setAttribute('aria-hidden','true');
      for (const [i,row] of words.entries()) {
        const btn = document.createElement('button');
        btn.type='button';btn.className='cue-listen';
        row.appendChild(btn);cueKeys.push(btn);
        keyText(i);
        btn.addEventListener('click', () => {
          if (box.closest('[hidden]')) return;
          if (chosen===i && !el.paused) { el.pause(); return; }
          const seek = Math.max(0,+row.dataset.from - .045);
          clearTimeout(autoStart);
          if (waitingAt !== null) { spool(seek);play();return; }
          if (el.paused) play();
          if (el.readyState >= 1) spool(seek);
          else position(seek);
        });
      }
    }
    function reportStall() {
      if (box.classList.contains('media-error')) return;
      abandon();
      el.pause();
      box.classList.add('media-error');
      reflect();
      announce(
        isTape
          ? '录音带没能转起来。可再试一次，或读下面的逐字稿。'
          : '放映中断。可再试一次，或接着读下文。',
      );
    }

    // An initial connection or a new byte range can take longer than eight
    // seconds. Reset the inactivity deadline only when the buffer has advanced.
    let waitingSince = 0,
      previousRanges = '';
    function clearWatch() {
      clearTimeout(watchdog);
      watchdog = 0;
      waitingSince = 0;
      previousRanges = '';
      if (waitingAt === null) box.removeAttribute('aria-busy');
    }
    function watchLoad() {
      const now = performance.now();
      if (!waitingSince) waitingSince = now;
      clearTimeout(watchdog);
      if (waitingAt !== null || el.readyState < 2) box.setAttribute('aria-busy', 'true');
      watchdog = setTimeout(
        () => {
          if (waitingAt !== null || (!el.paused && el.readyState < 2)) reportStall();
          else clearWatch();
        },
        Math.max(1, Math.min(media[id].startsWith('data:')?5200:35000, 90000 - (now - waitingSince))),
      );
    }
    el.addEventListener('progress', () => {
      if (!watchdog || (el.readyState >= 2 && waitingAt === null)) return;
      const marks = [];
      for (let i = 0; i < el.buffered.length; i++)
        marks.push(el.buffered.start(i), el.buffered.end(i));
      const ranges = marks.join(',');
      if (ranges && ranges !== previousRanges) {
        previousRanges = ranges;
        watchLoad();
      }
    });
    function abandon() {
      clearWatch();
      clearTimeout(autoStart);
      continueAfter = false;
      waitingAt = null;
      priming = false;
      ++spoolId;
      box.removeAttribute('aria-busy');
    }
    function position(t) {
      const seekId = spoolId;
      const apply = () => {
        if (spoolId !== seekId) return;
        el.currentTime = Math.min(t, Number.isFinite(el.duration) ? el.duration : t);
        update();
      };
      if (el.readyState >= 1) apply();
      else {
        el.addEventListener('loadedmetadata', apply, { once: true });
        el.preload = 'auto';
      }
    }
    function spool(t, recovery = false) {
      clearTimeout(autoStart);
      if (waitingAt !== null) {
        waitingAt = t;
        update();
        return;
      }
      ++spoolId;
      // Dragging before first playback must first give WebKit the opportunity
      // to read the native seek ranges. A paused machine remains paused.
      if (!recovery && (!loaded || (el.readyState === 0 && !el.error))) {
        priming = true;
        waitingAt = t;
        continueAfter = !el.paused;
        box.setAttribute('aria-busy', 'true');
        el.preload = 'auto';
        ensure();
        el.load();
        watchLoad();
        update();
        return;
      }
      const ranges = el.seekable;
      if (
        !recovery &&
        loaded &&
        (t === 0 ||
          el.src.startsWith('blob:') ||
          (ranges.length && ranges.end(ranges.length - 1) >= t - 0.01))
      ) {
        position(t);
        return;
      }
      const seekId = spoolId;
      continueAfter = recovery || !el.paused;
      waitingAt = t;
      box.setAttribute('aria-busy', 'true');
      el.pause();
      update();
      requestClip(id)
        .then((url) => {
          if (seekId !== spoolId) return;
          const target = waitingAt,
            resume = continueAfter && !document.hidden;
          continueAfter = false;
          waitingAt = null;
          box.removeAttribute('aria-busy');
          box.classList.remove('media-error');
          if (el.error || !loaded || el.getAttribute('src') !== url) {
            loaded = true;
            el.preload = 'auto';
            el.muted = !sounds.enabled();
            el.src = url;
            el.load();
          }
          position(target);
          if (resume) play();
        })
        .catch(() => {
          if (seekId !== spoolId) return;
          const resume = continueAfter && !document.hidden;
          abandon();
          update();
          if (recovery) box.classList.add('media-error');
          else {
            announce('这一段暂时不能快进，仍可顺着播放。');
            if (resume) play();
          }
        });
    }
    function ensure() {
      if (loaded) return;
      el.src = media[id];
      el.muted = !sounds.enabled();
      loaded = true;
    }
    function update() {
      const max = Number.isFinite(el.duration) ? el.duration : +rail.max,
        t = waitingAt === null ? el.currentTime || 0 : waitingAt;
      if (max > 0 && +rail.max !== max) rail.max = String(max);
      const r = Math.min(1, t / max);
      const c = showClock(el.ended ? Math.round(max) : t);
      if (time.textContent !== c) time.textContent = c;
      rail.value = t;
      rail.setAttribute('aria-valuetext', c + ' / ' + showClock(Math.round(max)));
      rail.style.setProperty('--played', r * 100 + '%');
      if (!isTape) {
        // The last few frames of the original tape are unexposed. Hold the
        // developed last image before WebKit drops the video compositing layer.
        box.classList.toggle('on-last', (el.ended && t > 0.1) || (t > 0 && max - t <= 0.23));
        return;
      }
      if (reprise) return;
      showLevel(t);
      box.style.setProperty('--spin', t * 125 + 'deg');
      box.style.setProperty('--spool', r);
      let match = -1;
      for (let i = 0; i < words.length; i++)
        if (+words[i].dataset.from <= t && t < +words[i].dataset.to + 0.15) match = i;
      box.classList.toggle(
        'caption-gap',
        match < 0 && t > +words[words.length - 1].dataset.to && !el.ended,
      );
      if (match === chosen) return;
      if (chosen >= 0) words[chosen].classList.remove('speaking');
      const previous = chosen;
      chosen = match;
      keyText(previous);
      keyText(chosen);
      const row = words[match];
      if (row) row.classList.add('speaking');
      caption.querySelector('b').textContent = row ? row.querySelector('span').textContent : '';
      caption.querySelector('span').textContent = row ? row.querySelector('q').textContent : '';
      if (id === 'b' && match === words.length - 1 && state.finale && !state.aware) {
        state.aware = true;
        paintMarks();
        save();
      }
    }
    function progress() {
      raf = 0;
      update();
      if (!el.paused && !document.hidden) raf = requestAnimationFrame(progress);
    }
    function reflect() {
      const live = !el.paused;
      box.classList.toggle('running', live);
      box.classList.toggle('used', live || el.currentTime > 0.03);
      if (isTape && !reprise && live) box.classList.add('caption-on');
      const label = box.classList.contains('media-error')
        ? '重试'
        : live
          ? '暂停'
          : el.ended
            ? '重放'
            : reprise
              ? root.dataset.edition === 'caption'
                ? '回放'
                : '重听'
              : isTape
                ? '播放'
                : '放像';
      key.querySelector('span').textContent = label;
      for (const k of box.querySelectorAll('[data-media-key=play]'))
        k.setAttribute('aria-label', label + info);
      cancelAnimationFrame(raf);
      raf = 0;
      update();
      keyText(chosen);
      syncAudioBed();
      if (live) raf = requestAnimationFrame(progress);
    }
    function play() {
      if (box.closest('[hidden]')) return;
      pauseMedia(el);
      if (isTape && !sounds.enabled()) {
        sounds.enter();
        showPreferences();
      }
      if (waitingAt !== null) {
        continueAfter = true;
        return;
      }
      if (box.classList.contains('media-error')) {
        if (el.error || el.networkState === 3) loaded = false;
        box.classList.remove('media-error');
        delete box.dataset.bufferRetry;
      }
      ensure();
      watchLoad();
      el.muted = !sounds.enabled();
      if (el.ended) el.currentTime = 0;
      const ans = el.play();
      if (ans)
        ans.catch((err) => {
          if (err.name !== 'AbortError' && waitingAt === null) reportStall();
        });
    }
    function stop(reset = false, forget = false) {
      abandon();
      el.pause();
      if (loaded) {
        try {
          el.currentTime = 0;
        } catch {}
      }
      if (forget && box.closest('[data-finale]') && loaded) {
        loaded = false;
        el.removeAttribute('src');
        el.load();
        box.classList.remove('media-error');
      }
      if (forget) box.classList.remove('caption-on', 'caption-gap');
      reflect();
      if (!reset) sounds.play('stop');
    }
    box.addEventListener('click', (ev) => {
      const control = ev.target.closest('[data-media-key]');
      if (!control) return;
      clearTimeout(autoStart);
      const what = control.dataset.mediaKey;
      if (what === 'play') {
        if (el.paused) play();
        else {
          el.pause();
          sounds.play('stop');
        }
      }
      if (what === 'stop') stop();
      if (what === 'rewind') {
        const live = !el.paused;
        stop(true);
        sounds.play('wind');
        if (live)
          autoStart = setTimeout(() => {
            if (!document.hidden && box.getBoundingClientRect().bottom > 0) play();
          }, 600);
      }
    });
    rail.addEventListener('input', () => {
      spool(+rail.value);
    });
    el.addEventListener('waiting', watchLoad);
    el.addEventListener('playing', clearWatch);
    el.addEventListener('canplay', () => {
      clearWatch();
      if (!priming || waitingAt === null) return;
      const target = waitingAt,
        resume = continueAfter && !document.hidden;
      priming = false;
      waitingAt = null;
      continueAfter = false;
      box.removeAttribute('aria-busy');
      spool(target);
      if (resume) play();
    });
    el.addEventListener('play', () => {
      pauseMedia(el);
      reflect();
    });
    el.addEventListener('pause', () => {
      if (waitingAt === null) clearWatch();
      reflect();
    });
    el.addEventListener('ended', reflect);
    el.addEventListener('timeupdate', update);
    el.addEventListener('seeked', reflect);
    el.addEventListener('loadedmetadata', update);
    el.addEventListener('volumechange', () => {syncAudioBed();showLevel(el.currentTime||0);});
    el.addEventListener('error', () => {
      if (!loaded || !el.error) return;
      if (
        media[id] &&
        !el.src.startsWith('blob:') &&
        !el.src.startsWith('data:') &&
        !box.dataset.bufferRetry
      ) {
        const target = waitingAt === null ? el.currentTime || 0 : waitingAt;
        const shouldPlay = waitingAt === null || continueAfter;
        box.dataset.bufferRetry = 'yes';
        abandon();
        spool(target, true);
        continueAfter = shouldPlay;
        return;
      }
      reportStall();
    });
    if (!isTape) {
      el.addEventListener('click', () => {
        if (!el.paused) el.pause();
      });
      el.addEventListener('webkitendfullscreen', () => el.pause());
    }
    const player = {
      el,
      box,
      stop,
      cancel() {
        abandon();
        el.pause();
      },
      interrupt() {
        clearTimeout(autoStart);
        continueAfter = false;
        el.pause();
      },
    };
    transports.push(player);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (events) => {
          if (!events[0].isIntersecting) player.cancel();
        },
        { rootMargin: isTape ? '12% 0px 10%' : '0px' },
      );
      observer.observe(panel || box);
    }
  }
  for (const box of $$('[data-clip]')) makeTransport(box);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const x of transports) x.cancel();
  });
  window.addEventListener('pagehide', () => {
    for (const x of transports) x.cancel();
  });

  return { resetMedia, pauseMedia };
}
