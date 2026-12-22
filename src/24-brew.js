// src/24-brew.js · The Sulala → xBloom brew demo: recipe sent over Bluetooth, grind and pour (startBrew, PHASES).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── Sulala → xBloom: send a recipe, brew it ───────────────────────── */
const ledTiny = document.createElement('canvas'); ledTiny.width = 48; ledTiny.height = 14;
function drawLed(txt, col = '#ffad5c') {
  const t = ledTiny.getContext('2d', { willReadFrequently: true }); t.fillStyle = '#000'; t.fillRect(0, 0, 48, 14);
  t.fillStyle = '#fff'; t.font = '600 17px Handjet, monospace'; t.textBaseline = 'middle'; t.textAlign = 'center'; t.fillText(txt, 24, 8);
  const d = t.getImageData(0, 0, 48, 14).data, { c, t: tex } = OBJ.xbLed, g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); const cw = c.width / 48, ch = c.height / 14, r = Math.min(cw, ch) * .36;
  for (const on of [false, true]) { // (all the dots of a colour in one go: filling them one by one takes fifty times as long)
    g.fillStyle = on ? col : '#0d0d0d'; g.beginPath(); for (let i = 0; i < 48 * 14; i++) if (d[i * 4] > 100 === on) { const x = (i % 48 + .5) * cw, y = ((i / 48 | 0) + .5) * ch; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill();
  }
  tex.needsUpdate = true;
}
// Points of light that aren't lit: the Bluetooth hop and the steam. Each has a place, a size in metres and a strength.
function dots(n, color, soft = 0) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sz', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('al', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, c: { value: new THREE.Color(...color) }, k: ptScaleU, soft: { value: soft } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
    vertexShader: 'attribute float sz,al; uniform float k; varying float vA; void main(){ vA=al; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=sz*k/-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 c; uniform float soft; varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=max(0.,1.-dot(q,q)); gl_FragColor=vec4(c*vA*mix(r*r*.35+pow(r,8.)*.9,r*r,soft),1.); }' }));
  m.frustumCulled = false; m.renderOrder = 61; m.visible = false; return m;
}
const ptScaleU = { value: 800 }, BT = { n: 44, curve: null, pts: null }; let steam = null; // (ptScaleU: pixels per metre at 1 m, set by frame(), 35)
part(() => {
  BT.pts = dots(BT.n + 40, [.35, .7, 1]); steam = dots(9, [.34, .32, .30], 1); // (35 puts them in the room once it's up)
});
function buildArc() {
  OBJ.phone.updateWorldMatrix(true, true); OBJ.xbloom.updateWorldMatrix(true, true);
  const a = OBJ.phone.localToWorld(new THREE.Vector3(0, .015, 0)), b = OBJ.xbloom.localToWorld(new THREE.Vector3(.0475, .3, .1));
  const c = a.clone().lerp(b, .5), g = BT.pts.geometry.attributes; c.y += .3; BT.curve = new THREE.QuadraticBezierCurve3(a, c, b);
  for (let i = 0; i < 40; i++) { BT.curve.getPoint(i / 39, _v); g.position.setXYZ(BT.n + i, _v.x, _v.y, _v.z); g.sz.setX(BT.n + i, .007); g.al.setX(BT.n + i, .35); } // the path: a dotted line under the pulses
}
const brew = { on: false, t: 0, phase: '', last: 0 };
const PHASES = [['recipe', 0], ['sending', 1.1], ['grind', 3.3], ['pour', 5.2], ['done', 15.5]];
function startBrew() { buildArc(); Object.assign(brew, { on: true, t: 0, phase: '', last: 0 }); OBJ.xbCoffee.scale.y = .012; PH.page = 'coffee'; PH.dirty = true; }
function onPhase(ph) {
  const [s1, s2] = OBJ.xbStreams;
  if (ph === 'recipe') { PH.sheet = 'recipe'; PH.dirty = true; drawLed('93°'); }
  if (ph === 'sending') { BT.pts.visible = true; drawLed('RECV', '#8cc8ff'); sfx('chirp'); }
  if (ph === 'grind') { BT.pts.visible = false; drawLed('GRIND'); sfx('grind'); }
  if (ph === 'pour') { s1.visible = s2.visible = true; sfx('pour'); }
  if (ph === 'done') { s1.visible = s2.visible = false; drawLed('DONE', '#a6f07a'); PH.sheet = 'done'; PH.dirty = true; sfx('chirp'); }
}
function updateBrew(dt, time) {
  const on = brew.phase === 'pour' || (brew.phase === 'done' && brew.t < 60);
  if (on || steam.visible) {
    const g = steam.geometry.attributes; let any = on;
    for (let i = 0; i < 9; i++) { const ph = i / 9, k = (time * .2 + ph) % 1, a = on ? Math.sin(k * Math.PI) * .5 : Math.max(0, g.al.getX(i) - dt * .3); if (a > 0) any = true; g.position.setXYZ(i, -.04 + Math.sin(k * 9 + ph * 7) * .008, .14 + k * .075, .035); g.sz.setX(i, .03 + k * .085); g.al.setX(i, a); }
    for (const k in g) g[k].needsUpdate = true; steam.visible = any;
  }
  if (!brew.on) return;
  brew.t += dt; const t = brew.t; let ph = 'recipe'; for (const [n, s] of PHASES) if (t >= s) ph = n;
  if (ph !== brew.phase) { brew.phase = ph; onPhase(ph); }
  const redraw = t - brew.last > .12;
  if (ph === 'sending') {
    const k = (t - 1.1) / 2.2, g = BT.pts.geometry.attributes;
    for (let i = 0; i < BT.n; i++) { const u = ((k * 1.6 + i / BT.n) % 1); BT.curve.getPoint(u, _v); g.position.setXYZ(i, _v.x, _v.y, _v.z); g.sz.setX(i, .026 + Math.sin(t * 12 + i) * .006); g.al.setX(i, .9); }
    for (const k in g) g[k].needsUpdate = true;
    if (redraw) { PH.sheet = 'sending'; PH.prog = k; PH.dirty = true; brew.last = t; }
  }
  if (ph === 'grind' || ph === 'pour') {
    const k = (t - 3.3) / (15.5 - 3.3);
    if (redraw) { PH.sheet = 'brewing'; PH.prog = k; PH.dirty = true; brew.last = t; if (ph === 'pour') { const s = Math.round((t - 5.2) / 10.3 * 180); drawLed(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); } }
    if (ph === 'pour') { const f = (t - 5.2) / 10.3; OBJ.xbCoffee.scale.y = .012 + .06 * f; OBJ.xbStreams[1].scale.y = Math.max(.005, OBJ.xbTop - (.022 + OBJ.xbCoffee.scale.y)); OBJ.xbStreams[0].material.uniforms.a.value = .45 + Math.sin(t * 40) * .1; }
  }
  if (ph === 'done' && t > 40) { brew.on = false; PH.sheet = null; PH.page = 'home'; PH.dirty = true; drawLed('93°'); }
}
const _v = new THREE.Vector3();

OBJ.overview = new THREE.Object3D(); OBJ.overview.position.set(0, D + .1, -.05); scene.add(OBJ.overview);

