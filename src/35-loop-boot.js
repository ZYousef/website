// src/35-loop-boot.js · The frame loop (camera, animations, how sharp to draw), and starting the room: built behind the still
// picture, shown once it can move, the live city last.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── size and sharpness ───────────────────────── */
function applyRes() { renderer.setDrawingBufferSize(SZ.w, SZ.h, dpr()); resU.value.set(renderer.domElement.width, renderer.domElement.height); }
function resize() {
  SZ.w = stage.clientWidth; SZ.h = stage.clientHeight; if (!SZ.w || !SZ.h) return; applyRes();
  camera.aspect = aspect(); camera.updateProjectionMatrix(); if (cssR) cssR.setSize(SZ.w, SZ.h);
  if (current) fitPeek(); const v = current ? focusView(ITEMS[current].obj) : homeView(); cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); cam.fov = v.fov; cam.t = 1;
  if (current && ITEMS[current].zoom) zoomStart(ITEMS[current].obj, v, ITEMS[current].zoom); // a new frame: start the zoom over from it
}
addEventListener('resize', resize);
// The picture is drawn at one of two sharpnesses. While things move (the camera, the pointer over the room) it's RES.dpr, whatever
// this device can move smoothly. Once they rest it goes to the screen's own pixels (READ), at fewer frames a second (restFps), so
// even a weak device shows a sharp picture; it only gives up pixels while it has to be quick.
function readCheck(now) {
  const want = resMode !== 'hd' && cam.t >= 1 && !downAt && !fingers.size && now - READ.move > 350 && (!!current && current !== 'window' || now - READ.ptr > 900 && now - bootAt > 4000);
  if (want !== READ.on) { READ.on = want; if (Math.abs(renderer.getPixelRatio() - dpr()) > .01) applyRes(); perf.ts = []; perf.cool = Math.max(perf.cool, .3); }
}
// What decides RES.dpr is how busy the graphics chip is, as that's what pixels cost: when it's behind (working most of the time, and
// frames still come late) it gets fewer, when it's done early it gets more, up to the screen's own. How often frames come says
// little by itself. A phone or a laptop that's saving its battery gets 30 a second however little there is to draw.
// A step up that turned out too much becomes the ceiling, so it settles instead of going up and down; where it settles is
// remembered for the next visit.
const perf = { ts: [], gs: [], cool: .5, lastUp: -99, ceil: NATIVE, cost: 0 }, [LATE, GOAL] = GPU.tier === 'low' ? [.036, .024] : [.019, .012]; // (seconds: frames further apart than this are late, and how long the chip should need for one; a weak chip may draw 30 a second)
const middle = a => a.sort((x, y) => x - y)[a.length >> 1];
function adaptRes(step, t) {
  perf.ts.push(step); perf.cool -= step; if (perf.ts.length < 16) return;
  const gap = middle(perf.ts), g = perf.gs.length > 2 ? Math.min(gap, middle(perf.gs)) : 0; perf.ts = []; if (!g) return; perf.gs = []; perf.cost = g; if (perf.cool > 0 || resMode === 'hd') return;
  const have = Math.min(gap, 1 / 30); let d = RES.dpr;
  if (gap > LATE && g > gap * .7 && d > MIN_DPR + .01) { if (t - perf.lastUp < 8) perf.ceil = Math.max(MIN_DPR, d * .92); d = Math.max(MIN_DPR, d * Math.max(.6, Math.sqrt(GOAL / g))); perf.cool = .4; }
  else if (g < have * .4 && d < perf.ceil - .02 && resMode === 'auto') { d = Math.min(perf.ceil, d * Math.min(1.35, Math.sqrt(have * .6 / g))); perf.lastUp = t; perf.cool = 1; }
  else return;
  RES.dpr = +d.toFixed(2); store('zya-dpr2', RES.dpr); applyRes();
}
// That time comes from the chip's own clock where the browser passes it on (TQ), else from a fence: a marker behind the drawing,
// looked at every few milliseconds until the chip has got there.
const gl2 = renderer.getContext(), TQ = gl2.getExtension('EXT_disjoint_timer_query_webgl2'); let tq = null, tqOn = false, watched = 0;
function timeGPU(end) {
  if (READ.on || resMode === 'hd') { if (end && tqOn) { gl2.endQuery(TQ.TIME_ELAPSED_EXT); tqOn = false; } return; }
  if (TQ) {
    if (end) { if (tqOn) { gl2.endQuery(TQ.TIME_ELAPSED_EXT); tqOn = false; } return; }
    if (tq) { if (!gl2.getQueryParameter(tq, gl2.QUERY_RESULT_AVAILABLE)) return; if (!gl2.getParameter(TQ.GPU_DISJOINT_EXT) && tq.d === RES.dpr) perf.gs.push(gl2.getQueryParameter(tq, gl2.QUERY_RESULT) / 1e9); gl2.deleteQuery(tq); tq = null; }
    tq = gl2.createQuery(); tq.d = RES.dpr; gl2.beginQuery(TQ.TIME_ELAPSED_EXT, tq); tqOn = true;
  } else if (end && !(++watched % 2)) {
    const s = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(), d = RES.dpr; gl2.flush(); let last = t0;
    setTimeout(function look() { const now = performance.now(), done = gl2.getSyncParameter(s, gl2.SYNC_STATUS) === gl2.SIGNALED; if (!done && now - t0 < 400) { last = now; return setTimeout(look, 1); } gl2.deleteSync(s); if (d === RES.dpr && (last > t0 || now - t0 < 6)) perf.gs.push((last + now) / 2000 - t0 / 1000); }, 1); // (between the last look that found it busy and this one; nothing learnt if the page itself was late to look)
  }
}
const restFps = () => { const k = (dpr() / RES.dpr) ** 2; return Math.min(30, Math.max(8, .5 / Math.max(.004, (perf.cost || .012) * k))); }; // at rest: at most half of what the device could do

/* ───────────────────────── the frame loop ───────────────────────── */
smooth.target = [0, 0];
const CITYFX = []; // the city's own moving parts (cars, sea, fountain, billboard…), once it's there: (t, dt, raw) => …
let lastAt = 0, elapsed = 0, lastScreen = 0, bootAt = 1e9, drawnAt = 0;
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _cf = new THREE.Vector3(), _cr = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  if (lofi || document.hidden || document.body.classList.contains('cvopen')) { lastAt = now; return; } // (nothing to draw behind the text version or the résumé viewer)
  readCheck(now); const busy = cam.t < 1 || downAt || now - READ.ptr < 900 || DAY.v !== DAY.t || ANIMS.length || now - bootAt < 4000 || brew.on;
  const gap = now - lastAt; if (gap < (busy ? 12 : 1000 / restFps() - 4)) return; lastAt = now; // (12 ms: fast displays get every second frame)
  draw(Math.min(gap / 1000, 1), busy);
}
function draw(raw, busy) {
  const now = performance.now(), dt = Math.min(raw, .05); elapsed += Math.min(raw, .1); const t = elapsed; timeU.value = t;
  if (busy && !READ.on) adaptRes(raw, t); else perf.ts = [];
  if (cam.t < 1) { cam.t = Math.min(1, cam.t + Math.min(raw, .2) / cam.dur); const k = ease(cam.t); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, k); cam.tgt.lerpVectors(cam.from.tgt, cam.to.tgt, k); cam.fov = THREE.MathUtils.lerp(cam.from.fov, cam.to.fov, k); }
  const fovNow = cam.fov * cam.zoom; if (Math.abs(camera.fov - fovNow) > .001) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
  const out = current === 'window';
  OBJ.fogU.value += ((out ? .25 : 1) - OBJ.fogU.value) * Math.min(1, raw * 4); // the condensation on the glass clears as you lean towards it
  const sk = 1 - Math.pow(.96, raw * 60); smooth.x += (smooth.target[0] - smooth.x) * sk; smooth.y += (smooth.target[1] - smooth.y) * sk;
  const walk = !current && !reduced ? cam.t : 0, par = reduced || out || ZM.on ? 0 : (current ? .012 : .05); // (no sway while reading a diploma)
  camera.position.copy(cam.pos).add(_cp.set(smooth.x * par + smooth.x * .62 * walk, -smooth.y * par * .6 - smooth.y * .05 * walk, 0));
  if (out) { const dist = cam.tgt.distanceTo(cam.pos); _cf.copy(cam.tgt).sub(cam.pos).normalize(); _cr.crossVectors(_cf, UP).normalize(); camera.lookAt(_ct.copy(cam.tgt).addScaledVector(_cr, smooth.x * dist * .025).addScaledVector(UP, -smooth.y * dist * .012)); }
  else camera.lookAt(_ct.copy(cam.tgt).add(_cp.set(smooth.x * .2 * walk, 0, 0)));
  const eye = EYE.t[0] + (EYE.t[1] - EYE.t[0]) * dayU.value; eyeU.value += (eye - eyeU.value) * Math.min(1, raw * 2.4);
  noiseU.value = Math.max(0, (noiseUntil - now) / 380) * .5;
  if (t - lastScreen > 1 && (screenState.mode === 'play' || screenState.mode === 'menu')) { lastScreen = t; drawScreen(); }
  if (screenState.mode === 'tape' && TV.on) { const el = (now - screenState.t0) / 1000; if (el > -1 && el < 0) noiseU.value = Math.max(noiseU.value, .32); if (t - lastScreen > (el < 34 || NARR.on ? .07 : .5)) { lastScreen = t; drawScreen(); } }
  if (DAY.v !== DAY.t) { DAY.v = DAY.t > DAY.v ? Math.min(DAY.t, DAY.v + raw / 1.8) : Math.max(DAY.t, DAY.v - raw / 1.8); applyDay(DAY.v * DAY.v * (3 - 2 * DAY.v)); }
  if (LAMP.on.value !== LAMPF.t) { const d = LAMPF.t - LAMP.on.value; LAMP.on.value = Math.abs(d) < .01 ? LAMPF.t : LAMP.on.value + d * Math.min(1, raw * 14); OBJ.bulb.material.color.setRGB(...[3.2, 2.3, 1.5].map((v, i) => [.55, .5, .45][i] + (v - [.55, .5, .45][i]) * LAMP.on.value)); }
  TV.shut = TV.on ? Math.max(0, TV.shut - raw / .3) : Math.min(1, TV.shut + raw / .55); shutU.value = TV.shut; crtOn.value = (1 - TV.shut) * (1 + noiseU.value * .25 * Math.sin(t * 60));
  powU.value = !TV.on ? .25 : TAPE.cur >= 0 ? (NARR.on ? 1 + .9 * (.5 + .5 * Math.sin(t * 3.4)) : 1.3) : .7; OBJ.powerM.color.setRGB(1.3 * powU.value, .16 * powU.value, .10 * powU.value); // pulses while a tape plays
  if (rims.length) { rimT += raw; RIM.uniforms.k.value = Math.min(1, rimT * 6) * (.85 + .15 * Math.cos(rimT * 3)); }
  if (NARR.on) hearFrom();
  const st = Math.min(raw, .5); stepAnims(st); OBJ.stepDipGlass?.(st); OBJ.resume?.step(st);
  ptScaleU.value = renderer.domElement.height / (2 * Math.tan(rad(camera.fov / 2)));
  updateBrew(st, t);
  if (current === 'sulala' && cam.t >= 1 && PH.page === 'home' && PH.auto >= 0 && PH.auto < 1) { PH.auto = Math.min(1, PH.auto + raw / 6); PH.scroll = (1 - Math.cos(PH.auto * Math.PI)) / 2 * 900; PH.dirty = true; }
  if (PH.dirty) drawPhone();
  if (current === 'sulala' && cam.t >= 1) ensureWeb();
  if (webObj) { webObj.element.classList.toggle('on', current === 'sulala' && cam.t >= 1); cssR.render(scene, camera); }
  for (const f of CITYFX) f(t, dt, st);
  doHover(); timeGPU(); renderer.render(scene, camera); timeGPU(true);
}

/* ───────────────────────── boot ───────────────────────── */
// The opening view is all Handjet. The letters for the panels, the Arabic ones and what the phone and the tapes write with come after it.
const heading = c => ['500 40px Handjet', '700 40px Handjet'].map(f => document.fonts.load(f, c));
const readingFonts = () => Promise.all([...heading('ي'), ...['A', 'ي'].flatMap(c => [400, 600].map(w => document.fonts.load(w + ' 16px "IBM Plex Sans"', c)))]).then(() => { PH.dirty = true; drawScreen(); }, () => { });
const gpuDone = () => new Promise(r => { const s = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl2.flush(); (function poll() { const k = gl2.clientWaitSync(s, 0, 0); if (k === gl2.ALREADY_SIGNALED || k === gl2.CONDITION_SATISFIED || performance.now() - t0 > 4000) { gl2.deleteSync(s); r(); } else setTimeout(poll, 8); })(); });
async function readBake() { // the light worked out beforehand (tools/bake.py): a line of JSON, then the numbers, gzipped
  try {
    const r = await roomFile('light.bin'); if (!r.ok) throw new Error(r.status); let b = await r.arrayBuffer();
    if (new Uint8Array(b, 0, 2).join() === '31,139') b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const u = new Uint8Array(b), nl = u.indexOf(10), h = JSON.parse(new TextDecoder().decode(u.subarray(0, nl))), n = h.n, src = u.subarray(nl + 1), d = new Uint8Array(n * 4);
    for (let c = 0; c < 4; c++) { let v = 0; const k = 255 / h.s[c]; for (let i = 0, o = c * n; i < n; i++) { v = v + src[o + i] & 255; d[i * 4 + c] = v * k + .5; } } // (each light by itself, as steps from the point before: it packs smaller)
    return { ...h, d };
  } catch (e) { console.warn('zya.sa: no light.bin (' + e.message + '), the light is a guess'); return null; }
}
async function buildRoom() {
  await WALLS; await runParts(); roomAt(.72);
  let t = performance.now(); for (const n of [...GROUPS]) { settle(n); specks(); if (performance.now() - t > 7) { await breathe(); t = performance.now(); } }
  glowMesh(); pickables(); roomAt(.82);
}
(async () => {
  if (!GPU.gl) return;
  const light = readBake(), font = Promise.all(heading(inAr() ? 'Aي' : 'A')); // (what the TV writes with)
  await buildRoom(); applyDay(DAY.v); if (DAY.t) { toggleLamp(true); LAMP.on.value = 0; OBJ.bulb.material.color.setRGB(.55, .5, .45); }
  await within(font, 6000); for (const f of [drawScreen, drawPhone, () => drawLed('93°')]) { f(); await breathe(); }
  lightUp(await light); const fed = within(allFed(), 5000); await within(Promise.all(LOADS), 15000); resize(); roomAt(.92);
  await renderer.compileAsync(scene, camera).catch(() => { }); await fed;
  if (current && ITEMS[current]) { const id = current; screenState = { mode: 'play', id: id.startsWith('job-') ? 'work' : id }; } // (a link to one thing: straight to it)
  draw(.001, false); await gpuDone(); bootAt = performance.now(); lastAt = bootAt; requestAnimationFrame(frame); roomUp();
  soundUI(); resUI(); if (current) { goTo(current); cam.t = 1; cam.pos.copy(cam.to.pos); cam.tgt.copy(cam.to.tgt); cam.fov = cam.to.fov; } else channel('home');
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200);
  setTimeout(() => idle(() => { scene.add(BT.pts); OBJ.xbloom.add(steam); for (const m of [BT.pts.material, RIM]) early(m); EARLY.length = 0; calm(); loadPhone(); readingFonts(); arProbe(); if (GPU.tier !== 'low' && resMode !== 'light') cityNow(); }), 700); // then what isn't needed for the first look: the phone's app, and the live city
  setTimeout(() => idle(() => OBJ.resume?.load()), 5000); // the real résumé pages
})().catch(e => roomFailed(e.stack || e.message));
// The city outside is the last thing to arrive. Until it's built, a picture of it stands behind the window (OBJ.pano, 12).
let cityP = null;
function cityNow() {
  return cityP ??= loadJS('city.js').then(async () => {
    await runParts(5); await renderer.compileAsync(outside, camera, scene).catch(() => { }); outside.visible = true;
    if (OBJ.pano) CITYFX.push((t, dt, raw) => { const a = OBJ.pano.material.uniforms.a; if (a.value > 0) { a.value = Math.max(0, a.value - raw / .8); if (!a.value) OBJ.pano.visible = false; } });
  }).catch(e => { console.warn('zya.sa: no live city (' + e.message + ')'); cityP = null; });
}
