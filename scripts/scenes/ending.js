/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import {
  $,
  $$,
  gentle,
  state,
  save,
  classes,
  catalog,
  movie,
  restart,
  endCopy,
} from '../session.js?v=e23dab39df8d';
import { lightEdges } from './embers.js?v=e6e50fef35a9';
export function createEnding({
  sounds,
  pauseMedia,
  showTraces,
  soundScene,
  leaveTrace,
  schedule,
  openSheet,
}) {
  /* The viewpoint stays behind the paper. The image of the smile is held,
   uncaptained, until the reader chooses to reopen the album. */
  const lastLight = $('#last-light'),
    closing = $('.closing'),
    lastKnock = $('.last-knock');
  const lastWords = $$('.last-words p'),
    trace = $('.fingerprint'),
    oldRule = $('.click-echo');
  const brazier = $('.brazier'),
    revisit = $('.revisit'),
    fireImages = $$('.cinder-frame img');
  const charring = lightEdges($('.embers'));
  const pauseLast = $('.still-page'),
    closingOptions = $('.closing-options'),
    readLast = $('.closing-copy');
  let codaPaused = false;
  function setCodaPause(paused) {
    codaPaused = paused;
    closing.classList.toggle('on-hold', paused);
    const label = paused ? '继续尾声' : '暂停尾声';
    pauseLast.setAttribute('aria-label', label);
    pauseLast.title = label;
  }
  let lastGap = 0.275,
    stoppedAt = 0.12;
  let closingQuiet = false,
    codaInView = false,
    codaRunning = false,
    codaBegan = 0,
    codaFrame = 0;
  let codaElapsed = 0,
    codaMoment = -1,
    codaStarted = false,
    codaTap = -Infinity,
    codaTimer = 0,
    codaFinished = false;
  const ashAt = 9650,
    fallAt = 12280,
    cryAt = 16080,
    smileAt = 17950,
    stillAt = 19980;
  const phaseAt = [0, 1170, 2760, 5280, 7510, ashAt, fallAt, 13560, cryAt, smileAt];
  const smoothPhase = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };
  const imageReady = (img) => !!(img.complete && img.naturalWidth);
  function setMoment(index) {
    if (codaMoment === index) return;
    codaMoment = index;
    closing.dataset.moment = String(index);
    lastWords.forEach((p, i) => {
      p.classList.toggle('listening', i === index);
      p.setAttribute('aria-hidden', String(i !== index));
    });
    if (index === 0 || index >= 6) oldRule.hidden = true;
    const knocking = document.activeElement === lastKnock;
    lastKnock.hidden = index >= 6;
    if (knocking && lastKnock.hidden) pauseLast.focus({ preventScroll: true });
    lastKnock.querySelector('span').textContent = index === 0 ? '再敲两下' : '';
    lastKnock.setAttribute('aria-label', index === 0 ? '在相纸里面再敲两下' : '叩一下相纸');
    if (index === 5) {
      closing.classList.add('sealed');
      if (!gentle()) sounds.play('latch');
    }
    if (index === 6 && !gentle()) sounds.play('leaf');
    if (index === 10 && !state.ash) {
      state.ash = true;
      showTraces();
      save();
    }
  }
  function gap(width) {
    lastGap = width;
    closing.style.setProperty('--crease', ((1 - width) * 50.22).toFixed(2) + '%');
  }
  function haltCoda() {
    if (!codaRunning) return;
    codaElapsed += Math.max(0, performance.now() - codaBegan);
    codaRunning = false;
    cancelAnimationFrame(codaFrame);
    codaFrame = 0;
    // Stop the page, latch and knock as well as the looped fire bed.
    sounds.stop();
  }
  function resetCoda() {
    haltCoda();
    codaInView = false;
    closingQuiet = false;
    codaElapsed = 0;
    codaStarted = false;
    setCodaPause(false);
    pauseLast.hidden = false;
    closingOptions.hidden = true;
    if (endCopy.open) endCopy.close();
    endCopy.querySelector('.last-lines').replaceChildren();
    codaFinished = false;
    codaMoment = -1;
    codaTap = -Infinity;
    setMoment(0);
    gap(0.275);
    classes.remove('in-album', 'show-end-links');
    brazier.hidden = true;
    revisit.hidden = true;
    closing.classList.remove('touched', 'sealed', 'in-view', 'visual', 'watching', 'held');
    clearTimeout(codaTimer);
    charring.clear();
  }
  function imprint(x, y) {
    if (gentle()) return;
    trace.style.left = x + 'px';
    trace.style.top = y + 'px';
    closing.classList.remove('touched');
    void trace.offsetWidth;
    closing.classList.add('touched');
    clearTimeout(codaTimer);
    codaTimer = setTimeout(() => closing.classList.remove('touched'), 1380);
  }
  function answerKnock() {
    if (codaStarted) return;
    stoppedAt = lastGap;
    codaStarted = true;
    codaElapsed = 0;
    codaBegan = performance.now();
    setMoment(1);
    sounds.coda(0);
    sounds.play('rap');
    if (!gentle() && !closing.classList.contains('touched')) {
      const b = lastKnock.getBoundingClientRect(),
        p = closing.getBoundingClientRect();
      imprint(b.x + b.width * 0.5 - p.x, b.y + b.height * 0.5 - p.y);
    }
  }
  function firelight(t, m, still) {
    const elapsed = t - fallAt;
    const [far, tear, smile] = fireImages;
    // The fallback is the same passage in print, even on a lost photo request.
    const frame = m >= 10 ? smile : m === 9 ? tear : far;
    const ok = imageReady(frame);
    closing.classList.toggle('visual', ok);
    closing.classList.add('watching');
    brazier.hidden = false;
    const lit = still ? 1 : smoothPhase(elapsed / 495);
    const rise = still ? +(m >= 9) : smoothPhase((t - cryAt + 45) / 235);
    const turn = still ? +(m === 10) : smoothPhase((t - smileAt + 35) / 437);
    const hush = still ? 0 : 1 - smoothPhase(Math.abs(t - smileAt - 132) / 375);
    const quiet = smoothPhase((t - 18300) / 1470);
    const f = elapsed * 0.001;
    const glow =
      (0.83 +
        0.115 * Math.sin(f * 4 + 0.5) +
        0.041 * Math.cos(f * 16.3) +
        0.028 * Math.cos(f * 9.03)) *
      (1 - 0.42 * quiet);
    const hot = still ? 0.52 : glow;
    const luminous = lit * (still ? 1 : 1 - 0.73 * hush - 0.12 * quiet);
    const style = brazier.style;
    style.setProperty('--hot', hot.toFixed(3));
    style.setProperty('--light', luminous.toFixed(3));
    style.setProperty('--distance', imageReady(far) ? '1' : '0');
    style.setProperty('--tears', imageReady(tear) ? rise.toFixed(3) : '0');
    style.setProperty('--smile', imageReady(smile) ? turn.toFixed(3) : '0');
    charring.draw(still ? (m === 10 ? 7600 : m === 9 ? 4160 : 800) : elapsed, still);
  }
  function showCoda(now) {
    codaFrame = 0;
    if (!codaRunning || !codaInView || document.hidden) return;
    const t = codaElapsed + Math.max(0, now - codaBegan);
    const still = gentle();
    if (!codaStarted) {
      gap(still ? 0.53 : 0.275 - 0.155 * smoothPhase(t / 5200));
      if (t >= 5250) answerKnock();
    } else {
      let m = 1;
      while (m < phaseAt.length && t >= phaseAt[m]) m++;
      setMoment(m);
      if (still) gap(m < 5 ? 0.53 : 0);
      else if (m < 6) {
        const unclose = smoothPhase((t - 345) / 1290);
        const shut = smoothPhase((t - 5400) / 1870);
        gap(
          (stoppedAt + (0.515 - stoppedAt) * unclose) *
            (1 - 0.93 * shut) *
            (1 - smoothPhase((t - 7270) / 245)),
        );
      }
      sounds.coda(t * 0.001);
      if (t >= fallAt) firelight(t, m, still);
      if (t >= stillAt) {
        const hadFocus = document.activeElement === pauseLast;
        codaRunning = false;
        codaFinished = true;
        pauseLast.hidden = true;
        closingOptions.hidden = false;
        revisit.hidden = false;
        closing.classList.add('held');
        classes.add('show-end-links');
        if (hadFocus) revisit.focus({ preventScroll: true });
        sounds.coda(null);
        return;
      }
    }
    codaFrame = requestAnimationFrame(showCoda);
  }
  function runCoda() {
    if (
      codaRunning ||
      codaPaused ||
      codaFinished ||
      !codaInView ||
      document.hidden ||
      catalog.open ||
      movie.open ||
      restart.open ||
      endCopy.open
    )
      return;
    codaBegan = performance.now();
    codaRunning = true;
    codaFrame = requestAnimationFrame(showCoda);
  }
  function updateCoda(h) {
    if (lastLight.hidden) return;
    const rect = closing.getBoundingClientRect();
    const seen = Math.min(h, rect.bottom) - Math.max(0, rect.top);
    const visible = seen >= Math.min(h, rect.height) * 0.7;
    classes.toggle('in-album', visible);
    if (!visible) {
      codaInView = false;
      closingQuiet = false;
      haltCoda();
      closing.classList.remove('in-view');
      return;
    }
    if (!codaInView) {
      codaInView = true;
      closingQuiet = true;
      closing.classList.add('in-view');
      if (!codaStarted && codaElapsed === 0) {
        pauseMedia();
        if (!gentle()) sounds.play('leaf');
      }
    }
    if (document.hidden || catalog.open || movie.open || restart.open || endCopy.open) haltCoda();
    else runCoda();
  }
  function knockAgain(e) {
    if (lastLight.hidden || codaMoment >= 6 || codaTap + 300 > performance.now()) return;
    if (codaPaused) {
      if (!e.target.closest('.last-knock')) return;
      setCodaPause(false);
      runCoda();
    }
    if (!codaInView) {
      closing.scrollIntoView({ block: 'center', behavior: 'instant' });
      updateCoda(innerHeight);
      soundScene();
    }
    leaveTrace();
    codaTap = performance.now();
    const box = closing.getBoundingClientRect(),
      usePoint = e.detail > 0;
    imprint(
      usePoint ? e.clientX - box.x : box.width * 0.53,
      usePoint ? e.clientY - box.y : box.height * 0.49,
    );
    if (!codaStarted) {
      answerKnock();
      runCoda();
    } else {
      sounds.play('inside');
      if (codaMoment >= 3) oldRule.hidden = false;
    }
  }
  pauseLast.addEventListener('click', (e) => {
    e.stopPropagation();
    if (codaFinished) return;
    setCodaPause(!codaPaused);
    if (codaPaused) haltCoda();
    else runCoda();
  });
  readLast.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!codaFinished) return;
    const box = endCopy.querySelector('.last-lines');
    if (!box.childElementCount)
      for (const line of lastWords) {
        const p = document.createElement('p');
        p.textContent = line.textContent;
        box.append(p);
      }
    openSheet(endCopy);
    endCopy.scrollTop = 0;
  });
  closing.addEventListener('click', knockAgain);
  revisit.addEventListener('click', (e) => {
    e.stopPropagation();
    resetCoda();
    updateCoda(innerHeight);
    soundScene();
    if (e.detail === 0) lastKnock.focus({ preventScroll: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) haltCoda();
    else schedule();
  });
  window.addEventListener('pagehide', haltCoda);
  resetCoda();

  return {
    get quiet() {
      return closingQuiet;
    },
    get inView() {
      return codaInView;
    },
    updateCoda,
    haltCoda,
    resetCoda,
    imageReady,
  };
}
