#!/usr/bin/env node
// Draw the lettering in the room ahead of time: node tools/labels.mjs   (needs a Chrome, and Python with Pillow 11.3 or newer)
//
// Run it after changing any words written on an object (labelTex in src/2*.js, or what they're made from in src/01-content.js: the
// tapes' spines, the card, the plates). Until then a changed label is drawn in the visitor's browser, which looks the same but
// takes longer. It opens the site as it is in src/, collects the labels, packs them into one picture, and writes
//   assets/room/labels.webp                     that picture
//   src/13-labels.js                            where each label is in it, by a checksum of what it says
//   assets/room/satellite(-big).avif and .webp  the satellite print on the desk (a made-up city, drawn further down here): a
//                                               small one for the room, and a big one for looking at it up close
import fs from 'fs'; import os from 'os'; import path from 'path'; import { encode, openChrome, openRoom, openSite, root } from './chrome.mjs';
const PAD = 16; // each label's background goes on this far around it, so its neighbours don't bleed in when it's seen from afar

/* eslint-disable no-undef */
function sheet(PAD) { // all of them on one canvas, as small as it can be
  const L = [...new Map(LABELED.map(([key, c, bg]) => [key, { key, c, bg, w: c.width + 2 * PAD, h: c.height + 2 * PAD }])).values()].sort((a, b) => b.h - a.h || b.w - a.w);
  const pack = W => { // each goes as high up as it fits; `free` are the (overlapping) empty rectangles left
    let free = [[0, 0, W, 1e5]], H = 0;
    for (const l of L) {
      const f = free.filter(r => r[2] >= l.w && r[3] >= l.h).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0]; if (!f) return Infinity;
      const [x, y] = f, X = x + l.w, Y = y + l.h; l.x = x; l.y = y; H = Math.max(H, Y);
      free = free.flatMap(r => { const [a, b, w, h] = r; return a >= X || b >= Y || a + w <= x || b + h <= y ? [r] : [[a, b, w, y - b], [a, b, x - a, h], [a, Y, w, b + h - Y], [X, b, a + w - X, h]].filter(q => q[2] > 0 && q[3] > 0); });
    }
    return H;
  };
  let best = [Infinity]; for (let W = 1088; W <= 2560; W += 16) { const H = Math.ceil(pack(W) / 16) * 16; if (H <= 2560 && W * H < best[0]) best = [W * H, W, H]; }
  const [, W, H] = best, c = document.createElement('canvas'), g = c.getContext('2d'); pack(W); c.width = W; c.height = H; g.fillRect(0, 0, W, H);
  for (const l of L) { g.fillStyle = l.bg; g.fillRect(l.x, l.y, l.w, l.h); g.drawImage(l.c, l.x + PAD, l.y + PAD); }
  return { W, H, png: c.toDataURL('image/png').split(',')[1], at: L.map(l => [l.key, [(l.x + PAD) / W, (l.y + PAD) / H, l.c.width / W, l.c.height / H].map(v => +v.toFixed(5))]) };
}
function satellite() { // a coastal city from above, its built-up areas marked
  const c = document.createElement('canvas'), g = c.getContext('2d'), w = 1400, h = 1000; c.width = 1120; c.height = 800; g.scale(.8, .8); seed = 90210;
  const coast = (x, y) => x + Math.sin(y * .01) * 60 + Math.sin(y * .043) * 18, down = (f, n = h, s = 40) => { for (let y = 0; y <= n; y += s) f(y); };
  g.fillStyle = '#7d705a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0f3f57'; g.beginPath(); g.moveTo(0, 0); g.lineTo(260, 0); down(y => g.lineTo(coast(240, y), y)); g.lineTo(0, h); g.fill();
  g.strokeStyle = 'rgba(140,220,220,.5)'; g.lineWidth = 10; g.beginPath(); down(y => g.lineTo(coast(248, y), y)); g.stroke();
  g.strokeStyle = 'rgba(30,28,24,.55)'; g.lineWidth = 3; g.beginPath();
  for (let x = 320; x < w; x += R(26, 48)) { g.moveTo(x, 0); g.lineTo(x + R(-30, 30), h); } for (let y = 0; y < h; y += R(26, 48)) { g.moveTo(300, y); g.lineTo(w, y + R(-20, 20)); } g.stroke();
  for (const col of ['rgba(232,220,196,.75)', 'rgba(196,180,150,.7)', 'rgba(120,104,82,.7)']) { g.fillStyle = col; for (let i = 0; i < 900; i++) g.fillRect(R(320, w), R(0, h), R(5, 17), R(5, 17)); }
  g.lineWidth = 9;
  for (const [fill, line, z] of [['rgba(228,60,40,.42)', '#ff4a3d', [[420, 120], [760, 90], [820, 380], [460, 430]]], ['rgba(228,60,40,.42)', '#ff4a3d', [[860, 520], [1240, 480], [1280, 860], [900, 900]]], ['rgba(255,200,40,.42)', '#ffd91f', [[380, 560], [700, 600], [640, 880], [360, 820]]]]) {
    g.fillStyle = fill; g.strokeStyle = line; g.beginPath(); z.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = '#f3ede0'; g.fillRect(0, h - 96, w, 96); txt(g, 'URBAN AREA CLASSIFICATION · TILE 21.5N 39.2E', 30, h - 30, HJ(58, 600), '#1b1d21');
  [['#ff4a3d', 'URBAN', w - 350], ['#ffd91f', 'MIXED', w - 172]].forEach(([col, t, x]) => { g.fillStyle = col; g.fillRect(x, h - 68, 38, 38); txt(g, t, x + 48, h - 33, HJ(46, 500), '#1b1d21'); });
  return c.toDataURL('image/png').split(',')[1];
}
/* eslint-enable no-undef */

const site = await openSite(), browser = await openChrome({ gl: true }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zya-labels-')), save = (name, b64) => fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(b64, 'base64'));
try {
  const page = await openRoom(browser, site.url, { first: 'window.LABELED = []', viewport: { width: 640, height: 480 } }), s = await page.evaluate(sheet, PAD), map = await page.evaluate(satellite);
  save('labels', s.png); for (const n of ['satellite', 'satellite-big']) save(n, map);
  encode(dir, [['labels'], ['satellite', 448, 320], ['satellite-big']]);
  fs.writeFileSync(path.join(root, 'src/13-labels.js'), `// src/13-labels.js · Where each label is in the picture with all the lettering (assets/room/labels.webp): its left, top, width and height\n// as fractions, by a checksum of what it says (labelTex, 10). Made by tools/labels.mjs: run that again when the words change.\nconst LABELS = {\n${s.at.map(([k, r]) => `  ${k}: [${r.join(', ')}]`).join(',\n')}\n};\n`);
  console.log(`${s.at.length} labels on ${s.W} x ${s.H}`);
} finally { await browser.close(); site.stop(); }
fs.rmSync(dir, { recursive: true, force: true });
