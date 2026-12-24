// Run from a checkout with node --test tests/site.test.mjs. No browser or network required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (name) => readFileSync(posix.join(root, name), 'utf8');
const html = read('index.html');
const files = new Set();
const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];

function walk(folder) {
  for (const entry of readdirSync(posix.join(root, folder), { withFileTypes: true })) {
    const name = posix.join(folder, entry.name);
    assert(!entry.isSymbolicLink(), 'Unexpected symbolic link: ' + name);
    if (entry.isDirectory()) walk(name);
    else files.add(name);
  }
}

for (const folder of ['assets', 'styles', 'scripts', 'docs']) walk(folder);
for (const entry of ['index.html', 'README.md', 'tests/site.test.mjs']) files.add(entry);

function resolveFrom(file, link) {
  const raw = link.split(/[?#]/, 1)[0];
  assert(raw && !/^(?:\/|[a-z]+:)|\\/i.test(raw), file + ' must use a relative path: ' + link);
  const name = posix.join(posix.dirname(file), decodeURIComponent(raw));
  const exists = name.endsWith('/')
    ? [...files].some((item) => item.startsWith(name))
    : files.has(name);
  assert(exists, file + ' references an unknown path: ' + link);
  return name;
}

test('Public introduction, project URL and documentation agree', () => {
  assert.match(canonical, /^https:\/\/[^/]+\/.*\/$/);
  assert(html.includes('property="og:url" content="' + canonical + '"'));
  assert(read('README.md').includes('href="' + canonical + '"'));
  for (const file of [...files].filter((name) => name.endsWith('.md'))) {
    const body = read(file);
    for (const [, link] of body.matchAll(/(?:\]\(|(?:src|srcset|href)=")([^"\s)]+)/g)) {
      if (link.startsWith('#') || link.startsWith('http://127.0.0.1:')) continue;
      if (link.startsWith('https://')) {
        assert.equal(link.split('#')[0], canonical, 'Unexpected site in ' + file);
        continue;
      }
      const target = resolveFrom(file, link);
      const fragment = link.split('#')[1];
      if (fragment && target.endsWith('.md')) {
        const headings = [...read(target).matchAll(/^#+ (.+)$/gm)].map((m) =>
          m[1].trim().toLowerCase().replace(/\s+/g, '-'),
        );
        assert(headings.includes(decodeURIComponent(fragment)), 'Missing heading in ' + link);
      }
    }
  }
});

test('Chapter anchors, form labels and accessibility targets exist exactly once', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const unique = new Set(ids);
  assert.equal(ids.length, unique.size);
  for (const [, ref] of html.matchAll(
    /\s(?:href="#|(?:for|aria-controls|aria-labelledby|aria-describedby)=")([^"]+)"/g,
  )) {
    for (const id of ref.split(/\s+/)) assert(unique.has(id), 'Missing id: ' + id);
  }
  for (let i = 1; i <= 12; i++) assert(unique.has('c' + i));
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) assert.match(tag, /\balt="/);
});

test('Reader modules are reachable from the entry point and have no import cycles', () => {
  const visited = new Set();
  const stack = new Set();
  function visit(name) {
    assert(!stack.has(name), 'Circular import at ' + name);
    if (visited.has(name)) return;
    stack.add(name);
    for (const [, specifier] of read(name).matchAll(/(?:\bfrom\s*|\bimport\s*)['"]([^'"]+)['"]/g)) {
      visit(resolveFrom(name, specifier));
    }
    stack.delete(name);
    visited.add(name);
  }
  const main = html.match(/<script type="module" src="([^"]+)"/)?.[1];
  assert(main);
  visit(resolveFrom('index.html', main));
  assert.deepEqual(visited, new Set([...files].filter((name) => name.endsWith('.js'))));
});

test('Styles, photos, fonts and recordings resolve with case-sensitive paths', () => {
  const used = new Set();
  for (const [, value] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (!value.startsWith('#') && !value.startsWith('https://'))
      used.add(resolveFrom('index.html', value));
  }
  for (const file of [...files].filter((name) => name.endsWith('.css'))) {
    assert(used.has(file), 'Unlinked stylesheet: ' + file);
    for (const [, url] of read(file).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
      used.add(resolveFrom(file, url));
    }
  }
  for (const [, value] of read('scripts/library.js').matchAll(/['"](assets\/[^'"]+)['"]/g)) {
    used.add(resolveFrom('index.html', value));
  }
  for (const file of files) {
    if (file.startsWith('assets/') && !file.endsWith('/OFL.txt')) {
      assert(used.has(file), 'Unused media: ' + file);
    }
  }
  const shareImage = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert(shareImage?.startsWith(canonical));
  resolveFrom('index.html', shareImage.slice(canonical.length));
});

test('The keys used by photographs, posters and players match the asset table', () => {
  const library = read('scripts/library.js');
  const table = new Map(
    [...library.matchAll(/^\s*(\w+):\s*['"](assets\/[^'"]+)['"]/gm)].map(([, id, name]) => [
      id,
      name,
    ]),
  );
  for (const [, type, key] of html.matchAll(/data-(art|poster|clip|media)="([\w-]+)"/g)) {
    const expected = ['art', 'poster'].includes(type)
      ? /^assets\/images\//
      : /^assets\/(?:audio|video)\//;
    assert.match(table.get(key) || '', expected, 'Unknown ' + type + ' key: ' + key);
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*data-art="[^"]+"[^>]*>/g)) {
    const key = tag.match(/data-art="([^"]+)"/)[1];
    assert.equal(tag.match(/\ssrc="([^"]+)"/)?.[1], table.get(key), 'Mismatched photo: ' + key);
  }
  for (const key of ['portrait', 'wide']) assert.match(table.get(key), /^assets\/video\//);
});

test('Every asset belongs to the expected category and contains unique bytes', () => {
  const extensions = {
    audio: ['.mp3'],
    video: ['.mp4'],
    images: ['.webp', '.png', '.svg'],
    fonts: ['.woff2', '.txt'],
  };
  const seen = new Map();
  for (const file of files) {
    if (!file.startsWith('assets/')) continue;
    const [, kind, group] = file.split('/');
    if (kind === 'audio') assert(['score', 'effects', 'tapes'].includes(group), file);
    if (kind === 'images') assert(['album', 'identity', 'paper', 'stills'].includes(group), file);
    if (kind === 'fonts') assert.equal(group, 'noto-serif-sc');
    assert(extensions[kind]?.includes(posix.extname(file)), 'Misplaced asset: ' + file);
    const bytes = readFileSync(posix.join(root, file));
    assert(bytes.length);
    const id = createHash('sha256').update(bytes).digest('hex');
    assert(!seen.has(id), 'Duplicate: ' + file + ' and ' + seen.get(id));
    seen.set(id, file);
  }
  assert.match(read('assets/fonts/noto-serif-sc/OFL.txt'), /SIL Open Font License/i);
});

test('Tape cues do not overlap or run backwards', () => {
  for (const id of ['a', 'b']) {
    const section = html.split('id="record-' + id + '"')[1]?.split('</section>')[0];
    assert(section, 'Tape missing: ' + id);
    const spans = [...section.matchAll(/data-from="([\d.]+)" data-to="([\d.]+)"/g)];
    assert(spans.length > 0);
    let end = 0;
    for (const [, start, stop] of spans) {
      assert(Number(start) >= end && Number(stop) > Number(start));
      end = Number(stop);
    }
  }
});

test('Media remains opt-in and the reader has no remote script dependencies', () => {
  assert.doesNotMatch(html, /<script(?!\s+type="module" src="scripts\/)|\bautoplay\b|;base64,/i);
  assert.match(html, /connect-src 'self'/);
  for (const file of files) {
    if (file.endsWith('.js')) {
      assert.doesNotMatch(read(file), /getUserMedia|sendBeacon|new WebSocket|https?:\/\/|;base64,/);
    }
  }
});
