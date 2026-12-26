/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { $, state, pressed, save, gentle } from '../session.js?v=e23dab39df8d';
export function createRepair({ sounds, review, paintMarks, jump }) {
  /* A scan can be inspected indefinitely. Only liftPaper can complete the exchange. */
  const repairTable = $('#retouch'),
    paperChapter = $('#c10'),
    scanField = $('.scan-field');
  let compareOld = false;
  function currentWork() {
    return state.sent ? $('#proof') : state.named ? repairTable : review;
  }
  function showRepair() {
    repairTable.hidden = !state.named;
    paperChapter.hidden = !state.sent;
    const finished = state.aligned;
    const layer = finished && !compareOld;
    repairTable.classList.toggle('patched', finished);
    repairTable.classList.toggle('sent', state.sent);
    repairTable.classList.toggle('original-shown', !layer);
    $('.scan-go[data-action=merge]').hidden = finished;
    $('.scan-go[data-action=send-print]').hidden = !finished || state.sent;
    $('.scan-delivered').hidden = !state.sent;
    $('.scan-choice').hidden = !finished;
    pressed($('[data-action=before]'), !layer);
    pressed($('[data-action=after]'), layer);
    $('.scan-label').textContent = layer ? '修复稿' : '原片';
    const scan = layer ? '修复稿里，许秀云的眼睛眯着，望向镜头旁边。' : '原片里，许秀云闭着眼睛。';
    $('.scan-status').textContent = state.sent
      ? '样稿已发出。'
      : finished
        ? layer
          ? '笑起来，一只眼睛眯得深一点。'
          : '换回原片，看看眼角。'
        : '用生日照里笑着的那一双。';
    scanField.setAttribute(
      'aria-label',
      finished ? scan + (layer ? '按下看原片。' : '按下看修复稿。') : '用生日照的眉眼补回原片',
    );
    $('.scan-view.fixed').setAttribute('aria-hidden', String(!layer));
    $('.scan-view.original').setAttribute('aria-hidden', String(layer));
    $('.scan-view.fixed img').alt = layer ? scan : '';
  }
  function doRepair(what, b) {
    if (repairTable.hidden || !state.named) return;
    if (what === 'send-print') {
      if (!state.aligned || state.sent) return;
      compareOld = false;
      state.sent = true;
      save();
      paintMarks();
      sounds.play('paper');
      if (document.activeElement === b || b.hidden)
        $('.scan-delivered').focus({ preventScroll: true });
      jump('#c10', true);
      return;
    }
    if (state.aligned) {
      compareOld = what === 'before' || (what === 'merge' && !compareOld);
      showRepair();
      sounds.play('paper');
      return;
    }
    if (what !== 'merge') return;
    state.aligned = true;
    compareOld = false;
    if (!gentle()) repairTable.classList.add('mending');
    save();
    paintMarks();
    sounds.play('paper');
    if (b !== scanField) $('[data-action=send-print]').focus({ preventScroll: true });
    setTimeout(() => repairTable.classList.remove('mending'), 760);
  }
  function resetRepair() {
    compareOld = false;
    repairTable.classList.remove('mending');
  }

  return { showRepair, currentWork, repairTable, resetRepair, doRepair };
}
