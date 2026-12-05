// src/30-post-camera.js · Post-processing (bloom, outline, grain, FXAA) and the camera: home view, window view, and the fitted close-ups (VIEWS, fitView).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── post-processing ───────────────────────── */
const rt = new THREE.WebGLRenderTarget(innerWidth * dpr(), innerHeight * dpr(), { type: THREE.HalfFloatType, samples: LITE ? 0 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(dpr());
composer.addPass(new RenderPass(scene, camera));
// guard: clamp over-bright or invalid pixels before glow/outline so a hot specular can never bloom into a black block
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); if(any(isnan(c))||any(isinf(c))) c=vec4(0.,0.,0.,1.); gl_FragColor=vec4(clamp(c.rgb,0.,24.),c.a); }` }));
const outline = new OutlinePass(new THREE.Vector2(innerWidth, innerHeight), scene, camera);
Object.assign(outline, { edgeStrength: 2.4, edgeGlow: .4, edgeThickness: 1.2, pulsePeriod: 0 });
outline.visibleEdgeColor.set('#ffcf8a'); outline.hiddenEdgeColor.set('#3a2a18');
outline.enabled = !LITE; composer.addPass(outline);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .5, 1.0);
dayNum(bloom, 'strength', .24); dayNum(bloom, 'threshold', 1.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grain = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: timeU },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; c.rgb*=1.-dot(d,d)*.75; c.rgb+=(h(vUv*1000.+fract(time))-.5)*.028; gl_FragColor=c; }`,
});
grain.enabled = !LITE; composer.addPass(grain);
const fxaa = new ShaderPass(FXAAShader); fxaa.enabled = LITE; composer.addPass(fxaa); // lite mode has no MSAA: smooth edges in one cheap pass

/* ───────────────────────── camera rig ───────────────────────── */
const HOME = { pos: new THREE.Vector3(0, 1.22, 1.33), tgt: new THREE.Vector3(0, 1.1, -.4) };
const cam = { pos: HOME.pos.clone(), tgt: HOME.tgt.clone(), fov: 44, zoom: 1, from: null, to: null, t: 1, dur: 1.1 };
const baseFov = () => { const a = innerWidth / innerHeight; return a < .9 ? 60 : a < 1.3 ? 50 : 44; };
let pan = 0, mouse = new THREE.Vector2(), smooth = new THREE.Vector2();
const portrait = () => innerWidth / innerHeight < .9;
function homeView() {
  const a = innerWidth / innerHeight; const pos = HOME.pos.clone(), tgt = HOME.tgt.clone();
  const fov = baseFov();
  const need = a < .9 ? .46 : 1.25; const vf = THREE.MathUtils.degToRad(fov / 2); const dist = need / (Math.tan(vf) * a);
  const dir = pos.clone().sub(tgt).normalize(); const d0 = pos.distanceTo(tgt);
  const d = THREE.MathUtils.clamp(dist + .05, d0, a < .9 ? 2.4 : 2.6);
  pos.copy(tgt).add(dir.multiplyScalar(d));
  if (a < .9) { pos.x += pan; tgt.x += pan; tgt.y -= .1; pos.y -= .02; }
  return { pos, tgt, fov };
}
function windowView() {
  const a = innerWidth / innerHeight;
  return { pos: new THREE.Vector3(.42, 1.52, -1.3), tgt: new THREE.Vector3(70, GY + 105, -1500), fov: a < .9 ? 64 : a < 1.3 ? 52 : 44 };
}
// Each object's close-up: dir = where the camera sits relative to the object (turned with the object when local, so it faces
// you square-on), fill = how much of the free area the object takes. The free area is the part of the screen not covered by the
// header and the detail panel (beside it on wide screens, above the sheet's peek on phones), so every object lands centred and whole.
const VIEWS = {
  crt: { dir: [0, .14, 1], fill: .84 },
  'crt+linuxbox': { dir: [0, .22, 1], fill: .84 },
  tapes: { dir: [-.1, .5, 1], local: true, fill: .46 },
  phone: { dir: [0, 1.8, .4], local: true, fill: .9 },
  'phone+xbloom': { dir: [.45, .5, 1], fill: .92 },
  sardi: { dir: [0, 1.25, .8], local: true, fill: .7 },
  realestate: { dir: [0, .8, 1], local: true, fill: .62 },
  weather: { dir: [0, .22, 1], local: true, fill: .55 },
  trainer: { dir: [-.3, .75, 1], fill: .62 },
  satellite: { dir: [0, 1.5, .55], local: true, fill: .84 },
  iot: { dir: [0, 1, .85], local: true, fill: .62 },
  trophies: { dir: [0, .35, 1], fill: .6 },
  medal: { dir: [-.55, .05, 1], fill: .5 },
  degrees: { dir: [.15, .02, 1], fill: .9 },
  cards: { dir: [0, .3, 1], local: true, fill: .5 },
  folder: { dir: [0, 1.5, .5], local: true, fill: .76 },
  dipMS: { dir: [0, 0, 1], fill: .97 }, // one diploma, square on (then zoomable, see ZM)
  dipBS: { dir: [0, 0, 1], fill: .97 },
  resumePage: { dir: [0, 1, .1], yaw: -.09, fill: .96 }, // from above, turned with the page (folder -0.14, page +0.05) so it stands upright
};
const UP = new THREE.Vector3(0, 1, 0), _fc = new THREE.PerspectiveCamera(), _pq = new THREE.Vector3(), _rx = new THREE.Vector3(), _uy = new THREE.Vector3();
function cornersOf(names) { // the 8 corners of each object's own (rotated) bounding box, in world space
  const pts = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), box = new THREE.Box3(), b = new THREE.Box3();
  names.forEach(n => {
    const o = OBJ[n]; o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); box.makeEmpty();
    o.traverse(ch => { if (!ch.isMesh || !ch.visible) return; const g = ch.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.union(b.copy(g.boundingBox).applyMatrix4(m.multiplyMatrices(inv, ch.matrixWorld))); });
    for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(o.matrixWorld));
  });
  return pts;
}
function freeArea() { // in normalised device coordinates
  const W = innerWidth, H = innerHeight, top = $('header').getBoundingClientRect().bottom + 6;
  let x0 = 16, x1 = W - 16, y1 = H - 16;
  if (W > 760) { const side = Math.max(W * .03, 16) + panel.offsetWidth + 28; if (inAr()) x0 = side; else x1 = W - side; y1 = H - 24; } // the panel's side (left in Arabic)
  else y1 = H - 8 - sheetPeekH() - 10; // phones: above the sheet's peek
  return { x0: x0 / W * 2 - 1, x1: x1 / W * 2 - 1, y0: 1 - y1 / H * 2, y1: 1 - top / H * 2 };
}
function fitView(pts, dir, fill, fov) {
  const a = innerWidth / innerHeight, F = freeArea(), t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  _fc.fov = fov; _fc.aspect = a; _fc.near = .01; _fc.far = 50; _fc.updateProjectionMatrix();
  const c = new THREE.Vector3(); pts.forEach(p => c.add(p)); c.divideScalar(pts.length);
  let r = 0; pts.forEach(p => r = Math.max(r, p.distanceTo(c)));
  const tx = (F.x0 + F.x1) / 2, ty = (F.y0 + F.y1) / 2, rw = F.x1 - F.x0, rh = F.y1 - F.y0;
  let d = Math.max(.15, r / t), ox = 0, oy = 0; const pos = new THREE.Vector3(), tgt = new THREE.Vector3();
  const place = () => {
    const hh = d * t, hw = hh * a;
    pos.copy(c).addScaledVector(dir, d); _fc.position.copy(pos); _fc.lookAt(c); _fc.updateMatrixWorld();
    _rx.setFromMatrixColumn(_fc.matrixWorld, 0); _uy.setFromMatrixColumn(_fc.matrixWorld, 1);
    tgt.copy(c).addScaledVector(_rx, ox * hw).addScaledVector(_uy, oy * hh); pos.addScaledVector(_rx, ox * hw).addScaledVector(_uy, oy * hh);
    _fc.position.copy(pos); _fc.lookAt(tgt); _fc.updateMatrixWorld();
  };
  for (let it = 0; it < 10; it++) {
    place();
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { _pq.copy(p).project(_fc); x0 = Math.min(x0, _pq.x); x1 = Math.max(x1, _pq.x); y0 = Math.min(y0, _pq.y); y1 = Math.max(y1, _pq.y); }
    ox += (x0 + x1) / 2 - tx; oy += (y0 + y1) / 2 - ty;
    d = THREE.MathUtils.clamp(d * Math.max((x1 - x0) / (rw * fill), (y1 - y0) / (rh * fill)), .12, 4);
  }
  place();
  return { pos: pos.clone(), tgt: tgt.clone(), fov };
}
function focusView(name) {
  if (name === 'window') return windowView();
  const names = [].concat(name);
  if (name === 'overview' || names.some(n => !OBJ[n])) return homeView();
  const V = VIEWS[names.join('+')] || { dir: [0, .5, 1], fill: .7 }, dir = new THREE.Vector3(...V.dir).normalize();
  if (V.local) dir.applyAxisAngle(UP, OBJ[names[0]].rotation.y); else if (V.yaw) dir.applyAxisAngle(UP, V.yaw);
  return fitView(cornersOf(names), dir, V.fill, baseFov());
}
function flyTo(v, dur = 1.1) { cam.from = { pos: cam.pos.clone(), tgt: cam.tgt.clone(), fov: cam.fov }; cam.to = { fov: baseFov(), ...v }; cam.t = 0; cam.dur = reduced ? .01 : dur; }

// Zooming into a close-up (the diplomas: items with zoom: true). The framed view is ZM.base; ZM.z shrinks the field of view
// (1 = framed, smaller = closer) and ZM.o slides camera and target together across the wall. Tap or click the diploma to
// zoom in about that point (to where its small print reads at ~19 px) and again to zoom out; drag to move; pinch or scroll to
// zoom. dipFit keeps it covering the free area once it is bigger than it, centred while it is smaller.
const ZM = { on: false, obj: null, base: null, o: new THREE.Vector3(), z: 1, tap: .4, min: .2, R: new THREE.Vector3(), U: new THREE.Vector3(), dist: 1 };
const _zc = new THREE.Vector3(), _zd = new THREE.Vector3();
function zoomStart(name, view, opts) { // opts (an item's zoom): paper = its share of the object's width, text = text size per paper width
  Object.assign(ZM, { on: true, obj: name, base: view, z: 1 }); ZM.o.set(0, 0, 0);
  _fc.fov = view.fov; _fc.aspect = innerWidth / innerHeight; _fc.updateProjectionMatrix(); _fc.position.copy(view.pos); _fc.lookAt(view.tgt); _fc.updateMatrixWorld();
  ZM.R.setFromMatrixColumn(_fc.matrixWorld, 0); ZM.U.setFromMatrixColumn(_fc.matrixWorld, 1); ZM.dist = view.pos.distanceTo(view.tgt);
  let x0 = 9, x1 = -9; for (const p of cornersOf([name])) { _pq.copy(p).project(_fc); x0 = Math.min(x0, _pq.x); x1 = Math.max(x1, _pq.x); }
  const o = typeof opts === 'object' ? opts : {}, paper = o.paper ?? .246 / .27, text = o.text ?? 25 / 1600; // (diplomas: paper 0.246 of the 0.27 m frame)
  const textPx = (x1 - x0) / 2 * innerWidth * paper * text; // the body text's size on screen, framed
  ZM.tap = THREE.MathUtils.clamp(textPx / 19, .12, .85); ZM.min = Math.max(.08, ZM.tap * .55);
}
function zoomEnd() { ZM.on = false; ZM.obj = null; ZM.z = 1; ZM.o.set(0, 0, 0); }
function zoomTo(z, px, py, dur = 0) { // zoom to z keeping the wall point under (px, py) in place; dur > 0 animates
  if (!ZM.on) return; const B = ZM.base, t0 = Math.tan(THREE.MathUtils.degToRad(B.fov / 2)), a = innerWidth / innerHeight;
  z = THREE.MathUtils.clamp(z, ZM.min, 1);
  const nx = px / innerWidth * 2 - 1, ny = 1 - py / innerHeight * 2, k = ZM.dist * ZM.z * t0 * (1 - z / ZM.z);
  const o = ZM.o.clone().addScaledVector(ZM.R, nx * k * a).addScaledVector(ZM.U, ny * k);
  dipFit(z, o, dur);
}
function panBy(dx, dy) { // drag by (dx, dy) screen pixels
  if (!ZM.on) return; const t = ZM.dist * ZM.z * Math.tan(THREE.MathUtils.degToRad(ZM.base.fov / 2)), w = 2 * t / innerHeight;
  dipFit(ZM.z, ZM.o.clone().addScaledVector(ZM.R, -dx * w).addScaledVector(ZM.U, dy * w), 0);
}
function dipFit(z, o, dur) {
  READ.move = performance.now(); // (zooming and panning are movement: the picture leaves reading sharpness until it settles)
  const B = ZM.base, a = innerWidth / innerHeight, t = z * Math.tan(THREE.MathUtils.degToRad(B.fov / 2)), fov = THREE.MathUtils.radToDeg(2 * Math.atan(t));
  if (z > .999) o.set(0, 0, 0); // all the way out: exactly the framed view
  else {
    const A = freeArea(), pts = cornersOf([ZM.obj]);
    const fit = (lo, hi, f0, f1) => hi - lo <= f1 - f0 ? (lo + hi - f0 - f1) / 2 : lo > f0 ? lo - f0 : hi < f1 ? hi - f1 : 0; // NDC shift that closes a gap
    _fc.fov = fov; _fc.aspect = a; _fc.updateProjectionMatrix();
    for (let i = 0; i < 5; i++) { // the frame has depth, so the NDC-to-metres step is close but not exact: settle in a few passes
      _fc.position.copy(B.pos).add(o); _fc.lookAt(_zc.copy(B.tgt).add(o)); _fc.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { _pq.copy(p).project(_fc); x0 = Math.min(x0, _pq.x); x1 = Math.max(x1, _pq.x); y0 = Math.min(y0, _pq.y); y1 = Math.max(y1, _pq.y); }
      const sx = fit(x0, x1, A.x0, A.x1), sy = fit(y0, y1, A.y0, A.y1); if (Math.abs(sx) + Math.abs(sy) < 1e-4) break;
      o.addScaledVector(ZM.R, sx * ZM.dist * t * a).addScaledVector(ZM.U, sy * ZM.dist * t);
    }
  }
  ZM.z = z; ZM.o.copy(o);
  const v = { pos: _zd.copy(B.pos).add(o).clone(), tgt: B.tgt.clone().add(o), fov };
  if (dur > 0) flyTo(v, dur); else { cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); cam.fov = fov; cam.t = 1; }
}

const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

