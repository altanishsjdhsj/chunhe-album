import { $, $$, classes, state, catalog, restart, gentle, save } from '../session.js';
export function createPrint({ sounds, jump, schedule, paintMarks, leaveTrace }) {
  /* The reader's ordinary gesture is the turning point. The second side and the
   remaining chapters have no layout, focus targets or audible source until
   the uncovered eyes have actually been on screen. No camera or tracking. */
  const proofScene = $('#proof'),
    frontSheet = $('.proof-lift'),
    portrait = $('.uncovered');
  const innerScene = $('#inside'),
    screenFrame = $('.scene-frame'),
    beats = $$('.memory-beat'),
    pressWords = $('.through span');
  const knuckle = $('.knuckle'),
    fixedPrint = $('.inner-film'),
    proofStick = $('.proof-stick');
  const tableaux = $$('.scene-frame .angle');
  let lastStep = -1,
    frameWidth = 0,
    frameHeight = 0;
  function anchorHand() {
    const width = screenFrame.clientWidth,
      height = screenFrame.clientHeight;
    if (!width || !height || (width === frameWidth && height === frameHeight)) return;
    frameWidth = width;
    frameHeight = height;
    const imgWidth = Math.min(width, (height * 1122) / 1402),
      imgHeight = (imgWidth * 1402) / 1122;
    const left = (width - imgWidth) * 0.5 + imgWidth * 0.218;
    const posY =
      parseFloat(getComputedStyle($('.faces .focus')).objectPosition.split(' ')[1]) / 100;
    const top = (height - imgHeight) * (Number.isFinite(posY) ? posY : 0.5) + imgHeight * 0.624;
    screenFrame.style.setProperty('--hand-x', left + 'px');
    screenFrame.style.setProperty('--hand-y', top + 'px');
  }
  const limit = (x) => Math.min(1, Math.max(0, x));
  const eyeRow = 282 / 1024;
  let surfaceWidth = 0,
    surfaceHeight = 0,
    tissue = 0,
    forced = false,
    peelAt = 0,
    peelFrom = 0,
    exposureTimer = 0,
    beatNum = -1,
    ink = 0;
  function resetExposure() {
    clearTimeout(exposureTimer);
    exposureTimer = 0;
    forced = false;
    peelAt = 0;
    peelFrom = 0;
    tissue = 0;
    ink = 0;
    beatNum = -1;
    drawSheet(0);
    lastStep = -1;
    frameWidth = frameHeight = 0;
    for (const layer of tableaux) {
      layer.classList.remove('live');
      layer.style.removeProperty('--visible');
    }
    for (const beat of beats) {
      beat.style.removeProperty('--visible');
      beat.classList.remove('heard');
    }
    innerScene.removeAttribute('data-angle');
    classes.remove('inside-print', 'turning', 'imprint');
    pressWords.style.removeProperty('--depth');
    knuckle.hidden = true;
    knuckle.classList.remove('knocking');
  }
  function liftPaper() {
    if (state.borrowed || forced) return;
    const eyes = frontSheet.getBoundingClientRect(),
      head = $('.masthead').offsetHeight;
    if (eyes.top < head - 10 || eyes.bottom > innerHeight - 50) jump('#proof');
    forced = true;
    peelAt = performance.now();
    peelFrom = tissue;
    sounds.play('paper');
    schedule();
  }
  function eyesVisible() {
    const r = portrait.getBoundingClientRect(),
      y = r.top + r.height * eyeRow;
    return (
      r.width > 0 &&
      y > $('.masthead').offsetHeight - 3 &&
      y < innerHeight * 0.9 &&
      portrait.complete &&
      portrait.naturalWidth > 0 &&
      !document.hidden &&
      !catalog.open &&
      !restart.open
    );
  }
  function openAfter() {
    exposureTimer = 0;
    if (state.borrowed || !eyesVisible() || tissue < 0.999) return;
    state.borrowed = true;
    state.high = Math.max(state.high, 10);
    if (!gentle()) sounds.play('cut');
    const hadFocus = proofScene.contains(document.activeElement);
    paintMarks();
    save();
    if (hadFocus) $('.lift-label a').focus({ preventScroll: true });
    schedule();
  }
  // The phone adds a separate detail strip under the photograph. Drive the
  // paper edge in photo coordinates once it reaches the people, so a resize
  // never reveals the eyes just because the detail strip changed height.
  function drawSheet(r) {
    const sheet = frontSheet.getBoundingClientRect(),
      photo = portrait.getBoundingClientRect();
    const total = Math.max(1, sheet.height),
      h = photo.height,
      top = photo.top - sheet.top;
    const first = top + 0.77 * h,
      eyes = top + eyeRow * h;
    let edge;
    if (r <= 0.5) edge = total + (first - total) * r * 2;
    else if (r < 0.83) edge = first + ((eyes - first) * (r - 0.5)) / 0.33;
    else edge = eyes * (1 - (r - 0.83) / 0.17);
    const bottom = r >= 0.999 ? 101 : limit(1 - edge / total) * 100;
    const open = limit((eyes - edge) / Math.max(1, h * 0.1) + 0.5);
    tissue = r;
    surfaceWidth = frontSheet.offsetWidth;
    surfaceHeight = frontSheet.offsetHeight;
    proofScene.style.setProperty('--peeled', String(r));
    proofScene.style.setProperty('--edge-bottom', bottom + '%');
    proofScene.style.setProperty('--detail-ready', String(r >= 0.999 ? 1 : open));
  }
  function revealPhoto(height) {
    if (state.borrowed) {
      if (tissue !== 1) drawSheet(1);
      return;
    }
    const rect = proofScene.getBoundingClientRect();
    const head = $('.masthead').offsetHeight;
    const travel = Math.max(12, rect.height - proofStick.offsetHeight);
    let r = forced ? 1 : limit((head - rect.top) / (travel * 0.83));
    if (rect.bottom <= height + 3) r = 1;
    if (forced && !gentle()) {
      const t = limit((performance.now() - peelAt) / Math.max(155, 660 * (1 - peelFrom)));
      r = peelFrom + (1 - peelFrom) * t * t * (3 - 2 * t);
      if (t < 1) schedule();
    }
    if (gentle()) r = r >= 0.49 ? 1 : 0;
    if (
      tissue !== r ||
      surfaceWidth !== frontSheet.offsetWidth ||
      surfaceHeight !== frontSheet.offsetHeight
    )
      drawSheet(r);
    if (r >= 0.999 && eyesVisible()) {
      if (!exposureTimer) {
        exposureTimer = setTimeout(openAfter, gentle() ? 130 : forced ? 165 : 510);
      }
    } else {
      clearTimeout(exposureTimer);
      exposureTimer = 0;
    }
  }
  let tapTimer = 0;
  knuckle.addEventListener('click', () => {
    leaveTrace();
    if (![3, 4].includes(beatNum)) return;
    sounds.play('knock');
    if (gentle()) return;
    knuckle.classList.remove('knocking');
    void knuckle.offsetWidth;
    knuckle.classList.add('knocking');
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => knuckle.classList.remove('knocking'), 1460);
  });
  function updateExposure(height) {
    revealPhoto(height);
    if (!state.borrowed || innerScene.hidden) return;
    const region = innerScene.getBoundingClientRect(),
      inView = region.top < height && region.bottom > 0;
    const watching = inView && region.top <= height * 0.18 && region.bottom > height * 0.46;
    classes.toggle('inside-print', watching);
    if (!inView) {
      classes.remove('turning', 'imprint');
      knuckle.hidden = true;
      return;
    }
    // Each successive image gets a full reading pause. It is the album leaf that turns.
    const travel = region.height - fixedPrint.offsetHeight;
    const position = limit(-region.top / Math.max(1, travel)) * beats.length;
    anchorHand();
    // A common progress value prevents a rapid swipe from leaving a previous
    // photograph behind the next line. Backward gestures reverse the same mix.
    if (position !== lastStep) {
      lastStep = position;
      const blend = (x) => {
        const q = gentle() ? +(x >= 0) : limit(0.5 + x / 0.26);
        return q * q * (3 - 2 * q);
      };
      const second = blend(position - 1),
        third = blend(position - 3);
      const values = [1 - second, second - third, third];
      for (let j = 0; j < tableaux.length; j++) {
        const node = tableaux[j],
          alpha = values[j];
        node.classList.toggle('live', alpha > 0);
        // The lower opaque image remains until the upper print covers it.
        node.style.setProperty(
          '--visible',
          String(j < 2 && alpha > 0 && values[j + 1] > 0 ? 1 : alpha),
        );
      }
      for (let j = 0; j < beats.length; j++) {
        const left = j ? blend(position - j) : 1,
          right = j === beats.length - 1 ? 0 : blend(position - j - 1);
        beats[j].style.setProperty('--visible', String(Math.max(0, left - right)));
      }
    }
    const i = Math.min(beats.length - 1, Math.floor(position));
    knuckle.hidden = !watching || i < 3 || i > 4;
    if (i !== beatNum) {
      const old = beatNum;
      beatNum = i;
      innerScene.dataset.angle = beats[i].dataset.angle;
      for (let j = 0; j < beats.length; j++) beats[j].classList.toggle('heard', j === i);
      if (old >= 0 && i > old) {
        if (i === 4 && !gentle()) sounds.play('knock');
        if (i === 5) sounds.play('paper');
      }
    }
    const phase = limit((position - 5.32) / 0.66);
    const angle = gentle() ? (phase > 0.49 ? 1 : 0) : phase * phase * (3 - 2 * phase);
    const visible = angle < 0.5 ? angle : 1 - angle;
    screenFrame.classList.toggle('tilted', visible > 0.0001);
    screenFrame.style.setProperty('--hinge', visible * 180 + 'deg');
    screenFrame.style.setProperty('--falloff', String(1 - visible * 1.63));
    screenFrame.classList.toggle('overleaf', angle >= 0.5);
    classes.toggle('turning', watching && angle > 0.1 && angle < 0.95);
    classes.toggle('imprint', watching && angle >= 0.5);
    const now = limit((position - 6.02) / 0.64);
    ink = gentle() ? (now > 0.23 ? 1 : 0) : now;
    pressWords.style.setProperty('--depth', String(ink));
  }
  portrait.addEventListener('load', schedule);
  document.addEventListener('visibilitychange', schedule);
  for (const d of [catalog, restart]) d.addEventListener('close', schedule);
  window.addEventListener('hashchange', () => {
    if (/^#[\w-]+$/.test(location.hash)) jump(location.hash);
  });

  return {
    updateExposure,
    resetExposure,
    liftPaper,
    layout: { proofScene, innerScene, proofStick, fixedPrint, limit },
  };
}
