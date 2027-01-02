import {readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {parse, verifyPackage} from '../.sdk/dist/sdk.js';

// Only the pinned receiver supplies code. Catalogue text is escaped at build time.
const renderer = read(join(process.argv[2] || '.receiver','web/tv/workshop.js'));
assert.equal(createHash('sha256').update(renderer).digest('hex'),
  '6cde21c6625c7a45f038d535be3b4eab6669f84a0ee99362cec2cd10e5e1357c');
const source = process.argv[3] || 'dist/workshop';
const raw = read(join(source,'catalog.json'));
const catalog = parse('catalog',raw);
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const cards = [];
assert.equal(catalog.id,'io.github.gl0wa.workshop');
assert.equal(catalog.releases.length,16);
mkdirSync('public');
mkdirSync('public/workshop');
for (const release of catalog.releases) {
  assert.match(release.path,/^[a-z]+\.fcp\.json$/);
  const bytes = read(join(source,release.path));
  const {manifest:m,main} = await verifyPackage(bytes,release);
  assert.equal(main.type,'workshop');
  assert.deepEqual(m.permissions,[]);
  assert.equal(m.id,catalog.id+'.'+main.activity);
  write('public/workshop/'+release.path,bytes);
  cards.push(`<article data-category="${escape(m.category)}">
    <button class="launch" data-app="${escape(main.activity)}" aria-haspopup="dialog">
      <span class="art" aria-hidden="true"></span>
      <span class="name">${escape(m.name)}</span><span class="try">Try ↗</span>
      <span class="summary">${escape(m.description)}</span>
    </button>
    <a download href="workshop/${release.path}" aria-label="Download ${escape(m.name)} package">↓ Package · v${escape(m.version)}</a>
  </article>`);
}
write('public/workshop/catalog.json',raw);
write('public/workshop.js',renderer);
for (const file of ['catalog-qr.png','site.css','site.js']) copyFileSync('site/'+file,'public/'+file);
copyFileSync('LICENSE','public/LICENSE.txt');
write('public/index.html',read('site/index.html','utf8').replace('<!-- apps -->',()=>cards.join('\n')));
