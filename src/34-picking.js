// src/34-picking.js · Mouse and touch: hover labels, clicks on objects, scrolling the phone, the live sulala.app frame on zya.sa.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── picking ───────────────────────── */
const ray = new THREE.Raycaster(); let hover = null, downAt = null;
function aimAt(x, y) { mouse.set(x / SZ.w * 2 - 1, -(y / SZ.h) * 2 + 1); ray.setFromCamera(mouse, camera); } // a point on the page, as a ray into the room
function pickAt(x, y) { aimAt(x, y); const h = ray.intersectObjects(PICK, false)[0]; return h ? h.object.userData.pick : null; }
// up close to the résumé on the desk, its page number (bottom right, "1/2") turns the page; a click anywhere else zooms as usual
function resumeCorner(x, y) {
  if (current !== 'resume' || !OBJ.resumePage) return false; aimAt(x, y);
  const h = ray.intersectObject(OBJ.resumePage, false)[0]; return !!h && h.uv.x > .84 && h.uv.y < .11; // (the number itself: u .92 to .94, v .05)
}
const pickOut = (x, y) => window.pickBillboard?.(x, y) ?? null; // looking out, only the billboard answers (45, once the city is there)
function phoneUV(x, y) { aimAt(x, y); const h = ray.intersectObject(OBJ.phoneScreen, false)[0]; return h ? h.uv : null; }
renderer.domElement.addEventListener('wheel', e => { if (current !== 'sulala' || !phoneUV(e.clientX, e.clientY)) return; e.preventDefault(); phoneScroll(e.deltaY * 1.2); }, { passive: false });
let phoneDrag = null;
renderer.domElement.addEventListener('pointerdown', e => { if (current === 'sulala' && phoneUV(e.clientX, e.clientY)) phoneDrag = { y: e.clientY, moved: 0 }; });
addEventListener('pointerup', () => { setTimeout(() => phoneDrag = null, 0); });
renderer.domElement.addEventListener('pointermove', e => { if (!phoneDrag || !(e.buttons & 1) || fingers.size > 1) return; const dy = phoneDrag.y - e.clientY; phoneDrag.y = e.clientY; phoneDrag.moved += Math.abs(dy); phoneScroll(dy * 4); if (downAt && phoneDrag.moved > 8) downAt.moved = true; });
// zoomable close-ups (the diplomas, the résumé; ZM in 30-camera.js): one finger or the mouse drags across, two fingers pinch,
// the wheel (or a trackpad pinch) zooms about the pointer. Taps are handled in pointerup below.
// Pinching out of a close-up (fingers together, as if shrinking it) steps back, like Esc: from any object to the room, from one
// diploma to both. A zoomable close-up zooms out first; once it's all the way out, pinching on steps back. PINCH_OUT is how
// close the fingers have to come (a share of their spread when the pinch began, or when the zoom reached the framed view).
const fingers = new Map(); let pinch = null, multi = false; const PINCH_OUT = .62; // multi: two fingers were down (no tap when they lift)
renderer.domElement.addEventListener('pointerdown', e => {
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size >= 2) multi = true;
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: ZM.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], out: 0, done: false }; }
});
const lift = e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; if (!fingers.size) multi = false; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
renderer.domElement.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
  if (pinch && fingers.size >= 2) {
    const [a, b] = [...fingers.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    if (downAt) downAt.moved = true; // (two fingers are never a tap)
    if (pinch.done || !current) return;
    if (ZM.on) {
      if (cam.t < 1) return;
      const z = pinch.z * pinch.d / dist; panBy(m[0] - pinch.m[0], m[1] - pinch.m[1]); pinch.m = m; zoomTo(z, m[0], m[1]);
      if (z < 1) pinch.out = 0; else if (!pinch.out) pinch.out = dist; else if (dist < pinch.out * PINCH_OUT) { pinch.done = true; back(); } // all the way out, and on: step back
      return;
    }
    if (dist < pinch.d * PINCH_OUT) { pinch.done = true; back(); } // any other close-up
    return;
  }
  if (!ZM.on || cam.t < 1) return;
  if (fingers.size === 1 && (e.buttons & 1) && ZM.z < .999) { panBy(dx, dy); if (downAt && Math.hypot(e.clientX - downAt.x0, e.clientY - downAt.y0) > 8) downAt.moved = true; }
});
renderer.domElement.addEventListener('wheel', e => { if (!ZM.on) return; e.preventDefault(); zoomTo(ZM.z * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY); }, { passive: false });
// The highlight: whatever the pointer is over is drawn once more on top of itself, with only its edges lit (they catch a warm light).
const RIM = new THREE.ShaderMaterial({ uniforms: { uDay: dayU, k: { value: 0 } }, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  vertexShader: 'varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform float k,uDay; varying vec3 vP,vN; void main(){ float e=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))); gl_FragColor=vec4(mix(vec3(1.,.72,.36),vec3(1.,.93,.80),uDay)*(.10+.75*e*e*e)*k,1.); }' });
const rims = []; let rimT = 0;
function rimOn(name) {
  rims.forEach(m => m.removeFromParent()); rims.length = 0; rimT = 0; if (!name || name === 'window' || name === 'crt' && current) return;
  OBJ[name].traverse(o => { if (o.isMesh && o.visible && !o.userData.rim && o.geometry.attributes.normal && o !== OBJ.crtScreen) rims.push(o); });
  for (let i = 0; i < rims.length; i++) { const r = new THREE.Mesh(rims[i].geometry, RIM); r.userData.rim = r.userData.nopick = true; r.renderOrder = 55; rims[i].add(r); rims[i] = r; }
}
const FN_TAG = { // name and hint for objects whose click is an action rather than a page (words in 01b-interface.js)
  lamp: () => [tr('tag.lamp'), tr(lampOn ? 'lamp.off' : 'lamp.on')],
  power: () => [tr('tag.power'), tr(!TV.on ? 'tv.on' : TAPE.cur >= 0 ? 'tv.stop' : 'tv.off')],
  slot: () => [tr('tag.deck'), tr(TAPE.cur >= 0 ? 'deck.eject' : 'deck.play')],
  billboard: () => [tr('tag.ad'), BILLBOARD.email],
  crt: () => !TV.on ? [tr('tag.tv'), tr('tv.on')] : screenState.mode === 'menu' ? [tr('tag.tv'), screenState.hover >= 0 ? tr('tv.chapter', screenState.hover + 1) : screenState.hover === -2 ? tr(LANG === 'ar' ? 'tapes.en' : 'tapes.ar') : tr('tv.pick')] : TAPE.cur >= 0 ? [tr('tag.tv'), tr('tv.tape', chapterOf(TAPE.cur) + 1)] : null,
  folder: () => current === 'resume' ? [tr('tag.resume'), tr(ZM.z > .9 ? 'zoom.in' : 'zoom.out')] : null,
  dipMS: () => current === 'degree-ms' ? [tr('tag.ms'), tr(ZM.z > .9 ? 'zoom.in' : 'zoom.out')] : null,
  dipBS: () => current === 'degree-bs' ? [tr('tag.bs'), tr(ZM.z > .9 ? 'zoom.in' : 'zoom.out')] : null,
};
const nameOf = p => FN_TAG[p]?.()?.[0] ?? itemL(ACTION[p]).tag;
const tagOf = p => `${esc(nameOf(p))}<small>${esc(hintOf(p))}</small>`;
const hintOf = p => p === 'phone' && current === 'sulala' ? tr('phone.app') : FN_TAG[p]?.()?.[1] ?? itemL(ACTION[p]).hint;
const opened = p => ACTION[p] === current && !FN_TAG[p] && !ZM.on && p !== 'phone' && !p.startsWith('tape'); // open already, and a click on it would do nothing more: no label, no highlight
renderer.domElement.addEventListener('pointermove', e => {
  READ.ptr = performance.now(); // (a pointer moving over the room: full frame rate again, for hover and sway)
  if (e.pointerType === 'mouse') { smooth.target = [(e.clientX / SZ.w - .5), (e.clientY / SZ.h - .5)]; }
  if (downAt && e.pointerType !== 'mouse' && !portrait() && !current && (e.buttons & 1 || e.pointerType === 'touch')) { const dx = e.clientX - downAt.x; downAt.x = e.clientX; if (Math.abs(dx) > 0) downAt.moved = downAt.moved || Math.abs(e.clientX - (downAt.x0 ?? e.clientX)) > 8; smooth.target = [THREE.MathUtils.clamp(smooth.target[0] - dx / SZ.w * 1.3, -.5, .5), 0]; return; }
  if (downAt && e.pointerType !== 'mouse' && portrait() && !current) { pan = THREE.MathUtils.clamp(pan - (e.clientX - downAt.x) * .002, -.75, .75); downAt.x = e.clientX; downAt.moved = true; const v = homeView(); cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); return; }
  hoverAt = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; // picked once per frame, not per event (fast mice fire hundreds a second)
});
let hoverAt = null;
function doHover() {
  if (!hoverAt) return; if (cam.t < 1) { tagAt(0, 0, null); return; } const e = hoverAt; hoverAt = null;
  let p = current === 'window' ? pickOut(e.x, e.y) : pickAt(e.x, e.y); if (p && opened(p)) p = null;
  const reading = ZM.on && !!p && (p === ZM.obj || ACTION[p] === current); // over what's being read: a zoom cursor, no label in the way
  const corner = reading && p === 'folder' && resumeCorner(e.x, e.y); // (except the résumé's page number: it says it turns the page)
  if (screenState.mode === 'menu') { const c = p === 'crt' ? crtPx(e.x, e.y) : null, r = !c ? -1 : langOn() && inBox(c, LANG_AT) ? -2 : menuHit(c[1]); if (r !== screenState.hover) { screenState.hover = r; drawScreen(); } } // light up the row under the pointer
  if (p !== hover) { hover = p; rimOn(p && !reading ? p : null); }
  renderer.domElement.style.cursor = corner ? 'pointer' : reading ? (ZM.z > .9 ? 'zoom-in' : 'zoom-out') : p ? 'pointer' : 'default';
  tagAt(e.x, e.y, p && e.mouse && (!reading || corner) ? corner ? tr('page.turn', 3 - OBJ.resume.top) : tagOf(p) : null);
}
renderer.domElement.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (multi) { downAt = null; return; } // the end of a pinch, not a tap (the window's lift() clears it once every finger is up)
  const moved = downAt && (downAt.moved || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8); downAt = null; if (moved) return;
  if (isPhone() && current && current !== 'window' && !peeking()) { sheetPeek(true); return; } // phones: a tap on the room first tucks the open sheet away
  const p = current === 'window' ? pickOut(e.clientX, e.clientY) : pickAt(e.clientX, e.clientY);
  if (!p) { if (current) back(); return; }
  if (p === 'folder' && resumeCorner(e.clientX, e.clientY)) { OBJ.resume.show(3 - OBJ.resume.top); sfx('page'); hoverAt = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; return; } // the page number turns the page
  if (ZM.on && (p === ZM.obj || ACTION[p] === current)) { zoomTo(ZM.z > .9 ? ZM.tap : 1, e.clientX, e.clientY, .55); return; } // what you're reading: zoom in about the tap, or back out
  if (p === 'phone' && current === 'sulala' && !(webObj && CAN_FRAME)) { const uv = phoneUV(e.clientX, e.clientY); if (uv) phoneTap(uv.x * 600, (1 - uv.y) * 1300); return; }
  if (p === 'crt' && crtClick(e.clientX, e.clientY)) { tag.innerHTML = tagOf(p); return; }
  if (opened(p)) return;
  const a = ACTION[p]; if (typeof a === 'function') { a(); tag.innerHTML = tagOf(p); return; }
  tagAt(0, 0, null); rimOn(hover = null); select(a); // (the label and the highlight go at once, also when the pointer stays where it is)
});
renderer.domElement.addEventListener('pointerleave', () => { hoverAt = null; hover = null; rimOn(null); tagAt(0, 0, null); });

/* ───────────────────────── live sulala.app on the phone (only where sulala.app allows framing: zya.sa) ───────────────────────── */
const CAN_FRAME = SITE.liveSulala && (/(^|\.)zya\.sa$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); // off until sulala.app allows it
let cssR = null, webObj = null;
if (CAN_FRAME) loadJS('vendor/three-css3d.min.js').then(() => { cssR = new THREE_CSS3D.CSS3DRenderer(); cssR.setSize(SZ.w, SZ.h); Object.assign(cssR.domElement.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '1' }); stage.append(cssR.domElement); });
function ensureWeb() {
  if (webObj || !cssR) return;
  const el = document.createElement('div'); el.className = 'phoneweb';
  el.innerHTML = '<iframe src="https://sulala.app/" title="Sulala, live" allow="clipboard-write; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  webObj = new THREE_CSS3D.CSS3DObject(el); const k = .066 / 390; webObj.scale.set(k, k, k); webObj.position.set(0, .0089, 0); webObj.rotation.x = -Math.PI / 2; OBJ.phone.add(webObj);
}

