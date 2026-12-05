// src/20-crt-tapes.js · Desk: the CRT and what it shows (drawScreen), the Linux box with the tape deck, the four tapes and their insert/eject moves.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── desk objects ───────────────────────── */
const black = stdM(0x151515, .45, 0), plastic = stdM(0x2a2826, .5, 0), brass = stdM(0xc79a4a, .32, 1), steelM = stdM(0x9aa0a6, .3, 1);
const paperC = '#efe6d2';

// CRT screen (canvas → curved shader screen)
const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 768; const sg = scr.getContext('2d');
const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = ANISO;
const crtU = { map: { value: scrTex }, time: timeU, noiseAmt: { value: 0 }, power: { value: 1 }, shut: { value: 0 } }; // shut: 0 on, 1 off
let screenState = { mode: 'boot', id: 'home', pct: 0 };
const TV_OFF_AT = [944, 92]; // where the ⏻ sits on the tape screen (canvas px)
// the tape menu (screenState.mode 'menu'): one row per chapter, oldest first; crtClick and the hover in 34 hit-test these
const menuRow = c => [168 + c * 120, 280 + c * 120], menuHit = y => { for (let c = 0; c < STORY.length; c++) { const [a, b] = menuRow(c); if (y >= a && y <= b) return c; } return -1; };
const TAPE_MENU_AT = [560, 900, 50, 135]; // x0, x1, y0, y1 of "CHAPTER n/4 ▾" on the tape screen: opens the menu
const DUR = {}; // recording lengths by language and tape ('en3', 'ar3' …), once known (narrAvail)
const LANG_AT = [600, 980, 40, 140]; // x0, x1, y0, y1 of the "EN · عربي" switch on the tape menu (there when langOn(), src/33-deck.js)
const inBox = (c, [x0, x1, y0, y1]) => !!c && c[0] > x0 && c[0] < x1 && c[1] > y0 && c[1] < y1;
function langSwitch(g, W, lit) { // the tapes' language, top right of the menu: the one playing is bright
  g.save(); g.textAlign = 'right'; g.direction = 'rtl'; g.font = '600 44px "IBM Plex Sans Arabic"'; const wa = g.measureText('عربي').width;
  g.globalAlpha = LANG === 'ar' ? 1 : .4; g.fillText('عربي', W - 70, 104);
  g.direction = 'ltr'; g.font = '56px VT323'; const we = g.measureText('EN').width;
  g.globalAlpha = .4; g.fillText('·', W - 70 - wa - 16, 110);
  g.globalAlpha = LANG === 'en' ? 1 : .4; g.fillText('EN', W - 70 - wa - 46, 110);
  if (lit) { g.globalAlpha = .75; g.lineWidth = 3; g.strokeStyle = '#c9ffe6'; g.strokeRect(W - 70 - wa - 64 - we, 58, wa + we + 82, 66); }
  g.restore();
}
const mmss = d => { const s = Math.round(d); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function drawScreen() {
  const W = 1024, H = 768, g = sg; const it = ITEMS[screenState.id];
  g.fillStyle = '#063b2b'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 640); gr.addColorStop(0, 'rgba(30,120,90,.55)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#c9ffe6'; g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(150,255,210,.8)'; g.shadowBlur = 10;
  const t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (screenState.mode === 'boot') {
    g.font = '64px VT323'; g.fillText('▶▶ LOADING', 80, 150); g.fillText('CH 00', 790, 150);
    const n = Math.round(screenState.pct * 30); g.fillText('▮'.repeat(n) + '▯'.repeat(30 - n), 80, 420); g.fillText(Math.round(screenState.pct * 100) + '%', 820, 420);
  } else if (screenState.mode === 'tape') {
    const ti = +screenState.id.slice(4), j = JOBS[ti], c = chapterOf(ti), ch = STORY[c], na = NARR.chain && NARR.i === ti && NARR.chain.el.currentTime > 0 ? NARR.chain.el : null;
    const el = (performance.now() - screenState.t0) / 1000, tc = na ? na.currentTime : Math.max(0, el);
    g.font = '56px VT323'; g.fillText(el < 0 ? '▶▶ LOAD' : na && na.paused && !na.ended ? 'II PAUSE' : '▶ PLAY', 70, 110); g.textAlign = 'right'; g.fillText(`CHAPTER ${c + 1}/${STORY.length} ▾`, W - 142, 110); // ▾: the tape menu
    { // red ⏻: clicking it on the screen switches the set off (crtClick checks the same spot)
      const [px, py] = TV_OFF_AT; g.save(); g.strokeStyle = '#ff4a36'; g.shadowColor = 'rgba(255,70,50,.9)'; g.shadowBlur = 14; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(px, py, 22, -Math.PI / 2 + .62, Math.PI * 1.5 - .62); g.stroke(); g.beginPath(); g.moveTo(px, py - 30); g.lineTo(px, py - 6); g.stroke(); g.restore(); }
    g.font = '44px VT323'; g.fillText(`0:${String(Math.floor(tc / 60)).padStart(2, '0')}:${String(Math.floor(tc % 60)).padStart(2, '0')}`, W - 70, 712); g.textAlign = 'left'; g.fillText(j.org.toUpperCase().slice(0, 30), 70, 712);
    if (el < 0) { g.font = '96px VT323'; g.fillText(el < -1 ? 'LOADING TAPE' : 'TRACKING', 70, 400); }
    else {
      // in Arabic the title, the role line and the words run right to left from the right edge, in Plex Sans Arabic (VT323 has
      // no Arabic) at .86 of the size, which reads about as big as VT323's tall pixels; the deck's own labels stay as they are
      const ar = LANG === 'ar', w = tapeWords(ch), X = ar ? W - 70 : 70, F = (px, wt = 400) => ar ? `${wt} ${Math.round(px * .86)}px "IBM Plex Sans Arabic"` : `${px}px VT323`;
      if (ar) { g.direction = 'rtl'; g.textAlign = 'right'; }
      let size = 84; const T = ar ? w.title : ch.title.toUpperCase(); g.font = F(size, 600); while (g.measureText(T).width > W - 140 && size > 50) { size -= 4; g.font = F(size, 600); }
      g.fillText(T, X, 200); g.font = F(40); g.fillText(ar ? w.sub : `${j.t.toUpperCase()} · ${j.when.toUpperCase()}`.slice(0, 44), X, 252);
      g.font = F(35); const maxW = W - 150, lines = [];
      w.text.split('\n\n').forEach((para, k) => { if (k) lines.push(''); let line = ''; para.split(' ').forEach(w => { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW) { lines.push(line); line = w; } else line = test; }); lines.push(line); });
      const total = lines.reduce((n, l) => n + Math.max(1, l.length), 0), [LEAD, END] = w.sync || [4.5, na ? na.duration * .94 : 60]; // leader + spoken title, last word
      const frac = na ? (na.ended ? 1 : THREE.MathUtils.clamp((na.currentTime - LEAD) / Math.max(1, END - LEAD), 0, 1)) : null;
      let budget = frac !== null ? Math.floor(total * frac) : Math.floor(el * 38); const shown = []; for (const l of lines) { if (budget <= 0) break; shown.push(l.slice(0, budget)); budget -= Math.max(1, l.length); }
      const done = shown.length === lines.length && shown[shown.length - 1] === lines[lines.length - 1];
      if (done && (!na || na.ended)) shown.push('', ar ? (STORY[c + 1] ? `■ نهاية الفصل ${AR_ORD[c]} · الشريط اللي بعده ▶▶` : '■ نهاية القصة · رجّع الشريط ◀◀')
        : STORY[c + 1] ? `■ END OF CHAPTER ${c + 1} · NEXT TAPE ▶▶` : '■ END OF THE STORY · REWIND ◀◀');
      const lh = ar ? 41 : 38, maxLines = ar ? 8 : 9, start = Math.max(0, shown.length - maxLines);
      shown.slice(start).forEach((l, k) => g.fillText(l, X, 322 + k * lh));
      if (!done && Math.floor(el * 2) % 2 === 0 && shown.length) { const k = shown.length - 1 - start, lw = g.measureText(shown[shown.length - 1]).width; g.fillRect(ar ? X - lw - 22 : X + lw + 6, 322 + k * lh - 26, 16, 28); }
      g.direction = 'ltr'; g.textAlign = 'left';
    }
  } else if (screenState.mode === 'menu') { // the tape library: pick a chapter (the highlighted row follows the pointer)
    g.font = '56px VT323'; g.fillText('▶ TAPES', 70, 110);
    if (langOn()) langSwitch(g, W, screenState.hover === -2); else { g.textAlign = 'right'; g.fillText('CHOOSE A CHAPTER', W - 70, 110); g.textAlign = 'left'; }
    const ar = LANG === 'ar'; // Arabic rows read from the right: number, title and role line on the right, the length on the left
    STORY.forEach((ch, c) => {
      const [y0, y1] = menuRow(c), j = JOBS[ch.job], lit = screenState.hover === c, inDeck = TAPE.cur === ch.job, w = tapeWords(ch), d = DUR[LANG + ch.job];
      if (lit) { g.shadowBlur = 0; g.fillStyle = 'rgba(201,255,230,.9)'; g.fillRect(56, y0, W - 112, y1 - y0); g.fillStyle = '#063b2b'; }
      g.font = '76px VT323'; if (ar) g.textAlign = 'right'; g.fillText(String(c + 1), ar ? W - 78 : 78, y0 + 78);
      let size = 54; const T = ar ? w.title : ch.title.toUpperCase(), F = px => ar ? `600 ${Math.round(px * .86)}px "IBM Plex Sans Arabic"` : `${px}px VT323`;
      g.font = F(size); while (g.measureText(T).width > W - 420 && size > 36) { size -= 3; g.font = F(size); }
      if (ar) { g.direction = 'rtl'; g.fillText(T, W - 150, y0 + 54); g.font = '400 29px "IBM Plex Sans Arabic"'; g.fillText(w.sub, W - 150, y0 + 96); g.direction = 'ltr'; }
      else { g.fillText(T, 150, y0 + 54); g.font = '34px VT323'; g.fillText(`${j.t.toUpperCase()} · ${j.when.toUpperCase()}`.slice(0, 42), 150, y0 + 94); }
      g.textAlign = ar ? 'left' : 'right'; g.font = '42px VT323'; g.fillText(inDeck ? (NARR.on && NARR.i === ch.job ? '▶ PLAYING' : '● IN DECK') : d ? mmss(d) : '', ar ? 80 : W - 80, y0 + 54); g.textAlign = 'left';
      if (lit) { g.fillStyle = '#c9ffe6'; g.shadowBlur = 10; }
    });
    g.font = '42px VT323'; g.fillText(screenState.back ? '◀ BACK TO THE TAPE' : 'PICK ONE TO PLAY IT', 70, 712); g.textAlign = 'right'; g.fillText(t, W - 70, 712); g.textAlign = 'left';
  } else {
    g.font = '56px VT323'; g.fillText('TELETEXT', 70, 110); g.textAlign = 'right'; g.fillText(pageCode(screenState.id), W - 70, 110); g.textAlign = 'left'; // (a page, not a tape: no PLAY)
    if (inAr()) { // the page in Arabic: right to left from the right edge in Plex Sans Arabic (VT323 has no Arabic), the English name under it
      const L = itemL(screenState.id), F = (wt, px) => `${wt} ${px}px "IBM Plex Sans Arabic"`;
      g.direction = 'rtl'; g.textAlign = 'right';
      let size = 132; g.font = F(600, size); while (g.measureText(L.title).width > W - 150 && size > 56) { size -= 6; g.font = F(600, size); }
      let y = 320; g.fillText(L.title, W - 70, y);
      if (it.ar) { g.direction = 'ltr'; g.font = '60px VT323'; g.fillText(it.title.toUpperCase(), W - 70, y + 92); g.direction = 'rtl'; y += 92; }
      g.font = F(400, 44); g.fillText(L.sub, W - 70, Math.min(y + 84, 620)); g.direction = 'ltr'; g.textAlign = 'left';
      g.lineWidth = 3; g.strokeStyle = 'rgba(201,255,230,.6)'; g.beginPath(); g.ellipse(230, 610, 150, 40, .15, 0, 7); g.stroke(); // (the circle, mirrored)
    } else {
      const title = (screenState.id === 'home' ? 'YOUSEF\nALZAHRANI' : it.title.toUpperCase()).split('\n');
      let size = title.length > 1 ? 160 : 176; g.font = `${size}px VT323`;
      while (Math.max(...title.map(l => g.measureText(l).width)) > W - 150 && size > 60) { size -= 6; g.font = `${size}px VT323`; }
      let y = title.length > 1 ? 300 : 330; title.forEach(l => { g.fillText(l, 70, y); y += size * .82; });
      if (it.ar) { g.font = '600 64px "IBM Plex Sans Arabic"'; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText(it.ar, W - 70, y + 6); g.direction = 'ltr'; g.textAlign = 'left'; y += 60; }
      g.font = '50px VT323'; g.fillText(it.sub, 70, Math.min(y + 30, 620));
      g.lineWidth = 3; g.strokeStyle = 'rgba(201,255,230,.6)'; g.beginPath(); g.ellipse(W - 230, 610, 150, 40, -.15, 0, 7); g.stroke();
    }
    g.font = '44px VT323'; g.fillText('JEDDAH  21.54N 39.17E', 70, 700); g.textAlign = 'right'; g.fillText(t, W - 70, 700); g.textAlign = 'left';
  }
  g.shadowBlur = 0; scrTex.needsUpdate = true;
}
{ // CRT + linux box
  const lb = group('linuxbox'); lb.position.set(0, D, -.2);
  add(RB(.46, .06, .36, .004), black, lb, 0, .03, 0);
  const front = labelTex(1024, 128, '#1b1b1b', [{ t: 'zya-01 · linux', y: 64, font: '500 44px "IBM Plex Mono"', color: '#9c9c9c', x: 380 }]);
  add(new THREE.PlaneGeometry(.45, .056), stdM(0xffffff, .5, .2, { map: front }), lb, 0, .03, .1805, 0, 0, 0, false);
  const ledG = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 3, 1) }), ledA = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, .3) });
  OBJ.leds = [];
  for (let i = 0; i < 4; i++) { const l = add(new THREE.CircleGeometry(.0035, 12), i === 2 ? ledA : ledG.clone(), lb, .14 + i * .018, .03, .1812, 0, 0, 0, false); OBJ.leds.push(l); }
  const slot = group('slot', lb); // the deck's slot is its own button: eject (or, when empty, play the story)
  add(new THREE.PlaneGeometry(.132, .022), stdM(0x040404, .9), slot, -.15, .029, .1813, 0, 0, 0, false);
  add(new THREE.BoxGeometry(.13, .008, .003), stdM(0x262626, .4, .35), slot, -.15, .0365, .1825, 0, 0, 0, false);
  add(new THREE.BoxGeometry(.17, .05, .03), new THREE.MeshBasicMaterial({ visible: false }), slot, -.15, .03, .172, 0, 0, 0, false); // easier to hit
  pickable('linuxbox', 'skills'); pickable('slot', () => deckSlot());

  const crt = group('crt'); crt.position.set(0, D + .06, -.2);
  const caseM = stdM(0x2b2926, .48, 0);
  add(RB(.44, .37, .32, .022, 4), caseM, crt, 0, .185, .02);
  add(RB(.34, .28, .2, .03, 4), caseM, crt, 0, .2, -.2);
  // bezel inset
  add(RB(.35, .265, .02, .012, 3), stdM(0x161514, .6), crt, 0, .215, .172);
  const sgeo = new THREE.PlaneGeometry(.315, .236, 24, 18); const sp = sgeo.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / .1575, y = sp.getY(i) / .118; sp.setZ(i, .012 * (1 - x * x * .5 - y * y * .5)); }
  const screen = new THREE.Mesh(sgeo, new THREE.ShaderMaterial({
    uniforms: crtU,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float time, noiseAmt, power, shut; varying vec2 vUv;
      vec2 cv(vec2 u){ u=u*2.-1.; vec2 o=abs(u.yx)/vec2(5.5,4.5); u+=u*o*o; return u*.5+.5; }
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ vec2 uv=cv(vUv); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
        if(shut>0.){ uv=(uv-.5)/vec2(1.-smoothstep(.45,.9,shut)*.996,1.-smoothstep(0.,.5,shut)*.994)+.5; // the picture folds into a line, then a dot
          if(shut>.97||uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; } }
        float wob=sin(uv.y*30.+time*3.)*.0006; vec3 c;
        c.r=texture2D(map,uv+vec2(.0016+wob,0.)).r; c.g=texture2D(map,uv+vec2(wob,0.)).g; c.b=texture2D(map,uv-vec2(.0016-wob,0.)).b;
        c*=.86+.14*sin(uv.y*230.*6.28318);
        float roll=smoothstep(.0,.02,abs(fract(uv.y-time*.07)-.5)); c*=.93+.07*roll;
        float n=h(floor(uv*vec2(320.,240.))+fract(time*13.)); c=mix(c,vec3(n*.8),noiseAmt); c+=(n-.5)*.025;
        float v=smoothstep(0.,.12,uv.x)*smoothstep(1.,.88,uv.x)*smoothstep(0.,.12,uv.y)*smoothstep(1.,.88,uv.y);
        c*=mix(.45,1.,v); c*=power*(.97+.03*sin(time*50.)); c=mix(c,vec3(.6+.4*c.g),smoothstep(.05,.5,shut))*(1.+smoothstep(.1,.6,shut)*2.5);
        gl_FragColor=vec4(c*1.9,1.); }`,
  }));
  screen.position.set(0, .215, .183); crt.add(screen); OBJ.crtScreen = screen;
  // glass glare over screen
  const glare = add(sgeo.clone(), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .3, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 1.2, depthWrite: false }), crt, 0, .215, .1845, 0, 0, 0, false); glare.renderOrder = 3;
  // control strip
  for (let i = 0; i < 6; i++) add(RB(.022, .012, .01, .002), stdM(0x3a3835, .5), crt, -.15 + i * .03, .055, .18);
  [.1, .135, .165].forEach(x => add(new THREE.CylinderGeometry(.009, .01, .012, 20), stdM(0x111111, .4), crt, x, .055, .183, Math.PI / 2));
  { // the TV's power button: red, pulsing while a tape plays (press it to stop the tape and switch the set off)
    const pw = group('power', crt); pw.position.set(.192, .055, .18);
    const pm = new THREE.MeshStandardMaterial({ color: 0x3a0906, emissive: 0xff2a18, emissiveIntensity: .8, roughness: .35 }); OBJ.powerM = pm;
    add(new THREE.CylinderGeometry(.0105, .0105, .004, 24), stdM(0x111111, .4), pw, 0, 0, 0, Math.PI / 2, 0, 0, false);
    add(new THREE.CylinderGeometry(.0078, .0082, .008, 24), pm, pw, 0, 0, .003, Math.PI / 2, 0, 0, false);
    add(new THREE.BoxGeometry(.036, .032, .024), new THREE.MeshBasicMaterial({ visible: false }), pw, 0, 0, .006, 0, 0, 0, false); // easier to hit
  }
  const brandT = labelTex(512, 64, '#2b2926', [{ t: 'ZAHRANI', y: 34, font: '700 40px "IBM Plex Sans"', color: '#d7cfc0' }, { t: 'Hijaz 14', y: 34, font: 'italic 500 34px "IBM Plex Sans"', color: '#b9b0a0', align: 'right' }]);
  add(new THREE.PlaneGeometry(.32, .04), stdM(0xffffff, .6, 0, { map: brandT }), crt, 0, .35, .1815, 0, 0, 0, false);
  pickable('crt', 'home'); pickable('power', () => tvPower());
}
{ // tapes (experience) — LTO-style data cartridges
  const tg = group('tapes'); tg.position.set(.37, D, -.2); tg.rotation.y = -.12;
  const cols = [['#2f6fb0', '#e8eef6'], ['#b5472f', '#f6e9e4'], ['#3b8a5a', '#e6f3eb'], ['#d4a53a', '#f7efd9']];
  JOBS.forEach((j, i) => {
    const t = group('tape' + i, tg); t.position.set(R(-.006, .006), .013 + (3 - i) * .0262, R(-.006, .006)); t.rotation.y = R(-.06, .06);
    add(RB(.125, .025, .12, .003), stdM(cols[i][0], .55, 0), t);
    const lab = labelTex(1024, 200, cols[i][1], [{ t: (j.org === 'NTIS' ? 'NTIS' : 'FUTURES') + ' · ' + ['LEAD', 'SENIOR', 'SWE', 'INTERN'][i], y: 70, font: '600 92px "IBM Plex Mono"', color: '#16120e' }, { t: `PART ${chapterOf(i) + 1} · ` + j.when.replace(' – ', '–'), y: 156, font: '500 62px "IBM Plex Mono"', color: '#4a4038' }]);
    add(new THREE.PlaneGeometry(.112, .021), stdM(0xffffff, .7, 0, { map: lab }), t, 0, 0, .0605, 0, 0, 0, false);
    pickable('tape' + i, 'job-' + i);
  });
  OBJ.tapes = tg;
}
const TAPE = { cur: -1 }, ANIMS = [], _s3 = new THREE.Vector3();
for (let i = 0; i < 4; i++) { const t = OBJ['tape' + i]; t.userData.home = { p: t.position.clone(), q: t.quaternion.clone() }; }
function poseOf(o) { o.updateWorldMatrix(true, false); const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, _s3); return { p, q }; }
function slotPose(dz) { const lb = OBJ.linuxbox; lb.updateWorldMatrix(true, false); return { p: lb.localToWorld(new THREE.Vector3(-.15, .029, dz)), q: lb.getWorldQuaternion(new THREE.Quaternion()) }; }
function runAnim(obj, keys, delay = 0, done) { for (let k = ANIMS.length - 1; k >= 0; k--) if (ANIMS[k].obj === obj) ANIMS.splice(k, 1); ANIMS.push({ obj, keys, t: -delay, done }); }
function stepAnims(dt) {
  for (let k = ANIMS.length - 1; k >= 0; k--) {
    const a = ANIMS[k]; a.t += dt; if (a.t < 0) continue;
    let acc = 0, fin = true;
    for (let i = 1; i < a.keys.length; i++) { const d = a.keys[i].d; if (a.t <= acc + d) { const u = ease(Math.min(1, (a.t - acc) / d)); a.obj.position.lerpVectors(a.keys[i - 1].p, a.keys[i].p, u); a.obj.quaternion.slerpQuaternions(a.keys[i - 1].q, a.keys[i].q, u); fin = false; break; } acc += d; }
    if (fin) { const last = a.keys[a.keys.length - 1]; a.obj.position.copy(last.p); a.obj.quaternion.copy(last.q); ANIMS.splice(k, 1); if (a.done) a.done(); }
  }
}
function insertTape(i, delay = 0) {
  const t = OBJ['tape' + i]; scene.attach(t); const s0 = poseOf(t), sq = slotPose(.3).q;
  runAnim(t, [{ ...s0, d: 0 }, { p: s0.p.clone().add(new THREE.Vector3(0, .09, .06)), q: s0.q.clone().slerp(sq, .5), d: .35 }, { ...slotPose(.29), d: .6 }, { ...slotPose(.1), d: .45 }], delay, () => sfx('tape'));
  TAPE.cur = i;
}
function ejectTape() {
  if (TAPE.cur < 0) return; const t = OBJ['tape' + TAPE.cur], home = t.userData.home; TAPE.cur = -1;
  OBJ.tapes.updateWorldMatrix(true, false); const hp = OBJ.tapes.localToWorld(home.p.clone()), hq = OBJ.tapes.getWorldQuaternion(new THREE.Quaternion()).multiply(home.q);
  runAnim(t, [{ ...poseOf(t), d: 0 }, { ...slotPose(.29), d: .32 }, { p: hp.clone().add(new THREE.Vector3(0, .09, .06)), q: hq, d: .5 }, { p: hp, q: hq, d: .28 }], 0, () => { OBJ.tapes.attach(t); t.position.copy(home.p); t.quaternion.copy(home.q); });
}
