// src/21-desk-objects.js · Desk: trophies, weather station, webcam and dumbbells, satellite print, network switch, the Sulala phone, resume folder, business cards, lamp and medal.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
part(() => { // trophies on the sill
  const tr = group('trophies'); tr.position.set(.38, WB + .012, WZ + .045);
  const cup = (x, mat, s, plate) => {
    const prof = [[0, 0], [.03, 0], [.03, .012], [.012, .016], [.008, .05], [.012, .06], [.024, .066], [.035, .078], [.041, .1], [.042, .12], [.04, .125], [.038, .12], [.03, .08], [0, .07]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    add(new THREE.LatheGeometry(prof, 40), mat, tr, x, .03, 0);
    [1, -1].forEach(k => add(new THREE.TorusGeometry(.022 * s, .0035 * s, 8, 20, Math.PI), mat, tr, x + .04 * s * k, .03 + .095 * s, 0, 0, 0, -Math.PI / 2 * k));
    add(RB(.08 * s, .03, .06 * s, .003), stdM('#1f1410', .35), tr, x, .015, 0);
    add(PL(.064 * s, .017), stdM('#fff', .4, 0, { map: labelTex(512, 136, '#d8b25a', plate) }), tr, x, .015, .03 * s + .0006);
  };
  const L = (a, b) => [{ t: a, y: 46, font: HJ(66, 700), align: 'center' }, { t: b, y: 100, font: HJ(54, 600), align: 'center' }];
  cup(0, stdM('#e2ae3c', .24, 1), 1.15, L('LOCKHEED MARTIN', '1ST · 2021')); cup(.14, stdM('#b4693a', .3, 1), .9, L('NTIS ALGORITHMS', '3RD · 2024'));
  pickable('trophies', 'awards');
});
let weatherU = null;
part(() => { // weather station (GenAI weather app)
  const w = group('weather'); w.position.set(.62, D, -.27); w.rotation.y = -.25;
  add(RB(.14, .1, .05, .012, 3), stdM('#ded4bf', .42), w, 0, .055, 0, -.18); add(RB(.1, .012, .07, .005), stdM('#c9bea6', .5), w, 0, .006, .005);
  const reading = (sky, deg, rh, wind, note) => labelTex(512, 280, '#07121c', [
    { t: 'JEDDAH', y: 44, font: HJ(54, 600), color: '#7fd0ff' }, { t: sky, y: 44, font: HJ(48, 500), color: '#ffcf6a', align: 'right' },
    { t: deg, y: 146, font: HJ(176, 700), color: '#f2f6f8' }, { t: rh, y: 124, font: HJ(50, 500), color: '#7fd0ff', align: 'right' }, { t: wind, y: 176, font: HJ(50, 500), color: '#7fd0ff', align: 'right' },
    { t: 'GENAI: ' + note, y: 246, font: HJ(40, 500), color: '#a9ecbf' }]);
  const tN = reading('HAZE', '27°', 'RH 74%', 'WIND 9', 'humid night, AC on'), tD = reading('SUNNY', '36°', 'RH 58%', 'WIND 14', 'hot and hazy, AC on');
  const s = add(PL(.118, .066), stdM('#000', .3, 0, { emissiveMap: tN, emissiveIntensity: 1.5 }), w, 0, .058, .0262, -.18);
  DAYFX.push(k => { if (s.material.uniforms?.emap) { s.material.uniforms.emap.value = k > .5 ? tD : tN; s.material.uniforms.eK.value = 1.5 + k * 1.5; } });
  pickable('weather', 'weather');
});
part(() => { // webcam on tripod + dumbbells (AI trainer)
  const c = group('trainer'); c.position.set(.88, D, -.2); c.rotation.y = -.45;
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new THREE.CylinderGeometry(.0035, .003, .17, 8, 4), black, c, Math.cos(a) * .04, .08, Math.sin(a) * .04, Math.sin(a) * .25, 0, -Math.cos(a) * .25); }
  add(new THREE.CylinderGeometry(.005, .005, .04, 8), black, c, 0, .17, 0); add(RB(.1, .034, .04, .014, 3), stdM('#1f2226', .32), c, 0, .205, 0);
  add(new THREE.CylinderGeometry(.0125, .0125, .006, 28), stdM('#0a0a0b', .12), c, 0, .205, .022, Math.PI / 2); add(new THREE.CircleGeometry(.0085, 28), stdM('#26406e', .1, .7), c, 0, .205, .0252);
  c.updateWorldMatrix(true, false); GLOWS.push({ p: c.localToWorld(new THREE.Vector3(.03, .205, .0212)), s: .008, c: [1, .16, .1], z: .004 });
  const db = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, .022, z); g.rotation.y = ry; c.add(g);
    add(new THREE.CylinderGeometry(.009, .009, .13, 12, 3), steelM, g, 0, 0, 0, 0, 0, Math.PI / 2); [-.055, .055].forEach(px => { add(new THREE.CylinderGeometry(.024, .024, .036, 6), stdM('#2a2d31', .6), g, px, 0, 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.0245, .0245, .006, 6), stdM('#e0a90f', .5), g, px, 0, 0, 0, 0, Math.PI / 2); }); };
  db(.16, -.03, 1.95); db(.25, .012, 2.12); pickable('trainer', 'trainer');
});
part(() => { // satellite print (urban analytics): a made-up coastal city seen from above
  const s = group('satellite'); s.position.set(.42, D + .0012, .15); s.rotation.y = .1; seed = 90210;
  const t = ctex(1120, 800, (g, w, h) => {
    g.scale(.8, .8); w = 1400; h = 1000; g.fillStyle = '#7d705a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0f3f57'; g.beginPath(); g.moveTo(0, 0); g.lineTo(260, 0); for (let y = 0; y <= h; y += 40) g.lineTo(240 + Math.sin(y * .01) * 60 + Math.sin(y * .043) * 18, y); g.lineTo(0, h); g.fill(); g.strokeStyle = 'rgba(140,220,220,.5)'; g.lineWidth = 10; g.beginPath(); for (let y = 0; y <= h; y += 40) g.lineTo(248 + Math.sin(y * .01) * 60 + Math.sin(y * .043) * 18, y); g.stroke();
    g.strokeStyle = 'rgba(30,28,24,.55)'; g.lineWidth = 3; g.beginPath(); for (let x = 320; x < w; x += R(26, 48)) { g.moveTo(x, 0); g.lineTo(x + R(-30, 30), h); } for (let y = 0; y < h; y += R(26, 48)) { g.moveTo(300, y); g.lineTo(w, y + R(-20, 20)); } g.stroke();
    ['rgba(232,220,196,.75)', 'rgba(196,180,150,.7)', 'rgba(120,104,82,.7)'].forEach(col => { g.fillStyle = col; for (let i = 0; i < 900; i++) g.fillRect(R(320, w), R(0, h), R(5, 17), R(5, 17)); });
    const zones = [[[420, 120], [760, 90], [820, 380], [460, 430]], [[860, 520], [1240, 480], [1280, 860], [900, 900]], [[380, 560], [700, 600], [640, 880], [360, 820]]];
    zones.forEach((z, i) => { g.fillStyle = ['rgba(228,60,40,.42)', 'rgba(228,60,40,.42)', 'rgba(255,200,40,.42)'][i]; g.strokeStyle = ['#ff4a3d', '#ff4a3d', '#ffd91f'][i]; g.lineWidth = 9; g.beginPath(); z.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); });
    g.fillStyle = '#f3ede0'; g.fillRect(0, h - 96, w, 96); txt(g, 'URBAN AREA CLASSIFICATION · TILE 21.5N 39.2E', 30, h - 30, HJ(58, 600), '#1b1d21');
    g.fillStyle = '#ff4a3d'; g.fillRect(w - 350, h - 68, 38, 38); txt(g, 'URBAN', w - 302, h - 33, HJ(46, 500), '#1b1d21'); g.fillStyle = '#ffd91f'; g.fillRect(w - 172, h - 68, 38, 38); txt(g, 'MIXED', w - 124, h - 33, HJ(46, 500), '#1b1d21');
  });
  add(PL(.31, .224), stdM('#efe8d8', .8), s, 0, -.0002, 0, -Math.PI / 2); add(PL(.3, .214), stdM('#ddd', .7, 0, { map: t }), s, 0, .0003, 0, -Math.PI / 2); pickable('satellite', 'satellite');
});
part(() => { // master's project: a network switch patched into the box under the TV (building the system and integrating it)
  const n = group('iot'), body = '#2f3338'; n.position.set(.15, D, .16); n.rotation.y = .25; n.updateWorldMatrix(true, false);
  add(RB(.14, .026, .085, .004), stdM(body, .4, .3), n, 0, .0135, 0);
  for (let i = 0; i < 5; i++) { const x = -.052 + i * .026; add(BX(.016, .012, .004), stdM('#060606', .8), n, x, .012, -.0425); GLOWS.push({ p: n.localToWorld(new THREE.Vector3(x, .0175, .0435)), s: .007, c: [.2, 1, .4], b: [9 + i * 4.3, i * 2.1, .4], z: .003 }); }
  add(PL(.066, .0083), stdM('#fff', .5, 0, { map: labelTex(512, 64, body, [{ t: 'EDGE  CLOUD', y: 34, font: HJ(60, 600), color: '#c3cad2', x: 24 }]) }), n, .03, .0078, .0432);
  _iv.copy(n.matrixWorld).invert();
  ['#1c9fc0', '#e0a90f', '#239a4b'].forEach((col, k) => { // the patch cables, from its back into the box
    const a = n.localToWorld(new THREE.Vector3(-.052 + k * .026, .012, -.046)), b = n.localToWorld(new THREE.Vector3(-.052 + k * .026, .006, -.075));
    const cur = new THREE.CatmullRomCurve3([a, b, new THREE.Vector3(b.x + .03 + k * .012, D + .0035, b.z - .07), new THREE.Vector3(.19 + k * .012, D + .0035, -.06 + k * .01), new THREE.Vector3(.225, D + .012, -.15 + k * .03), new THREE.Vector3(.226, D + .03, -.17 + k * .03)].map(v => v.applyMatrix4(_iv)));
    add(new THREE.TubeGeometry(cur, 44, .0026, 6), stdM(col, .45), n);
  });
  pickable('iot', 'iot');
});
// Sulala phone: real sulala.app screens (assets/phone, captured from the live site), scrollable and tappable, plus the recipe sheet for the xBloom brew
const phoneCanvas = document.createElement('canvas'); phoneCanvas.width = 600; phoneCanvas.height = 1300;
const phoneTex = texOf(phoneCanvas), SU = { bg: '#f3efe8', card: '#faf8f3', line: '#e6dfd4', ink: '#1d1a17', muted: '#6f6a64', brown: '#56322a', brown2: '#7a4a3c', cream: '#f6efe6', green: '#3d6b50' };
const PIMG = {}; let phoneGot = false; // the app's pictures
function loadPhone() { if (phoneGot) return; phoneGot = true; ['header', 'nav', 'home', 'search', 'coffee'].forEach(k => { const im = new Image(); im.src = asset(`phone/${k}.webp`); im.decode().then(() => { PIMG[k] = im; PH.dirty = true; }).catch(() => { }); }); } // (once the room is up, 35, or when the phone is picked)
const PH = { page: 'home', scroll: 0, sheet: null, prog: 0, dirty: true, auto: 0 };
const STATUS = 56, NAVY = 1300 - 112 - 12, AF = (wt, px) => `${wt} ${px}px "IBM Plex Sans Arabic", sans-serif`, SF = (wt, px) => `${wt} ${px}px "IBM Plex Sans", sans-serif`;
const arT = (g, t, x, y, font, color, align = 'right') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.direction = 'rtl'; g.fillText(t, x, y); g.direction = 'ltr'; g.textAlign = 'left'; };
const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, Math.max(w, 1), h, Math.min(r, w / 2, h / 2)); g.fillStyle = fill; g.fill(); };
const homeMax = () => PIMG.home ? PIMG.home.height - (1300 - STATUS) + 60 : 0;
function drawPhone() {
  const g = phoneCanvas.getContext('2d'), W = 600, H = 1300; PH.dirty = false;
  g.fillStyle = SU.bg; g.fillRect(0, 0, W, H);
  if (PH.page === 'home' && PIMG.home) {
    g.drawImage(PIMG.home, 0, PH.scroll, W, H - STATUS, 0, STATUS, W, H - STATUS);
    if (PIMG.header) g.drawImage(PIMG.header, 0, STATUS);
  } else if (PIMG[PH.page]) g.drawImage(PIMG[PH.page], 0, 0, W, H - STATUS, 0, STATUS, W, H - STATUS);
  else { rr(g, 40, 200, W - 80, 380, 34, '#d8c6ae'); [0, 1, 2, 3].forEach(i => rr(g, i % 2 ? W / 2 + 12 : 40, 620 + (i >> 1) * 290, W / 2 - 52, 260, 28, i % 3 ? '#e4d8c6' : '#cdb79c')); } // (until the pictures arrive)
  if (PIMG.nav) { g.save(); g.shadowColor = 'rgba(40,25,15,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 6; g.drawImage(PIMG.nav, (W - PIMG.nav.width) / 2, NAVY); g.restore(); }
  // iOS status bar
  g.fillStyle = SU.bg; g.fillRect(0, 0, W, STATUS);
  g.fillStyle = SU.ink; g.font = SF(600, 26); g.fillText('9:41', 52, 38);
  rr(g, W - 92, 18, 46, 22, 6, SU.ink); rr(g, W - 44, 25, 4, 8, 2, SU.ink); rr(g, W - 89, 21, 34, 16, 4, SU.bg); rr(g, W - 87, 23, 28, 12, 3, SU.ink);
  [0, 1, 2, 3].forEach(i => rr(g, W - 150 + i * 9, 34 - i * 5, 6, 6 + i * 5, 2, SU.ink));
  // recipe sheet (xBloom brew)
  if (PH.sheet) {
    g.fillStyle = 'rgba(20,12,8,.28)'; g.fillRect(0, STATUS, W, H);
    const y0 = 610; rr(g, 0, y0, W, H - y0 + 40, 34, SU.card); rr(g, W / 2 - 40, y0 + 16, 80, 8, 4, SU.line);
    arT(g, 'وصفة V60', W - 40, y0 + 92, AF(600, 40), SU.ink);
    arT(g, 'إثيوبيا قوجي · محمصة كروبس', W - 40, y0 + 140, AF(400, 26), SU.muted);
    [['القهوة', '15g'], ['الماء', '250ml'], ['الحرارة', '93°'], ['المدة', '3:00']].forEach(([k, v], i) => {
      const x = W - 40 - i * 133, y = y0 + 180; rr(g, x - 120, y, 120, 110, 18, SU.bg);
      arT(g, k, x - 60, y + 40, AF(400, 22), SU.muted, 'center'); g.font = SF(600, 30); g.fillStyle = SU.ink; g.textAlign = 'center'; g.fillText(v, x - 60, y + 84); g.textAlign = 'left';
    });
    const by = y0 + 330, bw = W - 80;
    if (PH.sheet === 'recipe') { rr(g, 40, by, bw, 96, 26, SU.brown); arT(g, 'أرسل إلى xBloom', W / 2, by + 60, AF(600, 32), SU.cream, 'center'); }
    if (PH.sheet === 'sending') { rr(g, 40, by, bw, 96, 26, SU.brown2); rr(g, 40, by, bw * Math.min(PH.prog, 1), 96, 26, SU.brown); arT(g, 'جارٍ الإرسال عبر البلوتوث…', W / 2, by + 60, AF(600, 30), SU.cream, 'center'); }
    if (PH.sheet === 'brewing') {
      rr(g, 40, by, bw, 150, 26, SU.bg);
      arT(g, 'xBloom يحضّر قهوتك', W - 70, by + 52, AF(600, 30), SU.ink);
      arT(g, PH.prog < .17 ? 'يطحن' : 'يصبّ', W - 70, by + 120, AF(400, 24), SU.muted);
      rr(g, 70, by + 78, bw - 60, 12, 6, SU.line); rr(g, 70, by + 78, (bw - 60) * Math.min(PH.prog, 1), 12, 6, SU.brown);
      const s = Math.round(PH.prog * 180); g.font = SF(600, 24); g.fillStyle = SU.muted; g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 70, by + 124);
    }
    if (PH.sheet === 'done') { rr(g, 40, by, bw, 96, 26, SU.green); arT(g, 'قهوتك جاهزة ✓', W / 2, by + 60, AF(600, 32), '#ffffff', 'center'); }
  }
  phoneTex.needsUpdate = true;
}
function phoneGo(page) { PH.page = page; PH.scroll = 0; PH.dirty = true; }
function phoneTap(u, v) { // u,v in canvas pixels
  if (PH.sheet) return;
  if (v > NAVY && v < NAVY + 112) { if (u > 400) phoneGo('home'); else if (u > 210) phoneGo('search'); else openSulala(); return; }
  if (v < STATUS + 104) { if (u > 380) phoneGo('home'); else openSulala(); return; }
  if (PH.page === 'home' || PH.page === 'search') phoneGo('coffee'); else openSulala();
}
function phoneScroll(dy) { if (PH.page !== 'home') return; PH.scroll = THREE.MathUtils.clamp(PH.scroll + dy, 0, homeMax()); PH.auto = -1; PH.dirty = true; }
function openSulala() { const l = document.createElement('a'); l.href = 'https://sulala.app'; l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); }
part(() => { // iPhone running the real sulala.app
  const p = group('phone'); p.position.set(-.13, D, .2); p.rotation.y = .22;
  add(RB(.0716, .0083, .147, .004, 2, .05), stdM('#8b9299', .25, 1), p, 0, .0042, 0); add(RB(.0688, .0006, .1442, .0003, 1, .05), stdM('#050505', .12), p, 0, .0084, 0);
  OBJ.phoneScreen = add(PL(.065, .1408), stdM('#000', .12, 0, { emissiveMap: phoneTex, emissiveIntensity: .8 }), p, 0, .0089, 0, -Math.PI / 2); pickable('phone', 'sulala');
});
part(() => { // resume folder
  const f = group('folder'), PAPER = '#efe6d2'; f.position.set(-.42, D, .2); f.rotation.y = -.14;
  add(BX(.235, .0022, .315), stdM('#c08a3e', .8), f, 0, .0011, 0);
  const pg = labelTex(800, 1060, PAPER, [{ t: 'YOUSEF ALZAHRANI', y: 110, font: HJ(92, 700), color: '#1a1a1a', x: 70 }, { t: 'Lead Software Engineer, NTIS', y: 176, font: HJ(48, 500), color: '#444', x: 70 }, { t: 'RÉSUMÉ', y: 975, font: HJ(64, 600), color: '#8a2f1d', x: 70 }]);
  const g2 = pg.image.getContext('2d'); g2.fillStyle = '#9a9184'; for (let y = 260; y < 880; y += 34) g2.fillRect(70, y, R(380, 660), 8);
  const under = add(PL(.205, .2653), stdM('#c9c0b0', .85, 0, { map: pg }), f, -.006, .0027, .002, -Math.PI / 2, 0, -.06), top = add(PL(.205, .2653), stdM('#d6cdbd', .85, 0, { map: pg, emissiveMap: pg, emissiveIntensity: 0 }), f, .012, .0033, .008, -Math.PI / 2, 0, .05); OBJ.resumePage = top; // US letter
  // The real résumé, in English whatever the site's language: build.py draws public/resume.pdf to assets/cv/page-1.webp and
  // page-2.webp, and they replace the stand-in page above once loaded (after the room is up). Page 2 lies underneath;
  // RESUME.show(n) puts page n on top. Up close by day (the lamp is off then) the top page is lit a little so it reads.
  const RESUME = OBJ.resume = { pages: [], top: 1, lit: 0 };
  const lay = () => { const a = RESUME.pages[RESUME.top - 1], b = RESUME.pages[2 - RESUME.top], u = top.material.uniforms; if (a) u.map.value = u.emap.value = a; if (b) under.material.uniforms.map.value = b; };
  RESUME.load = () => [1, 2].forEach(n => { const t = itex(`cv/page-${n}.webp`, { later: true, then: () => { RESUME.pages[n - 1] = t; lay(); } }); });
  RESUME.show = n => { if (!RESUME.pages[n - 1] || RESUME.top === n) return; RESUME.top = n; lay(); };
  RESUME.step = dt => { const want = ZM.on && ZM.obj === 'resumePage' ? .5 * DAY.v : 0; if (Math.abs(want - RESUME.lit) < .002) return; RESUME.lit += (want - RESUME.lit) * Math.min(1, dt * 5); top.material.uniforms.eK.value = RESUME.lit; }; // by day (lamp off) it gets a little light to read by
  pickable('folder', 'resume');
});
part(() => { // business cards (contact)
  const c = group('cards'), PAPER = stdM('#efe6d2', .8); c.position.set(-.73, D, .12); c.rotation.y = .35;
  add(RB(.1, .02, .045, .005, 2), stdM(SEA, .4), c, 0, .01, 0); add(BX(.089, .051, .0008), PAPER, c, 0, .041, -.009, -.3); add(BX(.089, .051, .0008), PAPER, c, 0, .043, -.004, -.28);
  const t = labelTex(890, 510, '#f4efe4', [{ t: 'Yousef Alzahrani', y: 112, font: HJ(118, 700), color: '#151515', x: 56 }, { t: 'يوسف الزهراني', y: 212, font: HJ(84, 600), color: '#1f625d', x: 56 }, { t: 'Lead Software Engineer', y: 300, font: HJ(60, 500), color: '#333', x: 56 }, { t: SITE.email, y: 384, font: HJ(60, 600), color: '#b8402f', x: 56 }, { t: 'github.com/ZYousef', y: 448, font: HJ(54, 500), color: '#555', x: 56 }]);
  const face = add(PL(.089, .051), stdM('#fff', .8, 0, { map: t }), c, 0, .043, -.004, -.28); face.translateZ(.0006); pickable('cards', 'contact');
});
part(() => { // the desk lamp (its bulb is where LAMP says: 11-materials.js) and the medal
  const l = group('lamp'), red = stdM('#c63d28', .3), white = stdM('#f3e6cf', .5); l.position.set(-.6, D, -.3);
  add(new THREE.CylinderGeometry(.078, .084, .016, 48, 1), red, l, 0, .008, 0); add(new THREE.CylinderGeometry(.02, .026, .02, 24), brass, l, 0, .024, 0);
  const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .02, 0), new THREE.Vector3(.02, .26, .02), new THREE.Vector3(.1, .44, .1), new THREE.Vector3(.2, .47, .2)]);
  add(new THREE.TubeGeometry(arm, 36, .0062, 10), brass, l); add(new THREE.SphereGeometry(.015, 16, 12), red, l, .02, .26, .02);
  const sh = new THREE.Group(); sh.position.set(.22, .46, .22); l.add(sh); sh.updateWorldMatrix(true, false); sh.lookAt(sh.getWorldPosition(new THREE.Vector3()).add(LAMP.d));
  const V = a => a.map(([x, y]) => new THREE.Vector2(x, y)), turn = (p, n = 56) => new THREE.LatheGeometry(V(p), n).rotateX(Math.PI / 2).translate(0, 0, -.02);
  add(turn([[.012, -.022], [.026, -.018], [.03, 0], [.036, .012], [.062, .052], [.083, .1], [.0875, .112]]), red, sh); add(turn([[.0875, .112], [.0845, .112], [.080, .1], [.059, .052], [.033, .014], [.0, .006]]), white, sh); add(turn([[.013, -.030], [.013, -.018]], 20), brass, sh);
  OBJ.bulb = live(add(new THREE.SphereGeometry(.024, 24, 16), flatM([9, 5.6, 2.9]), sh, 0, 0, .04)); OBJ.lampShade = sh;
  GLOWS.push({ p: LAMP.p.clone().addScaledVector(LAMP.d, .02), s: .26, c: [.52, .25, .085], k: 1, z: .06 }, { p: LAMP.p.clone().addScaledVector(LAMP.d, .02), s: .085, c: [.8, .55, .3], k: 1, z: .06 });
  pickable('lamp', () => toggleLamp());
  // the medal hangs from the shade's rim
  const m = group('medal'), at = new THREE.Vector3(); sh.updateWorldMatrix(true, false); m.position.copy(sh.localToWorld(at.set(.07, -.03, .09))); m.rotation.y = .5; const gold = stdM('#dcae44', .24, 1);
  add(two(PL(.022, .085)), stdM('#1d6b45', .75), m, 0, -.042, 0); add(two(PL(.0045, .085)).translate(0, 0, .0004), stdM('#e2ae3c', .6), m, 0, -.042, 0);
  add(new THREE.CylinderGeometry(.026, .026, .004, 40), gold, m, 0, -.105, 0, Math.PI / 2); add(new THREE.TorusGeometry(.0245, .0016, 6, 40), gold, m, 0, -.105, .002);
  const md = labelTex(256, 256, '#d9ad45', [{ t: 'KFUPM', y: 112, font: HJ(88, 700), align: 'center', color: '#5a4310' }, { t: '2019', y: 180, font: HJ(72, 600), align: 'center', color: '#5a4310' }]); add(new THREE.CircleGeometry(.0228, 36), stdM('#fff', .42, .3, { map: md }), m, 0, -.105, .0023);
  pickable('medal', 'medal');
});
