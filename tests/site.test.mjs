// © 2026 Atlantis · See LICENSE.md for scope. Run with node --test tests/site.test.mjs
import test from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(item => item.isFile())
  .map(item => relative(root, resolve(item.parentPath, item.name)).replaceAll('\\', '/'))
  .filter(name => !name.startsWith('.git/') && !name.endsWith('.DS_Store'));
const bytes = name => readFileSync(resolve(root, name));
const text = name => bytes(name).toString('utf8');
const html = text('index.html');
const library = text('scripts/library.js');
const site = 'https://altanishsjdhsj.github.io/chunhe-album/';
const scripts = files.filter(f => f.endsWith('.js'));
const styles = files.filter(f => f.endsWith('.css'));
const revision = file => createHash('sha256').update(bytes(file)).digest('hex').slice(0, 12);

function checkRef(parent, ref) {
  if (/^(https?:|#)/.test(ref)) return;
  const [path, query] = ref.split('#')[0].split('?');
  const name = posix.join(posix.dirname(parent), path);
  assert(!name.startsWith('..') && !path.startsWith('/') && !path.includes('\\'), ref);
  if (name.endsWith('/')) assert(files.some(f => f.startsWith(name)), ref);
  else assert(files.includes(name), parent + ' → ' + name);
  if (query) assert.equal(query, 'v=' + revision(name), ref);
}

test('The album links to the correct publication and preserves attribution', () => {
  assert(html.includes('<link rel="canonical" href="' + site + '">'));
  assert(html.includes('name="author" content="Atlantis"'));
  assert(html.includes('rel="license"') && html.includes('class="author-note"'));
  assert(html.includes('class="imprint"') && html.includes('data-edition="voiced"'));
  assert(text('README.md').includes(site) && text('README.md').includes('LICENSE.md'));
  assert(text('LICENSE.md').includes('All rights reserved'));
  assert(text('assets/fonts/noto-serif-sc/OFL.txt').includes('SIL OPEN FONT LICENSE'));
  for (const f of [...scripts, ...styles.filter(f => !f.endsWith('fonts.css'))]) {
    assert(text(f).includes('© 2026 Atlantis'), f);
  }
});

test('HTML elements, chapters, accessible labels and document links resolve', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (let i = 1; i <= 12; i++) assert(ids.includes('c' + i));
  for (const id of ['post', 'register', 'retouch', 'proof', 'inside', 'last-light']) assert(ids.includes(id));
  for (const [, ref] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (ref.startsWith('#')) assert(ids.includes(ref.slice(1)), ref);
    else checkRef('index.html', ref);
  }
  for (const [, label] of html.matchAll(/\s(?:aria-labelledby|aria-controls|aria-describedby|for)="([^"]+)"/g)) {
    for (const id of label.split(' ')) assert(ids.includes(id), id);
  }
  for (const f of files.filter(f => f.endsWith('.md'))) {
    for (const [, ref] of text(f).matchAll(/(?:\]\(|\s(?:src|srcset|href)=")([^")\s]+)/g)) checkRef(f, ref);
  }
});

test('Scripts, styles and asset revisions agree, including the Pages subpath', () => {
  assert.equal(scripts.length, 14);
  for (const f of scripts) {
    assert(html.includes('href="' + f + '?v=') || html.includes('src="' + f + '?v='), f);
    const check = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: text(f) });
    assert.equal(check.status, 0, f + ' ' + check.stderr.toString());
    for (const [, ref] of text(f).matchAll(/\bfrom ['"]([^'"]+)['"]/g)) checkRef(f, ref);
  }
  for (const f of styles) {
    assert(html.includes('href="' + f + '?v='), f);
    for (const [, ref] of text(f).matchAll(/url\(['"]?([^'")\s]+)/g)) checkRef(f, ref);
  }
  for (const [, ref] of library.matchAll(/['"](assets\/[^'"]+)['"]/g)) checkRef('index.html', ref);
  for (const f of files.filter(f => /^assets\/(images|audio|video)\//.test(f))) {
    assert((library + html).includes(f + '?v=' + revision(f)), f);
  }
  for (const f of files.filter(f => f.endsWith('.woff2'))) {
    assert(text('styles/fonts.css').includes(f + '?v=' + revision(f)), f);
    assert.equal(bytes(f).subarray(0, 4).toString(), 'wOF2');
  }
});

test('Finished media carry credits, and the spoken edition contains all three cues', () => {
  const audio = files.filter(f => f.endsWith('.mp3'));
  const video = files.filter(f => f.endsWith('.mp4'));
  assert.equal(audio.length, 18);
  assert.equal(video.length, 4);
  assert(html.includes('录音带　A 面') && html.includes('录音带　B 面') && !html.includes('口述字幕'));
  for (const id of ['a', 'echo', 'b', 'home', 'night']) assert(html.includes('data-clip="' + id + '"'));
  for (const tape of ['side-a.mp3', 'side-b.mp3', 'side-a-end.mp3']) {
    const f = 'assets/audio/tapes/' + tape;
    assert(library.includes(f) && statSync(resolve(root, f)).size > 70000);
  }
  for (const f of [...audio, ...video]) {
    const data = bytes(f);
    assert(data.includes('Atlantis') || data.includes(Buffer.from('Atlantis', 'utf16le')), f);
    assert(data.includes(site) || data.includes(Buffer.from(site, 'utf16le')), f);
    if (f.endsWith('.mp4')) assert(data.indexOf('moov') > 0 && data.indexOf('moov') < data.indexOf('mdat'));
  }
});

test('Only release files are distributed and playback stays on origin', () => {
  assert(files.includes('.nojekyll'));
  for (const name of files) {
    assert(/^(?:assets\/(?:fonts|images|audio|video)\/|docs\/|styles\/|scripts\/|tests\/site\.test\.mjs$|index\.html$|README\.md$|LICENSE\.md$|\.nojekyll$|\.gitattributes$|\.gitignore$)/.test(name), name);
    assert(!/\.(wav|zip|bak|map|psd|json|pem|env|key|py|cjs|log)$/i.test(name), name);
    assert(!bytes(name).subarray(0, 100).includes('version https://git-lfs.github.com/spec/v1'));
  }
  assert(html.includes("connect-src 'self'") && html.includes("script-src 'self'"));
  const code = scripts.map(text).join('\n');
  const deviceAPI = ['getUser' + 'Media', 'send' + 'Beacon', 'XMLHttp' + 'Request', 'RTCPeerConnection'];
  assert(!deviceAPI.some(token => code.includes(token)));
  assert(!/https?:\/\/|file:\/\/\/|data:audio\//.test(code));
  assert(!/<script>|<style>|https?:\/\/[^/]+\/.*\.js\?/.test(html));
});
