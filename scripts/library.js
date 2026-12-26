/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
// Relative to the album, including when it is served from a project subdirectory.
export const assets = Object.freeze({
  1: 'assets/images/album/zhou-at-the-door.webp?v=db376af02c5d',
  2: 'assets/images/album/lin-first-print.webp?v=5c2ad2ba6e01',
  3: 'assets/images/album/lin-reprint.webp?v=f3b6e71b3477',
  5: 'assets/images/paper/album-stock.webp?v=7a41713864f9',
  8: 'assets/images/album/birthday.webp?v=43b2ad3bd91e',
  11: 'assets/images/stills/empty-chair.webp?v=fccd871eb2a3',
  14: 'assets/images/album/lin-yearbook.webp?v=0dd7a7bfe21d',
  15: 'assets/images/stills/chair.webp?v=6e8f3aa0fa2e',
  16: 'assets/images/stills/glass.webp?v=c6415765d630',
  17: 'assets/images/album/contact-print.webp?v=766fd7c5bfeb',
  18: 'assets/images/stills/moving-day.webp?v=9099e90f6119',
  23: 'assets/images/stills/studio.webp?v=dc9993f5149e',
  25: 'assets/images/stills/slate.webp?v=21f22a51b6b6',
  26: 'assets/images/stills/album-lid.webp?v=9f1cccd8b9e6',
  28: 'assets/images/stills/night.webp?v=c44d94a5306d',
  29: 'assets/images/stills/tape-end.webp?v=7bfdee9723e9',
  30: 'assets/images/stills/last-frame.webp?v=bcd9f3e865ad',
  31: 'assets/images/stills/light-cord.webp?v=0ab48b7207de',
  32: 'assets/images/stills/glance.webp?v=26bd81d6a47e',
  33: 'assets/images/album/zhou-family.webp?v=19beea86e3e3',
  34: 'assets/images/stills/seat-grain.webp?v=15f00ec74008',
  35: 'assets/images/stills/darkroom.webp?v=a97437d706de',
  36: 'assets/images/stills/moving-day-hold.webp?v=74d80787ce6c',
  brand: 'assets/images/identity/studio.png?v=c471c8283a17',
  place: 'assets/images/identity/qingshibu.png?v=0646678c4f7d',
  cover: 'assets/images/identity/album-title.png?v=03a1c1980db0',
});
export const media = Object.freeze({
  home: 'assets/video/moving-day.mp4?v=63f6939b048c',
  night: 'assets/video/night.mp4?v=3f3cbcb68d86',
  wide: 'assets/video/projection-landscape.mp4?v=67f0e7a320a8',
  portrait: 'assets/video/projection-portrait.mp4?v=5e6685122121',
  a: 'assets/audio/tapes/side-a.mp3?v=23c1b7594c6a',
  b: 'assets/audio/tapes/side-b.mp3?v=91594bbb41cf',
  echo: 'assets/audio/tapes/side-a-end.mp3?v=718455e8beaa',
  leaf: 'assets/audio/effects/page.mp3?v=52904421babc',
  latch: 'assets/audio/effects/latch.mp3?v=2cf737fe1e53',
  ash: 'assets/audio/effects/embers.mp3?v=3b67751d50a3',
  closing: 'assets/audio/effects/closing.mp3?v=ba2d1e15277e',
  rap: 'assets/audio/effects/knock.mp3?v=721781d51517',
  key: 'assets/audio/effects/key.mp3?v=d63b60957495',
  release: 'assets/audio/effects/release.mp3?v=55aa8b0cc345',
  wind: 'assets/audio/effects/rewind.mp3?v=9bee55cd7e39',
  shutter: 'assets/audio/effects/shutter.mp3?v=d650d561bbb7',
  wood: 'assets/audio/effects/wood.mp3?v=6bc6609d7a29',
  snap: 'assets/audio/effects/snap.mp3?v=efa93372b8ef',
  hiss: 'assets/audio/effects/hiss.mp3?v=21929e976d9e',
  day: 'assets/audio/score/day.mp3?v=189dd8716b69',
  dusk: 'assets/audio/score/dusk.mp3?v=d4a5b55dc391',
  paper: 'assets/audio/score/paper.mp3?v=20a8752b6fdf',
});
/* Static edition. Relative requests stay on the site serving the album.
   Keep the first click synchronous for native media on Mobile Safari. */
const duplicateClips = new Map();
async function getLocalMedia(name) {
  if (!Object.prototype.hasOwnProperty.call(media, name)) throw new Error('未知媒体');
  const response = await fetch(media[name], {
    mode: 'same-origin',
    credentials: 'omit',
    redirect: 'error',
  });
  if (!response.ok) throw new Error('媒体暂时不可用');
  return response;
}
async function sourceAudio(name) {
  return (await getLocalMedia(name)).arrayBuffer();
}
function bufferedClip(name) {
  if (!duplicateClips.has(name)) {
    const next = getLocalMedia(name)
      .then((r) => r.blob())
      .then((data) => URL.createObjectURL(data))
      .catch((e) => {
        duplicateClips.delete(name);
        throw e;
      });
    duplicateClips.set(name, next);
  }
  return duplicateClips.get(name);
}

export { sourceAudio, bufferedClip as requestClip };
export function registerPhotos() {
  for (const el of document.querySelectorAll('[data-art]')) {
    if (el.getAttribute('src') !== assets[el.dataset.art]) el.src = assets[el.dataset.art];
  }
  // The first reel is many pages below the cover. Keep its poster out of the critical path.
  const warm = 'IntersectionObserver' in window ? new IntersectionObserver((items,observer)=>{
    for(const item of items){
      if(!item.isIntersecting)continue;
      const el=item.target;
      el.poster=assets[el.dataset.poster];
      observer.unobserve(el);
    }
  }, {rootMargin:'800px 0px'}) : null;
  for (const el of document.querySelectorAll('video[data-poster]')) {
    if (el.closest('[data-finale]')) continue;
    if(warm)warm.observe(el);
    else el.poster=assets[el.dataset.poster];
  }
}
