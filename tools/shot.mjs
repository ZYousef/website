// Headless screenshots of the site. Run from the project root after `npm install`.
import { chromium } from 'playwright-core';
import fs from 'fs'; import path from 'path';
const [,, out='shot.png', w='1440', h='900', hash='', wait='6000', act=''] = process.argv;
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', args: process.env.GPU ? [] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }); // installed Chrome; CHROME=/path overrides, GPU=1 uses the real GPU instead of software GL
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF||1), reducedMotion: process.env.RM ? 'reduce' : 'no-preference', colorScheme: process.env.CS || 'dark' });
const logs=[]; page.on('console', m => logs.push(m.type()+': '+m.text())); page.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
await page.route('**/*', async r => {
  const u = r.request().url();
  if (u.startsWith('http://local/')) { const f = u.slice(13).split(/[#?]/)[0] || 'index.html'; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' }); return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'application/javascript' : f.endsWith('.mp3') ? 'audio/mpeg' : f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.woff') ? 'font/woff' : 'text/html' }); }
  if (u.includes('fonts.googleapis')) return r.fulfill({ body: fs.readFileSync('fontcache/local.css'), contentType: 'text/css' });
  return r.abort();
});
await page.goto('http://local/' + (process.env.PAGE || 'dist/index.html') + (hash ? '#' + hash : ''));
await page.waitForTimeout(+wait);
if (act) { await page.evaluate(act); await page.waitForTimeout(2500); }
await page.screenshot({ path: out, timeout: 120000 });
console.log(logs.slice(0,30).join('\n'));
await browser.close();
