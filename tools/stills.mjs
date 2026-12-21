#!/usr/bin/env node
// Take the still pictures of the room: node tools/stills.mjs   (needs a Chrome, and Python with Pillow 11.3 or newer)
//
// Run it after anything in the room, the city, the light or the opening view (HOME in src/30-camera.js) has changed. It opens the
// site as it is in src/, builds the live room and city, and writes
//   assets/room/still-{night,day}-{wide,tall}-{en,ar}.avif and .webp   what a visitor sees first, while the room loads behind it
//   assets/room/view-{night,day}.avif and .webp                        the city outside the window, until the live one is built
//   src/03a-hotspots.js                                                where each object is in the pictures, for clicking on them
// Pick some of it: node tools/stills.mjs night-en   (night-en, night-ar, day-en, day-ar)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { encode, openChrome, openRoom, openSite, root } from './chrome.mjs';
const SIZES = { wide: [1680, 1200], tall: [860, 1720] }, VIEW = [1152, 658], SS = 2; // (drawn at SS times the size, then made smaller)
const want = process.argv.slice(2), sets = ['night-en', 'night-ar', 'day-en', 'day-ar'].filter(s => !want.length || want.includes(s));
const site = await openSite(), browser = await openChrome({ gl: true }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zya-stills-')), jobs = [];
const save = (name, b64) => fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(b64, 'base64'));

/* eslint-disable no-undef */
async function ready() { // the city built, the picture outside the window gone, everything a little way into its movement, and the clock stopped
  window.NOCLOCK = true; await cityNow(); window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 900)); OBJ.pano.visible = false; drawScreen(); noiseUntil = 0; READ.on = true;
  for (let i = 0; i < 30; i++) for (const f of CITYFX) f(elapsed += .1, .05, .1); timeU.value = elapsed;
}
function shoot([w, h], view) { // the room from its opening view, or (view) only what's outside, straight on and without the vignette
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); const cam = new THREE.PerspectiveCamera(50, w / h, .05, 9000), hid = [];
  if (view) {
    const [l, b, vw, vh] = VIEW_AT.map(Number), H = HOME.wide, n = cam.near; cam.position.set(...H.pos); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective(l * n, (l + vw) * n, (b + vh) * n, b * n, n, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    for (const o of scene.children) if (o !== outside && o.visible) { hid.push(o); o.visible = false; } resU.value.set(1e9, 1e9); eyeU.value = 1 / (1 - .5 * .62); ptScaleU.value = h / vh; // (resU: every pixel is then as far from the middle, and eyeU makes up for it)
  } else { const H = HOME[w > h ? 'wide' : 'tall']; cam.fov = H.fov; cam.aspect = H.a; cam.updateProjectionMatrix(); cam.position.set(...H.pos); cam.lookAt(...H.tgt); resU.value.set(w, h); eyeU.value = 1; ptScaleU.value = h / (2 * Math.tan(rad(H.fov / 2))); }
  renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); hid.forEach(o => { o.visible = true; }); return url.slice(url.indexOf(',') + 1);
}
function spots(kind) { // what each clickable object covers in the picture, as fractions of it, small things first
  const H = HOME[kind], cam = new THREE.PerspectiveCamera(H.fov, H.a, .05, 100), v = new THREE.Vector3(), out = []; cam.position.set(...H.pos); cam.lookAt(...H.tgt); cam.updateMatrixWorld();
  for (const [name, id] of Object.entries(ACTION)) {
    if (typeof id !== 'string') continue; let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    (function walk(o) { for (const c of o.children) { if (c.name && ACTION[c.name] !== undefined) continue; const P = c.geometry?.attributes.position; if (P && c.userData.pick) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(c.matrixWorld).project(cam); if (v.z > 1) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } walk(c); } })(OBJ[name]);
    const r = [x0 * .5 + .5, .5 - y1 * .5, x1 * .5 + .5, .5 - y0 * .5].map(n => +Math.min(1, Math.max(0, n)).toFixed(4)); if ((r[2] - r[0]) * (r[3] - r[1]) > .0002) out.push([name, id, ...r]);
  }
  return out.sort((a, b) => (a[4] - a[2]) * (a[5] - a[3]) - (b[4] - b[2]) * (b[5] - b[3]));
}
/* eslint-enable no-undef */

const one = async set => {
  const [time, lang] = set.split('-'), page = await openRoom(browser, site.url, { extra: '&lang=' + lang, colorScheme: time === 'day' ? 'light' : 'dark', viewport: { width: 640, height: 480 } });
  await page.evaluate(`(${ready})()`); const run = (f, ...a) => page.evaluate(`(${f})(${a.map(v => JSON.stringify(v)).join(',')})`);
  for (const [kind, [w, h]] of Object.entries(SIZES)) { const n = `still-${time}-${kind}-${lang}`; save(n, await run(shoot, [w * SS, h * SS])); jobs.push([n, w, h]); }
  if (lang === 'en') { save('view-' + time, await run(shoot, VIEW.map(v => v * SS), true)); jobs.push(['view-' + time, ...VIEW]); }
  if (set === 'night-en') {
    const list = k => '[\n' + k.map(h => '  ' + JSON.stringify(h)).join(',\n') + ']', a = await run(spots, 'wide'), b = await run(spots, 'tall');
    fs.writeFileSync(path.join(root, 'src/03a-hotspots.js'), `// src/03a-hotspots.js · Where each object is in the still pictures of the room: its name, what it opens, and its left, top, right\n// and bottom edge as fractions of the picture. Made by tools/stills.mjs: don't edit it by hand.\nconst HOTSPOTS = { wide: ${list(a)}, tall: ${list(b)} };\n`);
  }
  await page.close();
};
try { while (sets.length) await Promise.all(sets.splice(0, 2).map(one)); } finally { await browser.close(); site.stop(); }
encode(dir, jobs);
if (process.env.KEEP) console.log(dir); else fs.rmSync(dir, { recursive: true, force: true });
