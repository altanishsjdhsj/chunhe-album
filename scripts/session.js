// Keep one shared reading state so the open scenes also see a reset.
const $ = (q) => document.querySelector(q),
  $$ = (q) => Array.from(document.querySelectorAll(q));
const root = document.documentElement,
  classes = root.classList;
const movie = $('#movie'),
  catalog = $('#contents'),
  restart = $('#restart');
const parts = $$('main>section'),
  compare = $('.same');
const key = 'chunhe.album.paper.v4';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrow = window.matchMedia('(max-width:760px)');
const defaults = {
  high: 0,
  verified: false,
  borrowed: false,
  finale: false,
  aware: false,
  ended: false,
  knocked: false,
  ash: false,
  view: 'auto',
  gentle: null,
};
const state = { ...defaults };
function resetState() {
  const { gentle } = state;
  Object.assign(state, defaults, { gentle });
}
let noteTimer = 0,
  saving = true;
try {
  const s = JSON.parse(localStorage.getItem(key) || '{}');
  if (Number.isInteger(s.high) && s.high >= 0 && s.high <= 12) state.high = s.high;
  for (const k of ['verified', 'borrowed', 'finale', 'aware', 'ended', 'knocked', 'ash', 'gentle'])
    if (typeof s[k] === 'boolean') state[k] = s[k];
  if (['first', 'last', 'auto'].includes(s.view)) state.view = s.view;
} catch {
  saving = false;
}
// Keep finished albums readable. An old B-side bookmark alone must not
// unlock the original tape before the last photograph.
if (state.ended) {
  state.finale = true;
  state.aware = true;
}
if (state.finale) state.borrowed = true;
else state.aware = false;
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
