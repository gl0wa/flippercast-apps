import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';

const tools = createRequire(resolve(process.env.RECEIVER || '.receiver','web/phone/package.json'));
const {chromium} = tools('playwright');
const decode = tools('jsqr');
const base = new URL('../public/',import.meta.url);
const origin = 'https://gl0wa.github.io/flippercast-apps/';
const catalogue = JSON.parse(readFileSync(new URL('workshop/catalog.json',base)));
const inputs = {
  relay:'Enter ArrowRight ArrowRight Enter', cargo:'ArrowRight ArrowRight ArrowRight',
  pixel:'Enter', resistor:'Enter', focus:'Enter', display:'ArrowRight', morse:'ArrowRight',
  duel:'Enter', score:'ArrowUp', led:'Enter', bits:'Enter', antenna:'ArrowUp',
  logic:'ArrowUp', lapse:'Enter', uart:'Enter', orbit:'ArrowUp'
};

test('public catalogue, QR, filters and all interactive previews',async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',route => {
    const url = route.request().url();
    const file = url.slice(origin.length) || 'index.html';
    if (!url.startsWith(origin) || !/^[a-z.-]+$/.test(file)) {
      errors.push(url);
      return route.abort();
    }
    return route.fulfill({path:resolve('public',file)});
  });
  page.on('console',msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(origin);
  const image = await page.locator('img').evaluate(img => {
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    g.drawImage(img,0,0);
    return {pixels:Array.from(g.getImageData(0,0,canvas.width,canvas.height).data),size:canvas.width};
  });
  const url = new URL(await page.locator('aside a').getAttribute('href'),origin);
  assert.equal(decode(new Uint8ClampedArray(image.pixels),image.size,image.size).data,url.href);
  for (const width of [320,448,1280]) {
    await page.setViewportSize({width,height:800});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  for (const category of ['games','tools','education','media','all']) {
    await page.locator('[data-filter="'+category+'"]').click();
    assert.equal(await page.locator('article:visible').count(),catalogue.releases.filter(r =>
      category === 'all' || r.manifest.category === category).length);
  }
  const canvas = page.locator('canvas');
  const frame = () => canvas.evaluate(c => c.toDataURL());
  assert.equal(await page.locator('.art svg').count(),16);
  for (const entry of catalogue.releases) {
    const id = entry.path.split('.')[0];
    const button = page.locator('[data-app="'+id+'"]');
    await button.click();
    assert.equal(await page.locator('dialog h2').innerText(),entry.manifest.name);
    const before = await frame();
    for (const key of inputs[id].split(' ')) await page.keyboard.press(key);
    assert.ok(before !== await frame(),id+' did not redraw');
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    assert.ok(await button.evaluate(b => b === document.activeElement));
    assert.deepEqual(errors,[]);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-app="bits"]').click();
  const before = await frame();
  await page.locator('[data-key="ok"]').click();
  assert.ok(before !== await frame());
  await page.locator('[data-key="right"]').click();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key),'ok');
  const moved = await frame();
  await page.keyboard.press('Enter');
  assert.notEqual(moved, await frame());
  for (const [width,height] of [[320,568],[412,892],[568,320],[844,390],[915,412]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('dialog').evaluate(dialog => {
      const area = dialog.getBoundingClientRect();
      return area.top >= 0 && area.bottom <= innerHeight && dialog.scrollHeight <= dialog.clientHeight &&
        [...dialog.querySelectorAll('button,canvas')].every(node => {
          const r = node.getBoundingClientRect();
          return r.top >= area.top && r.bottom <= area.bottom && r.left >= 0 && r.right <= innerWidth &&
            r.width >= 44 && r.height >= 44;
        });
    }), 'all controls visible at '+width+'×'+height);
  }
  await page.locator('#close').click();
  await page.waitForFunction(() => !document.documentElement.classList.contains('playing'));
  assert.deepEqual(errors,[]);
});
