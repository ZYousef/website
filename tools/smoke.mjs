// Smoke test: loads the built site (dist/index.html) in headless Chrome, at night in English and by day in Arabic (?lang=ar:
// right to left, the tapes in Arabic too), walks through every item, opens the text version and the résumé viewer (draws a highlight, closes it), and fails
// if the page throws or logs an error. If the room takes longer than the loading screen waits, the site switches to the text
// version (BOOT, src/02-ui.js); the test then enters the room once it's ready, as a visitor would. Run it after edits: npm run check
// (= python3 build.py && node tools/smoke.mjs). Needs `npm install` once. CHROME=/path/to/chrome picks the browser.
import { chromium } from 'playwright-core';
import fs from 'fs'; import path from 'path';
const IDS = ['about', 'skills', 'work', 'job-3', 'job-0', 'projects', 'sulala', 'xbloom', 'sardi', 'realestate', 'weather', 'trainer', 'satellite', 'iot', 'awards', 'medal', 'education', 'degree-ms', 'degree-bs', 'contact', 'resume', 'window'];
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', args: process.env.GPU ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
for (const scheme of ['dark', 'light']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: scheme, reducedMotion: 'reduce' });
  const problems = [];
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/GL Driver|GPU stall|Failed to load resource/.test(m.text())) problems.push('console error: ' + m.text()); });
  await page.route('**/*', async r => {
    const u = r.request().url();
    if (u.startsWith('http://local/')) { const f = u.slice(13).split(/[#?]/)[0] || 'dist/index.html'; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' }); return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.mp3') ? 'audio/mpeg' : f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.js') ? 'application/javascript' : f.endsWith('.webp') ? 'image/webp' : f.endsWith('.pdf') ? 'application/pdf' : 'text/html' }); }
    if (u.includes('fonts.googleapis')) return r.fulfill({ body: fs.readFileSync('fontcache/local.css'), contentType: 'text/css' });
    return r.abort();
  });
  const t0 = Date.now();
  const ar = scheme === 'light';
  await page.goto('http://local/dist/index.html' + (ar ? '?lang=ar' : ''));
  let note = '';
  try {
    await page.waitForFunction(() => ['ready', 'failed'].includes(document.documentElement.dataset.room), null, { timeout: 180000 });
    if (await page.evaluate(() => document.documentElement.dataset.room) === 'failed') problems.push('the room could not start (text version only)');
    else if (await page.evaluate(() => document.body.classList.contains('lofi'))) { note = ' (slow start: went to the text version first)'; await page.click('#bLofi'); await page.waitForTimeout(800); }
  } catch (e) { problems.push('the room never finished booting'); }
  const booted = Date.now() - t0;
  for (const id of IDS) {
    await page.evaluate(h => { location.hash = h; }, id); await page.waitForTimeout(700);
    const h2 = await page.evaluate(() => document.querySelector('#panel.open h2')?.textContent || '');
    if (!h2) problems.push(`#${id}: no panel opened`);
  }
  if (ar) { // the site in Arabic: right to left, the panel on the left, Arabic words; the tape's panel names the Arabic chapter,
    // and its own switch puts just the tapes back in English
    await page.evaluate(() => { location.hash = 'job-3'; }); await page.waitForTimeout(900);
    const L = await page.evaluate(() => ({ dir: document.documentElement.dir, nav: document.querySelector('nav [data-go=about]').textContent, left: document.getElementById('panel').getBoundingClientRect().left }));
    if (L.dir !== 'rtl' || L.nav !== 'عني' || L.left > 640) problems.push('?lang=ar: the site is not in Arabic, right to left (' + JSON.stringify(L) + ')');
    if (!await page.evaluate(() => /صيف الخرايط/.test(document.querySelector('#panel .note')?.textContent || ''))) problems.push('?lang=ar: the tape panel does not name the Arabic chapter');
    await page.evaluate(() => document.querySelector('#panel [data-lang=en]')?.click()); await page.waitForTimeout(700);
    if (await page.evaluate(() => !document.querySelector('#panel .note [lang=en]') || !document.querySelector('#panel [data-lang=ar]') || document.documentElement.dir !== 'rtl')) problems.push('?lang=ar: switching the tapes to English did not take (or changed the site)');
  }
  { // the résumé viewer: opens from #cv, a drag along a line of text highlights those words, Esc closes it, the room carries on
    await page.evaluate(() => { location.hash = 'cv'; }); await page.waitForTimeout(1200); // (also opens from any View resume button)
    if (!await page.evaluate(() => !document.getElementById('cv')?.hidden && document.querySelectorAll('#cv .cvpage').length === 2)) problems.push('résumé viewer did not open');
    else {
      if (await page.getAttribute('[data-cvtool=hl]', 'aria-pressed') !== 'true') await page.click('[data-cvtool=hl]');
      const b = await page.locator('.cvpage').first().boundingBox(); // the summary's first line sits at about 0.172 page widths down
      await page.mouse.move(b.x + b.width * .12, b.y + b.width * .172); await page.mouse.down(); await page.mouse.move(b.x + b.width * .4, b.y + b.width * .173, { steps: 8 }); await page.mouse.up();
      const hl = await page.evaluate(() => JSON.parse(localStorage.getItem('zya-cv') || '{}').pages?.[0]?.strokes?.[0]);
      if (!hl?.r?.length || !/Software/.test(hl.text || '')) problems.push('résumé viewer: a drag along a line did not highlight its words (' + JSON.stringify(hl)?.slice(0, 80) + ')');
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); // (the first one closes the new highlight's menu)
      if (await page.evaluate(() => !document.getElementById('cv').hidden)) problems.push('résumé viewer: Esc did not close it');
      await page.evaluate(() => { location.hash = 'contact'; }); await page.waitForTimeout(700);
      if (await page.evaluate(() => document.querySelector('#panel.open h2')?.textContent) !== (ar ? 'تواصل معي' : 'Get in touch')) problems.push('the room did not carry on after the viewer');
    }
  }
  await page.evaluate(() => document.querySelector('#bLofi').click()); await page.waitForTimeout(500);
  if (!await page.evaluate(() => document.querySelector('#lofi').classList.contains('on') && document.querySelectorAll('#lofi h2').length > 4)) problems.push('text version did not open');
  await page.evaluate(() => document.querySelector('#bLofi').click()); await page.waitForTimeout(500);
  const day = await page.evaluate(() => document.body.classList.contains('day'));
  if (day !== (scheme === 'light')) problems.push(`expected ${scheme === 'light' ? 'day' : 'night'} for a ${scheme} system setting`);
  console.log(`${scheme === 'light' ? 'day, in Arabic' : 'night'}  booted in ${(booted / 1000).toFixed(1)} s${note}, ${IDS.length} items, résumé viewer` + (problems.length ? `, ${problems.length} problem(s):` : ': ok'));
  problems.forEach(p => console.log('   ' + p)); failed += problems.length;
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
