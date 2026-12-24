// Paths are relative to index.html, including on a GitHub Pages project subpath.
export const assets = Object.freeze({
  1: 'assets/images/album/zhou-at-the-door.webp',
  2: 'assets/images/album/lin-first-print.webp',
  3: 'assets/images/album/lin-reprint.webp',
  5: 'assets/images/paper/album-stock.webp',
  8: 'assets/images/album/birthday.webp',
  11: 'assets/images/stills/empty-chair.webp',
  14: 'assets/images/album/lin-yearbook.webp',
  15: 'assets/images/stills/chair.webp',
  16: 'assets/images/stills/glass.webp',
  17: 'assets/images/album/contact-print.webp',
  18: 'assets/images/stills/moving-day.webp',
  23: 'assets/images/stills/studio.webp',
  25: 'assets/images/stills/slate.webp',
  26: 'assets/images/stills/album-lid.webp',
  28: 'assets/images/stills/night.webp',
  29: 'assets/images/stills/tape-end.webp',
  30: 'assets/images/stills/last-frame.webp',
  31: 'assets/images/stills/light-cord.webp',
  32: 'assets/images/stills/glance.webp',
  brand: 'assets/images/identity/studio.png',
  place: 'assets/images/identity/qingshibu.png',
  cover: 'assets/images/identity/album-title.png',
});
export const media = Object.freeze({
  day: 'assets/audio/score/day.mp3',
  dusk: 'assets/audio/score/dusk.mp3',
  paper: 'assets/audio/score/paper.mp3',
  a: 'assets/audio/tapes/side-a.mp3',
  b: 'assets/audio/tapes/side-b.mp3',
  closing: 'assets/audio/effects/closing.mp3',
  leaf: 'assets/audio/effects/page.mp3',
  latch: 'assets/audio/effects/latch.mp3',
  ash: 'assets/audio/effects/embers.mp3',
  rap: 'assets/audio/effects/knock.mp3',
  key: 'assets/audio/effects/key.mp3',
  release: 'assets/audio/effects/release.mp3',
  wind: 'assets/audio/effects/rewind.mp3',
  shutter: 'assets/audio/effects/shutter.mp3',
  wood: 'assets/audio/effects/wood.mp3',
  snap: 'assets/audio/effects/snap.mp3',
  hiss: 'assets/audio/effects/hiss.mp3',
  home: 'assets/video/moving-day.mp4',
  night: 'assets/video/night.mp4',
  wide: 'assets/video/projection-landscape.mp4',
  portrait: 'assets/video/projection-portrait.mp4',
});

// Download a local copy only for an audio or video element that cannot seek.
const clipCache = new Map();
export function requestClip(id) {
  if (!['a', 'b', 'home', 'night', 'closing'].includes(id))
    return Promise.reject(Error('Unknown reel'));
  if (!clipCache.has(id)) {
    const copy = fetch(media[id], {
      mode: 'same-origin',
      credentials: 'omit',
      cache: 'force-cache',
    })
      .then(async (r) => {
        if (!r.ok || r.status === 206) throw Error('Incomplete reel');
        const b = await r.blob();
        if (!b.size) throw Error('Empty reel');
        const type = id === 'home' || id === 'night' ? 'video/mp4' : 'audio/mpeg';
        return URL.createObjectURL(b.type === type ? b : b.slice(0, b.size, type));
      })
      .catch((err) => {
        clipCache.delete(id);
        throw err;
      });
    clipCache.set(id, copy);
  }
  return clipCache.get(id);
}

export function registerPhotos() {
  for (const img of document.querySelectorAll('img[data-art]')) {
    function recoverPhoto() {
      const broken = img.getAttribute('src');
      if (!broken || img.dataset.retried || !Object.values(assets).includes(broken)) return;
      img.dataset.retried = '1';
      const retry = () => {
        if (img.getAttribute('src') === broken && !img.naturalWidth) img.src = broken + '?retry=1';
      };
      if (navigator.onLine) setTimeout(retry, 500);
      else window.addEventListener('online', retry, { once: true });
    }
    img.addEventListener('error', recoverPhoto);
    if (img.complete && !img.naturalWidth) recoverPhoto();
  }

  for (const el of document.querySelectorAll('video[data-poster]'))
    if (!el.closest('[data-finale]')) el.poster = assets[el.dataset.poster];
}
export function warmFinalPhotos(includeFinale) {
  for (const img of document.querySelectorAll(
    '[data-late] img[loading="lazy"],#movie img[loading="lazy"]',
  ))
    img.loading = 'eager';
  if (includeFinale)
    for (const img of document.querySelectorAll('[data-finale] img[loading="lazy"]'))
      img.loading = 'eager';
}
