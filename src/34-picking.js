// src/34-picking.js · Mouse and touch: hover labels, clicks on objects, scrolling the phone, the live sulala.app frame on zya.sa.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── picking ───────────────────────── */
const ray = new THREE.Raycaster(); const tag = $('#tag'); let hover = null, downAt = null;
function pickAt(x, y) { mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(PICK, false)[0]; return h ? h.object.userData.pick : null; }
// up close to the résumé on the desk, its page number (bottom right, "1/2") turns the page; a click anywhere else zooms as usual
function resumeCorner(x, y) {
  if (current !== 'resume' || !OBJ.resumePage) return false; mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera);
  const h = ray.intersectObject(OBJ.resumePage, false)[0]; return !!h && h.uv.x > .84 && h.uv.y < .11; // (the number itself: u .92 to .94, v .05)
}
function phoneUV(x, y) { mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObject(OBJ.phoneScreen, false)[0]; return h ? h.uv : null; }
renderer.domElement.addEventListener('wheel', e => { if (current !== 'sulala' || !phoneUV(e.clientX, e.clientY)) return; e.preventDefault(); phoneScroll(e.deltaY * 1.2); }, { passive: false });
let phoneDrag = null;
renderer.domElement.addEventListener('pointerdown', e => { if (current === 'sulala' && phoneUV(e.clientX, e.clientY)) phoneDrag = { y: e.clientY, moved: 0 }; });
addEventListener('pointerup', () => { setTimeout(() => phoneDrag = null, 0); });
renderer.domElement.addEventListener('pointermove', e => { if (!phoneDrag || !(e.buttons & 1) || fingers.size > 1) return; const dy = phoneDrag.y - e.clientY; phoneDrag.y = e.clientY; phoneDrag.moved += Math.abs(dy); phoneScroll(dy * 4); if (downAt && phoneDrag.moved > 8) downAt.moved = true; });
// zoomable close-ups (the diplomas, the résumé; ZM in 30-post-camera.js): one finger or the mouse drags across, two fingers pinch,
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
const hintOf = p => p === 'phone' && current === 'sulala' ? tr('phone.app') : FN_TAG[p]?.()?.[1] ?? itemL(ACTION[p]).hint;
renderer.domElement.addEventListener('pointermove', e => {
  READ.ptr = performance.now(); // (a pointer moving over the room: full frame rate again, for hover and sway)
  if (e.pointerType === 'mouse') { smooth.target = [(e.clientX / innerWidth - .5), (e.clientY / innerHeight - .5)]; }
  if (downAt && e.pointerType !== 'mouse' && !portrait() && !current && (e.buttons & 1 || e.pointerType === 'touch')) { const dx = e.clientX - downAt.x; downAt.x = e.clientX; if (Math.abs(dx) > 0) downAt.moved = downAt.moved || Math.abs(e.clientX - (downAt.x0 ?? e.clientX)) > 8; smooth.target = [THREE.MathUtils.clamp(smooth.target[0] - dx / innerWidth * 1.3, -.5, .5), 0]; return; }
  if (downAt && e.pointerType !== 'mouse' && portrait() && !current) { pan = THREE.MathUtils.clamp(pan - (e.clientX - downAt.x) * .002, -.75, .75); downAt.x = e.clientX; downAt.moved = true; const v = homeView(); cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); return; }
  hoverAt = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; // picked once per frame, not per event (fast mice fire hundreds a second)
});
let hoverAt = null;
function doHover() {
  if (!hoverAt) return; if (cam.t < 1) { tag.style.opacity = 0; return; } const e = hoverAt; hoverAt = null;
  const p = current === 'window' ? pickBillboard(e.x, e.y) : pickAt(e.x, e.y); // looking out, only the billboard answers
  const reading = ZM.on && !!p && (p === ZM.obj || ACTION[p] === current); // over what's being read: a zoom cursor, no label in the way
  const corner = reading && p === 'folder' && resumeCorner(e.x, e.y); // (except the résumé's page number: it says it turns the page)
  if (screenState.mode === 'menu') { const c = p === 'crt' ? crtPx(e.x, e.y) : null, r = !c ? -1 : langOn() && inBox(c, LANG_AT) ? -2 : menuHit(c[1]); if (r !== screenState.hover) { screenState.hover = r; drawScreen(); } } // light up the row under the pointer
  if (p !== hover) { hover = p; outline.selectedObjects = p && !reading ? [OBJ[p]] : []; }
  renderer.domElement.style.cursor = corner ? 'pointer' : reading ? (ZM.z > .9 ? 'zoom-in' : 'zoom-out') : p ? 'pointer' : 'default';
  if (p && e.mouse && (!reading || corner)) {
    tag.innerHTML = corner ? tr('page.turn', 3 - OBJ.resume.top) : `${esc(nameOf(p))}<small>${esc(hintOf(p))}</small>`; tag.style.left = e.x + 'px'; tag.style.top = e.y + 'px';
    const left = inAr() ? e.x - 30 - tag.offsetWidth > 0 : e.x + 30 + tag.offsetWidth > innerWidth; // (in Arabic it sits left of the pointer, where there's room)
    tag.style.transform = left ? 'translate(calc(-100% - 14px),14px)' : 'translate(14px,14px)'; tag.style.opacity = 1;
  } else tag.style.opacity = 0;
}
renderer.domElement.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (multi) { downAt = null; return; } // the end of a pinch, not a tap (the window's lift() clears it once every finger is up)
  const moved = downAt && (downAt.moved || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8); downAt = null; if (moved) return;
  if (isPhone() && current && current !== 'window' && !peeking()) { sheetPeek(true); return; } // phones: a tap on the room first tucks the open sheet away
  const p = current === 'window' ? pickBillboard(e.clientX, e.clientY) : pickAt(e.clientX, e.clientY);
  if (!p) { if (current) back(); return; }
  if (p === 'folder' && resumeCorner(e.clientX, e.clientY)) { OBJ.resume.show(3 - OBJ.resume.top); sfx('page'); hoverAt = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; return; } // the page number turns the page
  if (ZM.on && (p === ZM.obj || ACTION[p] === current)) { zoomTo(ZM.z > .9 ? ZM.tap : 1, e.clientX, e.clientY, .55); return; } // what you're reading: zoom in about the tap, or back out
  if (p === 'phone' && current === 'sulala' && !(webObj && CAN_FRAME)) { const uv = phoneUV(e.clientX, e.clientY); if (uv) phoneTap(uv.x * 600, (1 - uv.y) * 1300); return; }
  if (p === 'crt' && crtClick(e.clientX, e.clientY)) { tag.innerHTML = `${esc(nameOf(p))}<small>${esc(hintOf(p))}</small>`; return; }
  const a = ACTION[p]; typeof a === 'function' ? a() : select(a);
  if (typeof a === 'function') tag.innerHTML = `${esc(nameOf(p))}<small>${esc(hintOf(p))}</small>`;
});
renderer.domElement.addEventListener('pointerleave', () => { hoverAt = null; tag.style.opacity = 0; });

/* ───────────────────────── live sulala.app on the phone (only where sulala.app allows framing: zya.sa) ───────────────────────── */
const CAN_FRAME = SITE.liveSulala && (/(^|\.)zya\.sa$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); // off until sulala.app allows it
let cssR = null, webObj = null;
if (CAN_FRAME) { cssR = new CSS3DRenderer(); cssR.setSize(innerWidth, innerHeight); Object.assign(cssR.domElement.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '1' }); stage.after(cssR.domElement); }
function ensureWeb() {
  if (webObj || !CAN_FRAME) return;
  const el = document.createElement('div'); el.className = 'phoneweb';
  el.innerHTML = '<iframe src="https://sulala.app/" title="Sulala, live" allow="clipboard-write; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  webObj = new CSS3DObject(el); const k = .066 / 390; webObj.scale.set(k, k, k); webObj.position.set(0, .0089, 0); webObj.rotation.x = -Math.PI / 2; OBJ.phone.add(webObj);
}

