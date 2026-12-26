/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { $, gentle, catalog, movie, restart, reduced } from '../session.js?v=e23dab39df8d';
// Chapter 8. The original photo, mount and grain stay still. A small transparent
// layer models the lash margins in the print's coordinates (1096,268)..(1176,292).
export function watchPortrait({ schedule, getActive }) {
  const print = $('.gaze'),
    source = print.querySelector('img'),
    plane = print.querySelector('.lashes');
  const eyes = [
    { a: 10.8, b: 29.7, outer: -1, y0: 15.25, ym: 15.25, y1: 13.3, lag: 29, height: 1.85 },
    { a: 46.9, b: 70.3, outer: 1, y0: 10.74, ym: 10.95, y1: 8.95, lag: 0, height: 2.28 },
  ];
  const span = 840;
  let brush = null,
    request = 0,
    start = 0,
    phase = 0,
    lastY = scrollY,
    waiting = false;
  const smooth = (z) => (z <= 0 ? 0 : z >= 1 ? 1 : z * z * (3 - 2 * z));
  const beat = (t, a, b, c) => smooth((t - a) / (b - a)) * smooth((c - t) / (c - b));
  function eyelid(e, now) {
    const t = now - e.lag;
    // Let the upper lid give just a little, catch once, then press shut.
    const lift = beat(t, 48, 174, 268) + 0.41 * beat(t, 302, 369, 453);
    const press =
      0.26 * beat(t, 207, 276, 359) + 0.86 * beat(t, 383, 552, 801) + 0.28 * smooth((t - 526) / 249);
    const tense = Math.min(1, press + lift);
    if (tense < 0.001) return;
    const w = e.b - e.a;
    function curve(f, lid = 0) {
      const arc = Math.sin(f * Math.PI);
      const y = e.y0 * (1 - f) + e.y1 * f + 4 * f * (1 - f) * (e.ym - 0.5 * (e.y0 + e.y1));
      const up = lift * e.height * arc * (1 - 0.1 * e.outer * (2 * f - 1));
      return [
        e.a + w * f,
        y +
          (lid === 1
            ? -up + 0.39 * press * arc
            : lid === 2
              ? 0.12 * lift * arc - 0.29 * press * arc
              : 0),
      ];
    }
    function trace(which, offset = 0, back = false) {
      for (let k = 0; k <= 32; k++) {
        const [x, y] = curve(back ? 1 - k / 32 : k / 32, which);
        brush.lineTo(x, y + offset);
      }
    }
    function shade(which, offset, width, color, alpha) {
      brush.beginPath();
      trace(which, offset);
      brush.lineWidth = width;
      brush.strokeStyle = color;
      brush.globalAlpha = alpha;
      brush.stroke();
    }
    if (lift > 0.01) {
      // A narrow crescent of shadow. The iris never becomes a fully open eye.
      brush.save();
      brush.beginPath();
      trace(1);
      trace(2, 0, true);
      brush.closePath();
      brush.clip();
      const ink = brush.createLinearGradient(e.a, 0, e.b, 0);
      for (const [f, c] of [
        [0, '#734b38'],
        [0.18, '#9c8060'],
        [0.36, '#3f3020'],
        [0.54, '#1b160e'],
        [0.69, '#382c1c'],
        [0.86, '#927b62'],
        [1, '#754f3b'],
      ])
        ink.addColorStop(f, c);
      brush.fillStyle = ink;
      brush.globalAlpha = lift * 0.9;
      brush.fillRect(e.a, 4, w, 16);
      const [x, y] = curve(0.57, 1);
      const glint = brush.createRadialGradient(x, y + 1.25, 0, x, y + 1.25, 0.69);
      glint.addColorStop(0, '#f7e2be');
      glint.addColorStop(1, 'rgba(246,227,192,0)');
      brush.fillStyle = glint;
      brush.globalAlpha = 0.53 * lift;
      brush.fillRect(x - 1, y, 2, 3);
      brush.restore();
    }
    shade(1, -0.6, 2.95, '#53351e', 0.12 * tense);
    shade(1, -0.18, 1.47, '#302014', 0.26 * tense);
    shade(1, 0.01, 0.77, '#26190c', 0.61 * tense);
    shade(2, 0.6, 1.22, '#281709', 0.13 * tense);
    shade(2, 1.42, 0.65, '#f9d8ad', 0.17 * press);
    for (let j = 0; j < 19; j++) {
      const f = (j + 1) / 20,
        [x, y] = curve(f, 1);
      const outer = e.outer === 1 ? f : 1 - f;
      const length = (0.45 + 0.44 * outer + 0.21 * Math.cos(j * 7.3)) * (0.95 + 0.4 * lift);
      brush.beginPath();
      brush.moveTo(x, y - 0.18);
      brush.quadraticCurveTo(
        x + e.outer * 0.3,
        y + 0.5,
        x + e.outer * length,
        y + length * 0.91 - 0.3 * lift,
      );
      brush.strokeStyle = '#23180e';
      brush.globalAlpha = 0.44 * tense;
      brush.lineWidth = 0.21;
      brush.stroke();
    }
  }
  function paint(ms) {
    brush.clearRect(0, 0, 80, 24);
    for (const eye of eyes) eyelid(eye, ms);
  }
  function end() {
    cancelAnimationFrame(request);
    request = 0;
    if (phase === 1) {
      phase = 2;
      paint(span);
    }
  }
  function reset() {
    cancelAnimationFrame(request);
    request = 0;
    phase = 0;
    waiting = false;
    plane.hidden = true;
  }
  function tick(time) {
    request = 0;
    if (gentle()) {
      reset();
      return;
    }
    if (document.hidden || catalog.open || movie.open || restart.open || time - start >= span) {
      end();
      return;
    }
    paint(time - start);
    request = requestAnimationFrame(tick);
  }
  function track(height, y) {
    const moving = y > lastY + 0.25;
    lastY = y;
    if (gentle() || getActive() < 7) {
      if (phase || waiting) reset();
      return;
    }
    if (getActive() > 9) {
      if (request) end();
      return;
    }
    const box = print.getBoundingClientRect();
    if (box.top >= height + 16) {
      if (phase || waiting) reset();
      return;
    }
    if (box.bottom < 0) {
      if (request) end();
      return;
    }
    if (phase || document.hidden || movie.open || catalog.open || restart.open) return;
    const center = box.top + box.height * 0.64;
    if (center > height * 0.62 || center < Math.min(105, height * 0.23)) return;
    if (!moving && !waiting) return;
    if (!source.complete || !source.naturalWidth) {
      waiting = true;
      return;
    }
    waiting = false;
    if (!brush) brush = plane.getContext('2d');
    if (!brush) return;
    brush.setTransform(6, 0, 0, 6, 0, 0);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    phase = 1;
    start = performance.now();
    paint(0);
    plane.hidden = false;
    request = requestAnimationFrame(tick);
  }
  source.addEventListener('load', () => {
    if (waiting) schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && request) end();
  });
  if (reduced.addEventListener) reduced.addEventListener('change', schedule);
  return { track, reset };
}
