// src/04-room.js · The room: walls, window, roshan transom, desk, curtains, and the lights (moon/skylight, lamp, CRT glow).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── room ───────────────────────── */
const plasterTex = ctex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#b8a185'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { const x = rnd() * w, y = rnd() * h, r = R(20, 140); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rnd() < .5 ? '90,70,50' : '230,215,190'},.06)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  noise(g, w, h, .06, 60000, 1.5);
}, { rep: [3, 3] });
const wallM = stdM(0xffffff, .92, 0, { map: plasterTex, bumpMap: plasterTex, bumpScale: .6 });
const WX = .85, WB = .92, WT = 2.0, WZ = -.6, WTH = .16;
{
  const g = group('room');
  const wb = (x0, x1, y0, y1) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, WTH), wallM, g, (x0 + x1) / 2, (y0 + y1) / 2, WZ - WTH / 2);
  wb(-2.2, -WX, 0, 3); wb(WX, 2.2, 0, 3); wb(-WX, WX, 0, WB); wb(-WX, WX, WT, 3);
  add(new THREE.BoxGeometry(.16, 3, 4), wallM, g, -2.2, 1.5, 1.4); add(new THREE.BoxGeometry(.16, 3, 4), wallM, g, 2.2, 1.5, 1.4);
  add(new THREE.PlaneGeometry(5, 4), stdM(0x2a1f19, .9), g, 0, 0, 1.4, -Math.PI / 2);
  add(new THREE.PlaneGeometry(5, 4), stdM(0x1d1714, .95), g, 0, 3, 1.4, Math.PI / 2);
  // window frame (dark teak) + sill
  const teak = woodTex('#4a3021', '#1d120b', 1024, 256);
  const frameM = stdM(0xffffff, .55, 0, { map: teak });
  const fz = WZ - .07, ft = .05;
  add(new THREE.BoxGeometry(2 * WX, ft, .07), frameM, g, 0, WB + ft / 2, fz);
  add(new THREE.BoxGeometry(2 * WX, ft, .07), frameM, g, 0, WT - ft / 2, fz);
  add(new THREE.BoxGeometry(ft, WT - WB, .07), frameM, g, -WX + ft / 2, (WB + WT) / 2, fz);
  add(new THREE.BoxGeometry(ft, WT - WB, .07), frameM, g, WX - ft / 2, (WB + WT) / 2, fz);
  add(new THREE.BoxGeometry(.045, 1.78 - WB, .06), frameM, g, 0, (WB + 1.78) / 2, fz);
  add(new THREE.BoxGeometry(2 * WX, .045, .065), frameM, g, 0, 1.78, fz);
  add(new THREE.BoxGeometry(2 * WX - .1, .025, .04), frameM, g, 0, 1.35, fz - .005);
  const sillTex = woodTex('#5b3b26', '#24160d');
  add(RB(2 * WX + .2, .035, .2, .008), stdM(0xffffff, .45, 0, { map: sillTex }), g, 0, WB - .005, WZ + .03);
  // roshan lattice transom
  const lat = ctex(1024, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 7;
    const s = 32; for (let x = -h; x < w + h; x += s) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x, h); c.stroke(); }
    c.lineWidth = 14; c.strokeRect(0, 0, w, h); for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  }, { srgb: false });
  const latM = stdM(0xffffff, .6, 0, { map: teak, alphaMap: lat, alphaTest: .5, side: THREE.DoubleSide });
  add(new THREE.PlaneGeometry(2 * WX - .1, WT - 1.78 - .05), latM, g, 0, (1.78 + WT) / 2, fz + .01);
  // condensation glass
  const drops = ctex(1024, 1024, (c, w, h) => {
    const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.45)'); gr.addColorStop(.25, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,.02)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, r = R(.6, 1) ** 3 * (y / h < .5 ? 3 : 5) + .6; c.fillStyle = `rgba(255,255,255,${R(.35, .9)})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let i = 0; i < 0; i++) { const x = rnd() * w; let y = R(0, h * .4); c.strokeStyle = 'rgba(0,0,0,1)'; c.globalCompositeOperation = 'destination-out'; c.lineWidth = R(3, 6); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 40; k++) { y += R(6, 18); c.lineTo(x + R(-2, 2), y); } c.stroke(); c.globalCompositeOperation = 'source-over'; }
  }, { srgb: false });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x5d676d, roughness: .25, metalness: 0, transparent: true, alphaMap: drops, opacity: .3, depthWrite: false, envMapIntensity: .35 });
  const gl = add(new THREE.PlaneGeometry(2 * WX - .06, 1.78 - WB - .04), glassM, g, 0, (WB + 1.78) / 2, fz + .002, 0, 0, 0, false);
  gl.renderOrder = 2; OBJ.glassM = glassM; // by day the condensation all but clears (lit by daylight it read as a white fog): see frame()
  const wg = group('window'); const pickM = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const wp = new THREE.Mesh(new THREE.PlaneGeometry(2 * WX, WT - WB), pickM); wp.position.set(0, (WB + WT) / 2, fz + .04); wg.add(wp);
  // curtain (right) + rod
  const cg = new THREE.PlaneGeometry(.55, 1.95, 90, 1); const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 46) * .022 + Math.sin(x * 13) * .01); }
  cg.computeVertexNormals();
  const linen = ctex(512, 512, (c, w, h) => { c.fillStyle = '#7d6550'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(0,0,0,${R(0, .08)})`; c.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { c.fillStyle = `rgba(255,255,255,${R(0, .05)})`; c.fillRect(x, 0, 1, h); } }, { rep: [2, 6] });
  add(cg, stdM(0xffffff, .96, 0, { map: linen, side: THREE.DoubleSide }), g, 1.02, 1.12, WZ + .07);
  add(new THREE.CylinderGeometry(.012, .012, 2.6, 12), stdM(0x2a221c, .4, .6), g, .1, 2.1, WZ + .08, 0, 0, Math.PI / 2);
  // desk
  const deskTex = woodTex('#6a4429', '#2d1a0e');
  const deskM = stdM(0xffffff, .5, 0, { map: deskTex, bumpMap: deskTex, bumpScale: .3 });
  add(RB(2.4, .045, .95, .016, 4), deskM, g, 0, D - .0225, -.07);
  add(new THREE.BoxGeometry(2.3, .15, .02), stdM(0x3b2416, .6), g, 0, D - .125, .37);
  add(new THREE.BoxGeometry(.05, D - .05, .85), stdM(0x3b2416, .6), g, -1.15, (D - .05) / 2, -.07);
  add(new THREE.BoxGeometry(.05, D - .05, .85), stdM(0x3b2416, .6), g, 1.15, (D - .05) / 2, -.07);
}

pickable('window', 'window');

/* ───────────────────────── lights ───────────────────────── */
const hemi = new THREE.HemisphereLight(0x6f86b8, 0x2a1a10, .32); scene.add(hemi);
dayCol(hemi.color, 0xdfe8ff); dayCol(hemi.groundColor, 0x8a7560); dayNum(hemi, 'intensity', .8);
const moon = new THREE.DirectionalLight(0x9fb4e6, .9); // moonlight by night, soft skylight by day (the window faces north)
dayCol(moon.color, 0xe8eef5); dayNum(moon, 'intensity', 1.7);
moon.position.set(-2.2, 4.2, -6); moon.target.position.set(0, D, 0); scene.add(moon.target);
moon.castShadow = !LITE; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0004; moon.shadow.normalBias = .02;
Object.assign(moon.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 }); moon.shadow.radius = 4;
scene.add(moon);
const lampLight = new THREE.SpotLight(0xffb56b, 2.4, 0, .9, .8, 2);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048); lampLight.shadow.bias = -.0003; lampLight.shadow.normalBias = .012; lampLight.shadow.radius = 3;
lampLight.shadow.camera.near = .05; lampLight.shadow.camera.far = 3;
scene.add(lampLight, lampLight.target);
const lampFill = new THREE.PointLight(0xffa860, .35, 2.2, 2); scene.add(lampFill);
const crtLight = new THREE.PointLight(0x6fffc2, .22, 1.1, 2); crtLight.position.set(0, D + .3, .2); scene.add(crtLight);
const roomFill = new THREE.PointLight(0xff9a5a, .25, 4, 2); roomFill.position.set(.4, 1.6, 1.4); scene.add(roomFill);
dayCol(roomFill.color, 0xfff3e4); dayNum(roomFill, 'intensity', .5);

