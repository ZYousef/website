#!/usr/bin/env node
// Work out the light in the room: node tools/bake.mjs   (needs Blender 4.2 or newer: BLENDER=/path/to/blender, or a Python with the
// bpy module: BLENDER=/path/to/python)
//
// Run it after moving, adding or reshaping anything in the room (until then the changed object gets a rough estimate of its light).
// It opens the room in Chrome, takes every shape in it as it stands, has Blender's Cycles follow the light around (tools/bake.py),
// and writes assets/room/light.bin (the light at every corner of every shape) and light.avif/.webp (on the desk, the wall and the sill).
// `node tools/bake.mjs quick` is a coarse one for trying things out.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawnSync } from 'child_process'; import { encode, openChrome, openRoom, openSite, root } from './chrome.mjs';

const site = await openSite(), browser = await openChrome({ gl: true }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zya-bake-'));
try {
  const page = await openRoom(browser, site.url);
  const got = await page.evaluate(() => {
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
  fs.writeFileSync(path.join(dir, 'room.json'), JSON.stringify(got.meta)); fs.writeFileSync(path.join(dir, 'points.f32'), Buffer.from(got.f, 'base64')); fs.writeFileSync(path.join(dir, 'tris.u32'), Buffer.from(got.x, 'base64'));
  console.log(`${got.meta.meshes.length} shapes, ${got.meta.nv} points, ${got.meta.ni / 3} triangles`);
} finally { await browser.close(); site.stop(); }
if (process.argv.includes('export')) { console.log(dir); process.exit(); }
const exe = process.env.BLENDER || (fs.existsSync('/Applications/Blender.app') ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender'), py = path.join(root, 'tools/bake.py'), args = [dir, path.join(root, 'assets/room'), process.argv[2] || 'full'];
const r = spawnSync(exe, /python/.test(path.basename(exe)) ? [py, ...args] : ['-b', '--python-exit-code', '1', '-P', py, '--', ...args], { stdio: 'inherit' });
if (!r.status) encode(dir, [['light']]); fs.rmSync(dir, { recursive: true, force: true }); if (r.status) throw new Error('Blender could not do it: ' + (r.error?.message || 'exit code ' + r.status));
