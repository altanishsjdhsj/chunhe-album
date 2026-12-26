/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import {
  $,
  classes,
  state,
  movie,
  catalog,
  restart,
  gentle,
  save,
} from '../session.js?v=e23dab39df8d';
import { assets } from '../library.js?v=87ea9d91c8d4';
export function createPrint({
  sounds,
  jump,
  schedule,
  paintMarks,
  leaveTrace,
  imageReady,
  forgetPosition,
}) {
  /* The third condition is always an explicit gesture. Scroll only moves the
   printed sheet. The phone and the hand are fictional, local layers. */
  const proofScene = $('#proof'),
    frontSheet = $('.proof-lift'),
    portrait = $('.uncovered');
  const proofStick = $('.proof-stick'),
    eyeStrip = $('.eye-print'),
    retryCard = $('.retry-print');
  const lowerNote = $('.paper-alt'),
    liftKey = $('.lift-label button');
  const limit = (x) => Math.min(1, Math.max(0, x));
  const easing = (x) => {
    const n = limit(x);
    return n * n * (3 - 2 * n);
  };
  let peelAt = 0,
    tissue = 0,
    requested = false,
    printedWords = false,
    eyeTimer = 0,
    loadTimer = 0;
  function settleProof() {
    clearTimeout(loadTimer);
    loadTimer = 0;
    frontSheet.removeAttribute('aria-busy');
    liftKey.textContent = '查看右一的局部';
  }
  function showRetry() {
    if (!requested || state.borrowed || printedWords) return;
    settleProof();
    requested = false;
    peelAt = 0;
    retryCard.hidden = false;
    retryCard.querySelector('p').textContent = '我这边没看清。能不能再把清样递过来？';
    proofScene.classList.remove('show-paper', 'lifting');
    drawSheet(0);
    schedule();
  }
  function neededPrints() {
    return getComputedStyle($('.contact-detail')).display === 'none'
      ? [portrait]
      : [portrait, eyeStrip];
  }
  function startLift() {
    if (!requested || peelAt || state.borrowed) return;
    if (!printedWords) {
      const list = neededPrints();
      if (list.some((img) => img.complete && !img.naturalWidth)) {
        showRetry();
        return;
      }
      if (list.some((img) => !imageReady(img))) return;
    }
    settleProof();
    retryCard.hidden = true;
    const r = frontSheet.getBoundingClientRect(),
      head = $('.masthead').offsetHeight;
    if ((r.top < head - 4 || r.bottom > innerHeight - 24) && r.bottom >= 0 && r.top < innerHeight)
      jump('#proof');
    peelAt = performance.now() || 1;
    proofScene.classList.add('lifting');
    sounds.play('paper');
    schedule();
  }
  function liftPaper(words = false) {
    if (
      !state.verified ||
      !state.named ||
      !state.aligned ||
      !state.sent ||
      state.borrowed ||
      requested ||
      proofScene.hidden
    )
      return;
    if (words && retryCard.hidden) return;
    requested = true;
    printedWords = words;
    if (!printedWords) {
      liftKey.textContent = '相纸还在显影…';
      frontSheet.setAttribute('aria-busy', 'true');
      loadTimer = setTimeout(showRetry, 5000);
    }
    startLift();
  }
  function retryExposure() {
    if (state.borrowed || retryCard.hidden || requested) return;
    retryCard.hidden = true;
    for (const img of [portrait, eyeStrip]) {
      if (!imageReady(img)) {
        img.removeAttribute('src');
        img.src = assets[17];
      }
    }
    liftPaper();
  }
  function canSeeEyes() {
    if (document.hidden || catalog.open || restart.open || movie.open) return false;
    const head = $('.masthead').offsetHeight;
    const view = (el, line) => {
      const box = el.getBoundingClientRect(),
        y = box.top + box.height * line;
      return box.width > 0 && box.height > 0 && y >= head - 1 && y <= innerHeight - 8;
    };
    if (printedWords) return view(lowerNote, 0.45);
    return (
      (imageReady(portrait) && view(portrait, 282 / 1024)) ||
      (imageReady(eyeStrip) && view($('.contact-detail'), 0.5))
    );
  }
  function revealEnd() {
    eyeTimer = 0;
    if (
      !requested ||
      !state.verified ||
      !state.named ||
      !state.sent ||
      state.borrowed ||
      tissue < 1 ||
      !canSeeEyes()
    )
      return;
    state.borrowed = true;
    state.high = Math.max(10, state.high);
    if (!gentle()) sounds.play('cut');
    const focused = proofScene.contains(document.activeElement);
    paintMarks();
    save();
    if (focused) $('.lift-label a').focus({ preventScroll: true });
    schedule();
  }
  function drawSheet(r) {
    tissue = r;
    proofScene.style.setProperty('--peeled', String(r));
    proofScene.style.setProperty('--edge-bottom', (r === 1 ? 102 : r * 100) + '%');
    // Both copies of the new eyes stay hidden until the hand has begun to move.
    proofScene.style.setProperty('--detail-ready', String(easing((r - 0.71) / 0.24)));
    proofScene.classList.toggle('show-paper', r > 0 && !printedWords);
    proofScene.classList.toggle('read-paper', printedWords);
    lowerNote.hidden = !printedWords;
  }
  function revealPhoto() {
    if (proofScene.hidden) return;
    if (state.borrowed) {
      if (tissue !== 1) drawSheet(1);
      return;
    }
    if (!requested || !peelAt) return;
    if (!printedWords && neededPrints().some((img) => img.complete && !img.naturalWidth)) {
      showRetry();
      return;
    }
    const fraction = gentle() || printedWords ? 1 : limit((performance.now() - peelAt - 160) / 900);
    drawSheet(easing(fraction));
    if (fraction < 1) schedule();
    else {
      if (
        printedWords &&
        !canSeeEyes() &&
        !eyeTimer &&
        lowerNote.getBoundingClientRect().top >= innerHeight
      )
        lowerNote.scrollIntoView({ block: 'center' });
      if (canSeeEyes()) {
        if (!eyeTimer) eyeTimer = setTimeout(revealEnd, gentle() ? 120 : 240);
      } else {
        clearTimeout(eyeTimer);
        eyeTimer = 0;
      }
    }
  }
  for (const img of [portrait, eyeStrip]) {
    img.addEventListener('load', () => {
      startLift();
      schedule();
    });
    img.addEventListener('error', () => {
      if (!state.borrowed && neededPrints().includes(img)) showRetry();
    });
  }

  // One camera position per leaf. The revelation comes only after the reader
  // has occupied the chair and seen Xu Xiuyun outside the sheet.
  function makeLeaf(selector) {
    const node = $(selector);
    return {
      node,
      pin: node.querySelector('.inner-film'),
      frame: node.querySelector('.scene-frame'),
      beats: Array.from(node.querySelectorAll('.memory-beat')),
      shots: Array.from(node.querySelectorAll('.angle')),
      step: -1,
      angle: -1,
      position: 0,
    };
  }
  const threshold = makeLeaf('#inside'),
    turnLeaf = makeLeaf('#paper-turn');
  const innerScene = threshold.node,
    fixedPrint = threshold.pin,
    knuckle = $('.knuckle');
  const pressWords = $('.through'),
    innerNext = $('.inside-next');
  fixedPrint.appendChild(innerNext);
  let kneeTimer = 0,
    faceTimer = 0,
    sawKnees = false,
    wasHurried = false,
    printTap = 0;
  function sceneFront() {
    return (
      !document.hidden &&
      !movie.open &&
      !catalog.open &&
      !restart.open &&
      state.borrowed &&
      !innerScene.hidden
    );
  }
  function visibleScene(leaf) {
    const r = leaf.pin.getBoundingClientRect();
    return (
      r.height > 0 &&
      Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= Math.min(innerHeight, r.height) * 0.72
    );
  }
  function openReel() {
    faceTimer = 0;
    if (!sawKnees || state.finale || !sceneFront() || !visibleScene(threshold) || threshold.step < 3)
      return;
    state.finale = true;
    state.high = 12;
    paintMarks();
    save();
    schedule();
  }
  function countView(pos, watch) {
    if (state.finale) return pos;
    if (!watch || !sceneFront()) {
      clearTimeout(kneeTimer);
      clearTimeout(faceTimer);
      kneeTimer = faceTimer = 0;
      return pos;
    }
    if (!sawKnees) {
      if (pos >= 2.05 && !kneeTimer)
        kneeTimer = setTimeout(
          () => {
            kneeTimer = 0;
            if (sceneFront() && visibleScene(threshold) && threshold.position >= 2.05) {
              sawKnees = true;
              schedule();
            }
          },
          pos > 2.9 ? 1150 : 520,
        );
      if (pos > 2.9) {
        wasHurried = true;
        return 2.5;
      }
    }
    if (sawKnees && pos >= 3.15) {
      if (!faceTimer) {
        wasHurried = wasHurried || pos >= 3.9;
        faceTimer = setTimeout(openReel, wasHurried ? 1630 : 600);
      }
      if (wasHurried) return 3.48;
    } else {
      clearTimeout(faceTimer);
      faceTimer = 0;
    }
    return pos;
  }
  function showShot(leaf, pos) {
    const blend = (x) => (gentle() ? +(x >= 0) : easing(0.5 + x / 0.26));
    const index = Math.max(0, Math.min(leaf.beats.length - 1, Math.floor(pos)));
    if (index !== leaf.step) {
      const prev = leaf.step;
      leaf.step = index;
      leaf.node.dataset.angle = leaf.beats[index].dataset.angle;
      for (const [j, beat] of leaf.beats.entries()) beat.setAttribute('aria-hidden', String(j !== index));
      if (prev >= 0 && index > prev && leaf === turnLeaf && index === 1) sounds.play('paper');
    }
    // Stills may dissolve together. Two lines of type must never share a baseline,
    // even when the reader parks on the exact boundary or reverses direction.
    for (const [j, beat] of leaf.beats.entries()) {
      beat.classList.toggle('heard', j === index);
    }
    if(leaf === threshold) {
      // The last mount leaves the screen before switching to the reader's point of view.
      const entry=gentle()?1:easing((pos+.25)/2.55);
      leaf.frame.style.setProperty('--enter-print', entry.toFixed(4));
    }
    const lookingDown = blend(pos - 1.9),
      transition = blend(pos - 3);
    for (const [j, shot] of leaf.shots.entries()) {
      const opacity =
        leaf === turnLeaf
          ? 1
          : j === 0
            ? +(lookingDown < 1)
            : j === 1
              ? lookingDown * +(transition < 1)
              : transition;
      shot.classList.toggle('live', opacity > 0);
      shot.style.setProperty('--visible', String(opacity));
    }
  }
  function turnOver(pos) {
    const phase = limit((pos - 1.22) / 0.72),
      angle = gentle() ? +(phase >= 0.5) : easing(phase);
    const visible = Math.min(angle, 1 - angle),
      frame = turnLeaf.frame;
    frame.classList.toggle('tilted', visible > 0.0001);
    frame.style.setProperty('--hinge', visible * 180 + 'deg');
    frame.style.setProperty('--falloff', String(1 - visible * 1.63));
    frame.classList.toggle('overleaf', angle >= 0.5);
    classes.toggle('turning', angle > 0.1 && angle < 0.95);
    classes.toggle('imprint', angle >= 0.5);
    pressWords.style.setProperty(
      '--depth',
      String(gentle() ? +(pos > 2.15) : limit((pos - 2.03) / 0.54)),
    );
  }
  function updateExposure(height) {
    revealPhoto();
    if (!state.borrowed || innerScene.hidden) return;
    let inPrint = false,
      atBack = false,
      canTap = false;
    for (const leaf of [threshold, turnLeaf]) {
      if (leaf.node.hidden) continue;
      const r = leaf.node.getBoundingClientRect();
      if (r.top >= height || r.bottom <= 0) {
        if (leaf === threshold) countView(0, false);
        continue;
      }
      const watch = visibleScene(leaf);
      if (watch) inPrint = true;
      // The paper rim should leave with the departing image, never protrude under
      // the returning header as a stray light strip above the night recording.
      const edge = $('.masthead').offsetHeight + 16;
      const exit = gentle()
        ? +(r.bottom > edge)
        : easing((r.bottom - edge) / Math.max(80, height * 0.19));
      if (leaf.exit !== exit) {
        leaf.exit = exit;
        leaf.pin.style.opacity = String(exit);
      }
      const distance = Math.max(1, r.height - leaf.pin.offsetHeight);
      let pos = limit(-r.top / distance) * leaf.beats.length;
      if (leaf === threshold) {
        pos = countView(pos, watch);
        innerNext.hidden = !watch;
        innerNext.setAttribute('aria-label', pos < 4 ? '往下看' : '接着看柜台上的录像');
      } else {
        atBack = watch;
        canTap = watch && pos < 1;
        if (pos >= 0.57) turnLeaf.node.classList.add('answered');
        if (watch) turnOver(pos);
      }
      if (leaf.position !== pos || leaf.step < 0 || leaf.gentle !== gentle()) {
        showShot(leaf, pos);
        leaf.position = pos;
        leaf.gentle = gentle();
      }
    }
    classes.toggle('inside-print', inPrint);
    if (!atBack) classes.remove('turning', 'imprint');
    knuckle.hidden = !canTap;
  }
  function nextShot() {
    if (state.finale && threshold.position >= 4) {
      jump('#night-reel', false, true);
      return;
    }
    const box = innerScene.getBoundingClientRect(),
      range = box.height - fixedPrint.offsetHeight;
    const target = Math.min(1, (Math.floor(threshold.position) + 1.4) / threshold.beats.length);
    forgetPosition();
    scrollTo({ top: scrollY + box.top + target * range, behavior: gentle() ? 'auto' : 'smooth' });
  }
  knuckle.addEventListener('click', () => {
    if (turnLeaf.step !== 0 || !state.finale) return;
    leaveTrace();
    sounds.play('press');
    knuckle.querySelector('span').textContent = '笃，笃。';
    if (gentle()) return;
    knuckle.classList.remove('knocking');
    void knuckle.offsetWidth;
    knuckle.classList.add('knocking');
    clearTimeout(printTap);
    printTap = setTimeout(() => knuckle.classList.remove('knocking'), 1460);
  });
  function resetExposure() {
    for (const t of [kneeTimer, faceTimer, eyeTimer, loadTimer, printTap]) clearTimeout(t);
    kneeTimer = faceTimer = eyeTimer = loadTimer = printTap = peelAt = 0;
    sawKnees = wasHurried = requested = printedWords = false;
    settleProof();
    drawSheet(0);
    proofScene.classList.remove('lifting');
    retryCard.hidden = true;
    for (const leaf of [threshold, turnLeaf]) {
      leaf.step = -1;
      leaf.position = 0;
      leaf.node.removeAttribute('data-angle');
      leaf.frame.style.removeProperty('--enter-print');
      for (const shot of leaf.shots) {
        shot.classList.remove('live');
        shot.style.removeProperty('--visible');
      }
      for (const beat of leaf.beats) {
        beat.classList.remove('heard');
        beat.style.removeProperty('--visible');
      }
    }
    turnOver(0);
    classes.remove('inside-print', 'turning', 'imprint');
    turnLeaf.node.classList.remove('answered');
    knuckle.hidden = true;
    knuckle.classList.remove('knocking');
    knuckle.querySelector('span').textContent = '轻叩相纸';
  }
  document.addEventListener('visibilitychange', schedule);
  for (const d of [catalog, restart]) d.addEventListener('close', schedule);
  window.addEventListener('hashchange', () => {
    if (/^#[\w-]+$/.test(location.hash)) jump(location.hash);
  });

  return {
    updateExposure,
    resetExposure,
    liftPaper,
    retryExposure,
    innerNext,
    nextShot,
    layout: { proofScene, innerScene, turnLeaf, proofStick, fixedPrint, limit },
  };
}
