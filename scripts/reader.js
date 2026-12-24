import {
  $,
  $$,
  root,
  classes,
  movie,
  catalog,
  restart,
  parts,
  compare,
  reduced,
  narrow,
  state,
  saving,
  save,
  announce,
  pressed,
  gentle,
  resetState,
} from './session.js';
import { assets, registerPhotos, warmFinalPhotos } from './library.js';
import { createMixer } from './audio/mixer.js';
import { connectPlayers } from './players.js';
import { watchPortrait } from './scenes/portrait.js';
import { createProjector } from './scenes/projector.js';
import { createEnding } from './scenes/ending.js';
import { createPrint } from './scenes/print.js';
import { trackLayout } from './layout.js';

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
const firstPrint = $('.family .print-front img'),
  hint = $('.person-note');
const finalLine = $('#c12 [data-line="140"]');
const nightTape = $('[data-media="night"]');
let finalTimer = 0;
function canReadTail() {
  if (
    !state.borrowed ||
    state.finale ||
    movie.open ||
    catalog.open ||
    restart.open ||
    document.hidden
  )
    return false;
  const r = finalLine.getBoundingClientRect();
  return r.height > 0 && r.bottom <= innerHeight - 14 && r.top >= $('.masthead').offsetHeight - 2;
}
function openTail() {
  finalTimer = 0;
  if (!canReadTail()) return;
  state.finale = true;
  state.high = 12;
  paintMarks();
  save();
  schedule();
}
function checkTail() {
  if (canReadTail()) {
    if (!finalTimer) finalTimer = setTimeout(openTail, 300);
  } else if (finalTimer) {
    clearTimeout(finalTimer);
    finalTimer = 0;
  }
}
// Both negatives measure 1536 x 1024. These are positions *on the negative*,
// independent of the mount, its border, the label, or the viewport.
const origFace = [
  ['外公', '左一', 350, 283, 424],
  ['外婆', '左二', 533, 321, 448],
  ['林禾，八岁', '中间', 754, 284, 410],
  ['爸爸', '右二', 874, 91, 217],
  ['妈妈，许秀云', '右一', 1145, 282, 426],
];
const faceLayout = [
  ['外公', '左一', 350, 283, 424],
  ['外婆', '左二', 533, 321, 448],
  // Keep the two lapel markers clear of the child's face on the second print.
  ['林禾，八岁', '中间', 754, 284, 410],
  ['爸爸', '后排左', 632, 91, 216],
  ['姓名未留', '右一', 1163, 298, 449],
  ['许秀云', '后排右', 876, 145, 252],
];
function registerPerson(b, row) {
  const [name, label, x, eyes, point] = row;
  const top = Math.max(0, eyes - 76),
    height = point + 72 - top;
  b.dataset.person = name;
  b.setAttribute('aria-label', label + '，' + name);
  b.style.left = (x / 1536) * 100 + '%';
  b.style.top = (top / 1024) * 100 + '%';
  b.style.height = (height / 1024) * 100 + '%';
  b.style.setProperty('--dot-y', ((point - top) / height) * 100 + '%');
}
const emptyHint = '靠门这位，你还认得吗？';
let applied = null;
function personNote(b) {
  const prefix = b.getAttribute('aria-label').split('，')[0];
  hint.textContent = prefix + '　' + b.dataset.person;
}
function showTraces() {
  const touched = state.ended && state.knocked;
  classes.toggle('handled', touched);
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
  if (state.knocked || !state.borrowed) return;
  state.knocked = true;
  save();
  showTraces();
}
function setFamily(removed) {
  if (applied === removed) return;
  applied = removed;
  firstPrint.dataset.art = removed ? '14' : '2';
  firstPrint.src = assets[removed ? 14 : 2];
  firstPrint.alt = removed
    ? '门边的椅子上坐了另一个人。原来的圈还在。'
    : '河街林家五人，右侧的母亲双眼闭着，女孩穿着红皮鞋。';
  $('.family figcaption span').textContent = removed
    ? '林家合影　交付印相'
    : '林家合影　第一张印相';
  $('.family figcaption time').textContent = removed ? '2026.09.17' : '2006.09.17';
  const cover = $('.street .mount img'),
    stamp = $('.street .reissue');
  cover.dataset.art = removed ? '14' : '1';
  cover.src = assets[removed ? 14 : 1];
  cover.alt = removed
    ? '周家那张相片已经换成了林家，右侧多了一只按着相纸的手。'
    : '河街周家全家福，椅子上搭着一件旧褂。';
  stamp.textContent = removed ? '原样交付' : '重洗 127';
  $('.street figcaption span').textContent = removed
    ? '第一二七户　林家，五口。到齐。'
    : '河街十二号　周家门口';
  $('.street figcaption time').textContent = removed ? '2026.09' : '2006.09';
  const people = removed ? faceLayout : origFace;
  for (const b of $$('.person')) {
    const row = people[+b.dataset.face];
    b.hidden = !row;
    pressed(b, false);
    if (!row) continue;
    registerPerson(b, row);
  }
  if (removed || state.verified) {
    const b = $('.person[data-face="4"]');
    pressed(b, true);
    personNote(b);
  } else hint.textContent = emptyHint;
}
function paintMarks() {
  const n = state.high;
  for (const [name, val] of Object.entries({
    marked: n >= 3,
    named: n >= 5,
    cut: n >= 6,
    verified: state.verified,
    implicated: state.aware,
    borrowed: state.borrowed,
    ended: state.ended,
  })) {
    classes.toggle(name, val);
  }
  for (const el of $$('[data-late]')) el.hidden = !state.borrowed;
  if (state.borrowed) warmFinalPhotos(state.finale);
  for (const el of $$('[data-finale]')) el.hidden = !state.finale;
  if (state.finale) {
    if (!nightTape.hasAttribute('poster')) nightTape.poster = assets[nightTape.dataset.poster];
  } else nightTape.removeAttribute('poster');
  $('.hold-record').hidden = !state.verified && !state.ended;
  $('.hold-record b').textContent = state.ended ? '右一　未留姓名' : '右一　许秀云';
  $('.cameo').hidden = !state.verified;
  $('.proof-lift').disabled = state.borrowed;
  $('.proof-lift').setAttribute(
    'aria-label',
    state.borrowed ? '清样，许秀云睁开了双眼' : '揭开衬纸，看看清样',
  );
  $('.lift-label button').hidden = state.borrowed;
  $('.lift-label a').hidden = !state.borrowed;
  $('.lift-label a').setAttribute('aria-label', '翻过清样');
  setFamily(state.ended);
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
          : '#c' + n;
    r.href = dest;
    r.textContent =
      '书签　' +
      (dest === '#night-reel'
        ? '九月十七日　夜'
        : dest === '#after-print'
          ? '给看样的人听'
          : dest === '#project'
            ? '最后十秒'
            : $(dest + (dest === '#c1' ? ' .first h2' : ' h2')).textContent);
  }
  for (const b of $$('[data-print]')) pressed(b, b.dataset.print === state.view);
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
  if (active !== -1 && n === 6 && n > active && !gentle()) sounds.play('knock');
  if (active !== -1 && n === 11 && n > active) sounds.play('fan');
  active = n;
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
  const last = mix >= 0.5;
  compare.classList.toggle('manual', !auto);
  if (printBlend !== mix) {
    printBlend = mix;
    compare.style.setProperty('--reprint', String(mix));
  }
  if (compare.classList.contains('later') !== last) {
    compare.classList.toggle('later', last);
    $('#printYear').textContent = last ? '2025.09' : '2006.09';
    if (active === 5) sounds.play('paper');
  }
}
const clue = $('#record-b .phrase:nth-child(4)'),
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
function repaint() {
  scheduling = 0;
  const height = innerHeight;
  measurePlates();
  restoreReading(height);
  const y = Math.max(0, scrollY),
    cursor = height * 0.43;
  const part =
    parts.filter((el) => !el.hidden && el.getBoundingClientRect().top <= cursor).pop() || parts[0];
  const n = Number(part.dataset.n || 10);
  if (active !== n) setPage(n);
  showTone(part.dataset.tone);
  classes.toggle('has-scrolled', y > height * 0.69);
  classes.toggle('at-end', root.scrollHeight - y - height < 235);
  root.style.setProperty(
    '--progress',
    String(Math.min(1, y / Math.max(1, root.scrollHeight - height))),
  );
  let change = false;
  if (n > state.high) {
    state.high = n;
    change = true;
  }
  if (state.finale && !state.aware && clue.getBoundingClientRect().top < height * 0.58) {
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
  showCompare();
  updateExposure(height);
  alignPrintedLines();
  checkTail();
  lidScene.track(height, y);
  if (!movie.open && !catalog.open && !restart.open)
    rememberReading(part, height, Math.max(0, scrollY));
}
function schedule() {
  if (!scheduling) scheduling = requestAnimationFrame(repaint);
}
function jump(hash, smooth = false) {
  let dest = document.getElementById(hash.slice(1));
  if (!dest) return;
  forgetPosition();
  if (!state.borrowed && dest.closest('[data-late],[data-finale]')) dest = $('#c10');
  else if (!state.finale && dest.closest('[data-finale]')) dest = $('#c12');
  else if (state.finale && !state.aware && ['#inside', '#end', '#last-light'].includes(hash))
    dest = $('#night-reel');
  const top =
    dest.getBoundingClientRect().top +
    scrollY -
    $('.masthead').offsetHeight +
    (hash === '#cover' ? 0 : 2);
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
  lidScene.reset();
  sounds.stop();
  sounds.restartMusic();
  resetState();
  for (const b of $$('[data-action=reverse]')) flipPhoto(b, false);
  for (const b of $$('.person')) pressed(b, false);
  $('.invitation').open = false;
  hint.textContent = emptyHint;
  applied = null;
  $('#screening span').textContent = '放映';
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
    case 'lift':
      liftPaper();
      break;
    case 'transcript':
      jump('#c11');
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
  if (el.matches('a[href^="#"]') && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
    ev.preventDefault();
    if (catalog.open) catalog.close();
    if (el.matches('.folio-entry')) {
      sounds.enter();
      showPreferences();
    }
    const h = el.getAttribute('href');
    jump(h, h === '#c1' && scrollY < 220);
    return;
  }
  if (el.dataset.print) {
    state.view = el.dataset.print;
    paintMarks();
    showCompare();
    save();
    return;
  }
  if (el.dataset.face != null) {
    for (const dot of $$('.person')) pressed(dot, dot === el);
    if (el.dataset.face === '4' && !state.ended && !state.verified) {
      const spread = el.closest('.paired'),
        top = spread.getBoundingClientRect().top;
      state.verified = true;
      save();
      paintMarks();
      const moved = spread.getBoundingClientRect().top - top;
      if (Math.abs(moved) > 0.6) scrollBy(0, moved);
      schedule();
    }
    personNote(el);
    sounds.play('paper');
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
for (const panel of [catalog, restart]) {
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

// Keep observers, dialogs and the photo layers ready before restoring a chapter.
const { resetMedia, pauseMedia } = connectPlayers({ sounds, paintMarks, showPreferences });
const lidScene = watchPortrait({ schedule, getActive });
const { beginFilm, continueFilm, finishFilm } = createProjector({
  sounds,
  pauseMedia,
  jump,
  getActive,
});
const ending = createEnding({ sounds, pauseMedia, showTraces, soundScene, leaveTrace, schedule });
const { updateCoda, haltCoda, resetCoda } = ending;
const { updateExposure, resetExposure, liftPaper, layout } = createPrint({
  sounds,
  jump,
  schedule,
  paintMarks,
  leaveTrace,
});
const {
  measurePlates,
  restoreReading,
  alignPrintedLines,
  rememberReading,
  invalidatePlates,
  forgetPosition,
} = trackLayout({ schedule, getPhase: () => comparePhase, comparePosition, layout });
startAlbum();
