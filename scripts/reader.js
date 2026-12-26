/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import {
  $,
  $$,
  root,
  classes,
  movie,
  catalog,
  restart,
  endCopy,
  parts,
  compare,
  reduced,
  state,
  saving,
  save,
  announce,
  pressed,
  gentle,
  resetState,
} from './session.js?v=e23dab39df8d';
import { assets, registerPhotos } from './library.js?v=87ea9d91c8d4';
import { createMixer } from './audio/mixer.js?v=31dbf8be0ff3';
import { connectPlayers } from './players.js?v=62e46284614a';
import { watchPortrait } from './scenes/portrait.js?v=d6975b4c1f71';
import { createProjector } from './scenes/projector.js?v=cd92ad53be09';
import { createEnding } from './scenes/ending.js?v=bcd48caa0673';
import { createPrint } from './scenes/print.js?v=12eaf04bb858';
import { createRegister } from './scenes/register.js?v=e8ad40ffb6cf';
import { createRepair } from './scenes/retouch.js?v=27dd722b82df';
import { trackLayout } from './layout.js?v=d82d5d85e223';

import { bindReading } from './scenes/reading.js?v=77b9710b25bb';
import { bindAlbumTools } from './scenes/album-tools.js?v=74f2949c23fe';

registerPhotos();
let scheduling = 0,
  active = -1,
  currentTone = '';
const getActive = () => active;
const sounds = createMixer({ showPreferences });
function showPreferences() {
  const dim = gentle();
  classes.toggle('gentle', dim);
  for (const b of $$('[data-action=gentle]')) {
    pressed(b, dim);
    if (b.closest('.safety')) b.textContent = dim ? '恢复动态' : '减弱动态';
  }
  const status = sounds.status(),
    on = sounds.enabled(),
    musicOn = sounds.musicAmount() > 0;
  const loading = status === 'loading',
    retry = status === 'retry',
    audible = on && !retry && !loading;
  const caption = retry ? '重试' : loading ? '稍候' : audible ? (musicOn ? '有声' : '原声') : '';
  const label = retry
    ? '重新播放配乐'
    : loading
      ? '正在载入配乐，点按取消'
      : audible
        ? '关闭声音'
        : '开启配乐与声音';
  for (const b of $$('[data-action=sound]')) {
    pressed(b, audible);
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-busy', String(loading));
    const span = b.querySelector('span'),
      text = caption || (b.closest('.masthead') ? '配乐' : '静音');
    if (text !== span.textContent) span.textContent = text;
    b.title = label;
  }
  const fixed = sounds.deviceVolume(),
    switcher = $('.device-score'),
    option = switcher.querySelector('button');
  $('.score-control').hidden = fixed;
  switcher.hidden = !fixed;
  pressed(option, musicOn && audible);
  option.textContent = retry ? '重试' : musicOn && on ? '关闭' : '开启';
  option.setAttribute('aria-label', option.textContent + '配乐');
}
if (reduced.addEventListener) reduced.addEventListener('change', showPreferences);
const hint = $('.family .person-note');
const nightTape = $('[data-media="night"]');
function showTraces() {
  const touched = state.ended && state.knocked;
  classes.toggle('handled', touched);
  classes.toggle('knocked', state.knocked);
  classes.toggle('scorched', state.ended && state.ash);
  const intro = $('.cover-type>p');
  if (!intro.dataset.first) intro.dataset.first = intro.textContent;
  intro.textContent = !state.ended
    ? intro.dataset.first
    : touched
      ? '右边那个人脸上有个指印。我擦了好几遍。后来才看清，印子在相纸里面。'
      : '河街一百二十七户，全都来取过相片了。最末一张，右边那个人的名字，始终没人来补。';
  $('.bargain').textContent = state.ended ? '家' : '一眼';
}
function leaveTrace() {
  if (state.knocked || !state.finale) return;
  state.knocked = true;
  save();
  showTraces();
}
function paintMarks() {
  const n = state.high;
  const flags = {
    marked: n >= 3,
    named: state.named,
    cut: n >= 6,
    verified: state.verified,
    implicated: state.aware,
    borrowed: state.borrowed,
    entered: state.finale,
    ended: state.ended,
  };
  for (const [name, val] of Object.entries(flags)) classes.toggle(name, val);
  for (const el of $$('[data-late]')) el.hidden = !state.borrowed;
  for (const el of $$('[data-finale]')) el.hidden = !state.finale;
  if (state.finale) {
    if (!nightTape.hasAttribute('poster')) nightTape.poster = assets[nightTape.dataset.poster];
  } else nightTape.removeAttribute('poster');
  $('.inside-next').hidden = !state.finale;
  $('.hold-record').hidden = !state.verified;
  $('.hold-record b').textContent = state.finale
    ? '右一　未留姓名'
    : state.named
      ? '右一　许秀云'
      : '右一　妈妈';
  $('.cameo').hidden = !state.named;
  renderPrintDesk();
  tools.refresh();
  showRepair();
  showTraces();
  invalidatePlates();
  const r = $('#resume');
  r.hidden = n < 1;
  if (n) {
    const dest = state.ended
      ? '#c12'
      : state.finale
        ? state.aware
          ? '#after-print'
          : '#night-reel'
        : state.borrowed && n <= 10
          ? '#project'
          : state.aligned && !state.sent
            ? '#retouch'
            : '#c' + n;
    r.href = dest;
    r.textContent =
      '书签　' +
      (dest === '#night-reel'
        ? '九月十七日　夜'
        : dest === '#after-print'
          ? '录音带　B 面'
          : dest === '#project'
            ? '最后十秒'
            : dest === '#retouch'
              ? '修复稿'
              : $(dest + (dest === '#c1' ? ' .first h2' : ' h2')).textContent);
  }
  for (const b of $$('[data-print]')) pressed(b, b.dataset.print === state.view);
  reading.mark();
}
function setPage(n) {
  const pages = $$('[data-turn]');
  const current = pages.filter((el) => Number(el.dataset.turn) <= n).pop();
  for (const link of pages.concat($$('.menu-list a'))) {
    if (link === current || link.getAttribute('href') === '#c' + n)
      link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const levels = n >= 6 && n <= 11;
  classes.toggle('pinned', levels);
  classes.toggle('closed-in', n >= 8 && n <= 11);
  if (active !== -1 && n === 11 && n > active) sounds.play('fan');
  active = n;
  root.dataset.chapter=String(n);
}
function showTone(t) {
  if (currentTone === t) return;
  currentTone = t;
  const dark = ['dusk', 'night', 'black'].includes(t);
  classes.toggle('night-skin', dark);
  root.dataset.tone = t;
  $('meta[name=theme-color]').setAttribute('content', dark ? '#111713' : '#efe2c6');
}
function flipPhoto(btn, force) {
  const node = btn.closest('.reversible'),
    target = force == null ? !node.classList.contains('turn') : force;
  node.classList.toggle('turn', target);
  pressed(btn, target);
  btn.querySelector('span').textContent = target ? '相片正面' : '背面题字';
  node.querySelector('.paper-back').setAttribute('aria-hidden', String(!target));
  node.querySelector('img').setAttribute('aria-hidden', String(target));
  const face = node.querySelector('.print-front,.cropped');
  if (face) face.inert = target;
  const draft = node.querySelector('.person-note');
  if(draft){
    if(target)draft.textContent='相纸背面';
    else if(!state.verified)draft.textContent=emptyHint;
    else draft.textContent=state.finale?'右一　未留姓名':state.named?'右一　许秀云　　圈记未擦':'右一　妈妈　　圈好了。';
    draft.classList.toggle('on-back',target);
  }
  if (force == null) sounds.play('paper');
}
const compareLine = $('[data-line="53"]');
let printBlend = -1,
  comparePhase = 0;
function comparePosition() {
  const bounds = compare.getBoundingClientRect();
  const top = Math.max($('.masthead').offsetHeight, bounds.top);
  const stacked = getComputedStyle(compare.closest('.paired')).display !== 'grid';
  const baseline = stacked
    ? Math.min(innerHeight * 0.77, Math.max(top, bounds.bottom + 24))
    : $('.masthead').offsetHeight;
  const band = Math.max(42, (innerHeight - baseline) * 0.38);
  return {
    phase: (baseline + band * 1.13 - compareLine.getBoundingClientRect().top) / band + 0.5,
    band,
  };
}
function showCompare() {
  const auto = state.view === 'auto';
  comparePhase = comparePosition().phase;
  const progress = Math.max(0, Math.min(1, comparePhase));
  const mix = auto
    ? gentle()
      ? +(progress >= 0.5)
      : progress * progress * (3 - 2 * progress)
    : +(state.view === 'last');
  const switched = compare.classList.contains('later');
  const last = mix >= (auto ? (switched ? 0.44 : 0.56) : 0.5);
  compare.classList.toggle('manual', !auto);
  if (printBlend !== mix) {
    printBlend = mix;
    compare.style.setProperty('--reprint', String(mix));
  }
  if (compare.classList.contains('later') !== last) {
    compare.classList.toggle('later', last);
    $('#printYear').textContent = last ? '2025.09' : '2006.09';
    if (active === 5 && !auto) sounds.play('paper');
  }
}
const clue = $('#record-b .phrase:last-child'),
  backprint = $('.backprint');
function soundScene() {
  if (movie.open) return;
  const room = ending.quiet
    ? 'mute'
    : state.ended
      ? 'back'
      : active === 10 && state.borrowed
        ? 'room'
        : active;
  sounds.space(room);
}
const underPalm = $('[data-foley="door"]');
let playedAnswer = false;
function storySound(h) {
  if (active !== 6 || movie.open || catalog.open || document.hidden) return;
  const r = underPalm.getBoundingClientRect();
  if (r.top > h) return;
  if (!playedAnswer && r.top < h * 0.78 && r.bottom > $('.masthead').offsetHeight) {
    playedAnswer = true;
    if (!gentle()) sounds.play('knock');
  }
}
// Reserve the paper leaves still inside the envelope. Appending them must
// never send the reading mark backwards under the reader's finger.
function readingProgress(y, h) {
  const base = $(state.sent ? '#c10' : '#c9').getBoundingClientRect();
  const edge = base.top + y + base.height + (state.sent ? 0 : Math.max(1160, h * 2));
  if (y <= edge) return (0.68 * y) / Math.max(1, edge);
  if (!state.borrowed)
    return 0.68 + 0.045 * limit((y - edge) / Math.max(1, root.scrollHeight - h - edge));
  const room = $('#inside').getBoundingClientRect();
  const shift = room.bottom + y - h;
  if (y <= shift || !state.finale)
    return 0.68 + 0.165 * limit((y - edge) / Math.max(1, shift - edge));
  return 0.845 + 0.155 * limit((y - shift) / Math.max(1, root.scrollHeight - h - shift));
}
function repaint() {
  scheduling = 0;
  const height = innerHeight;
  measurePlates();
  if (turningLayout()) return;
  restoreReading(height);
  const y = Math.max(0, scrollY),
    cursor = height * 0.43;
  const part =
    parts.filter((el) => !el.hidden && el.getBoundingClientRect().top <= cursor).pop() || parts[0];
  const n = Number(part.dataset.n || 10);
  if (active !== n) setPage(n);
  showTone(part.dataset.tone);
  reading.update(part,n);
  classes.toggle('has-scrolled', y > height * 0.69);
  classes.toggle('at-end', root.scrollHeight - y - height < 235);
  root.style.setProperty('--progress', String(readingProgress(y, height)));
  let change = false;
  if (n > state.high) {
    state.high = n;
    change = true;
  }
  if (state.finale && !state.aware && clue.getBoundingClientRect().top < height * 0.79) {
    state.aware = true;
    change = true;
  }
  if (state.finale && !state.ended && backprint.getBoundingClientRect().top < height * 0.84) {
    state.ended = true;
    state.aware = true;
    change = true;
  }
  if (change) {
    paintMarks();
    save();
  }
  updateCoda(height);
  soundScene();
  storySound(height);
  showCompare();
  updateExposure(height);
  alignPrintedLines();
  lidScene.track(height, y);
  if (!movie.open && !catalog.open && !restart.open && !endCopy.open)
    rememberReading(part, height, Math.max(0, scrollY));
}
function schedule() {
  if (!scheduling) scheduling = requestAnimationFrame(repaint);
}
function focusReadingAnchor(dest) {
  const added = !dest.matches('a[href],button,[tabindex],input,summary');
  if (added) {
    dest.tabIndex = -1;
    dest.addEventListener('blur', () => dest.removeAttribute('tabindex'), { once: true });
  }
  dest.focus({ preventScroll: true });
}
function jump(hash, smooth = false, focus = false) {
  let dest = document.getElementById(hash.slice(1));
  if (!dest) return;
  forgetPosition();
  if (!state.borrowed && dest.closest('[data-late],[data-finale]')) dest = currentWork();
  else if (!state.finale && dest.closest('[data-finale]')) dest = $('#c11');
  else if (state.finale && !state.aware && dest.closest('#c12,#paper-turn,#end,#last-light'))
    dest = $('#night-reel');
  if (dest.closest('#proof,#c10') && !state.sent) dest = currentWork();
  if (dest.closest('#retouch') && !state.named) dest = review;
  if (dest.closest('#review') && review.hidden) dest = state.named ? repairTable : currentWork();
  if (dest.hidden || dest.closest('[hidden]')) return;
  if (focus) focusReadingAnchor(dest);
  const padding = reading.landing(dest) || ($('.masthead').offsetHeight - (hash === '#cover' ? 0 : 2));
  const top = dest.getBoundingClientRect().top + scrollY - padding;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth && !gentle() ? 'smooth' : 'auto' });
  if (!smooth || gentle()) repaint();
}
function openSheet(dialog) {
  dialog.showModal();
  if (ending.inView) haltCoda();
  if (dialog === catalog) {
    const here = $('.menu-list [aria-current]');
    if (here) {
      const a = here.getBoundingClientRect(),
        b = dialog.getBoundingClientRect();
      if (a.bottom > b.bottom - 12 || a.top < b.top) here.scrollIntoView({ block: 'nearest' });
    }
  }
}
function clearAlbum() {
  if (restart.open) restart.close();
  resetMedia();
  resetExposure();
  resetCoda();
  resetPrintDesk();
  resetRepair();
  lidScene.reset();
  sounds.stop();
  sounds.restartMusic();
  resetState();
  tools.reset();
  reading.reset();
  playedAnswer = false;
  for (const b of $$('[data-action=reverse]')) flipPhoto(b, false);
  for (const b of $$('.person')) pressed(b, false);
  const chair = $('[data-action=inspect-chair]');
  if (chair.classList.contains('near-chair')) action(chair);
  $('.invitation').open = true;
  $('.river-view').open = false;
  hint.textContent = emptyHint;
  $('#screening span').textContent = '放映';
  if (location.hash)
    try {
      history.replaceState(null, '', location.href.split('#')[0]);
    } catch {}
  paintMarks();
  jump('#cover');
  save();
  repaint();
  announce('相簿已还原');
}
async function action(b) {
  switch (b.dataset.action) {
    case 'sound':
      try {
        await sounds.toggle();
        showPreferences();
      } catch {
        announce('此浏览器暂时无法播放声音');
      }
      break;
    case 'music':
      if (sounds.status() === 'retry') sounds.toggle();
      else if (!sounds.enabled() || !sounds.musicAmount()) sounds.musicLevel(0.62);
      else sounds.musicLevel(0);
      displayVolume();
      showPreferences();
      break;
    case 'gentle':
      state.gentle = !gentle();
      save();
      showPreferences();
      schedule();
      break;
    case 'toc':
      pauseMedia();
      openSheet(catalog);
      break;
    case 'close':
      b.closest('dialog').close();
      break;
    case 'reset':
      if (catalog.open) catalog.close();
      openSheet(restart);
      break;
    case 'fresh':
      clearAlbum();
      break;
    case 'reverse':
      flipPhoto(b);
      break;
    case 'merge':
    case 'before':
    case 'after':
    case 'send-print':
      doRepair(b.dataset.action, b);
      break;
    case 'lift':
      liftPaper();
      break;
    case 'retry':
      retryExposure();
      break;
    case 'read-print':
      liftPaper(true);
      break;
    case 'inspect-chair': {
      const zoomed = b.classList.toggle('near-chair');
      b.querySelector('.chair-hint').textContent = zoomed ? '－ 看全照' : '＋ 放大木椅';
      b.setAttribute('aria-label', zoomed ? '看周家全照' : '放大周家门边的椅子');
      pressed(b, zoomed);
      sounds.play('paper');
      break;
    }
    case 'loupe':
      toggleLoupe();
      break;
    case 'transcript':
      jump('#c11', false, true);
      break;
    case 'freeze':
      interruptFilm();
      break;
    case 'project':
      beginFilm();
      break;
    case 'continue':
      continueFilm();
      break;
    case 'skip':
      finishFilm(false);
      break;
    case 'next':
      finishFilm(true);
      break;
  }
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('a,button');
  if (!el) return;
  if (el === innerNext) {
    ev.preventDefault();
    nextShot();
    return;
  }
  if (el.matches('a[href^="#"]') && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
    ev.preventDefault();
    if (catalog.open) catalog.close();
    if (el.matches('.folio-entry')) {
      sounds.enter();
      showPreferences();
    }
    const h = el.getAttribute('href');
    jump(h, h === '#c1' && scrollY < 220, ev.detail === 0);
    return;
  }
  if (el.classList.contains('cue-listen') || el.classList.contains('type-choice')) return;
  if (el.dataset.print) {
    state.view = el.dataset.print;
    paintMarks();
    showCompare();
    save();
    return;
  }
  if (el.dataset.face != null) {
    chooseSeat(el);
    return;
  }
  if (el.dataset.name != null) {
    chooseName(el);
    return;
  }
  if (el.dataset.plate) {
    selectPlate(el.dataset.plate);
    return;
  }
  if (el.dataset.action) action(el);
});
const volumeSlider = $('#score-amount'),
  volumeReadout = $('#score-level');
function displayVolume() {
  const percent = Math.round(sounds.musicAmount() * 100);
  volumeSlider.value = String(percent);
  volumeSlider.style.setProperty('--played', percent + '%');
  volumeReadout.textContent = percent ? percent + '%' : '关';
  volumeSlider.setAttribute('aria-valuetext', percent ? percent + '%' : '关闭配乐');
}
volumeSlider.addEventListener('input', () => {
  sounds.musicLevel(+volumeSlider.value / 100);
  displayVolume();
  showPreferences();
});
displayVolume();
for (const panel of [catalog, restart, endCopy]) {
  panel.addEventListener('close', schedule);
  panel.addEventListener('click', (ev) => {
    if (ev.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)
      panel.close();
  });
}
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule, { passive: true });
window.addEventListener('pageshow', schedule);
if (window.visualViewport) {
  visualViewport.addEventListener('resize', schedule, { passive: true });
  visualViewport.addEventListener('scroll', schedule, { passive: true });
}
document.fonts.ready.then(schedule);
if ('ResizeObserver' in window) new ResizeObserver(schedule).observe($('main'));
if (!saving)
  $('.fine').textContent =
    '虚构影像故事，含惊悚画面。减弱动态可略过突然贴近的脸。浏览器没有开放存储，本次痕迹只在当前页保留。';
function startAlbum() {
  showPreferences();
  paintMarks();
  if (location.hash && /^#[\w-]+$/.test(location.hash)) jump(location.hash);
  repaint();
}

// Connect every scene before restoring a saved chapter or following a deep link.
const { resetMedia, pauseMedia } = connectPlayers({ sounds, paintMarks, showPreferences });
const lidScene = watchPortrait({ schedule, getActive });
const { beginFilm, continueFilm, finishFilm, interruptFilm } = createProjector({
  sounds,
  pauseMedia,
  jump,
  getActive,
});
const ending = createEnding({
  sounds,
  pauseMedia,
  showTraces,
  soundScene,
  leaveTrace,
  schedule,
  openSheet,
});
const { updateCoda, haltCoda, resetCoda, imageReady } = ending;
const { updateExposure, resetExposure, liftPaper, retryExposure, innerNext, nextShot, layout } =
  createPrint({
    sounds,
    jump,
    schedule,
    paintMarks,
    leaveTrace,
    imageReady,
    forgetPosition: () => forgetPosition(),
  });
const { limit } = layout;
const {
  measurePlates,
  turningLayout,
  restoreReading,
  alignPrintedLines,
  rememberReading,
  invalidatePlates,
  forgetPosition,
} = trackLayout({ schedule, getPhase: () => comparePhase, comparePosition, layout });
const {
  emptyHint,
  renderPrintDesk,
  review,
  resetPrintDesk,
  toggleLoupe,
  chooseSeat,
  chooseName,
  selectPlate,
} = createRegister({ sounds, schedule, paintMarks, forgetPosition });
const { showRepair, currentWork, repairTable, resetRepair, doRepair } = createRepair({
  sounds,
  review,
  paintMarks,
  jump,
});
const reading = bindReading({ invalidatePlates, schedule, forgetPosition });
const tools = bindAlbumTools({ sounds, chooseSeat, selectPlate, toggleLoupe, schedule, invalidatePlates });
// Keep the attribution readable even on the smallest screens without moving the story.
const rightsNote = catalog.querySelector('.author-note');
rightsNote.addEventListener('toggle', () => {
  if (!catalog.open || !rightsNote.open) return;
  const rect = rightsNote.getBoundingClientRect(),
    top = catalog.getBoundingClientRect().top;
  if (rect.height > catalog.clientHeight - 50) catalog.scrollTop += rect.top - top - 22;
  else catalog.scrollTop = catalog.scrollHeight;
});
catalog.addEventListener('close', () => {
  rightsNote.open = false;
});
const pendingView = compare.getAttribute('data-pending-print');
if (['first', 'last', 'auto'].includes(pendingView)) state.view = pendingView;
compare.removeAttribute('data-pending-print');
startAlbum();
classes.add('reader-ready');
classes.remove('reader-late');
