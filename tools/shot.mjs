// Pictures of the site as it is in src/ right now, with the 3D room up. After `npm install`:
//   node tools/shot.mjs                                     the opening view, 1440 × 900, by night → rev/home.png
//   node tools/shot.mjs home,work,sulala,window day phone   several items (their address: zya.sa/#work), by day, on a phone
// The words after the items, in any order: day | night, ar | en, phone, and text for the text version. A size like 1280x800 sets the window.
import fs from 'fs';
import { openChrome, openSite, openRoom } from './chrome.mjs';
const [items = 'home', ...words] = process.argv.slice(2), has = w => words.includes(w), size = words.map(w => /^(\d+)x(\d+)$/.exec(w)).find(Boolean), phone = has('phone');
const viewport = size ? { width: +size[1], height: +size[2] } : phone ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const site = await openSite(), browser = await openChrome({ gl: true, args: ['--mute-audio'] }); fs.mkdirSync('rev', { recursive: true });
const page = await openRoom(browser, site.url, { extra: has('ar') ? '&lang=ar' : '&lang=en', viewport, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1, colorScheme: has('day') ? 'light' : 'dark', reducedMotion: 'reduce' });
if (has('text')) await page.evaluate(() => setLofi(true)); else await page.waitForFunction(() => OBJ.pano?.visible === false, null, { timeout: 60000 }).catch(() => { }); // (the live city outside comes last)
for (const id of items.split(',')) {
  if (id !== 'home') await page.evaluate(h => { location.hash = h; }, id); await page.waitForTimeout(1800);
  const f = `rev/${[id, ...words].join('-')}.png`; await page.screenshot({ path: f, timeout: 120000 }); console.log(f);
}
await browser.close(); site.stop();
