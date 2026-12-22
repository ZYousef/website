#!/usr/bin/env node
// Work out the light in the room: node tools/bake.mjs   (needs Blender 4.2 or newer: BLENDER=/path/to/blender, or a Python with the
// bpy module: BLENDER=/path/to/python)
//
// Run it after moving, adding or reshaping anything in the room (until then the changed object gets a rough estimate of its light).
// It opens the room in Chrome, takes every shape in it as it stands, has Blender's Cycles follow the light around (tools/bake.py),
// and writes light.avif/.webp (the light on the desk, the wall and the sill) and tools/light-full.bin (at every corner of every
// shape). Half of those corners face away or sit behind something wherever you look from, so visitors get assets/room/light.bin,
// where a corner nobody sees just repeats the one before it, which packs to nearly nothing.
// `node tools/bake.mjs quick` is a coarse one for trying things out; `node tools/bake.mjs trim` only does the last step again, after
// a change to a camera view (HOME and VIEWS in src/30-camera.js). It needs no Blender.
import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import { spawnSync } from 'child_process'; import { encode, openChrome, openRoom, openSite, root } from './chrome.mjs';

const mode = process.argv[2] || 'full', full = path.join(root, 'tools/light-full.bin');
const site = await openSite(), browser = await openChrome({ gl: true }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zya-bake-')); let seen;
try {
  const page = await openRoom(browser, site.url);
  seen = await page.evaluate(whatIsSeen);
  const got = mode !== 'trim' && await page.evaluate(() => {
    /* eslint-disable no-undef */
    scene.updateMatrixWorld(true); const meshes = [], parts = []; let nv = 0, ni = 0;
    for (const [key, m] of SETTLED) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.aC, n = P.count, X = g.index, k = X ? X.count : n, a = new Float32Array(n * 9), idx = new Uint32Array(k), v = new THREE.Vector3(), nm = new THREE.Matrix4().extractRotation(m.matrixWorld);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray(a, i * 9); v.fromBufferAttribute(N, i).applyMatrix4(nm).normalize().toArray(a, i * 9 + 3); for (let c = 0; c < 3; c++) a[i * 9 + 6 + c] = m.userData.m?.map ? .5 : C ? (C.array[i * 4 + c] / 255) ** 2 : .5; }
      for (let i = 0; i < k; i++) idx[i] = (X ? X.array[i] : i) + nv;
      meshes.push({ key, n, tris: k / 3, sum: sumOf(P.array), flat: !!m.userData.flat, lattice: m.material.transparent }); parts.push([a, idx]); nv += n; ni += k;
    }
    const f = new Float32Array(nv * 9), x = new Uint32Array(ni); let v = 0, i = 0; for (const [a, idx] of parts) { f.set(a, v); v += a.length; x.set(idx, i); i += idx.length; }
    const b64 = b => { const u = new Uint8Array(b.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    const at = k => OBJ[k].children.find(o => o.userData.flat).material.uniforms.uAt.value.toArray();
    return { meta: { meshes, nv, ni, lamp: [LAMP.p.toArray(), LAMP.d.toArray()], win: { WX, WB, WT, WZ, WTH }, desk: D, flats: [['wall', at('wall')], ['sill', at('sill')], ['desk', at('desk')]] }, f: b64(f), x: b64(x) };
    /* eslint-enable no-undef */
  });
  if (got) {
    fs.writeFileSync(path.join(dir, 'room.json'), JSON.stringify(got.meta)); fs.writeFileSync(path.join(dir, 'points.f32'), Buffer.from(got.f, 'base64')); fs.writeFileSync(path.join(dir, 'tris.u32'), Buffer.from(got.x, 'base64'));
    console.log(`${got.meta.meshes.length} shapes, ${got.meta.nv} points, ${got.meta.ni / 3} triangles`);
  }
} finally { await browser.close(); site.stop(); }
if (mode === 'export') { console.log(dir); process.exit(); }
if (mode !== 'trim') {
  const exe = process.env.BLENDER || (fs.existsSync('/Applications/Blender.app') ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender'), py = path.join(root, 'tools/bake.py'), args = [dir, full, mode];
  const r = spawnSync(exe, /python/.test(path.basename(exe)) ? [py, ...args] : ['-b', '--python-exit-code', '1', '-P', py, '--', ...args], { stdio: 'inherit' });
  if (!r.status) encode(dir, [['light']]); if (r.status) throw new Error('Blender could not do it: ' + (r.error?.message || 'exit code ' + r.status));
}
fs.rmSync(dir, { recursive: true, force: true }); trim();

function trim() { // light-full.bin to light.bin: a line of JSON (g: { shape: [its first corner, how many, checksum] }), then each light's numbers as steps from the corner before
  const b = zlib.gunzipSync(fs.readFileSync(full)), nl = b.indexOf(10), h = JSON.parse(b.subarray(0, nl)), n = h.n, d = Buffer.from(b.subarray(nl + 1)); let kept = 0;
  for (const [key, g] of Object.entries(h.g)) { // (how much light an object gets altogether, for eyeFor in 30-camera.js, still counts all its corners)
    for (const c of [0, 1]) { let v = 0, sum = 0; for (let i = 0; i < g[0] + g[1]; i++) { v = v + d[c * n + i] & 255; if (i >= g[0]) sum += (v / h.s[c]) ** 2; } g[3 + c] = +(sum / g[1]).toFixed(4); }
  }
  for (let c = 0; c < 4; c++) for (let i = 0, v = 0, last = 0; i < n; i++) { v = v + d[c * n + i] & 255; d[c * n + i] = seen[i] ? v - last & 255 : 0; if (seen[i]) { last = v; kept += !c; } }
  const out = path.join(root, 'assets/room/light.bin'); fs.writeFileSync(out, zlib.gzipSync(Buffer.concat([Buffer.from(JSON.stringify(h) + '\n'), d]), { level: 9 }));
  console.log(`light.bin ${(fs.statSync(out).size / 1024).toFixed(0)} KB: ${kept} of ${n} corners can be seen`);
}

function whatIsSeen() { // (runs in the page) draws the room from everywhere a visitor can look from, every triangle in a colour of its own
  /* eslint-disable no-undef */
  scene.updateMatrixWorld(true); const T = [], solid = { p: [], c: [] }, sheer = { p: [], c: [] }, moves = /^(tape|key|power|slot|folder|xbloom#)/; let base = 0;
  const keep = []; // corners to keep whatever comes out: on things that move
  for (const [key, m] of SETTLED) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, X = g.index, k = X ? X.count : P.count, w = [], v = new THREE.Vector3(), flat = m.material.uniforms?.kind.value, to = m.material.transparent ? sheer : solid;
    for (let i = 0; i < P.count; i++) { w.push(v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray()); if (moves.test(key)) keep.push(base + i); }
    for (let i = 0; i < k; i += 3) {
      const q = [0, 1, 2].map(j => X ? X.array[i + j] : i + j), lit = !(flat === 1 || flat === 2) || q.some(j => Math.max(N.getY(j), N.getZ(j)) < .93); // (the big flat surfaces have their light in light.avif, all but their edges: FRAG in 11)
      T.push(lit ? q.map(j => j + base) : null); const id = T.length; for (const j of m.material.side ? [...q, q[0], q[2], q[1]] : q) { to.p.push(...w[j]); to.c.push(id & 255, id >> 8 & 255, id >> 16, 255); }
    }
    base += P.count;
  }
  const mesh = ({ p, c }, o) => {
    const g = new THREE.BufferGeometry(), s = new THREE.Scene(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(c), 4, true));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 aC; varying vec3 vC; void main(){ vC=aC.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }', ...o })); m.frustumCulled = false; s.add(m); return s;
  };
  const A = mesh(solid, {}), B = mesh(sheer, { depthWrite: false }), hit = new Uint8Array(T.length + 1), size = { ...SZ }, lang = UILANG, at = pan, eye = new THREE.PerspectiveCamera(44, 1, .05, 100), V = (x, y) => new THREE.Vector3(x, y, 0);
  for (const [w, h] of [[2300, 940], [1470, 693], [1024, 720], [820, 1000], [390, 780]]) {
    const W = w > h ? 1500 : 700, H = Math.round(W * h / w), rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), buf = new Uint8Array(W * H * 4), px = new Uint32Array(buf.buffer);
    const look = (pos, tgt, fov) => {
      eye.fov = fov; eye.aspect = w / h; eye.position.copy(pos); eye.lookAt(tgt); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1);
      for (const s of [A, B]) { renderer.autoClear = s === A; renderer.render(s, eye); renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf); for (let i = 0, last = 0; i < px.length; i++) { const x = px[i] & 0xffffff; if (x !== last) hit[last = x] = 1; } }
    };
    Object.assign(SZ, { w, h });
    for (pan of portrait() ? [-.75, -.4, 0, .4, .75] : [0]) for (const x of [-1, -.5, 0, .5, 1]) for (const y of [-1, 1]) { const v = homeView(); look(v.pos.add(V(x * .67, y * .08)), v.tgt.add(V(x * .2, 0)), v.fov); } // (following the pointer, or dragged along)
    pan = 0; const from = homeView();
    for (UILANG of ['en', 'ar']) for (const it of Object.values(ITEMS)) { // every close-up, and on the way there
      if (!it.obj) continue; const v = focusView(it.obj), fov = v.fov ?? baseFov(); for (const k of [.25, .5, .75, 1]) look(from.pos.clone().lerp(v.pos, k), from.tgt.clone().lerp(v.tgt, k), from.fov + (fov - from.fov) * k);
    }
    rt.dispose();
  }
  Object.assign(SZ, size); UILANG = lang; pan = at; renderer.setRenderTarget(null); renderer.autoClear = true;
  let seen = new Set(keep); const add = which => { const on = new Set(seen); T.forEach((t, i) => { if (t && which(t, i)) for (const j of t) on.add(j); }); seen = on; };
  add((t, i) => hit[i + 1]); for (let i = 0; i < 2; i++) add(t => t.some(j => seen.has(j))); // (and, to be on the safe side, what's next to that, and next to that)
  return Array.from({ length: base }, (_, j) => seen.has(j));
  /* eslint-enable no-undef */
}
