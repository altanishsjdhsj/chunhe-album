/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
const $ = (q) => document.querySelector(q),
  $$ = (q) => Array.from(document.querySelectorAll(q));
const root = document.documentElement,
  classes = root.classList;
const movie = $('#movie'),
  catalog = $('#contents'),
  restart = $('#restart'),
  endCopy = $('#end-copy');
const parts = $$('main>section'),
  compare = $('.same');
const key = 'chunhe.album.dual.v1';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrow = window.matchMedia('(max-width:760px)');
const newAlbum = (gentle = null) => ({
  high: 0,
  place: '',
  large: false,
  verified: false,
  named: false,
  aligned: false,
  sent: false,
  borrowed: false,
  finale: false,
  aware: false,
  ended: false,
  knocked: false,
  ash: false,
  view: 'auto',
  gentle,
});
const state = newAlbum();
function resetState() {
  Object.assign(state, newAlbum(state.gentle), { large: state.large });
}
// A legacy page number alone must never count as revealing the print.
function readBookmark() {
  const item = localStorage.getItem(key);
  if (item !== null) {
    try {
      return JSON.parse(item) || {};
    } catch {
      return {};
    }
  }
  let old;
  try {
    old = JSON.parse(localStorage.getItem('chunhe.album.paper.v4') || 'null');
  } catch {
    return {};
  }
  if (!old || typeof old !== 'object') return {};
  const ended = old.ended === true;
  const finale = old.finale === true || ended;
  const borrowed = old.borrowed === true || finale;
  imported = true;
  return {
    high: old.high,
    view: old.view,
    gentle: old.gentle,
    verified: borrowed || old.verified === true,
    named: borrowed,
    aligned: borrowed,
    sent: borrowed,
    borrowed,
    finale,
    aware: ended || old.aware === true,
    ended,
    knocked: old.knocked === true,
    ash: old.ash === true,
  };
}
let noteTimer = 0,
  saving = true,
  imported = false;
try {
  const s = readBookmark();
  if (Number.isInteger(s.high) && s.high >= 0 && s.high <= 12) state.high = s.high;
  if (typeof s.place==='string' && /^[a-z0-9-]{1,48}$/.test(s.place)) state.place=s.place;
  state.large=s.large===true;
  if (typeof s.gentle === 'boolean') state.gentle = s.gentle;
  if (['first', 'last', 'auto'].includes(s.view)) state.view = s.view;
  // Bookmarks do not imply actions. Only restore an unbroken chain.
  for (const k of [
    'verified',
    'named',
    'aligned',
    'sent',
    'borrowed',
    'finale',
    'aware',
    'ended',
    'ash',
  ]) {
    if (s[k] !== true) break;
    state[k] = true;
  }
  state.knocked = state.finale && s.knocked === true;
  state.high = Math.min(state.high, state.finale ? 12 : state.borrowed ? 11 : state.sent ? 10 : 9);
  if (imported) save();
} catch {
  saving = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    saving = false;
  }
}
function announce(text) {
  const n = $('#note');
  n.textContent = text;
  n.classList.add('show');
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => n.classList.remove('show'), 2100);
}
const pressed = (b, v) => b.setAttribute('aria-pressed', String(v));
const gentle = () => (state.gentle == null ? reduced.matches : state.gentle);

export {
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
  narrow,
  state,
  saving,
  save,
  announce,
  pressed,
  gentle,
  resetState,
};
