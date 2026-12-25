/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
/* An independent emulsion layer. Nothing moves the actors or distorts a face.
   Ignition travels inwards through a nonuniform sheet. The hottest fibres
   stay incandescent briefly, then fail to opaque carbon. */
function lightEdges(canvas) {
  const g = canvas.getContext('2d', { alpha: true });
  if (!g) return { draw() {}, clear() {} };
  const w = 384,
    h = 480,
    side = 128,
    noise = new Float32Array(side * side);
  const field = new Float32Array(w * h),
    fuel = new Float32Array(w * h);
  let seed = 127;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < noise.length; i++) noise[i] = random() - 0.5;
  const sat = (n) => Math.min(1, Math.max(0, n));
  const s = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const u = Math.floor(x),
      v = Math.floor(y),
      a = s(x - u),
      b = s(y - v);
    const q = (v & 127) << 7,
      p = ((v + 1) & 127) << 7,
      r = u & 127,
      k = (u + 1) & 127;
    return (
      (noise[q + r] * (1 - a) + noise[q + k] * a) * (1 - b) +
      (noise[p + r] * (1 - a) + noise[p + k] * a) * b
    );
  };
  const motes = Array.from({ length: 62 }, () => ({
    origin: random() > 0.42 ? 0.8 + random() * 0.24 : 0.02 + random() * 0.21,
    base: 0.76 + random() * 0.42,
    phase: random(),
    wind: random() * 2 - 1,
    heat: random() * 0.55 + 0.36,
    rise: 0.22 + random() * 0.47,
    length: random() * 0.7 + 0.46,
    width: 0.42 + random() * 0.86,
    large: random() < 0.145,
  }));
  let surface,
    previous = -100;
  // Work once per sheet. Edge velocity, blackening and grains all use the same
  // field, so the front does not boil backwards on a low-frame-rate device.
  function ignite() {
    canvas.width = w;
    canvas.height = h;
    surface = g.createImageData(w, h);
    for (let i = 0; i < field.length; i++) {
      const x = i % w,
        y = (i / w) | 0,
        u = (x + 0.5) / w,
        v = (y + 0.5) / h;
      const d = Math.min(u * 1.56, (1 - u) * 1.24, v * 1.02, (1 - v) * 0.8);
      const fibre =
        0.113 * n(u * 5.9, v * 7.8) +
        0.045 * n(u * 18, v * 23) +
        0.028 * n(u * 39, v * 52) +
        0.012 * n(u * 126, v * 143) +
        0.008 * (random() - 0.5);
      const room = Math.hypot((u - 0.515) * 1.24, (v - 0.448) * 0.96);
      const tone = n(u * 28 + 77, v * 47 + 31);
      field[i] = Math.max(
        0.343 - room * 0.62,
        d + fibre + 0.042 * (1 - v) + 0.023 * Math.sin(13 * u + 7 * v),
      );
      fuel[i] = 0.47 + tone * 0.65 + 0.28 * (random() - 0.5);
    }
  }
  function clear() {
    previous = -100;
    if (surface) g.clearRect(0, 0, w, h);
  }
  function draw(ms, soft) {
    if (!surface) ignite();
    if (ms >= previous && ms - previous < 39) return;
    previous = ms;
    const t = ms * 0.001,
      light = s(sat((t - 1.48) / 5.35)),
      shut = s(sat((t - 5.65) / 1.58));
    const front = -0.086 + 0.198 * light + 0.076 * shut;
    const pixels = surface.data;
    for (let i = 0, j = 0; i < field.length; i++, j += 4) {
      const d = field[i] - front;
      if (d > 0.082) {
        pixels[j + 3] = 0;
        continue;
      }
      if (d < -0.015) {
        pixels[j] = 6;
        pixels[j + 1] = 5;
        pixels[j + 2] = 3;
        pixels[j + 3] = 255;
        continue;
      }
      const v = fuel[i],
        a = sat((d + 0.012) * 61);
      const glow = Math.max(0, 1 - Math.abs(d) * 73);
      const flash = glow * glow * (0.36 + v * 0.84) * (soft ? 0.23 : 1 - shut * 0.76);
      if (d < 0.011) {
        pixels[j] = 7 + flash * 426 + a * 29;
        pixels[j + 1] = 4 + flash * 157 + a * 9;
        pixels[j + 2] = 3 + flash * 44;
        pixels[j + 3] = 255 - 45 * a;
      } else {
        const r = 1 - sat((d - 0.011) * 14.1);
        pixels[j] = 54 + v * 74;
        pixels[j + 1] = 13 + v * 21;
        pixels[j + 2] = 1 + v * 7;
        pixels[j + 3] = s(r) * r * 185;
      }
    }
    g.putImageData(surface, 0, 0);
    if (soft) return;
    const breeze = 0.5 + 0.17 * Math.sin(t * 5.4) + 0.15 * Math.sin(t * 3 + 0.4);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const m of motes) {
      const age = (m.phase + t * (0.31 + 0.09 * m.wind)) % 1;
      const alpha = Math.sin(Math.PI * age) * m.heat * sat(t * 0.99) * (1 - shut);
      if (alpha < 0.03) continue;
      const lift = age * (0.57 + age * 0.6) * m.rise;
      const x =
        w * (m.origin + m.wind * (0.18 * age * age + 0.025 * Math.sin(11 * age + m.base * 8)));
      const y = h * (m.base - lift);
      if (y > h || x > w || x < 0 || y < 0) continue;
      const dx = (breeze + m.wind) * 1.21 * m.length,
        dy = -m.length * (0.72 + 3.92 * m.rise);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + dx, y + dy);
      g.strokeStyle = 'rgb(255,89,16)';
      g.globalAlpha = 0.14 * alpha;
      g.lineWidth = m.width * (m.large ? 8 : 4);
      g.stroke();
      g.globalAlpha = alpha;
      g.lineWidth = m.width * (m.large ? 2 : 1);
      g.strokeStyle = 'rgb(255,166,68)';
      g.stroke();
    }
    g.restore();
  }
  return { draw, clear };
}

export { lightEdges };
