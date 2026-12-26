/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { $, $$, state, pressed, save } from '../session.js?v=2f4964682cfc';
import { assets } from '../library.js?v=73b664bedbf0';
export function createRegister({ sounds, schedule, paintMarks, forgetPosition }) {
  // Both negatives measure 1536 x 1024. These are positions *on the negative*,
  // independent of the mount, its border, the label, or the viewport.
  const origFace = [
    ['外公', '左一', 350, 283, 424],
    ['外婆', '左二', 533, 321, 448],
    ['林禾，八岁', '中间', 754, 284, 410],
    ['爸爸', '右二', 874, 91, 217],
    ['妈妈', '右一', 1145, 282, 426],
  ];
  const faceLayout = [
    ['外公', '左一', 350, 283, 424],
    ['外婆', '左二', 533, 321, 448],
    // Keep the two lapel markers clear of the child's face on the second print.
    ['林禾，八岁', '中间', 754, 284, 410],
    ['爸爸', '后排左', 632, 91, 216],
    ['未留姓名', '右一', 1163, 298, 449],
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
  const emptyHint = '点一下要修的人，替我留个圈。';
  let applied = null;

  // The album, the name slip and the spare copy all refer to one seat.
  // A page number, a flip or a wrong choice can never leave a pencil circle.
  const registers = $$('[data-register]'),
    review = $('#review'),
    zhou = $('#zhou-pair');
  let keepReview = false;
  function setPhoto(img, id, description) {
    if (img.dataset.art !== id) {
      img.dataset.art = id;
      img.src = assets[id];
    }
    img.alt = description;
  }
  function setStreet() {
    const changed = state.ended;
    setPhoto(
      $('.street .mount img'),
      changed ? '14' : '1',
      changed
        ? '封面上换成了林家。门边有人抬起一只手，按着相纸。'
        : '父亲站在河边，拍下爷爷给周家三口照相的情景。木椅上搭着蓝褂。',
    );
    $('.street .reissue').textContent = changed ? '无底片' : '春和印相';
    $('.street figcaption span').textContent = changed
      ? '第 127 户　林家，五口。到齐。'
      : '河街十二号　周家门口';
    $('.street figcaption time').textContent = changed ? '2026.09' : '2006.09';
  }
  function registerMarks(box) {
    const changed = state.finale,
      people = changed ? faceLayout : origFace;
    const book = box.classList.contains('family');
    const writing = box.querySelector('.person-note');
    const photo = box.querySelector('.seat-print');
    setPhoto(
      photo,
      changed ? '14' : '2',
      changed
        ? '铅笔圈还在门边。圈里的人左手贴着相纸，看不清脸。'
        : '林家五口。最右边的女人穿碎花衫，闭着眼。',
    );
    for (const b of box.querySelectorAll('.person')) {
      const row = people[+b.dataset.face];
      b.hidden = !row || (!book && state.verified);
      if (!row) continue;
      registerPerson(b, row);
      pressed(b, state.verified && b.dataset.face === '4');
    }
    writing.textContent = !state.verified
      ? emptyHint
      : changed
        ? '右一　未留姓名'
        : state.named
          ? '右一　许秀云　　圈记未擦'
          : '右一　妈妈　　圈好了。';
    writing.hidden = !book && state.verified;
    if (book) {
      box.querySelector('figcaption span').textContent = changed
        ? '林家合影　清样'
        : '林家合影　初印';
      box.querySelector('figcaption time').textContent = changed ? '2026.09.17' : '2006.09.17';
      box.querySelector('.paper-back div span').textContent = changed
        ? state.ended
          ? '谢谢你'
          : ''
        : '妈妈';
      box.querySelector('.paper-back time').hidden = changed;
      box.querySelector('.paper-back small').hidden = changed;
      box.querySelector('.paper-back time').textContent = changed
        ? '二○二六年九月十七日'
        : '二○○六年九月十七日';
      return;
    }
    const names = box.querySelector('.name-line'),
      info = box.querySelector('.name-note');
    box.querySelector('figcaption small').textContent = changed
      ? '后排　林建明　许秀云'
      : '后排　林建明';
    names.hidden = info.hidden = !state.verified;
    box.querySelector('.guide-tick').hidden = true;
    for (const b of names.querySelectorAll('button')) {
      const right = b.dataset.name === '4';
      pressed(b, state.named && right);
      if (right) b.textContent = changed ? '未留姓名' : '许秀云';
    }
    info.textContent = changed
      ? '右一　未留姓名。铅笔圈还是我画的。'
      : state.named
        ? '右一　许秀云。跟圈里的对上了。'
        : '点一下妈妈的名字，跟圈里的人对一对。';
  }
  function renderPrintDesk() {
    const sig = [
      state.verified,
      state.named,
      state.aligned,
      state.sent,
      state.borrowed,
      state.finale,
      state.ended,
    ].join('|');
    if (sig === applied) return;
    applied = sig;
    for (const box of registers) registerMarks(box);
    setStreet();
    review.hidden = state.named && (!keepReview || state.sent);
    $('.back-to-proof').hidden = !state.named;
    $('#proof').hidden = !state.sent;
    const door = $('.proof-lift');
    door.disabled = state.borrowed;
    door.setAttribute(
      'aria-label',
      state.borrowed ? '初样，许秀云睁着眼望向我' : '查看右一的局部，看看补过的眼睛',
    );
    $('.uncovered').alt = state.borrowed ? '原先紧闭的眼睛睁开了。她正朝我笑。' : '';
    $('.lift-label button').hidden = state.borrowed;
    $('.lift-label a').hidden = !state.borrowed;
    if (state.borrowed) $('#proof').classList.add('show-paper');
  }
  function noteSeat(b) {
    const n = b.dataset.face;
    const line = b.closest('figure').querySelector('.person-note');
    const who = b.getAttribute('aria-label').replace('，', '　');
    line.textContent =
      n === '4'
        ? state.finale
          ? '右一　未留姓名'
          : state.named
            ? '右一　许秀云　　圈记未擦'
            : '右一　妈妈　　圈好了。'
        : state.verified
          ? who + '。圈记还在右一。'
          : who + '。再看看靠门的那一位。';
  }
  function keepInPlace(node, change) {
    const oldY = node.getBoundingClientRect().top;
    change();
    forgetPosition();
    const delta = node.getBoundingClientRect().top - oldY;
    if (Math.abs(delta) > 0.5) scrollBy(0, delta);
    schedule();
  }
  function chooseSeat(el) {
    const box = el.closest('[data-register]');
    if (!box || el.hidden || box.closest('[hidden]') || box.classList.contains('turn')) return;
    for (const dot of box.querySelectorAll('.person'))
      pressed(dot, state.verified && dot.dataset.face === '4');
    if (el.dataset.face === '4' && !state.verified) {
      keepInPlace(box, () => {
        state.verified = true;
        save();
        paintMarks();
      });
      if (!box.classList.contains('family'))
        box.querySelector('[data-name]').focus({ preventScroll: true });
    }
    noteSeat(el);
    sounds.play('paper');
  }
  function chooseName(el) {
    const box = el.closest('[data-register]');
    if (!box || !state.verified || el.closest('[hidden]')) return;
    const index = +el.dataset.name,
      correct = index === 4;
    const row = (state.finale ? faceLayout : origFace)[index];
    const mark = box.querySelector('.guide-tick'),
      note = box.querySelector('.name-note');
    mark.hidden = correct;
    mark.style.left = (row[2] / 1536) * 100 + '%';
    mark.style.top = ((row[3] + 98) / 1024) * 100 + '%';
    if (!correct) {
      note.textContent =
        el.textContent +
        '在' +
        row[1] +
        '。' +
        (state.finale ? '右边的名字已经擦掉了。' : '再核一下右一的名字。');
    } else if (!state.named) {
      keepReview = !!el.closest('#review');
      keepInPlace(box, () => {
        state.named = true;
        save();
        paintMarks();
      });
    } else registerMarks(box);
    sounds.play('paper');
  }
  function selectPlate(which, silent = false) {
    const box = which === 'box';
    zhou.querySelector('.box-print').hidden = !box;
    zhou.querySelector('.father-print').hidden = box;
    for (const tab of zhou.querySelectorAll('[data-plate]'))
      pressed(tab, tab.dataset.plate === which);
    zhou.querySelector('figcaption span').textContent = box
      ? '河街十二号　春和印相'
      : '河街十二号　周家';
    if (!silent) sounds.play('paper');
  }
  function toggleLoupe(force) {
    const zoom = force == null ? !zhou.classList.contains('zoomed') : force;
    const btn = zhou.querySelector('[data-action=loupe]');
    zhou.classList.toggle('zoomed', zoom);
    pressed(btn, zoom);
    btn.setAttribute('aria-label', zoom ? '看整张合影' : '放大门边木椅');
    zhou.querySelector('.loupe-icon span').textContent = zoom ? '看全照' : '看椅子';
    if (force == null) sounds.play('paper');
  }
  function resetPrintDesk() {
    keepReview = false;
    applied = null;
    selectPlate('father', true);
    toggleLoupe(false);
  }

  return {
    emptyHint,
    renderPrintDesk,
    review,
    resetPrintDesk,
    toggleLoupe,
    chooseSeat,
    chooseName,
    selectPlate,
  };
}
