// Smoke test: loads the built site (dist/) in headless Chrome, at night in English and by day in Arabic (right to left, the tapes in
// Arabic too), first as a visitor whose device only gets the still picture, then with the 3D room. It walks through every item, opens
// the text version and the résumé viewer (draws a highlight, closes it), and fails if the page throws or logs an error.
// Run it after edits: npm run check (= python3 build.py && node tools/smoke.mjs). Needs `npm install` once.
// node tools/smoke.mjs https://…  tests a site that's already up somewhere (wrangler dev, a preview) instead of dist/.
import { openChrome, openDist } from './chrome.mjs';
const IDS = ['about', 'skills', 'work', 'job-3', 'job-0', 'projects', 'sulala', 'xbloom', 'sardi', 'realestate', 'weather', 'trainer', 'satellite', 'iot', 'awards', 'medal', 'education', 'degree-ms', 'degree-bs', 'contact', 'resume', 'window'];
const site = process.argv[2] ? { url: process.argv[2].replace(/\/*$/, '/'), stop() { } } : await openDist();
const browser = await openChrome({ gl: true, args: ['--mute-audio'] });
async function run(scheme) {
  const ar = scheme === 'light', problems = [], bad = p => problems.push(p), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: scheme, reducedMotion: 'reduce' });
  const open = async address => {
    const page = await ctx.newPage(); page.on('pageerror', e => bad('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/GL Driver|GPU stall/.test(m.text())) bad('console error: ' + m.text()); });
    await page.goto(site.url + address); return page;
  };
  const heading = page => page.evaluate(() => document.querySelector('#panel.open h2')?.textContent || '');
  { // the still picture: what everybody sees first, and all that a device without a graphics chip gets (this Chrome has none)
    const page = await open(ar ? '?lang=ar' : '');
    await page.waitForFunction(() => document.querySelector('#still img')?.naturalWidth > 600 && document.documentElement.dataset.room === 'still', null, { timeout: 20000 }).catch(() => bad('the still picture did not show'));
    const [x, y] = await page.evaluate(() => { const h = HOTSPOTS.wide.find(h => h[1] === 'sulala'), B = stillBox(); return [B.x + (h[2] + h[4]) / 2 * B.w, B.y + (h[3] + h[5]) / 2 * B.h]; });
    await page.mouse.click(x, y); await page.waitForTimeout(400);
    if (!await heading(page)) bad('the still picture: a click on the phone opened nothing');
    if (!await page.isVisible('#load3d')) bad('the still picture: no button to load the 3D room');
    await page.close();
  }
  const t0 = Date.now(), page = await open('?3d' + (ar ? '&lang=ar' : ''));
  try { await page.waitForFunction(() => ['ready', 'failed'].includes(document.documentElement.dataset.room), null, { timeout: 180000 }); } catch (e) { bad('the room never finished loading'); }
  if (await page.evaluate(() => document.documentElement.dataset.room) === 'failed') bad('the room could not start');
  const loaded = Date.now() - t0;
  const light = await page.evaluate(() => typeof BAKE === 'undefined' || !BAKE ? 'missing' : BAKE.stale ? 'out of date for ' + BAKE.stale.join(', ') : ''); if (light) bad(`the baked light is ${light}: the room shows a rough guess instead (npm run bake)`);
  for (const id of IDS) { await page.evaluate(h => { location.hash = h; }, id); await page.waitForTimeout(500); if (!await heading(page)) bad(`#${id}: no panel opened`); }
  if (ar) { // the site in Arabic: right to left, the panel on the left, Arabic words; the tape's panel names the Arabic chapter,
    // and its own switch puts just the tapes back in English
    await page.evaluate(() => { location.hash = 'job-3'; }); await page.waitForTimeout(900);
    const L = await page.evaluate(() => ({ dir: document.documentElement.dir, nav: document.querySelector('nav [data-go=about]').textContent, left: document.getElementById('panel').getBoundingClientRect().left }));
    if (L.dir !== 'rtl' || L.nav !== 'عني' || L.left > 640) bad('?lang=ar: the site is not in Arabic, right to left (' + JSON.stringify(L) + ')');
    if (!await page.evaluate(() => /صيف الخرايط/.test(document.querySelector('#panel .note')?.textContent || ''))) bad('?lang=ar: the tape panel does not name the Arabic chapter');
    await page.evaluate(() => document.querySelector('#panel [data-lang=en]')?.click()); await page.waitForTimeout(700);
    if (await page.evaluate(() => !document.querySelector('#panel .note [lang=en]') || !document.querySelector('#panel [data-lang=ar]') || document.documentElement.dir !== 'rtl')) bad('?lang=ar: switching the tapes to English did not take (or changed the site)');
  }
  { // the résumé viewer: opens from #cv, a drag along a line of text highlights those words, Esc closes it, the room carries on
    await page.evaluate(() => { location.hash = 'cv'; }); // (also opens from any View resume button)
    if (!await page.waitForFunction(() => document.getElementById('cv')?.hidden === false && document.querySelectorAll('#cv .cvpage').length === 2, null, { timeout: 25000 }).catch(() => false)) bad('the résumé viewer did not open');
    else {
      await page.waitForTimeout(900); if (await page.getAttribute('[data-cvtool=hl]', 'aria-pressed') !== 'true') await page.click('[data-cvtool=hl]');
      const b = await page.locator('.cvpage').first().boundingBox(); // the summary's first line sits at about 0.172 page widths down
      await page.mouse.move(b.x + b.width * .12, b.y + b.width * .172); await page.mouse.down(); await page.mouse.move(b.x + b.width * .4, b.y + b.width * .173, { steps: 8 }); await page.mouse.up();
      const hl = await page.evaluate(() => JSON.parse(localStorage.getItem('zya-cv') || '{}').pages?.[0]?.strokes?.[0]);
      if (!hl?.r?.length || !/Software/.test(hl.text || '')) bad('the résumé viewer: a drag along a line did not highlight its words (' + JSON.stringify(hl)?.slice(0, 80) + ')');
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); // (the first one closes the new highlight's menu)
      if (await page.evaluate(() => !document.getElementById('cv').hidden)) bad('the résumé viewer: Esc did not close it');
      await page.evaluate(() => { location.hash = 'contact'; }); await page.waitForTimeout(700);
      if (await heading(page) !== (ar ? 'تواصل معي' : 'Get in touch')) bad('the room did not carry on after the viewer');
    }
  }
  await page.evaluate(() => document.querySelector('#bLofi').click()); await page.waitForTimeout(500); // (with a panel still open: it should get out of the way)
  if (!await page.evaluate(() => document.querySelector('#lofi').classList.contains('on') && document.querySelectorAll('#lofi h2').length > 4)) bad('the text version did not open');
  if (await page.evaluate(() => document.querySelector('#panel').classList.contains('open'))) bad('the text version: the panel stayed open in front of it');
  await page.evaluate(() => document.querySelector('#bLofi').click()); await page.waitForTimeout(300);
  if (await page.evaluate(() => document.documentElement.classList.contains('day')) !== ar) bad(`expected ${ar ? 'day' : 'night'} for a ${scheme} system setting`);
  console.log(`${ar ? 'day, in Arabic' : 'night'}: the room was ready in ${(loaded / 1000).toFixed(1)} s, ${IDS.length} items, résumé viewer, text version` + (problems.length ? `, ${problems.length} problem(s):` : ': ok'));
  problems.forEach(p => console.log('   ' + p)); await ctx.close(); return problems.length;
}
const failed = await Promise.all(['dark', 'light'].map(run)); await browser.close(); site.stop();
process.exit(failed.some(Boolean) ? 1 : 0);
