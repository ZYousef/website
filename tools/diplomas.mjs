#!/usr/bin/env node
// Draw the two KFUPM diplomas that hang in the room: node tools/diplomas.mjs  (after npm install; set CHROME to a Chrome or Chromium
// if there's none in a usual place)
//
// Writes assets/room/diploma-ms.webp and diploma-bs.webp (for the wall) and …-big.webp (2048 px across, for reading one up close).
// They're drawn here once instead of in every visitor's browser, which would need five more typefaces and a good second for it.
// They're laid out like Yousef's real diplomas: green calligraphy and blackletter, bilingual columns, graduation date, registrar and
// president lines. The university's emblem, the real signatures, the verification QR and the ID line are deliberately not
// reproduced: the seal is a generic gold foil rosette, the signatures and the QR are made up.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { openChrome } from './chrome.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets/room');
const DIPS = [
  { id: 'ms', seed: 2025, en: 'Master of High Performance and Cloud Computing', ar: 'ماجستير في الحوسبة عالية الأداء والحوسبة السحابية', date: 'May 28, 2025' },
  { id: 'bs', seed: 2022, en: 'Bachelor of Science in Computer Science', ar: 'بكالوريوس علوم في علوم الحاسب الآلي', honEn: 'with Third Honors', honAr: 'مع مرتبة الشرف الثالثة', date: 'Jan. 5, 2022' },
];
// Arabic faces picked against the originals: the Diwani lines → Gulzar (flowing, high-contrast nastaliq), the Naskh body (names,
// degree) → Noto Naskh Arabic. No free font is true Thuluth or Diwani, so the university's name is the calligraphy itself, traced
// from a photo of the real diploma (assets-src/diploma-heading.webp) and tinted green.
const FONTS = [['UnifrakturMaguntia', 'unifrakturmaguntia', 'latin', 400], ['EB Garamond', 'eb-garamond', 'latin', 400], ['EB Garamond', 'eb-garamond', 'latin', 600], ['Gulzar', 'gulzar', 'arabic', 400], ['Noto Naskh Arabic', 'noto-naskh-arabic', 'arabic', 400], ['Noto Naskh Arabic', 'noto-naskh-arabic', 'arabic', 700], ['Amiri', 'amiri', 'arabic', 400]];

/* eslint-disable no-undef */
async function drawAll(fonts, heading, DIPS, small, big) { // (this part runs in the browser)
for (const [family, weight, b64] of fonts) { const f = new FontFace(family, `url(data:font/woff2;base64,${b64})`, { weight }); document.fonts.add(await f.load()); }
const GREEN = '#2c6a35', INK = '#2c2a26', H = Math.round(1600 / 246 * 181); // (the paper in the room is 24.6 × 18.1 cm)
const BL = '"UnifrakturMaguntia", "EB Garamond", serif', DWN = 'Gulzar, Amiri, serif', NSK = '"Noto Naskh Arabic", Amiri, serif';
const headImg = new Image(); headImg.src = 'data:image/webp;base64,' + heading; await headImg.decode();
const headInk = document.createElement('canvas'); headInk.width = headImg.naturalWidth; headInk.height = headImg.naturalHeight; { const o = headInk.getContext('2d'); o.drawImage(headImg, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = GREEN; o.fillRect(0, 0, headInk.width, headInk.height); }
function noise(g, w, h, a, n = 9000, s = 1.5, r = rnd) {
  const img = g.getImageData(0, 0, w, h), d = img.data, sz = Math.max(1, Math.round(s));
  for (let i = 0; i < n; i++) {
    const v = r() < .5 ? 0 : 255, al = a * r(), x0 = r() * w | 0, y0 = r() * h | 0, x1 = Math.min(w, x0 + sz), y1 = Math.min(h, y0 + sz);
    for (let y = y0; y < y1; y++) for (let k = (y * w + x0) * 4, e = (y * w + x1) * 4; k < e; k += 4) { d[k] += (v - d[k]) * al; d[k + 1] += (v - d[k + 1]) * al; d[k + 2] += (v - d[k + 2]) * al; }
  }
  g.putImageData(img, 0, 0);
}
const mul = sd => () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fit = (c, txt, x, y, font, px, maxW) => { c.font = font.replace('#', px); const m = c.measureText(txt).width; if (m > maxW) c.font = font.replace('#', Math.floor(px * maxW / m)); c.fillText(txt, x, y); };
const drawDip = (c, w, h, D, seed) => {
  const r = mul(seed), X = f => f * w;
  c.setTransform(w / 1600, 0, 0, w / 1600, 0, 0); w = 1600; h = H; // layout in a fixed 1600-wide space, drawn at any size
  c.fillStyle = '#f2efe5'; c.fillRect(0, 0, w, h);
  const gr = c.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, w * .75); gr.addColorStop(0, 'rgba(255,255,252,.45)'); gr.addColorStop(1, 'rgba(150,135,100,.12)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  // faint security background: rows of small rosettes across the middle
  c.strokeStyle = 'rgba(110,112,100,.045)'; c.lineWidth = 1.3;
  for (let row = 0, y = 330; y < 960; y += 44, row++) for (let x = 110 + (row % 2) * 22; x < w - 100; x += 44) { c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.translate(0, (h - 1131) / 2); // (the layout is 1131 tall, in the middle)
  // titles
  { const tw = w * .68, th = tw * headInk.height / headInk.width; c.drawImage(headInk, (w - tw) / 2, 214 - th, tw, th); } // the Thuluth heading
  c.fillStyle = GREEN; fit(c, 'King Fahd University of Petroleum & Minerals', w / 2, 286, `400 #px ${BL}`, 66, w * .69);
  // English column
  const L = X(.27), Rr = X(.75), en = (t, y, px = 25, col = INK) => { c.fillStyle = col; fit(c, t, L, y, `400 #px ${BL}`, px, 560); };
  en('Based on the powers vested in the University Council', 345); en('and upon the recommendation of the faculty', 379);
  en('Yousef Abdullah Fares Almofadhali', 468, 40, GREEN); en('Alzahrani', 512, 40, GREEN);
  en('has been conferred the degree of', 583);
  en(D.en, 650, 33, GREEN);
  let y = 700; if (D.honEn) { en(D.honEn, y, 26); y += 66; } else y += 8;
  en('With all the rights, privileges and honors', y); en('thereunto appertaining', y + 34);
  // Arabic column
  const arF = (t, yy, px, font, col = INK, maxW = 540) => { c.fillStyle = col; c.direction = 'rtl'; fit(c, t, Rr, yy, font, px, maxW); c.direction = 'ltr'; };
  arF('استناداً إلى الصلاحيات المخولة لمجلس الجامعة', 340, 32, `400 #px ${DWN}`, INK, 470); arF('وبناءً على التوصيات المرفوعة من هيئة التدريس', 384, 32, `400 #px ${DWN}`, INK, 470);
  arF('تقـــرر منـــح', 424, 20, `400 #px ${NSK}`);
  arF('يوسف بن عبدالله بن فارس المفضلي الزهراني', 494, 34, `700 #px ${NSK}`, GREEN);
  arF('درجـــة', 583, 21, `400 #px ${NSK}`);
  arF(D.ar, 650, 30, `700 #px ${NSK}`, GREEN);
  let ya = 712; if (D.honAr) { arF(D.honAr, ya - 8, 23, `700 #px ${NSK}`); ya += 60; } else ya += 14;
  arF('مع ما يلازم هذه الدرجة من حقوق وامتيازات.', ya, 30, `400 #px ${DWN}`, INK, 450);
  // graduation date
  c.fillStyle = INK; c.direction = 'rtl'; c.font = `400 18px ${NSK}`; c.fillText('تاريخ التخرج', w / 2, 822); c.direction = 'ltr';
  c.font = '400 20px "EB Garamond"'; c.fillText('Graduation date', w / 2, 848); c.font = '600 27px "EB Garamond"'; c.fillText(D.date, w / 2, 880);
  // decorative QR (random modules, encodes nothing) + Verify
  const qx = X(.14) - 50, qy = 900, m = 100 / 25; c.fillStyle = '#1d1d1b';
  for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) { const fin = (a, b) => a < 7 && b < 7; const inF = fin(i, j) || fin(24 - i, j) || fin(i, 24 - j); if (inF) continue; if (r() < .48) c.fillRect(qx + i * m, qy + j * m, m, m); }
  [[0, 0], [18, 0], [0, 18]].forEach(([i, j]) => { c.fillRect(qx + i * m, qy + j * m, 7 * m, 7 * m); c.fillStyle = '#f2efe5'; c.fillRect(qx + (i + 1) * m, qy + (j + 1) * m, 5 * m, 5 * m); c.fillStyle = '#1d1d1b'; c.fillRect(qx + (i + 2) * m, qy + (j + 2) * m, 3 * m, 3 * m); });
  c.font = '400 15px "EB Garamond"'; c.fillText('Verify', X(.14), 1022);
  // signatures (made-up strokes) and titles
  const sig = (x, yy) => { // looping cursive stroke (a trochoid with uneven loop heights), a tall first letter and a return flourish
    c.strokeStyle = 'rgba(24,34,98,.9)'; c.lineCap = 'round'; c.lineJoin = 'round';
    const loops = 5 + (r() * 3 | 0), len = 150, a = len / (loops * Math.PI * 2), amps = Array.from({ length: loops + 1 }, (_, k) => (k === 0 ? 30 : 9) + r() * 16), tilt = .35;
    c.beginPath();
    for (let i = 0; i <= 320; i++) { const t = i / 320 * loops * Math.PI * 2, k = Math.floor(t / (Math.PI * 2)), dy = -amps[k] * Math.sin(t); const px = x - len / 2 + a * t + 10 * Math.cos(t + Math.PI) - dy * tilt, py = yy + dy; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.lineWidth = 2.3; c.stroke();
    c.beginPath(); c.moveTo(x + len / 2 + 6, yy - 4); c.bezierCurveTo(x + len / 2 + 40, yy + 26, x - 30, yy + 36 + r() * 8, x - len / 2 - 26, yy + 14); c.lineWidth = 1.7; c.stroke();
  };
  sig(X(.33), 930); sig(X(.70), 930);
  c.fillStyle = INK; c.direction = 'rtl'; c.font = `400 21px ${NSK}`; c.fillText('مسجل الجامعة', X(.33), 990); c.fillText('رئيس الجامعة', X(.70), 990); c.direction = 'ltr';
  c.font = '400 21px "EB Garamond"'; c.fillText('University Registrar', X(.33), 1022); c.fillText('University President', X(.70), 1022);
  // generic gold foil rosette where the emblem sits on the original
  c.save(); c.translate(w / 2, 975);
  for (let i = 0; i < 48; i++) { c.rotate(Math.PI * 2 / 48); c.fillStyle = i % 2 ? '#c49d45' : '#ddbb64'; c.beginPath(); c.moveTo(-4.5, -50); c.lineTo(0, -64); c.lineTo(4.5, -50); c.closePath(); c.fill(); }
  const sg = c.createRadialGradient(-15, -15, 5, 0, 0, 52); sg.addColorStop(0, '#f2da90'); sg.addColorStop(.6, '#c9a043'); sg.addColorStop(1, '#9f7b2a'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 51, 0, 7); c.fill();
  c.strokeStyle = 'rgba(105,76,18,.5)'; c.lineWidth = 1.6; [43, 24].forEach(rad => { c.beginPath(); c.arc(0, 0, rad, 0, 7); c.stroke(); });
  for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, -41); c.stroke(); }
  c.restore();
  // blind emboss, bottom right: white relief rings, no emblem
  c.save(); c.translate(X(.85), 965);
  [[0, 'rgba(255,255,255,.55)'], [1.6, 'rgba(120,110,90,.16)']].forEach(([o, col]) => { c.strokeStyle = col; c.lineWidth = 2.2; [72, 64, 34].forEach(rad => { c.beginPath(); c.arc(o, o, rad, 0, 7); c.stroke(); }); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; c.beginPath(); c.arc(o + Math.cos(a) * 49, o + Math.sin(a) * 49, 3, 0, 7); c.stroke(); } });
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
  noise(c, c.canvas.width, c.canvas.height, .025, c.canvas.width * c.canvas.height / 30, 1.2, r);
};
const save = (cv, q) => cv.toDataURL('image/webp', q).split(',')[1], res = {};
for (const D of DIPS) {
  const cv = document.createElement('canvas'); cv.width = big; cv.height = Math.round(big / 1600 * H); drawDip(cv.getContext('2d'), cv.width, cv.height, D, D.seed); res[D.id + '-big'] = save(cv, .82);
  let s = cv; while (s.width > small) { const n = document.createElement('canvas'), k = Math.max(small, s.width / 2); n.width = k; n.height = Math.round(k / 1600 * H); const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, n.width, n.height); s = n; }
  res[D.id] = save(s, .8);
}
return res;
}
/* eslint-enable no-undef */

const b64 = f => fs.readFileSync(f).toString('base64'), browser = await openChrome(), page = await browser.newPage();
const fonts = FONTS.map(([name, pkg, set, w]) => [name, String(w), b64(path.join(root, `node_modules/@fontsource/${pkg}/files/${pkg}-${set}-${w}-normal.woff2`))]);
const res = await page.evaluate(`(${drawAll})(${[fonts, b64(path.join(root, 'assets-src/diploma-heading.webp')), DIPS, 420, 2048].map(v => JSON.stringify(v)).join(',')})`); await browser.close();
for (const [id, data] of Object.entries(res)) { const f = path.join(out, `diploma-${id}.webp`); fs.writeFileSync(f, Buffer.from(data, 'base64')); console.log(path.relative(root, f), (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); }
