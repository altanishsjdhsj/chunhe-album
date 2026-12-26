/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { parts, narrow, state, $, movie, root } from './session.js?v=e23dab39df8d';
export function trackLayout({ schedule, getPhase, comparePosition, layout }) {
  const { proofScene, innerScene, turnLeaf, proofStick, fixedPrint, limit } = layout;
  /* Remember a location within the open print. Pixel scroll offsets refer to the
   whole document, whose length changes dramatically on a phone rotation. */
  let readingFrame = null,
    turningPage = null;
  // WebKit can report the new screen size one frame before its media queries
  // have laid out the page. Keep the original bookmark until the new page
  // height survives a second frame. Never persist a chapter from that gap.
  function turningLayout() {
    const old = readingFrame;
    if (!old || !old.y || old.w === innerWidth || old.section.hidden || movie.open) {
      turningPage = null;
      return false;
    }
    if (!turningPage || turningPage.from !== old || turningPage.width !== innerWidth) {
      turningPage = { from: old, width: innerWidth, frames: 0, height: 0, stable: 0 };
    }
    const turn = turningPage;
    const documentHeight = root.scrollHeight;
    turn.stable = Math.abs(turn.height - documentHeight) < 2 ? turn.stable + 1 : 0;
    turn.height = documentHeight;
    if (++turn.frames < 6 && turn.stable < 2) {
      plateLayoutDirty = true;
      schedule();
      return true;
    }
    turningPage = null;
    return false;
  }
  for (const event of ['pointerdown', 'wheel', 'touchstart', 'keydown']) {
    window.addEventListener(
      event,
      () => {
        if (turningPage) {
          turningPage = null;
          readingFrame = null;
        }
      },
      { passive: true },
    );
  }
  const pairedPrints = new Map(parts.map((section) => [section, section.querySelector('.paired')]));
  // In portrait the last lines leave the screen with the photograph. Store
  // line boxes on layout changes, not on each scroll tick. The clipping edge
  // only moves between lines, so the lower half of a glyph cannot be stranded.
  const spreads = Array.from(document.querySelectorAll('.chapter .paired'), (pair) => ({
    pair,
    side: pair.querySelector('.side'),
    copy: pair.querySelector('.prose'),
    rows: [],
    cut: 0,
  }));
  let plateLayoutDirty = true;
  function markLayout() {
    plateLayoutDirty = true;
    schedule();
  }
  if ('ResizeObserver' in window) {
    const observeCopy = new ResizeObserver(markLayout);
    for (const p of spreads) observeCopy.observe(p.copy);
  }
  window.addEventListener('resize', markLayout, { passive: true });
  document.fonts.ready.then(markLayout);
  function measurePlates() {
    if (!plateLayoutDirty) return;
    plateLayoutDirty = false;
    for (const item of spreads) {
      const { pair, copy } = item;
      item.stacked = narrow.matches && getComputedStyle(pair).display === 'block';
      item.rows = [];
      if (!item.stacked || !copy.offsetHeight) {
        item.stacked = false;
        continue;
      }
      const box = copy.getBoundingClientRect();
      const last = copy.querySelector('.conversation [data-line="26"]') || copy.lastElementChild;
      const height = Math.ceil(box.bottom - last.getBoundingClientRect().top) + 14;
      item.reserve = Math.min(Math.max(14, height), Math.ceil(box.height));
      const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT),
        range = document.createRange();
      while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue;
        range.selectNodeContents(walker.currentNode);
        for (const r of range.getClientRects()) {
          if (r.height < 4 || !r.width) continue;
          const t = r.top - box.top,
            b = r.bottom - box.top;
          const prev = item.rows[item.rows.length - 1];
          if (prev && Math.abs(prev.top - t) < 7) {
            prev.top = Math.min(prev.top, t);
            prev.bottom = Math.max(prev.bottom, b);
          } else item.rows.push({ top: t, bottom: b });
        }
      }
    }
    for (const item of spreads) {
      const reserve = item.stacked ? item.reserve : 14;
      if (reserve !== item.last) {
        item.pair.style.setProperty('--closing-copy', reserve + 'px');
        item.last = reserve;
      }
      if (!item.stacked && item.cut) {
        item.copy.style.removeProperty('--read-through');
        item.cut = 0;
      }
    }
  }
  function alignPrintedLines() {
    for (const item of spreads) {
      if (!item.stacked) continue;
      const rect = item.pair.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) continue;
      const edge = item.side.getBoundingClientRect().bottom - item.copy.getBoundingClientRect().top;
      let cut = 0;
      for (const row of item.rows) {
        if (row.top > edge + 1) break;
        cut = Math.ceil(row.bottom) + 1;
      }
      if (item.cut !== cut) {
        item.cut = cut;
        item.copy.style.setProperty('--read-through', cut + 'px');
      }
    }
  }
  function pinRange(block, pin) {
    const edge = parseFloat(getComputedStyle(pin).top) || 0;
    const r = block.getBoundingClientRect();
    const tail = pin.classList.contains('side')
      ? parseFloat(getComputedStyle(pin).marginBottom) || 0
      : 0;
    return {
      start: scrollY + r.top - edge,
      distance: Math.max(1, r.height - pin.offsetHeight - tail),
    };
  }
  function rememberReading(section, h, y) {
    const pair = pairedPrints.get(section);
    const block =
      section === proofScene || section === innerScene || section === turnLeaf.node ? section : pair;
    const pin =
      section === proofScene
        ? proofStick
        : section === innerScene
          ? fixedPrint
          : section === turnLeaf.node
            ? turnLeaf.pin
            : pair && pair.querySelector('.side');
    const u = { w: innerWidth, h, y, section };
    if (block && pin) {
      const range = pinRange(block, pin);
      const t = (y - range.start) / range.distance;
      if (t >= -0.006 && t <= 1.006) {
        u.block = block;
        u.pin = pin;
        u.progress = limit(t);
        u.range = range;
        if (section.id === 'c5' && state.view === 'auto' && getPhase() >= -0.25 && getPhase() <= 1.25)
          u.reprint = getPhase();
      }
    }
    if (!u.block) {
      const r = section.getBoundingClientRect(),
        header = $('.masthead').offsetHeight;
      u.top = r.top - header;
      u.fraction = (header - r.top) / Math.max(1, r.height);
    }
    readingFrame = u;
  }
  function restoreReading(h) {
    const old = readingFrame;
    if (!old || (old.w === innerWidth && old.h === h) || old.section.hidden || movie.open) return;
    if (!old.block && old.w === innerWidth) return;
    if (!old.block) {
      if (!old.y) return;
      const bounds = old.section.getBoundingClientRect();
      const offset = old.fraction < 0 ? -old.top : bounds.height * old.fraction;
      scrollTo(0, Math.max(0, scrollY + bounds.top - $('.masthead').offsetHeight + offset));
      return;
    }
    const { start, distance } = pinRange(old.block, old.pin);
    const sameWidth = old.w === innerWidth;
    // Toolbars can change the visible viewport during an actual swipe. Do not
    // counteract the finger when the underlying reading distance did not change.
    if (
      sameWidth &&
      Math.abs(start - old.range.start) < 2 &&
      Math.abs(distance - old.range.distance) < 2
    )
      return;
    let y = start + old.progress * distance;
    if (sameWidth && Math.abs(scrollY - old.y) > 3 && scrollY < root.scrollHeight - h - 2)
      y += scrollY - old.y;
    scrollTo(0, Math.max(0, y));
    if (old.reprint != null && state.view === 'auto') {
      const { phase, band } = comparePosition();
      const aligned = scrollY + (old.reprint - phase) * band;
      scrollTo(0, Math.max(start, Math.min(start + distance, aligned)));
    }
  }

  return {
    measurePlates,
    turningLayout,
    restoreReading,
    alignPrintedLines,
    rememberReading,
    invalidatePlates() {
      plateLayoutDirty = true;
    },
    forgetPosition() {
      readingFrame = null;
    },
  };
}
