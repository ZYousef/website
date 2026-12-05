// src/35-loop-boot.js · The frame loop (camera, animations, auto resolution, day/night fade) and boot.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── loop ───────────────────────── */
function resize() {
  const p = dpr(); renderer.setPixelRatio(p); renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(p); composer.setSize(innerWidth, innerHeight); fxaa.uniforms.resolution.value.set(1 / (innerWidth * p), 1 / (innerHeight * p));
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (cssR) cssR.setSize(innerWidth, innerHeight);
  if (current) fitPeek();
  const v = current ? focusView(ITEMS[current].obj) : homeView(); cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); cam.fov = v.fov; cam.t = 1;
  if (current && ITEMS[current].zoom) zoomStart(ITEMS[current].obj, v); // a new frame: start the zoom over from it
}
addEventListener('resize', resize);
smooth.target = [0, 0];
const clock = new THREE.Clock(); let lastScreen = 0;
const seaMat = outside.getObjectByName('sea').material;
const FRAME_MIN = LITE ? 1 / 31 : 0; let frameAcc = 0;
// Reading: when the camera has settled on a focused object (any item but the window) and nothing has moved for a moment, the
// picture switches to reading sharpness (READ_DPR, 03) and, while the pointer rests, draws at most READ_FPS frames a second:
// fewer frames instead of fewer pixels, so weak devices can afford it. Flying, zooming, panning or pinching go back to the
// adaptive resolution until things settle again, and the adaptive step ignores the reading frames.
const READ_FPS = LITE ? 12 : 24;
function readCheck() {
  const want = resMode !== 'max' && !!current && current !== 'window' && cam.t >= 1 && !downAt && !fingers.size && performance.now() - READ.move > 350;
  if (want !== READ.on) { READ.on = want; applyRes(); perf.ts = []; perf.cool = Math.max(perf.cool, 1); }
}
// auto resolution: the typical (median) frame time over 20 frames, so a one-off hitch doesn't count. Step the pixel ratio
// down when frames run slow (twice as far when very slow), up toward MAX_DPR when they hold the target rate (30 fps in lite
// mode, the display's rate otherwise). A step up followed by slowness sets a ceiling, so it settles instead of bouncing;
// where it settles is remembered for the next visit (RES, 03).
const perf = { ts: [], cool: 1.5, lastUp: -99, ceil: MAX_DPR };
function adaptRes(step, t) {
  if (READ.on) return; perf.ts.push(step); perf.cool -= step; if (perf.ts.length < 20) return;
  const mid = perf.ts.sort((a, b) => a - b)[10]; perf.ts = []; if (perf.cool > 0 || resMode === 'max' || cam.t < 1) return;
  const slow = LITE ? .045 : .026, fast = LITE ? .037 : .0185; let d = RES.dpr;
  if (mid > slow && d > MIN_DPR + .01) { if (t - perf.lastUp < 10) perf.ceil = Math.max(MIN_DPR, d - .1); d = Math.max(MIN_DPR, d - (mid > slow * 1.6 ? .5 : .25)); perf.cool = 2; }
  else if (mid < fast && d < perf.ceil - .01) { d = Math.min(perf.ceil, d + .25); perf.lastUp = t; perf.cool = 2.5; }
  else return;
  RES.dpr = +d.toFixed(2); store('zya-dpr', RES.dpr); applyRes();
}
function applyRes() { const p = dpr(); renderer.setPixelRatio(p); renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(p); composer.setSize(innerWidth, innerHeight); fxaa.uniforms.resolution.value.set(1 / (innerWidth * p), 1 / (innerHeight * p)); }
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _cf = new THREE.Vector3(), _cr = new THREE.Vector3(), _m4 = new THREE.Matrix4();
function frame() {
  requestAnimationFrame(frame);
  frameAcc += clock.getDelta();
  readCheck(); const lazy = READ.on && performance.now() - READ.ptr > 600; // (reading, pointer at rest: fewer frames)
  if (frameAcc < (lazy ? 1 / READ_FPS : FRAME_MIN) || lofi || CV.open || document.hidden) return; // (nothing to draw behind the text version or the résumé viewer)
  const raw = Math.min(frameAcc, 1), dt = Math.min(raw, .05); frameAcc = 0; const t = clock.elapsedTime; timeU.value = t;
  adaptRes(raw, t);
  if (cam.t < 1) { cam.t = Math.min(1, cam.t + Math.min(raw, .2) / cam.dur); const k = ease(cam.t); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, k); cam.tgt.lerpVectors(cam.from.tgt, cam.to.tgt, k); cam.fov = THREE.MathUtils.lerp(cam.from.fov, cam.to.fov, k); }
  const fovNow = cam.fov * cam.zoom; if (Math.abs(camera.fov - fovNow) > .001) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
  const outsideMode = current === 'window';
  OBJ.glassM.opacity += ((outsideMode ? .07 - .06 * dayU.value : .3 - .27 * dayU.value) - OBJ.glassM.opacity) * .06; // condensation: a film at night, nearly clear glass by day
  const sk = 1 - Math.pow(.96, raw * 60); smooth.x += (smooth.target[0] - smooth.x) * sk; smooth.y += (smooth.target[1] - smooth.y) * sk;
  const walk = !current && !reduced ? (cam.t >= 1 ? 1 : cam.t) : 0;
  const par = reduced || outsideMode || ZM.on ? 0 : (current ? .012 : .05); // (no sway while reading a diploma)
  camera.position.copy(cam.pos).add(_cp.set(smooth.x * par + smooth.x * .62 * walk, -smooth.y * par * .6 - smooth.y * .05 * walk, 0));
  if (outsideMode) { const dist = cam.tgt.distanceTo(cam.pos); _cf.copy(cam.tgt).sub(cam.pos).normalize(); _cr.crossVectors(_cf, UP).normalize(); camera.lookAt(_ct.copy(cam.tgt).addScaledVector(_cr, smooth.x * dist * .025).addScaledVector(UP, -smooth.y * dist * .012)); }
  else camera.lookAt(_ct.copy(cam.tgt).add(_cp.set(smooth.x * .2 * walk, 0, 0)));
  seaMat.uniforms.cam.value.copy(camera.position);
  crtU.noiseAmt.value = Math.max(0, (noiseUntil - performance.now()) / 380) * .5;
  if (t - lastScreen > 1 && (screenState.mode === 'play' || screenState.mode === 'menu')) { lastScreen = t; drawScreen(); }
  if (screenState.mode === 'tape' && TV.on) { const el = (performance.now() - screenState.t0) / 1000; if (el > -1 && el < 0) crtU.noiseAmt.value = Math.max(crtU.noiseAmt.value, .32); if (t - lastScreen > (el < 34 || NARR.on ? .07 : .5)) { lastScreen = t; drawScreen(); } }
  if (DAY.v !== DAY.t) { DAY.v = DAY.t > DAY.v ? Math.min(DAY.t, DAY.v + raw / 2.6) : Math.max(DAY.t, DAY.v - raw / 2.6); applyDay(DAY.v * DAY.v * (3 - 2 * DAY.v)); }
  TV.shut = TV.on ? Math.max(0, TV.shut - raw / .3) : Math.min(1, TV.shut + raw / .55); crtU.shut.value = TV.shut; crtLight.intensity = .22 * (1 - TV.shut);
  OBJ.powerM.emissiveIntensity = !TV.on ? .25 : TAPE.cur >= 0 ? (NARR.on ? 1.3 + 1.1 * (.5 + .5 * Math.sin(t * 3.4)) : 1.6) : .7; // pulses while a tape plays
  if (NARR.on) hearFrom();
  stepAnims(Math.min(raw, .5));
  stepBillboard(Math.min(raw, .5)); OBJ.stepDipGlass?.(Math.min(raw, .5)); OBJ.resume?.step(Math.min(raw, .5));
  if (shadowFrames > 0 || ANIMS.length) { renderer.shadowMap.needsUpdate = true; if (shadowFrames > 0) shadowFrames--; }
  ptScaleU.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  updateBrew(Math.min(raw, .5), t);
  if (current === 'sulala' && cam.t >= 1 && PH.page === 'home' && PH.auto >= 0 && PH.auto < 1) { PH.auto = Math.min(1, PH.auto + raw / 6); PH.scroll = (1 - Math.cos(PH.auto * Math.PI)) / 2 * 900; PH.dirty = true; }
  if (PH.dirty) drawPhone();
  if (current === 'sulala' && cam.t >= 1) ensureWeb();
  if (webObj) { webObj.element.classList.toggle('on', current === 'sulala' && cam.t >= 1); cssR.render(scene, camera); }
  OBJ.switchLeds.forEach((l, i) => l.material.color.setRGB(.3, (Math.sin(t * (9 + i * 4.3) + i * 2.1) > -.2) ? 3 : .35, .8));
  OBJ.leds.forEach((l, i) => { if (i !== 2) l.material.color.setRGB(.4, (Math.sin(t * (7 + i * 3) + i) > .3) ? 3 : .5, 1); });
  const { mesh, data } = OBJ.cars;
  const bodies = mesh.geometry.type === 'BoxGeometry';
  data.forEach((c, i) => {
    c.s = c.s + c.v * dt; if (c.s > .8) c.s = .04; if (c.s < .04) c.s = .8; const road = c.dir ? roadA : roadB, p = along(road, c.s);
    if (bodies) { const q = along(road, c.s + .001); _m4.makeRotationY(Math.atan2(q.x - p.x, q.z - p.z)); _m4.setPosition(p.x, GY + .9, p.z); } else _m4.makeTranslation(p.x, GY + 1.2, p.z);
    mesh.setMatrixAt(i, _m4);
  }); mesh.instanceMatrix.needsUpdate = true;
  doHover();
  composer.render();
}

/* ───────────────────────── boot ───────────────────────── */
(async () => {
  applyDay(DAY.v); if (DAY.t && lampOn) toggleLamp(true);
  screenState.pct = 1; drawScreen();
  resize(); try { await renderer.compileAsync(scene, camera); } catch (e) { renderer.compile(scene, camera); } frame();
  const start = location.hash.slice(1);
  setTimeout(() => roomReady(() => { if (ITEMS[start] && start !== 'home') select(start, false); else channel('home'); }), 300); // (02: now, or later after a slow start)
  setTimeout(() => OBJ.resume?.load(), 1200); // the real résumé pages, once the room is up
})();
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (!lofi && ITEMS[h] && h !== current) select(h, false); });
