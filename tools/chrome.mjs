// A Chrome for the tools that draw or check the site (stills, diplomas, bake, smoke, shot, review): openChrome({ gl: true }) gives one
// that can also draw the 3D room without a graphics card. CHROME can name the program; otherwise the usual places are tried.
import fs from 'fs'; import http from 'http'; import net from 'net'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright')); }
const PLACES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
export async function openChrome({ gl = false, args = [] } = {}) {
  const executablePath = PLACES.find(p => p && fs.existsSync(p)); if (!executablePath) throw new Error('No Chrome found: set CHROME to its path');
  return chromium.launch({ executablePath, args: [...(gl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : []), ...args] });
}
// The site as it is in src/ right now, served by dev.py on a port of its own: { url, stop }
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function openSite() {
  const port = await new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const p = spawn(process.env.PYTHON || 'python3', [path.join(root, 'dev.py'), port], { cwd: root, stdio: 'ignore' }), url = `http://localhost:${port}/`;
  for (let i = 0; ; i++) { try { if ((await fetch(url)).ok) break; } catch (e) { } if (i > 50) throw new Error('dev.py did not start'); await new Promise(r => setTimeout(r, 100)); }
  return { url, stop: () => p.kill() };
}
// The built site in dist/, as a web server sends it: { url, stop }
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', mp3: 'audio/mpeg', pdf: 'application/pdf' };
export async function openDist() {
  const s = http.createServer((q, r) => fs.readFile(path.join(root, 'dist', path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(q.url.split('?')[0]).slice(1) || 'html'] ?? 'application/octet-stream' }); r.end(e ? 'not found' : b); }));
  await new Promise(r => s.listen(0, r)); return { url: `http://localhost:${s.address().port}/`, stop: () => s.close() };
}
// a page of the site with the live room up and running (add to the address with `extra`, such as '&lang=ar'; first: a script to run
// before the site's own)
export async function openRoom(browser, url, { extra = '', first = '', viewport = { width: 1280, height: 800 }, ...o } = {}) {
  const page = await browser.newPage({ viewport, ...o }); page.on('pageerror', e => console.error('page error:', e.message)); if (first) await page.addInitScript(first);
  await page.goto(`${url}?3d${extra}`); await page.waitForFunction(() => ['ready', 'failed'].includes(document.documentElement.dataset.room), null, { timeout: 120000 });
  if (await page.evaluate(() => document.documentElement.dataset.room) !== 'ready') throw new Error('The 3D room did not start'); return page;
}
// Make the AVIF and WebP the site ships out of PNGs in a folder: [name, width, height] or just [name] (tools/encode.py)
export function encode(dir, jobs) {
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify(jobs)); const r = spawnSync(process.env.PYTHON || 'python3', [path.join(root, 'tools/encode.py'), dir, path.join(root, 'assets/room')], { stdio: 'inherit' }); if (r.status) throw new Error('tools/encode.py failed');
}
