// src/20-crt-tapes.js · Desk: the TV and what it shows (drawScreen), the Linux box with the tape deck, the four tapes and their
// insert/eject moves.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the TV's picture ───────────────────────── */
const INK = '#14161a', black = stdM(INK, .45), brass = stdM('#c79a4a', .3, 1), steelM = stdM('#a9aeb4', .28, 1);
// The TV is a teletext set: every section of the site is a page with a number, in teletext's eight colours, and the four tapes
// play over it. It's drawn on a canvas (1024 × 768) in Handjet, whose letters are made of the same square dots.
const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 768; const sg = pen(scr);
const scrTex = texOf(scr), noiseU = { value: 0 }, shutU = { value: 0 }; // shut: 0 on, 1 off
const TT = { bg: '#070a18', blue: '#1b35d6', red: '#ff4a3d', green: '#35d267', yellow: '#ffd91f', cyan: '#3fdcff', white: '#f3f6ff', dim: '#8d9bd0' }, FAST = [TT.red, TT.green, TT.yellow, TT.cyan];
let screenState = { mode: 'play', id: 'home' };
const TV_OFF_AT = [944, 92]; // where the ⏻ sits on the tape screen (canvas px)
// the tape menu (screenState.mode 'menu'): one row per chapter, oldest first; crtClick and the hover in 34 hit-test these
const menuRow = c => [168 + c * 120, 276 + c * 120], menuHit = y => { for (let c = 0; c < STORY.length; c++) { const [a, b] = menuRow(c); if (y >= a && y <= b) return c; } return -1; };
const TAPE_MENU_AT = [540, 900, 40, 140]; // x0, x1, y0, y1 of "CHAPTER n/4 ▾" on the tape screen: opens the menu
const DUR = {}; // recording lengths by language and tape ('en3', 'ar3' …), once known (narrAvail)
const LANG_AT = [600, 990, 30, 140]; // x0, x1, y0, y1 of the "EN · عربي" switch on the tape menu (there when langOn(), src/33-deck.js)
const inBox = (c, [x0, x1, y0, y1]) => !!c && c[0] > x0 && c[0] < x1 && c[1] > y0 && c[1] < y1;
const mmss = d => { const s = Math.round(d); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const HJ = (px, wt = 500) => `${wt} ${px}px Handjet, monospace`;
const tri = (g, x, y, s, dir) => { g.beginPath(); if (dir === 'd') { g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s / 2, y + s * .8); } else { const k = dir === 'l' ? -1 : 1, a = k > 0 ? x : x + s; g.moveTo(a, y); g.lineTo(a + k * s, y + s / 2); g.lineTo(a, y + s); } g.closePath(); g.fill(); };
function txt(g, t, x, y, font, color, { align = 'left', rtl = false, max = 0 } = {}) { // one line of text at y, or halfway between [top, bottom]; max: shrink to fit this width
  g.font = font; g.fillStyle = color; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = align; if (max) { const w = g.measureText(t).width; if (w > max) g.font = font.replace(/(\d+)px/, (_, p) => Math.floor(p * max / w) + 'px'); }
  const m = g.measureText(t); g.fillText(t, x, y.length ? (y[0] + y[1] + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : y); g.direction = 'ltr'; g.textAlign = 'left'; return m.width;
}
function skyline(g, y, W, ar) { // Jeddah in teletext blocks: the towers, the tall one still climbing, the fountain, the sea (the other way round in Arabic, its tall towers at the edge, clear of the words)
  const u = 16, px = (x, h, w = 1) => g.fillRect(x * u, y - h * u, w * u, h * u), H = [2, 2, 3, 3, 1, 4, 4, 2, 1, 3, 5, 5, 3, 1, 2, 2, 4, 3, 3, 1, 6, 6, 6, 2, 1, 3, 3, 5, 2, 2, 1, 3];
  if (ar) { g.save(); g.translate(W, 0); g.scale(-1, 1); } const T = ar ? 48 : 42; g.fillStyle = TT.blue; H.forEach((h, i) => px(i * 2, h, i % 5 ? 2 : 1)); g.fillStyle = TT.yellow; for (let i = 0; i < 46; i++) { const c = (i * 7) % 32, h = H[c]; if (h > 2) g.fillRect(c * 2 * u + (i % 3) * 7 + 5, y - ((i * 5) % (h - 1) + 1) * u, 5, 6); }
  g.fillStyle = TT.cyan; px(T, 10); px(T + 1, 7); px(T - 1, 7); g.fillStyle = TT.white; px(T + 10, 9, 1); px(T + 9, 7, 1); px(T + 11, 5, 2); px(T + 8, 4, 1); g.fillStyle = '#1b35d6'; for (let i = 0; i < 64; i += 1) if (i % 3) g.fillRect(i * u, y + 8 + (i % 2) * 8, u - 3, 5);
  if (ar) g.restore();
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function pageHead(g, W, code) { // the top line of a teletext page: number, service, date and clock
  const d = new Date(Date.now() + 3 * 36e5), n = v => String(v).padStart(2, '0'), day = `${DAYS[d.getUTCDay()]} ${n(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]}`, t = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(n).join(':'); // (Jeddah is at UTC+3 all year)
  txt(g, code, 60, 88, HJ(54, 500), TT.white); txt(g, 'ZYATEXT', 60 + g.measureText(code).width + 34, 88, HJ(54, 700), TT.yellow); if (!window.NOCLOCK) txt(g, `${day}  ${t}`, W - 60, 88, HJ(54, 500), TT.white, { align: 'right' }); // (the still pictures show no time: tools/stills.mjs)
}
function fastext(g, W, y = 724) { // the four coloured keys along the bottom, as on the page's own bar
  const n = ['about', 'work', 'projects', 'contact'].map(k => tr('nav.' + k)), ar = inAr(), w = (W - 120) / 4;
  n.forEach((t, i) => { const x = ar ? W - 60 - i * w : 60 + i * w; txt(g, t, x, y, HJ(50, 600), FAST[i], { align: ar ? 'right' : 'left', rtl: ar }); });
}
function langSwitch(g, W, lit) { // the tapes' language, top right of the menu: the one playing is bright
  const wa = txt(g, 'عربي', W - 60, 92, HJ(58, 600), LANG === 'ar' ? TT.yellow : TT.dim, { align: 'right', rtl: true }); txt(g, '·', W - 60 - wa - 14, 92, HJ(58), TT.dim, { align: 'right' });
  const we = txt(g, 'EN', W - 60 - wa - 44, 92, HJ(58, 600), LANG === 'en' ? TT.yellow : TT.dim, { align: 'right' });
  if (lit) { g.lineWidth = 4; g.strokeStyle = TT.white; g.strokeRect(W - 60 - wa - 62 - we, 40, wa + we + 80, 72); }
}
function drawScreen() {
  const W = 1024, H = 768, g = sg; g.textBaseline = 'alphabetic'; g.fillStyle = TT.bg; g.fillRect(0, 0, W, H);
  if (screenState.mode === 'tape') {
    const ti = +screenState.id.slice(4), j = JOBS[ti], c = chapterOf(ti), ch = STORY[c], na = NARR.chain && NARR.i === ti && NARR.chain.el.currentTime > 0 ? NARR.chain.el : null, col = FAST[c];
    const el = (performance.now() - screenState.t0) / 1000, tc = na ? na.currentTime : Math.max(0, el), paused = na && na.paused && !na.ended;
    g.fillStyle = TT.green; if (el < 0) { tri(g, 60, 54, 34, 'r'); tri(g, 92, 54, 34, 'r'); } else if (paused) { g.fillRect(62, 54, 11, 34); g.fillRect(84, 54, 11, 34); } else tri(g, 62, 54, 34, 'r');
    txt(g, el < 0 ? 'LOAD' : paused ? 'PAUSE' : 'PLAY', el < 0 ? 140 : 112, 90, HJ(56, 600), TT.green); txt(g, `CHAPTER ${c + 1}/${STORY.length}`, W - 172, 90, HJ(56, 500), TT.white, { align: 'right' }); g.fillStyle = TT.white; tri(g, W - 158, 64, 24, 'd'); // ▾: the tape menu
    { // red ⏻: clicking it on the screen switches the set off (crtClick checks the same spot)
      const [px, py] = TV_OFF_AT; g.strokeStyle = TT.red; g.lineWidth = 8; g.lineCap = 'butt'; g.beginPath(); g.arc(px, py - 14, 21, -Math.PI / 2 + .62, Math.PI * 1.5 - .62); g.stroke(); g.beginPath(); g.moveTo(px, py - 44); g.lineTo(px, py - 18); g.stroke(); }
    txt(g, `0:${String(Math.floor(tc / 60)).padStart(2, '0')}:${String(Math.floor(tc % 60)).padStart(2, '0')}`, W - 60, 724, HJ(50, 500), TT.yellow, { align: 'right' }); txt(g, j.org.toUpperCase().slice(0, 34), 60, 724, HJ(50, 500), TT.dim);
    if (el < 0) txt(g, el < -1 ? 'LOADING TAPE' : 'TRACKING', 60, 420, HJ(130, 700), TT.white);
    else {
      // in Arabic the title, the role line and the words run right to left from the right edge, the words in Plex Sans
      const ar = LANG === 'ar', w = tapeWords(ch), X = ar ? W - 60 : 60, o = ar ? { align: 'right', rtl: true } : {};
      g.fillStyle = col; g.fillRect(60, 122, W - 120, 104); txt(g, ar ? w.title : ch.title.toUpperCase(), ar ? W - 82 : 82, [122, 226], HJ(92, 700), TT.bg, { ...o, max: W - 170 });
      txt(g, ar ? w.sub : `${j.t} · ${j.when}`.slice(0, 48), X, 276, HJ(44, 500), col, o);
      const body = ar ? '400 31px "IBM Plex Sans", sans-serif' : HJ(41, 400); g.font = body; const maxW = W - 130, lines = [];
      w.text.split('\n\n').forEach((para, k) => { if (k) lines.push(''); let line = ''; para.split(' ').forEach(w => { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW) { lines.push(line); line = w; } else line = test; }); lines.push(line); });
      const total = lines.reduce((n, l) => n + Math.max(1, l.length), 0), [LEAD, END] = w.sync || [4.5, na ? na.duration * .94 : 60]; // leader + spoken title, last word
      const frac = na ? (na.ended ? 1 : THREE.MathUtils.clamp((na.currentTime - LEAD) / Math.max(1, END - LEAD), 0, 1)) : null;
      let budget = frac !== null ? Math.floor(total * frac) : Math.floor(el * 38); const shown = []; for (const l of lines) { if (budget <= 0) break; shown.push(l.slice(0, budget)); budget -= Math.max(1, l.length); }
      const done = shown.length === lines.length && shown[shown.length - 1] === lines[lines.length - 1];
      if (done && (!na || na.ended)) shown.push('', ar ? (STORY[c + 1] ? `■ نهاية الفصل ${AR_ORD[c]} · الشريط اللي بعده` : '■ نهاية القصة · رجّع الشريط') : STORY[c + 1] ? `■ End of chapter ${c + 1}. Next tape coming up` : '■ End of the story. Rewind');
      const lh = 42, maxLines = 9, start = Math.max(0, shown.length - maxLines);
      shown.slice(start).forEach((l, k) => txt(g, l, X, 334 + k * lh, body, /^■/.test(l) ? TT.green : TT.white, o));
      if (!done && Math.floor(el * 2) % 2 === 0 && shown.length) { const k = shown.length - 1 - start; g.font = body; const lw = g.measureText(shown[shown.length - 1]).width; g.fillStyle = col; g.fillRect(ar ? X - lw - 22 : X + lw + 6, 334 + k * lh - 28, 16, 30); }
    }
  } else if (screenState.mode === 'menu') { // the tape library: pick a chapter (the highlighted row follows the pointer)
    const ar = LANG === 'ar'; g.fillStyle = TT.green; tri(g, 62, 54, 34, 'r'); txt(g, 'TAPES', 112, 90, HJ(56, 600), TT.green);
    if (langOn()) langSwitch(g, W, screenState.hover === -2); else txt(g, 'CHOOSE A CHAPTER', W - 60, 90, HJ(50), TT.dim, { align: 'right' });
    STORY.forEach((ch, c) => { // a coloured number, the title, the role under it, and how long it runs (Arabic reads from the right)
      const [y0, y1] = menuRow(c), j = JOBS[ch.job], lit = screenState.hover === c, inDeck = TAPE.cur === ch.job, w = tapeWords(ch), d = DUR[LANG + ch.job], col = FAST[c], o = ar ? { align: 'right', rtl: true } : {};
      if (lit) { g.fillStyle = col; g.fillRect(60, y0, W - 120, y1 - y0); } const fg = lit ? TT.bg : TT.white;
      g.fillStyle = lit ? TT.bg : col; g.fillRect(ar ? W - 60 - 92 : 60, y0, 92, y1 - y0); txt(g, String(c + 1), ar ? W - 106 : 106, y0 + 82, HJ(88, 700), lit ? col : TT.bg, { align: 'center' });
      const X = ar ? W - 178 : 178; txt(g, ar ? w.title : ch.title, X, y0 + 54, HJ(64, 600), fg, { ...o, max: W - 440 }); txt(g, ar ? w.sub : `${j.t} · ${j.when}`, X, y0 + 96, HJ(38, 400), lit ? TT.bg : TT.dim, { ...o, max: W - 260 });
      txt(g, inDeck ? (NARR.on && NARR.i === ch.job ? 'PLAYING' : 'IN DECK') : d ? mmss(d) : '', ar ? 82 : W - 82, y0 + 54, HJ(48, 500), lit ? TT.bg : col, { align: ar ? 'left' : 'right' });
    });
    if (screenState.back) { g.fillStyle = TT.yellow; tri(g, 60, 694, 28, 'l'); } txt(g, screenState.back ? 'BACK TO THE TAPE' : 'PICK ONE TO PLAY IT', screenState.back ? 104 : 60, 724, HJ(50, 500), TT.yellow);
  } else { // a page of text: the home page with the name, or whatever the panel beside it is about
    const id = screenState.id, L = itemL(id), ar = inAr(), home = id === 'home', X = ar ? W - 60 : 60, o = ar ? { align: 'right', rtl: true } : {}; pageHead(g, W, pageCode(id));
    if (home) {
      const n = (ar ? SITE.ar : SITE.name).split(' '); g.fillStyle = TT.blue; g.fillRect(0, 116, W, 336);
      if (ar) { txt(g, n[0], X, 216, HJ(176, 700), TT.white, o); txt(g, n[1], X, 382, HJ(176, 700), TT.yellow, o); } else { txt(g, n[0].toUpperCase(), X, 268, HJ(206, 700), TT.white, { max: W - 110 }); txt(g, n[1].toUpperCase(), X, 426, HJ(206, 700), TT.yellow, { max: W - 110 }); }
      txt(g, siteL().role.replace(' @ ', ar ? ' @ ' : ', '), X, 518, HJ(62, 600), TT.cyan, { ...o, max: W - 120 }); skyline(g, 654, W, ar);
    } else {
      const col = FAST[{ education: 0, awards: 0, 'degree-ms': 0, 'degree-bs': 0, medal: 0, skills: 0, resume: 0, about: 0, work: 1, contact: 3 }[id] ?? 2]; g.fillStyle = col; g.fillRect(0, 116, W, 190); txt(g, ar ? L.title : L.title.toUpperCase(), X, [116, 306], HJ(158, 700), TT.bg, { ...o, max: W - 120 });
      const alt = ITEMS[id].ar ? (ar ? ITEMS[id].title : ITEMS[id].ar) : ''; let y = 392; if (alt) { txt(g, alt, X, y, HJ(80, 600), TT.white, { align: ar ? 'right' : 'left', rtl: !ar && /[؀-ۿ]/.test(alt), max: W - 120 }); y += 82; }
      txt(g, L.sub, X, y, HJ(56, 500), col, { ...o, max: W - 120 }); skyline(g, 654, W, ar);
    }
    fastext(g, W, 738);
  }
  scrTex.needsUpdate = true;
}

/* ───────────────────────── the set, the box, the tapes ───────────────────────── */
part(() => { // the Linux box under the TV, with the tape deck's slot
  const lb = group('linuxbox'); lb.position.set(0, D, -.2);
  add(RB(.46, .056, .36, .006, 2, .05), stdM('#24272c', .5), lb, 0, .031, 0); for (const x of [-.2, .2]) for (const z of [-.15, .15]) add(new THREE.CylinderGeometry(.012, .012, .006, 12), black, lb, x, .003, z);
  const front = labelTex(1024, 128, '#24272c', [{ t: 'zya-01 · linux', y: 66, font: HJ(64, 500), color: '#aeb6c2', x: 380 }]); add(PL(.44, .05), stdM('#fff', .5, 0, { map: front }), lb, 0, .031, .1805);
  for (let i = 0; i < 4; i++) GLOWS.push({ p: new THREE.Vector3(.14 + i * .018, D + .031, -.2 + .1815), s: .009, c: i === 2 ? [1, .55, .12] : [.25, 1, .5], b: i === 2 ? null : [7 + i * 3, i, .3], z: .004 });
  const slot = group('slot', lb); // the deck's slot is its own button: eject (or, when empty, play the story)
  add(PL(.132, .022), stdM('#030303', .9), slot, -.15, .029, .1813); add(BX(.13, .008, .003), stdM('#3a3f46', .35, .5), slot, -.15, .0365, .1825);
  hitBox(slot, .17, .05, .03, -.15, .03, .172); // (easier to hit)
  pickable('linuxbox', 'skills'); pickable('slot', () => deckSlot());
});
const hitBox = (g, w, h, d, x, y, z) => { const m = add(new THREE.BoxGeometry(w, h, d), HOLD, g, x, y, z); m.visible = false; return m; }; // unseen, for the pointer only
// the tube itself: a bulging glass with the picture, its scan lines and glow, and the room's reflection
const TVM = new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: scrTex }, noiseAmt: noiseU, shut: shutU },
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: SHOW + LIGHT + `uniform sampler2D map; uniform float noiseAmt,shut; varying vec2 vUv; varying vec3 vP;
    vec2 cv(vec2 u){ u=u*2.-1.; vec2 o=abs(u.yx)/vec2(5.5,4.5); u+=u*o*o; return u*.5+.5; }
    void main(){ vec2 uv=cv(vUv), e=min(uv,1.-uv)*vec2(1.333,1.); float edge=smoothstep(0.,.012,min(e.x,e.y)-.022+.022*smoothstep(.0,1.,length(max(vec2(.03)-e,0.))/.03)*-1.+.022);
      vec3 V=normalize(cameraPosition-vP), N=normalize(vec3((vUv-.5)*vec2(.26,.22),1.)), c=vec3(0.);
      vec2 u=uv; if(shut>0.) u=(uv-.5)/vec2(1.-smoothstep(.45,.9,shut)*.996,1.-smoothstep(0.,.5,shut)*.994)+.5; // the picture folds into a line, then a dot
      if(shut<.97&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
        float wob=sin(u.y*30.+uTime*3.)*.0005; vec2 o=vec2(.0011,0.); c=vec3(TEX(map,u+o+vec2(wob,0.)).r,TEX(map,u+vec2(wob,0.)).g,TEX(map,u-o+vec2(wob,0.)).b); vec2 d=vec2(u.x,1.-u.y);
        c+=(textureLod(map,d,3.5).rgb*.30+textureLod(map,d,5.5).rgb*.30); float px=fwidth(u.y)*230.; c*=1.-.22*(1.-smoothstep(.25,.7,px))*(.5+.5*sin(u.y*230.*6.28318)); // the glow round bright letters, and the scan lines (once you're close enough to see them)
        c*=.95+.05*smoothstep(0.,.02,abs(fract(u.y-uTime*.07)-.5)); float n=hash1(floor(u*vec2(320.,240.))+fract(uTime*13.)*97.); c=mix(c,vec3(n*.8),noiseAmt)+(n-.5)*.004;
        c=mix(c,vec3(.7+.3*c.g),smoothstep(.05,.5,shut))*(1.+smoothstep(.1,.6,shut)*2.5)*uCrt; }
      c*=edge*mix(.62,1.,smoothstep(0.,.10,min(e.x,e.y))); vec3 R=reflect(-V,N); float f=.03+.5*pow(1.-max(0.,dot(N,V)),5.);
      gl_FragColor=show(c*mix(2.9,3.6,uDay)+vec3(.012,.013,.017)+mirror(vP,R,.16)*f*edge,1.); }` });
early(TVM);
part(() => {
  const crt = group('crt'), ivory = stdM('#d9ccb0', .4), dark = stdM('#17181b', .42); crt.position.set(0, D + .06, -.2);
  add(RB(.44, .37, .32, .032, 4, .05), ivory, crt, 0, .185, .02); add(RB(.35, .29, .2, .04, 3, .06), stdM('#c4b698', .5), crt, 0, .195, -.2);
  add(RB(.366, .284, .02, .016, 3, .05), dark, crt, 0, .2155, .1722); // the dark mask round the tube
  const sgeo = new THREE.PlaneGeometry(.315, .236, 24, 18), sp = sgeo.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / .1575, y = sp.getY(i) / .118; sp.setZ(i, .012 * (1 - x * x * .5 - y * y * .5)); }
  const screen = new THREE.Mesh(sgeo, TVM);
  screen.position.set(0, .215, .183); crt.add(screen); OBJ.crtScreen = screen;
  // under the tube: the speaker, the four coloured keys (they work: the same as the keys along the bottom of the page), two knobs and the power button
  for (let i = 0; i < 15; i++) add(BX(.0032, .030, .004, 1), dark, crt, -.188 + i * .0085, .037, .1795);
  ['about', 'work', 'projects', 'contact'].forEach((id, i) => { const k = group('key' + i, crt); add(RB(.026, .014, .012, .003, 2, .1), stdM(['#d8382b', '#239a4b', '#e0a90f', '#1c9fc0'][i], .35), k, -.036 + i * .032, .038, .181); hitBox(k, .032, .03, .02, -.036 + i * .032, .038, .182); pickable('key' + i, id); });
  [.103, .137].forEach(x => { add(new THREE.CylinderGeometry(.0125, .0135, .012, 24), stdM('#2a2b2e', .4), crt, x, .038, .184, Math.PI / 2); add(BX(.002, .010, .002, 1), stdM('#d9ccb0', .5), crt, x, .040, .1905); });
  const pw = group('power', crt); pw.position.set(.186, .038, .18); // red, pulsing while a tape plays (press it to stop the tape and switch the set off)
  add(new THREE.CylinderGeometry(.0125, .0125, .005, 24), dark, pw, 0, 0, 0, Math.PI / 2); OBJ.powerM = flatM([1, .1, .06]); add(new THREE.CylinderGeometry(.0082, .0088, .009, 24), OBJ.powerM, pw, 0, 0, .004, Math.PI / 2);
  hitBox(pw, .036, .036, .024, 0, 0, .006); GLOWS.push({ p: new THREE.Vector3(.186, D + .098, -.01), s: .035, c: [.55, .05, .03], k: 4, z: .01 });
  add(PL(.10, .0095), stdM('#fff', .5, 0, { map: labelTex(640, 60, '#17181b', [{ t: 'ZAHRANI  Hijaz 14', y: 32, font: HJ(52, 500), color: '#c9c2b2', align: 'center' }]) }), crt, 0, .0835, .1826);
  GLOWS.push({ p: new THREE.Vector3(0, D + .275, .02), s: [.34, .27], c: [.045, .075, .17], k: 2, z: .02 }); // the light it throws into the air in front of it
  pickable('crt', 'home'); pickable('power', () => tvPower());
});
part(() => { // tapes (experience): LTO-style data cartridges, chapter 1 at the bottom
  const tg = group('tapes'); tg.position.set(.37, D, -.2); tg.rotation.y = -.12; seed = 1461395534;
  const cols = ['#2a8fa8', '#c9962a', '#2f8752', '#b8402f']; // newest on top: cyan, yellow, green, red, as numbered on the TV
  JOBS.forEach((j, i) => {
    const t = group('tape' + i, tg); t.position.set(R(-.006, .006), .013 + (3 - i) * .0262, R(-.006, .006)); t.rotation.y = R(-.06, .06);
    add(RB(.125, .025, .12, .003), stdM(cols[i], .5), t); add(BX(.119, .0012, .006, .1), stdM(INK, .6), t, 0, -.0118, .0585);
    const lab = labelTex(1024, 200, '#f1ead9', [{ t: (j.org === 'NTIS' ? 'NTIS' : 'FUTURES') + ' · ' + ['LEAD', 'SENIOR', 'SWE', 'INTERN'][i], y: 66, font: HJ(112, 700), color: '#16120e' }, { t: `PART ${chapterOf(i) + 1} · ` + j.when.replace(' – ', '–'), y: 152, font: HJ(76, 500), color: '#4a4038' }]);
    add(PL(.112, .021), stdM('#fff', .7, 0, { map: lab }), t, 0, 0, .0605); pickable('tape' + i, 'job-' + i); t.userData.home = { p: t.position.clone(), q: t.quaternion.clone() };
  });
});
const TAPE = { cur: -1 }, ANIMS = [], _s3 = new THREE.Vector3();
function poseOf(o) { o.updateWorldMatrix(true, false); const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, _s3); return { p, q }; }
function slotPose(dz) { const lb = OBJ.linuxbox; lb.updateWorldMatrix(true, false); return { p: lb.localToWorld(new THREE.Vector3(-.15, .029, dz)), q: lb.getWorldQuaternion(new THREE.Quaternion()) }; }
function runAnim(obj, keys, delay = 0, done) { for (let k = ANIMS.length - 1; k >= 0; k--) if (ANIMS[k].obj === obj) ANIMS.splice(k, 1); ANIMS.push({ obj, keys, t: -delay, done }); }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
