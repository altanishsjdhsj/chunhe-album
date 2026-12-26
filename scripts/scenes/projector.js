/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { $, $$, movie, gentle, state } from '../session.js?v=2f4964682cfc';
import { media as nativeMedia } from '../library.js?v=73b664bedbf0';
export function createProjector({ sounds, pauseMedia, jump, getActive }) {
  /* Normal playback is a single synced track. The quiet edition uses
   stills, so no startling frame or sudden closing sound can leak through. */
  const stage = $('.stage'),
    sub = $('.subs'),
    ticks = $$('.film-count i'),
    digits = $('.film-count time');
  const afterFilm = $('[data-action=next]'),
    playOn = $('.continue-film'),
    takeVideo = $('#print-film');
  const filmPause = $('.freeze-film');
  let frame = 0,
    origin = 0,
    freeze = 0,
    lastFrame = -1,
    playing = false,
    screeningId = 0;
  let projected = false,
    lastTick = 0,
    selectedCut = '',
    held = false;
  function shot(id, caption = '') {
    if (stage.dataset.shot !== id) stage.dataset.shot = id;
    if (sub.textContent !== caption) sub.textContent = caption;
  }
  function decodeFilm() {
    for (const img of $$('.still img')) if (img.decode) img.decode().catch(() => {});
  }
  function countTo(t) {
    const index = Math.max(0, Math.min(10, Math.floor(t / 1000)));
    ticks.forEach((x, i) => x.classList.toggle('spent', i < index));
    const timer = '00:' + String(10 - index).padStart(2, '0');
    if (timer !== digits.textContent) digits.textContent = timer;
  }
  function endReel() {
    if (!movie.open || !playing) return;
    playing = false;
    held = false;
    cancelAnimationFrame(frame);
    frame = 0;
    takeVideo.pause();
    projected = false;
    stage.classList.remove('projecting');
    shot('empty');
    countTo(10000);
    movie.classList.add('finished');
    afterFilm.hidden = false;
    playOn.hidden = true;
    filmPause.hidden = true;
    sounds.space(11);
    sounds.play('fan');
    afterFilm.focus({ preventScroll: true });
    $('#screening span').textContent = '重映';
  }
  function flatCut(elapsed = 0) {
    projected = false;
    takeVideo.pause();
    stage.classList.remove('projecting');
    lastFrame = elapsed - 1;
    origin = performance.now() - elapsed;
    freeze = 0;
    sounds.space('film');
    shot('before');
  }
  function renderFilm(now) {
    frame = 0;
    if (!playing || held || !movie.open || document.hidden) return;
    if (projected && gentle()) flatCut(takeVideo.currentTime * 1000);
    if (projected) {
      const t = takeVideo.currentTime * 1000;
      if (t > lastFrame + 1 || takeVideo.seeking) lastTick = now;
      if (takeVideo.ended) return endReel();
      if (takeVideo.error || now - lastTick > 9500) {
        flatCut(Math.max(0, t));
        scheduleFilm();
        return;
      }
      if (takeVideo.readyState >= 2 && t > 0) {
        stage.classList.add('projecting');
        shot(
          t < 2166
            ? 'door'
            : t < 3875
              ? 'before'
              : t < 5500
                ? 'shut'
                : t < 6666
                  ? 'borrow'
                  : t < 8150
                    ? 'openeye'
                    : t < 8958
                      ? 'dark'
                      : t < 9667
                        ? 'near'
                        : 'black',
        );
      } else if (now - lastTick > 420) shot('slate', '装片中…');
      countTo(t);
      lastFrame = t;
    } else {
      const elapsed = Math.max(now - origin, 0);
      const pass = (ms) => elapsed >= ms && lastFrame < ms;
      if (pass(2550) || pass(7050)) sounds.play('paper');
      if (elapsed < 2500) shot('slate', '第 127 户');
      else if (elapsed < 5100) shot('birthday', '六岁那年');
      else if (elapsed < 7050) shot('closed', '右一　许秀云');
      else if (elapsed < 9500) shot('corrected', '像不像？');
      else shot('empty');
      countTo(elapsed);
      lastFrame = elapsed;
      if (elapsed >= 10000) return endReel();
    }
    scheduleFilm();
  }
  function scheduleFilm() {
    if (!frame && !held && playing && movie.open && !document.hidden)
      frame = requestAnimationFrame(renderFilm);
  }
  function interruptFilm() {
    if (!playing || held || !movie.open) return;
    held = true;
    freeze = performance.now();
    cancelAnimationFrame(frame);
    frame = 0;
    if (projected) takeVideo.pause();
    stage.classList.add('interrupted');
    playOn.hidden = false;
    filmPause.hidden = true;
    if (!document.hidden) playOn.focus({ preventScroll: true });
  }
  function startProjection() {
    const id = screeningId;
    lastTick = performance.now();
    takeVideo.muted = !sounds.enabled();
    const rejected = (e) => {
      if (screeningId !== id || held || !playing || !projected) return;
      if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) interruptFilm();
      else {
        flatCut(Math.max(0, takeVideo.currentTime * 1000));
        scheduleFilm();
      }
    };
    try {
      const start = takeVideo.play();
      if (start) start.catch(rejected);
    } catch (e) {
      rejected(e);
    }
  }
  function continueFilm() {
    if (!playing || !held || !movie.open || document.hidden) return;
    held = false;
    playOn.hidden = true;
    filmPause.hidden = false;
    stage.classList.remove('interrupted');
    filmPause.focus({ preventScroll: true });
    if (projected) startProjection();
    else origin += performance.now() - freeze;
    freeze = 0;
    scheduleFilm();
  }
  function beginFilm() {
    if (movie.open || !state.borrowed) return;
    pauseMedia();
    sounds.stop();
    decodeFilm();
    screeningId++;
    lastFrame = -1;
    freeze = 0;
    playing = true;
    held = false;
    movie.classList.remove('finished');
    afterFilm.hidden = true;
    playOn.hidden = true;
    filmPause.hidden = false;
    stage.classList.remove('projecting', 'interrupted');
    shot('slate');
    countTo(0);
    movie.showModal();
    $('[data-action=skip]').focus({ preventScroll: true });
    projected = !gentle() && !!takeVideo.canPlayType('video/mp4');
    if (projected) {
      sounds.space('mute');
      const cut = innerHeight > innerWidth ? 'portrait' : 'wide';
      if (cut !== selectedCut || takeVideo.error) {
        selectedCut = cut;
        takeVideo.src = nativeMedia[cut];
      } else {
        try {
          takeVideo.currentTime = 0;
        } catch {}
      }
      startProjection();
    } else flatCut();
    scheduleFilm();
  }
  function finishFilm() {
    ++screeningId;
    playing = false;
    projected = false;
    held = false;
    takeVideo.pause();
    sounds.stop();
    cancelAnimationFrame(frame);
    frame = 0;
    freeze = 0;
    playOn.hidden = true;
    if (movie.open) movie.close();
    stage.classList.remove('projecting', 'interrupted');
    shot('dark');
    sounds.space(getActive());
    jump('#c11', false, true);
  }
  takeVideo.addEventListener('ended', () => {
    if (projected && takeVideo.ended) endReel();
  });
  takeVideo.addEventListener('pause', () => {
    if (
      playing &&
      projected &&
      takeVideo.paused &&
      !takeVideo.ended &&
      !takeVideo.error &&
      takeVideo.currentTime > 0
    )
      interruptFilm();
  });
  movie.addEventListener('cancel', (e) => {
    e.preventDefault();
    finishFilm();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interruptFilm();
    else if (movie.open && held) playOn.focus({ preventScroll: true });
  });
  window.addEventListener('pagehide', interruptFilm);
  if ('IntersectionObserver' in window) {
    const warm = new IntersectionObserver((items) => {
      if (items.some((e) => e.isIntersecting)) {
        decodeFilm();
        warm.disconnect();
      }
    });
    warm.observe($('#c10'));
  }

  return { beginFilm, continueFilm, finishFilm, interruptFilm };
}
