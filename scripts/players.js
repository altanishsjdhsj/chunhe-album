import { $$, announce, state, save } from './session.js';
import { media, requestClip } from './library.js';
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
    for (const x of transports) x.stop(true);
    sounds.busy(false);
  }
  function syncAudioBed() {
    sounds.busy(transports.some((t) => !t.el.paused && !t.el.muted));
  }
  function makeTransport(box) {
    const el = box.querySelector('[data-media]'),
      id = el.dataset.media,
      isTape = el.tagName === 'AUDIO';
    const panel = box.closest('.oral'),
      words = panel ? Array.from(panel.querySelectorAll('.phrase')) : [];
    const caption = box.querySelector('.tape-caption'),
      rail = box.querySelector('input'),
      time = box.querySelector('.counter'),
      key = box.querySelector('.switch');
    const face = id.toUpperCase(),
      info = isTape ? face + ' 面' : box.querySelector('figcaption span').textContent;
    let raf = 0,
      chosen = -1,
      loaded = false,
      autoStart = 0;
    let waitingAt = null,
      spoolId = 0,
      continueAfter = false,
      priming = false;
    function abandon() {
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
          if (!loaded || el.getAttribute('src') !== url) {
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
      if (!isTape) return;
      box.style.setProperty('--spin', t * 125 + 'deg');
      box.style.setProperty('--spool', r);
      let match = -1;
      for (let i = 0; i < words.length; i++)
        if (+words[i].dataset.from <= t && t < +words[i].dataset.to + 0.15) match = i;
      if (match === chosen) return;
      if (chosen >= 0) words[chosen].classList.remove('speaking');
      chosen = match;
      const row = words[match];
      if (row) row.classList.add('speaking');
      caption.querySelector('b').textContent = row ? row.querySelector('span').textContent : '';
      caption.querySelector('span').textContent = row ? row.querySelector('q').textContent : '';
      if (id === 'b' && match >= 3 && state.finale && !state.aware) {
        state.aware = true;
        paintMarks();
        save();
      }
    }
    function progress() {
      raf = 0;
      update();
      if (!el.paused && !document.hidden && isTape) raf = requestAnimationFrame(progress);
    }
    function reflect() {
      const live = !el.paused;
      box.classList.toggle('running', live);
      if (id === 'night') box.classList.toggle('on-last', el.ended);
      box.classList.toggle('used', live || el.currentTime > 0.03);
      const label = live ? '暂停' : el.ended ? '重放' : isTape ? '播放' : '放像';
      key.querySelector('span').textContent = label;
      for (const k of box.querySelectorAll('[data-media-key=play]'))
        k.setAttribute('aria-label', label + info);
      cancelAnimationFrame(raf);
      raf = 0;
      update();
      syncAudioBed();
      if (live && isTape) raf = requestAnimationFrame(progress);
    }
    function play() {
      if (box.closest('[hidden]')) return;
      pauseMedia(el);
      if (isTape && !sounds.enabled()) {
        sounds.enable(true);
        showPreferences();
      }
      if (waitingAt !== null) {
        continueAfter = true;
        return;
      }
      ensure();
      el.muted = !sounds.enabled();
      if (el.ended) el.currentTime = 0;
      const ans = el.play();
      if (ans)
        ans.catch((err) => {
          if (err.name !== 'AbortError')
            announce(isTape ? '录音带暂时无法播放，逐字稿仍在。' : '这段录像暂时无法放映。');
        });
    }
    function stop(reset = false) {
      abandon();
      el.pause();
      if (loaded) {
        try {
          el.currentTime = 0;
        } catch {}
      }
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
    el.addEventListener('canplay', () => {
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
    el.addEventListener('pause', reflect);
    el.addEventListener('ended', reflect);
    el.addEventListener('timeupdate', update);
    el.addEventListener('seeked', reflect);
    el.addEventListener('loadedmetadata', update);
    el.addEventListener('volumechange', syncAudioBed);
    el.addEventListener('error', () => {
      if (!loaded || !el.error) return;
      if (!el.src.startsWith('blob:') && !el.src.startsWith('data:') && !box.dataset.bufferRetry) {
        const target = waitingAt === null ? el.currentTime || 0 : waitingAt;
        const shouldPlay = waitingAt === null || continueAfter;
        box.dataset.bufferRetry = 'yes';
        abandon();
        spool(target, true);
        continueAfter = shouldPlay;
        return;
      }
      box.classList.add('media-error');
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
      observer.observe(isTape ? panel : box);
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
