// Headless screenshots of the site. Run from the project root after `npm install`.
import { chromium } from 'playwright-core';
import fs from 'fs'; import path from 'path';
const [,, outdir='rev', w='1440', h='900', mode='desktop', idsArg=''] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const mobile = mode !== 'desktop';
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', args: process.env.GPU ? [] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }); // installed Chrome; CHROME=/path overrides, GPU=1 uses the real GPU instead of software GL
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
  userAgent: mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined,
  reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' });
const page = await ctx.newPage();
const logs = []; page.on('console', m => { if (!/GPU stall|KHR_parallel|GL Driver/.test(m.text())) logs.push(m.type() + ': ' + m.text()); }); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
await page.route('**/*', async r => {
  const u = r.request().url();
  if (u.startsWith('http://local/')) { const f = u.slice(13).split(/[#?]/)[0] || 'index.html'; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' }); return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'application/javascript' : f.endsWith('.mp3') ? 'audio/mpeg' : f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.woff') ? 'font/woff' : 'text/html' }); }
  if (u.includes('fonts.googleapis')) return r.fulfill({ body: fs.readFileSync('fontcache/local.css'), contentType: 'text/css' });
  return r.abort();
});
const t0 = Date.now();
await page.goto('http://local/' + (process.env.PAGE || 'dist/index.html'));
await page.waitForFunction(() => document.querySelector('#boot')?.classList.contains('gone'), null, { timeout: 120000 });
console.log('boot ms', Date.now() - t0);
await page.waitForTimeout(3000);
await page.screenshot({ path: `${outdir}/00-home.png`, timeout: 120000 });
const info = await page.evaluate(() => { const r = window.__R; return r ? { calls: r.info.render.calls, tris: r.info.render.triangles, geos: r.info.memory.geometries, tex: r.info.memory.textures, progs: r.info.programs?.length, pick: window.__PICK } : null; });
console.log('info', JSON.stringify(info));
const ids = idsArg ? idsArg.split(',') : ['about','skills','work','job-0','projects','sulala','xbloom','sardi','realestate','weather','trainer','satellite','iot','awards','medal','education','contact','resume','window'];
let n = 1;
for (const id of ids) {
  await page.evaluate(id => { location.hash = id; }, id);
  await page.waitForTimeout(+(process.env.WAIT || 3500));
  await page.screenshot({ path: `${outdir}/${String(n++).padStart(2,'0')}-${id}.png`, timeout: 120000 });
}
if (!idsArg) { await page.evaluate(() => document.querySelector('#bLofi').click()); await page.waitForTimeout(800); await page.screenshot({ path: `${outdir}/99-lofi.png`, timeout: 120000 }); }
console.log(logs.slice(0, 40).join('\n'));
await browser.close();
