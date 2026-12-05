// src/13-albalad.js · Outside, part 4: Al-Balad, the old town's coral houses and roshans.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
// Al-Balad: Hijazi coral-stone houses with stacked wooden roshan bays, plaster bands and stepped parapets, lit from the street
{
  const coral = ctex(512, 512, (c, w, h) => { c.fillStyle = '#cbb999'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) { c.fillStyle = 'rgba(90,70,50,.22)'; c.fillRect(0, y, w, 3); for (let x = (y / 22 % 2) * 30; x < w; x += 60) c.fillRect(x, y, 3, 22); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(245,238,225,.35)'; c.fillRect(rnd() * w, rnd() * h, R(40, 160), R(20, 90)); } noise(c, w, h, .16, 30000, 2); }, { rep: [2, 3] });
  const uplight = ctex(16, 256, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, '#7a7a7a'); gr.addColorStop(1, '#1c1c1c'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const stone = stdM(0x6b5f51, .95, 0, { map: coral, emissive: 0xffaa60, emissiveMap: uplight, emissiveIntensity: .26 });
  const plaster = stdM(0x9a9284, .9, 0, { emissive: 0xffb06a, emissiveIntensity: .14 });
  const latT = ctex(256, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#000'; c.lineWidth = 5; for (let x = -h; x < w + h; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x, h); c.stroke(); } c.lineWidth = 16; c.strokeRect(0, 0, w, h); c.fillStyle = '#000'; c.fillRect(0, h * .62, w, 14); c.fillRect(0, h * .3, w, 8); }, { srgb: false });
  const woods = [0x3a2a1d, 0x2c3a33, 0x30302c, 0x3b2c24];
  const rLit = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: .85, emissive: 0xffb469, emissiveMap: latT, emissiveIntensity: .75 });
  const rDark = woods.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .85, emissive: 0xff9a50, emissiveMap: latT, emissiveIntensity: .05 }));
  dayNum(stone, 'emissiveIntensity', 0); dayNum(plaster, 'emissiveIntensity', 0); dayNum(rLit, 'emissiveIntensity', 0); dayCol(rLit.color, woods[0]); rDark.forEach(m => dayNum(m, 'emissiveIntensity', 0));
  const bayGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, .5), capGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, .5), parapetGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const bays = { lit: [], d0: [], d1: [], d2: [], d3: [] }, caps = [], parapets = [], bands = [];
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const houses = [[95, -175], [128, -215], [72, -248], [165, -185], [112, -292], [195, -258], [152, -335], [235, -305], [62, -365], [212, -388], [270, -350], [300, -420], [40, -300]];
  houses.forEach(([hx, hz]) => {
    const w = R(11, 17), d = R(10, 15), floors = 4 + Math.floor(rnd() * 3), fh = 3.7, h = floors * fh + 1.2;
    const hg = new THREE.Group(); hg.position.set(hx, GY, hz); hg.rotation.y = R(-.3, .3); outside.add(hg); hg.updateMatrixWorld();
    hg.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), stone));
    const push = (arr, x, y, z, sx, sy, sz, ry = 0) => { L.compose(P.set(x, y, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), S.set(sx, sy, sz)); M.multiplyMatrices(hg.matrixWorld, L); arr.push(M.clone()); };
    // plaster bands at each floor
    for (let f = 1; f <= floors; f++) push(bands, 0, f * fh - .2, d / 2 + .14, w + .2, .35, .25);
    // roshan columns on the street face (and one side)
    const faces = [[0, d / 2, w, 0], [w / 2, 0, d, Math.PI / 2]];
    faces.forEach(([fx, fz, len, ry], fi) => {
      const cols = Math.max(1, Math.floor(len / 4.2)); for (let k = 0; k < cols; k++) {
        if (rnd() < (fi ? .55 : .2)) continue;
        const off = -len / 2 + (k + .5) * len / cols, bw = R(2.4, 3.1), depth = R(.8, 1.2), tall = rnd() < .45;
        const ox = fi ? fx : off, oz = fi ? off : fz;
        if (tall) { const f0 = 1, f1 = floors - 1 - Math.floor(rnd() * 2), y0 = f0 * fh + .3, hh = (f1 - f0 + 1) * fh - .9; const key = rnd() < .45 ? 'lit' : 'd' + Math.floor(rnd() * 4); push(bays[key], ox, y0, oz, bw, hh, depth, ry); push(caps, ox, y0 + hh, oz, bw + .5, .5, depth + .35, ry); }
        else for (let f = 1; f < floors; f++) { if (rnd() < .25) continue; const key = rnd() < .4 ? 'lit' : 'd' + Math.floor(rnd() * 4); push(bays[key], ox, f * fh + .35, oz, bw, fh - 1, depth, ry); push(caps, ox, f * fh + fh - .65, oz, bw + .4, .4, depth + .3, ry); }
      }
    });
    // stepped parapet (sharafat) along the top edges
    push(parapets, 0, h, 0, w + .25, .8, d + .25);
    // shop and door glow at street level
    push(bays.lit, R(-w / 4, w / 4), .2, d / 2 - .9, R(2.2, 3.4), 2.8, 1);
  });
  const fill = []; for (let kx = 0; kx < 15; kx++) for (let kz = 3; kz < 23; kz++) { const x = kx * 26 + 13, z = -kz * 21 - 10.5; if (x < coastX(z) + 44 || rnd() < .08) continue; if (houses.some(([hx, hz]) => Math.abs(hx - x) < 17 && Math.abs(hz - z) < 15)) continue; const w = R(18.5, 22.5), d = R(14.5, 17.5), hh = (z > -170 ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 3)) * 3.6; L.compose(P.set(x + R(-1, 1), GY, z + R(-.8, .8)), Q.identity(), S.set(w, hh, d)); fill.push(L.clone()); }
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), bldM, fill.length); const sd = new Float32Array(fill.length), ty = new Float32Array(fill.length); fill.forEach((m, i) => { im.setMatrixAt(i, m); sd[i] = rnd(); ty[i] = 0; }); im.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 1)); im.geometry.setAttribute('aType', new THREE.InstancedBufferAttribute(ty, 1)); im.frustumCulled = false; outside.add(im); }
  const inst = (geo, mat, list) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; outside.add(im); };
  inst(bayGeo, rLit, bays.lit); [0, 1, 2, 3].forEach(i => inst(bayGeo, rDark[i], bays['d' + i]));
  inst(capGeo, rDark[0], caps); inst(parapetGeo, plaster, parapets); inst(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, -.5), plaster, bands);
  // warm street lamps in the lanes
  const lamps = []; houses.forEach(([x, z]) => { for (let i = 0; i < 2; i++) lamps.push(new THREE.Vector3(x + R(-10, 10), GY + 4.5, z + R(6, 11))); }); for (let i = 0; i < 70; i++) { const z = R(-110, -470); lamps.push(new THREE.Vector3(R(Math.max(coastX(z) + 40, -10), 360), GY + 4.5, z)); }
  const lg = new THREE.InstancedMesh(new THREE.SphereGeometry(.45, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 1.1) }), lamps.length); dayCol(lg.material.color, new THREE.Color(.32, .3, .28));
  lamps.forEach((p, i) => { M.makeTranslation(p.x, p.y, p.z); lg.setMatrixAt(i, M); }); outside.add(lg);
  // minaret by the old town (green-lit, as across Saudi cities)
  const m = new THREE.Group(); m.position.set(250, GY, -230); outside.add(m);
  m.add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 34, 12).translate(0, 17, 0), stone));
  m.add(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1.4, 16).translate(0, 30, 0), stone));
  m.add(new THREE.Mesh(new THREE.ConeGeometry(1.8, 6, 12).translate(0, 37, 0), stone));
  const mr = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.4, .7) }); dayCol(mr.color, new THREE.Color(.16, .38, .22)); m.add(new THREE.Mesh(new THREE.TorusGeometry(3.5, .25, 6, 24).rotateX(Math.PI / 2).translate(0, 31, 0), mr));
}
