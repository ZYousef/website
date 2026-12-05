// src/24-brew.js · The Sulala → xBloom brew demo: recipe sent over Bluetooth, grind and pour (startBrew, PHASES).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── Sulala → xBloom: send a recipe, brew it ───────────────────────── */
const ledTiny = document.createElement('canvas'); ledTiny.width = 48; ledTiny.height = 14;
function drawLed(txt, col = '#ffad5c') {
  const t = ledTiny.getContext('2d', { willReadFrequently: true }); t.fillStyle = '#000'; t.fillRect(0, 0, 48, 14);
  t.fillStyle = '#fff'; t.font = '14px VT323'; t.textBaseline = 'top'; t.textAlign = 'center'; t.fillText(txt, 24, 0);
  const d = t.getImageData(0, 0, 48, 14).data, { c, t: tex } = OBJ.xbLed, g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); const cw = c.width / 48, ch = c.height / 14;
  for (let y = 0; y < 14; y++) for (let x = 0; x < 48; x++) { const on = d[(y * 48 + x) * 4] > 100; g.fillStyle = on ? col : '#0d0d0d'; g.beginPath(); g.arc(x * cw + cw / 2, y * ch + ch / 2, Math.min(cw, ch) * .36, 0, 7); g.fill(); }
  tex.needsUpdate = true;
}
drawLed('93°');
// Bluetooth hop: pulses that travel from the phone to the machine
const btT = ctex(64, 64, c => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(160,210,255,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
const BT = { n: 28, curve: null };
BT.pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(BT.n * 3), 3)), new THREE.PointsMaterial({ map: btT, size: .022, color: new THREE.Color(1.4, 2.4, 4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
BT.line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x8cc8ff, dashSize: .012, gapSize: .01, transparent: true, opacity: .35 }));
BT.pts.visible = BT.line.visible = false; BT.pts.frustumCulled = BT.line.frustumCulled = false; scene.add(BT.pts, BT.line);
function buildArc() {
  OBJ.phone.updateWorldMatrix(true, true); OBJ.xbloom.updateWorldMatrix(true, true);
  const a = OBJ.phone.localToWorld(new THREE.Vector3(0, .015, 0)), b = OBJ.xbloom.localToWorld(new THREE.Vector3(.0475, .3, .1));
  const c = a.clone().lerp(b, .5); c.y += .3; BT.curve = new THREE.QuadraticBezierCurve3(a, c, b);
  BT.line.geometry.setFromPoints(BT.curve.getPoints(60)); BT.line.computeLineDistances();
}
const brew = { on: false, t: 0, phase: '', last: 0 };
const PHASES = [['recipe', 0], ['sending', 1.1], ['grind', 3.3], ['pour', 5.2], ['done', 15.5]];
function startBrew() { buildArc(); Object.assign(brew, { on: true, t: 0, phase: '', last: 0 }); OBJ.xbCoffee.scale.y = .012; PH.page = 'coffee'; PH.dirty = true; }
function onPhase(ph) {
  const [s1, s2] = OBJ.xbStreams;
  if (ph === 'recipe') { PH.sheet = 'recipe'; PH.dirty = true; drawLed('93°'); }
  if (ph === 'sending') { BT.pts.visible = BT.line.visible = true; drawLed('RECV', '#8cc8ff'); sfx('chirp'); }
  if (ph === 'grind') { BT.pts.visible = BT.line.visible = false; drawLed('GRIND'); sfx('grind'); }
  if (ph === 'pour') { s1.visible = s2.visible = true; sfx('pour'); }
  if (ph === 'done') { s1.visible = s2.visible = false; drawLed('DONE', '#a6f07a'); PH.sheet = 'done'; PH.dirty = true; sfx('chirp'); }
}
function updateBrew(dt, time) {
  OBJ.xbSteam.forEach(o => { const k = (time * .22 + o.ph) % 1; const on = brew.phase === 'pour' || (brew.phase === 'done' && brew.t < 60); o.s.position.set(-.04 + Math.sin(k * 9 + o.ph * 7) * .008, .14 + k * .06, .035); o.s.scale.setScalar(.02 + k * .06); o.s.material.opacity = on ? Math.sin(k * Math.PI) * .32 : Math.max(0, o.s.material.opacity - dt * .2); });
  if (!brew.on) return;
  brew.t += dt; const t = brew.t; let ph = 'recipe'; for (const [n, s] of PHASES) if (t >= s) ph = n;
  if (ph !== brew.phase) { brew.phase = ph; onPhase(ph); }
  const redraw = t - brew.last > .12;
  if (ph === 'sending') {
    const k = (t - 1.1) / 2.2, p = BT.pts.geometry.attributes.position;
    for (let i = 0; i < BT.n; i++) { const u = ((k * 1.6 + i / BT.n) % 1); BT.curve.getPoint(u, _v); p.setXYZ(i, _v.x, _v.y, _v.z); }
    p.needsUpdate = true; BT.pts.material.size = .016 + Math.sin(t * 12) * .004;
    if (redraw) { PH.sheet = 'sending'; PH.prog = k; PH.dirty = true; brew.last = t; }
  }
  if (ph === 'grind' || ph === 'pour') {
    const k = (t - 3.3) / (15.5 - 3.3);
    if (redraw) { PH.sheet = 'brewing'; PH.prog = k; PH.dirty = true; brew.last = t; if (ph === 'pour') { const s = Math.round((t - 5.2) / 10.3 * 180); drawLed(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); } }
    if (ph === 'pour') { const f = (t - 5.2) / 10.3; OBJ.xbCoffee.scale.y = .012 + .06 * f; OBJ.xbStreams[1].scale.y = Math.max(.005, OBJ.xbTop - (.022 + OBJ.xbCoffee.scale.y)); OBJ.xbStreams[0].material.opacity = .45 + Math.sin(t * 40) * .1; }
  }
  if (ph === 'done' && t > 40) { brew.on = false; PH.sheet = null; PH.page = 'home'; PH.dirty = true; drawLed('93°'); }
}
const _v = new THREE.Vector3();

OBJ.overview = new THREE.Object3D(); OBJ.overview.position.set(0, D + .1, -.05); scene.add(OBJ.overview);

