// src/21-desk-objects.js · Desk: trophies, weather station, webcam and dumbbells, satellite print, network switch, the Sulala phone, resume folder, business cards, lamp and medal.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
{ // trophies on the sill
  const tr = group('trophies'); tr.position.set(.38, WB + .012, WZ + .045);
  const cup = (x, mat, s, plate) => {
    const prof = [[0, 0], [.03, 0], [.03, .012], [.012, .016], [.008, .05], [.012, .06], [.035, .075], [.042, .12], [.04, .125], [0, .125]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    add(new THREE.LatheGeometry(prof, 48), mat, tr, x, .03, 0);
    add(new THREE.TorusGeometry(.022 * s, .004 * s, 10, 24, Math.PI), mat, tr, x + .04 * s, .03 + .095 * s, 0, 0, 0, -Math.PI / 2);
    add(new THREE.TorusGeometry(.022 * s, .004 * s, 10, 24, Math.PI), mat, tr, x - .04 * s, .03 + .095 * s, 0, 0, 0, Math.PI / 2);
    add(RB(.08 * s, .03, .06 * s, .003), stdM(0x1f1410, .4), tr, x, .015, 0);
    add(new THREE.PlaneGeometry(.06 * s, .016), stdM(0xffffff, .35, .8, { map: labelTex(512, 128, '#c9a24a', plate) }), tr, x, .015, .03 * s + .0005, 0, 0, 0, false);
  };
  cup(0, stdM(0xe0b54a, .3, 1), 1.15, [{ t: 'LOCKHEED MARTIN', y: 44, font: '700 46px "IBM Plex Sans"', align: 'center' }, { t: '1ST · 2021', y: 96, font: '600 40px "IBM Plex Sans"', align: 'center' }]);
  cup(.14, stdM(0xb3703c, .34, 1), .9, [{ t: 'NTIS ALGORITHMS', y: 44, font: '700 44px "IBM Plex Sans"', align: 'center' }, { t: '3RD · 2024', y: 96, font: '600 40px "IBM Plex Sans"', align: 'center' }]);
  pickable('trophies', 'awards');
}
{ // weather station (GenAI weather app)
  const w = group('weather'); w.position.set(.62, D, -.27); w.rotation.y = -.25;
  add(RB(.14, .1, .05, .008), stdM(0xe6e0d4, .5), w, 0, .055, 0, -.18);
  add(RB(.1, .012, .07, .004), stdM(0xd6cfc1, .5), w, 0, .006, .005);
  const reading = (sky, deg, rh, wind, note) => labelTex(512, 280, '#0e1a22', [
    { t: 'JEDDAH', y: 46, font: '600 40px "IBM Plex Mono"', color: '#8fd3ff' }, { t: sky, y: 46, font: '500 34px "IBM Plex Mono"', color: '#ffcf8a', align: 'right' },
    { t: deg, y: 150, font: '500 130px "IBM Plex Sans"', color: '#f2f6f8' }, { t: rh, y: 128, font: '500 40px "IBM Plex Mono"', color: '#8fd3ff', align: 'right' }, { t: wind, y: 176, font: '500 34px "IBM Plex Mono"', color: '#8fd3ff', align: 'right' },
    { t: 'GENAI ▸ ' + note, y: 248, font: '500 25px "IBM Plex Mono"', color: '#bde7c9' }]);
  const tN = reading('HAZE', '27°', 'RH 74%', 'WIND 9', 'humid night, AC on'), tD = reading('SUNNY', '36°', 'RH 58%', 'WIND 14', 'hot and hazy, AC on');
  const s = add(new THREE.PlaneGeometry(.118, .066), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tN, emissiveIntensity: 1.4, roughness: .3 }), w, 0, .058, .0262, -.18, 0, 0, false);
  DAYFX.push(k => { s.material.emissiveMap = k > .5 ? tD : tN; });
  pickable('weather', 'weather');
}
{ // webcam on tripod + dumbbells (AI trainer)
  const c = group('trainer'); c.position.set(.88, D, -.2); c.rotation.y = -.45;
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const leg = add(new THREE.CylinderGeometry(.0035, .003, .17, 8), black, c, Math.cos(a) * .04, .08, Math.sin(a) * .04); leg.lookAt(new THREE.Vector3(0, .5, 0).add(c.position)); leg.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); }
  add(new THREE.CylinderGeometry(.005, .005, .04, 8), black, c, 0, .17, 0);
  add(RB(.1, .034, .04, .012), stdM(0x1c1c1c, .35), c, 0, .205, 0);
  add(new THREE.CylinderGeometry(.012, .012, .006, 32), stdM(0x0a0a0a, .1, .5), c, 0, .205, .022, Math.PI / 2);
  add(new THREE.CircleGeometry(.008, 32), new THREE.MeshStandardMaterial({ color: 0x223355, roughness: .18, metalness: .8 }), c, 0, .205, .0252, 0, 0, 0, false);
  add(new THREE.CircleGeometry(.0022, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, .3, .2) }), c, .03, .205, .0205, 0, 0, 0, false);
  const db = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, .022, z); g.rotation.y = ry; c.add(g);
    add(new THREE.CylinderGeometry(.009, .009, .13, 12), steelM, g, 0, 0, 0, 0, 0, Math.PI / 2);
    [-.055, .055].forEach(px => add(new THREE.CylinderGeometry(.024, .024, .04, 6), stdM(0x232323, .7), g, px, 0, 0, 0, 0, Math.PI / 2)); };
  db(.16, -.03, 1.95); db(.25, .012, 2.12);
  pickable('trainer', 'trainer');
}
{ // satellite print (urban analytics) — a procedural coastal city seen from above
  const s = group('satellite'); s.position.set(.42, D + .0012, .15); s.rotation.y = .1;
  const t = ctex(1400, 1000, (g, w, h) => {
    g.fillStyle = '#5d5444'; g.fillRect(0, 0, w, h); noise(g, w, h, .25, 140000, 3);
    g.fillStyle = '#123247'; g.beginPath(); g.moveTo(0, 0); g.lineTo(260, 0); for (let y = 0; y <= h; y += 40) g.lineTo(240 + Math.sin(y * .01) * 60 + Math.sin(y * .043) * 18, y); g.lineTo(0, h); g.fill();
    g.strokeStyle = 'rgba(30,28,24,.55)'; g.lineWidth = 3;
    for (let x = 320; x < w; x += R(26, 48)) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R(-30, 30), h); g.stroke(); }
    for (let y = 0; y < h; y += R(26, 48)) { g.beginPath(); g.moveTo(300, y); g.lineTo(w, y + R(-20, 20)); g.stroke(); }
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R(150, 230)},${R(140, 210)},${R(120, 180)},.6)`; g.fillRect(R(320, w), R(0, h), R(5, 16), R(5, 16)); }
    const zones = [[[420, 120], [760, 90], [820, 380], [460, 430]], [[860, 520], [1240, 480], [1280, 860], [900, 900]], [[380, 560], [700, 600], [640, 880], [360, 820]]];
    zones.forEach((z, i) => { g.fillStyle = ['rgba(228,80,50,.38)', 'rgba(228,80,50,.38)', 'rgba(250,190,60,.35)'][i]; g.strokeStyle = ['#ff6a45', '#ff6a45', '#ffc23d'][i]; g.lineWidth = 6; g.beginPath(); z.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, h - 90, w, 90); g.fillStyle = '#222'; g.font = '600 40px "IBM Plex Mono"'; g.fillText('URBAN AREA CLASSIFICATION · TILE 21.5N 39.2E', 30, h - 32);
    g.fillStyle = '#ff6a45'; g.fillRect(w - 320, h - 66, 34, 34); g.fillStyle = '#ffc23d'; g.fillRect(w - 170, h - 66, 34, 34); g.fillStyle = '#222'; g.font = '500 30px "IBM Plex Mono"'; g.fillText('URBAN', w - 278, h - 38); g.fillText('MIXED', w - 128, h - 38);
  });
  add(new THREE.PlaneGeometry(.3, .214), stdM(0xffffff, .75, 0, { map: t }), s, 0, 0, 0, -Math.PI / 2, 0, 0, false).receiveShadow = true;
  pickable('satellite', 'satellite');
}
{ // master's project: a network switch patched into the box under the CRT (building the system and integrating it)
  const n = group('iot'); n.position.set(.15, D, .16); n.rotation.y = .25;
  add(RB(.14, .026, .085, .004), stdM(0x2b2d30, .35, .6), n, 0, .013, 0);
  OBJ.switchLeds = [];
  for (let i = 0; i < 5; i++) { const x = -.052 + i * .026; add(new THREE.BoxGeometry(.016, .012, .004), stdM(0x060606, .8), n, x, .012, -.0425); const l = add(new THREE.PlaneGeometry(.004, .0025), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 3, .8) }), n, x, .017, .0431, 0, 0, 0, false); OBJ.switchLeds.push(l); }
  const lab = labelTex(512, 64, '#2b2d30', [{ t: 'EDGE ⇄ CLOUD', y: 34, font: '600 30px "IBM Plex Mono"', color: '#9aa0a6', x: 24 }]);
  add(new THREE.PlaneGeometry(.06, .0075), stdM(0xffffff, .5, .2, { map: lab }), n, .03, .0075, .0431, 0, 0, 0, false);
  OBJ.iotLed = OBJ.switchLeds[0];
  n.updateWorldMatrix(true, false);
  [0x2f6fb0, 0xe4b43c, 0x3b8a5a].forEach((col, k) => {
    const a = n.localToWorld(new THREE.Vector3(-.052 + k * .026, .012, -.046)), b = n.localToWorld(new THREE.Vector3(-.052 + k * .026, .006, -.075));
    const cur = new THREE.CatmullRomCurve3([a, b, new THREE.Vector3(b.x + .03 + k * .012, D + .0035, b.z - .07), new THREE.Vector3(.19 + k * .012, D + .0035, -.06 + k * .01), new THREE.Vector3(.225, D + .012, -.15 + k * .03), new THREE.Vector3(.226, D + .03, -.17 + k * .03)]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(cur, 80, .0026, 8), stdM(col, .55)); m.castShadow = m.receiveShadow = true; scene.add(m);
  });
  pickable('iot', 'iot');
}
// Sulala phone: real sulala.app screens (captured from the live site), scrollable and tappable, plus the recipe sheet for the xBloom brew
const phoneCanvas = document.createElement('canvas'); phoneCanvas.width = 600; phoneCanvas.height = 1300;
const phoneTex = new THREE.CanvasTexture(phoneCanvas); phoneTex.colorSpace = THREE.SRGBColorSpace; phoneTex.anisotropy = ANISO;
const SU = { bg: '#f3efe8', card: '#faf8f3', line: '#e6dfd4', ink: '#1d1a17', muted: '#6f6a64', brown: '#56322a', brown2: '#7a4a3c', cream: '#f6efe6', green: '#3d6b50' };
const PIMG = {}; const pimgReady = Promise.all(Object.entries(SULALA_IMG).map(([k, src]) => new Promise(r => { const im = new Image(); im.onload = () => { PIMG[k] = im; r(); }; im.onerror = r; im.src = src; })));
const PH = { page: 'home', scroll: 0, sheet: null, prog: 0, dirty: true, auto: 0 };
const STATUS = 56, NAVY = 1300 - 112 - 12;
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
  if (PIMG.nav) { g.save(); g.shadowColor = 'rgba(40,25,15,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 6; g.drawImage(PIMG.nav, (W - PIMG.nav.width) / 2, NAVY); g.restore(); }
  // iOS status bar
  g.fillStyle = SU.bg; g.fillRect(0, 0, W, STATUS);
  g.fillStyle = SU.ink; g.font = '600 26px "IBM Plex Sans"'; g.fillText('9:41', 52, 38);
  rr(g, W - 92, 18, 46, 22, 6, SU.ink); rr(g, W - 44, 25, 4, 8, 2, SU.ink); rr(g, W - 89, 21, 34, 16, 4, SU.bg); rr(g, W - 87, 23, 28, 12, 3, SU.ink);
  [0, 1, 2, 3].forEach(i => rr(g, W - 150 + i * 9, 34 - i * 5, 6, 6 + i * 5, 2, SU.ink));
  // recipe sheet (xBloom brew)
  if (PH.sheet) {
    g.fillStyle = 'rgba(20,12,8,.28)'; g.fillRect(0, STATUS, W, H);
    const y0 = 610; rr(g, 0, y0, W, H - y0 + 40, 34, SU.card); rr(g, W / 2 - 40, y0 + 16, 80, 8, 4, SU.line);
    arT(g, 'وصفة V60', W - 40, y0 + 92, '600 40px "IBM Plex Sans Arabic"', SU.ink);
    arT(g, 'إثيوبيا قوجي · محمصة كروبس', W - 40, y0 + 140, '400 26px "IBM Plex Sans Arabic"', SU.muted);
    [['القهوة', '15g'], ['الماء', '250ml'], ['الحرارة', '93°'], ['المدة', '3:00']].forEach(([k, v], i) => {
      const x = W - 40 - i * 133, y = y0 + 180; rr(g, x - 120, y, 120, 110, 18, SU.bg);
      arT(g, k, x - 60, y + 40, '400 22px "IBM Plex Sans Arabic"', SU.muted, 'center'); g.font = '600 30px "IBM Plex Sans"'; g.fillStyle = SU.ink; g.textAlign = 'center'; g.fillText(v, x - 60, y + 84); g.textAlign = 'left';
    });
    const by = y0 + 330, bw = W - 80;
    if (PH.sheet === 'recipe') { rr(g, 40, by, bw, 96, 26, SU.brown); arT(g, 'أرسل إلى xBloom', W / 2, by + 60, '600 32px "IBM Plex Sans Arabic"', SU.cream, 'center'); }
    if (PH.sheet === 'sending') { rr(g, 40, by, bw, 96, 26, SU.brown2); rr(g, 40, by, bw * Math.min(PH.prog, 1), 96, 26, SU.brown); arT(g, 'جارٍ الإرسال عبر البلوتوث…', W / 2, by + 60, '600 30px "IBM Plex Sans Arabic"', SU.cream, 'center'); }
    if (PH.sheet === 'brewing') {
      rr(g, 40, by, bw, 150, 26, SU.bg);
      arT(g, 'xBloom يحضّر قهوتك', W - 70, by + 52, '600 30px "IBM Plex Sans Arabic"', SU.ink);
      arT(g, PH.prog < .17 ? 'يطحن' : 'يصبّ', W - 70, by + 120, '400 24px "IBM Plex Sans Arabic"', SU.muted);
      rr(g, 70, by + 78, bw - 60, 12, 6, SU.line); rr(g, 70, by + 78, (bw - 60) * Math.min(PH.prog, 1), 12, 6, SU.brown);
      const s = Math.round(PH.prog * 180); g.font = '600 24px "IBM Plex Sans"'; g.fillStyle = SU.muted; g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 70, by + 124);
    }
    if (PH.sheet === 'done') { rr(g, 40, by, bw, 96, 26, SU.green); arT(g, 'قهوتك جاهزة ✓', W / 2, by + 60, '600 32px "IBM Plex Sans Arabic"', '#ffffff', 'center'); }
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
pimgReady.then(() => { PH.dirty = true; });
{ // iPhone running the real sulala.app
  const p = group('phone'); p.position.set(-.13, D, .2); p.rotation.y = .22;
  add(RB(.0716, .0083, .147, .009, 4), stdM(0x3a3f45, .22, .75), p, 0, .0042, 0);
  add(RB(.0688, .0006, .1442, .0085, 3), stdM(0x050505, .2, 0), p, 0, .0084, 0, 0, 0, 0, false);
  const scr = add(new THREE.PlaneGeometry(.065, .1408), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: phoneTex, emissiveIntensity: .62, roughness: .42, envMapIntensity: .5 }), p, 0, .0089, 0, -Math.PI / 2, 0, 0, false);
  OBJ.phoneScreen = scr;
  pickable('phone', 'sulala');
}
{ // resume folder
  const f = group('folder'); f.position.set(-.42, D, .2); f.rotation.y = -.14;
  const kraft = stdM(0xb89660, .85);
  add(new THREE.BoxGeometry(.23, .002, .31), kraft, f, 0, .001, 0);
  const pg = labelTex(800, 1060, paperC, [{ t: 'YOUSEF ALZAHRANI', y: 110, font: '600 52px "IBM Plex Sans"', color: '#1a1a1a', x: 70 }, { t: 'Lead Software Engineer · NTIS', y: 170, font: '400 32px "IBM Plex Sans"', color: '#444', x: 70 }, { t: 'RÉSUMÉ', y: 960, font: '600 40px "IBM Plex Mono"', color: '#8a2f1d', x: 70 }]);
  const g2 = pg.image.getContext('2d'); g2.fillStyle = '#9a9184'; for (let y = 260; y < 880; y += 34) g2.fillRect(70, y, R(380, 660), 8); pg.needsUpdate = true;
  const top = add(new THREE.PlaneGeometry(.205, .2653), stdM(0xb3ab9d, .9, 0, { map: pg }), f, .012, .0026, .008, -Math.PI / 2, 0, .05, false); // US letter
  const under = add(new THREE.PlaneGeometry(.205, .2653), stdM(0xa49c8e, .9), f, -.006, .0022, .002, -Math.PI / 2, 0, -.06, false);
  top.receiveShadow = under.receiveShadow = true; OBJ.resumePage = top;
  // The real résumé, in English whatever the site's language: build.py draws public/resume.pdf to resume-1.webp and
  // resume-2.webp, and they replace the stand-in page above once loaded (after the room is up). Page 2 lies underneath;
  // RESUME.show(n) puts page n on top. Up close by day (the lamp is off then) the top page is lit a little so it reads.
  const RESUME = OBJ.resume = { pages: [], top: 1, lit: 0 };
  const lay = () => { const a = RESUME.pages[RESUME.top - 1], b = RESUME.pages[2 - RESUME.top];
    if (a) { top.material.map = a; top.material.emissive.set(0xffffff); top.material.emissiveMap = a; top.material.color.set(0x8a847a); top.material.needsUpdate = true; } // white paper: a darker tint than the stand-in, or the lamp blows it out
    if (b) { under.material.map = b; under.material.color.set(0x7f796f); under.material.needsUpdate = true; } };
  RESUME.load = () => [1, 2].forEach(n => new THREE.TextureLoader().load(`resume-${n}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); RESUME.pages[n - 1] = t; lay(); }));
  RESUME.show = n => { if (!RESUME.pages[n - 1] || RESUME.top === n) return; RESUME.top = n; lay(); };
  RESUME.step = dt => { const want = ZM.on && ZM.obj === 'resumePage' ? .3 * DAY.v : 0; if (Math.abs(want - RESUME.lit) < .002) return; RESUME.lit += (want - RESUME.lit) * Math.min(1, dt * 5); top.material.emissiveIntensity = RESUME.lit; }; // by day (lamp off) it gets a little light to read by
  top.material.emissiveIntensity = 0;
  pickable('folder', 'resume');
}
{ // business cards (contact)
  const c = group('cards'); c.position.set(-.73, D, .12); c.rotation.y = .35;
  add(RB(.1, .02, .045, .004), stdM(0x3a2a1e, .5), c, 0, .01, 0);
  const t = labelTex(890, 510, '#f4efe4', [{ t: 'Yousef Alzahrani', y: 120, font: '600 64px "IBM Plex Sans"', color: '#151515', x: 60 }, { t: 'يوسف الزهراني', y: 200, font: '600 48px "IBM Plex Sans Arabic"', color: '#555', x: 60 }, { t: 'Lead Software Engineer', y: 290, font: '400 38px "IBM Plex Sans"', color: '#333', x: 60 }, { t: 'yaz@outlook.sa', y: 380, font: '500 38px "IBM Plex Mono"', color: '#1a5c43', x: 60 }, { t: 'github.com/ZYousef', y: 440, font: '500 34px "IBM Plex Mono"', color: '#555', x: 60 }]);
  const card = add(new THREE.BoxGeometry(.089, .051, .0008), [stdM(paperC, .8), stdM(paperC, .8), stdM(paperC, .8), stdM(paperC, .8), stdM(0xffffff, .8, 0, { map: t }), stdM(paperC, .8)], c, 0, .043, -.004, -.28);
  add(new THREE.BoxGeometry(.089, .051, .0008), stdM(paperC, .8), c, 0, .041, -.009, -.3);
  pickable('cards', 'contact');
}
{ // desk lamp + medal
  const l = group('lamp'); l.position.set(-.6, D, -.3);
  const lampM = stdM(0x1c1b1a, .35, .6);
  add(new THREE.CylinderGeometry(.075, .085, .02, 48), lampM, l, 0, .01, 0);
  const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .02, 0), new THREE.Vector3(.02, .26, .02), new THREE.Vector3(.1, .44, .1), new THREE.Vector3(.2, .47, .2)]);
  add(new THREE.TubeGeometry(arm, 40, .007, 10), lampM, l);
  add(new THREE.SphereGeometry(.014, 16, 12), brass, l, .02, .26, .02);
  const sh = new THREE.Group(); sh.position.set(.22, .46, .22); l.add(sh); sh.lookAt(new THREE.Vector3(.1, -1, .55).add(l.position).add(sh.position));
  const shadeP = [[.03, 0], [.035, .01], [.08, .1], [.085, .11]].map(([a, b]) => new THREE.Vector2(a, b));
  const shadeM = stdM(0x7a2e22, .45, .3, { side: THREE.DoubleSide });
  const shadeG = new THREE.LatheGeometry(shadeP, 64).rotateX(Math.PI / 2).translate(0, 0, -.02);
  add(shadeG, shadeM, sh, 0, 0, 0);
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.5) });
  const bulb = add(new THREE.SphereGeometry(.026, 24, 16), bulbM, sh, 0, 0, .04, 0, 0, 0, false); OBJ.bulb = bulb;
  const lp = new THREE.Vector3(); sh.updateWorldMatrix(true, false); sh.localToWorld(lp.set(0, 0, .05));
  lampLight.position.copy(lp); lampLight.target.position.set(-.42, D, .12); lampFill.position.copy(lp).add(new THREE.Vector3(0, -.05, .05));
  OBJ.lampShade = sh;
  pickable('lamp', () => toggleLamp());
  // medal hangs from the shade rim
  const m = group('medal'); const anchor = new THREE.Vector3(); sh.localToWorld(anchor.set(.07, -.03, .09)); m.position.copy(anchor);
  const rib = labelTex(64, 256, '#1f6b46', [{ t: '', y: 0 }]); const rg = rib.image.getContext('2d'); rg.fillStyle = '#e0b54a'; rg.fillRect(26, 0, 12, 256); rib.needsUpdate = true;
  add(new THREE.PlaneGeometry(.022, .085), stdM(0xffffff, .8, 0, { map: rib, side: THREE.DoubleSide }), m, 0, -.042, 0, 0, .5, 0);
  const md = labelTex(256, 256, '#d9ad45', [{ t: 'KFUPM', y: 112, font: '700 52px "IBM Plex Sans"', align: 'center', color: '#5a4310' }, { t: '2019', y: 168, font: '600 40px "IBM Plex Mono"', align: 'center', color: '#5a4310' }]);
  add(new THREE.CylinderGeometry(.026, .026, .004, 40), [stdM(0xd9ad45, .25, 1), stdM(0xffffff, .3, .9, { map: md }), stdM(0xd9ad45, .25, 1)], m, 0, -.105, 0, Math.PI / 2, .5, 0);
  pickable('medal', 'medal');
}
