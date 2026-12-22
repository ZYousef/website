// src/10-renderer.js · The renderer and how sharp it draws, the scene, the day/night registry (dayU, DAYFX, dayCol, dayNum),
// canvas textures, and the registry of objects you can point at (OBJ, group, pickable).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── renderer / scene ───────────────────────── */
// The canvas and its WebGL2 context were made in index.html (gpu0) while the scripts were still on their way (GPU, 04: what device
// this is).
// The room is drawn in one pass straight to the screen: every material does its own light and film curve (11-materials.js), so
// there are no shadow maps, no light passes and no post-processing, and the browser smooths the edges (MSAA) by itself.
const renderer = new THREE.WebGLRenderer({ canvas: GPU.canvas, context: GPU.gl, alpha: false, stencil: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; // (the shaders write the finished colour)
renderer.setClearColor(0x05070c, 1); renderer.info.autoReset = false; renderer.debug.checkShaderErrors = FORCE3D; // (asking for a shader's error log makes the page wait for it: only the tools do, with ?3d)
// How sharp. Each kind of GPU starts at what it can afford (QUALITY: millions of pixels a frame), so a good one opens at the
// screen's full resolution and a weak one opens light. While it runs, how busy the chip is moves it up or down (adaptRes, 35), and
// where it settles is remembered for this device. The quality button overrides that: HD = every pixel of the screen, Light = few.
const NATIVE = Math.max(1, window.devicePixelRatio || 1), QUALITY = { high: 9, mid: 3, low: 1.3 };
const dprFor = mp => Math.sqrt(mp * 1e6 / Math.max(1, innerWidth * innerHeight));
const MIN_DPR = Math.min(NATIVE, .75), clampDpr = v => Math.min(NATIVE, Math.max(MIN_DPR, v));
let resMode = store('zya-q') || 'auto'; // auto | hd | light
const RES = { dpr: clampDpr(+store('zya-dpr2') || dprFor(QUALITY[GPU.tier])) };
// Reading (35): once the camera has settled on an object the picture goes to the screen's own pixels (up to 2×), whatever the
// device settled on for moving around, so the TV, the phone, the résumé and the diplomas read sharp.
const READ = { on: false, move: 0, ptr: 0 };
const dpr = () => resMode === 'hd' ? NATIVE : READ.on ? Math.max(RES.dpr, Math.min(2, NATIVE)) : resMode === 'light' ? clampDpr(Math.min(RES.dpr, dprFor(.9))) : RES.dpr;
// if the GPU gives up (out of memory), come back a step lower; twice in a visit, stay with the still picture
renderer.domElement.addEventListener('webglcontextlost', e => {
  e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('zya-lost') || 0; sessionStorage.setItem('zya-lost', n + 1); } catch (x) { }
  store('zya-dpr2', Math.max(.75, +(dpr() * .7).toFixed(2))); store('zya-q', null);
  if (n < 1) setTimeout(() => location.reload(), 300); else roomFailed('context lost');
});
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = true;
const camera = new THREE.PerspectiveCamera(44, innerWidth / innerHeight, .05, 9000); // near 5 cm: close-ups stop at 12 cm, and the far city keeps its depth precision
const timeU = { value: 0 }, resU = { value: new THREE.Vector2(1, 1) };

/* ───────────────────────── day and night ───────────────────────── */
// The room follows the system's light/dark setting: light is a hazy Jeddah afternoon, dark the blue hour. dayU runs from 0
// (night) to 1 (day); the shaders mix in their day look by it, and DAYFX holds the JS-side values to blend.
const dayU = { value: 0 }, DAYFX = [];
const dayCol = (color, day) => { const n = color.clone(), d = new THREE.Color(day); DAYFX.push(k => color.copy(n).lerp(d, k)); };
const dayNum = (obj, key, day) => { const n = obj[key]; DAYFX.push(k => { obj[key] = n + (day - n) * k; }); };

/* ───────────────────────── building in slices ───────────────────────── */
// Everything in the room is made in small steps (part), run one after another (runParts, called by the boot in 35 and for the
// city). The page gets a breather after every slice, or at once when somebody has tapped something, so it never feels stuck.
// The steps run in the order they're written: rnd() is one shared sequence, and the skyline depends on it.
const PARTS = []; const part = f => PARTS.push(f);
const breathe = () => window.scheduler?.yield ? scheduler.yield() : new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const tapped = () => navigator.scheduling?.isInputPending?.() ?? false;
async function runParts(slice = 40) {
  const todo = PARTS.splice(0); let t = performance.now();
  while (todo.length) { todo.shift()(); specks(); if (performance.now() - t > slice || tapped()) { await breathe(); t = performance.now(); } }
}

// The graphics chip needs a while to get a shader ready, and a while again for the first thing drawn with it. Both can go on
// while the room is still being built: early() sends a material's shader off the moment it exists and, once it's ready, draws a
// speck with it, behind the still picture. geo: a shape of the kind the material will be used on (what its corners carry counts,
// not what it looks like).
const speck = kinds => { const g = new THREE.BufferGeometry(); for (const [k, [size, A = Float32Array]] of Object.entries(kinds)) g.setAttribute(k, new THREE.BufferAttribute(new A(size * 3), size, A !== Float32Array)); return g; };
const SPECK = speck({ position: [3], normal: [3], uv: [2], aC: [4, Uint8Array], aS: [4, Uint8Array], aL: [4, Uint8Array] });
const EARLY = [], programOf = mat => renderer.properties.get(mat).currentProgram;
function early(mat, ...geos) {
  const s = new THREE.Scene(); for (const g of geos.length ? geos : [SPECK]) { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; s.add(m); }
  renderer.compile(s, camera); EARLY.push([mat, s]);
}
let feeding = null; // (the chip is still busy with the last ones: a fence)
function specks() { // called between the steps of building: draws with whatever has become ready, never waiting for the chip
  if (feeding) { const g = renderer.getContext(); if (g.getSyncParameter(feeding, g.SYNC_STATUS) !== g.SIGNALED) return; g.deleteSync(feeding); feeding = null; }
  const go = EARLY.filter(([m]) => programOf(m).isReady()); if (!go.length) return;
  for (const e of go) { EARLY.splice(EARLY.indexOf(e), 1); const p = programOf(e[0]); p.getUniforms(); p.getAttributes(); } // (first ask what each needs to be fed: the chip can only answer until it has started on the drawing)
  for (const [, s] of go) renderer.render(s, camera); const g = renderer.getContext(); feeding = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush();
}
const allFed = () => new Promise(r => { (function look() { specks(); if (EARLY.length || feeding) setTimeout(look, 6); else r(); })(); });

/* ───────────────────────── textures ───────────────────────── */
// Pictures and canvases go to the graphics chip as they are, top row first (turning them over would cost time on the page's
// thread), so shaders read them with TEX() (11), which counts from the top.
function texOf(img, { srgb = true, rep = null } = {}) {
  const t = new THREE.Texture(img); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.flipY = false;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  if (img) t.needsUpdate = true; return t;
}
const pen = c => c.getContext('2d', { willReadFrequently: true }); // (makes the browser draw it with the processor: the graphics chip has its hands full with shaders while the room is built, and drawing through it would mean waiting for them)
function ctex(w, h, draw, o) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(pen(c), w, h); return texOf(c, o); }
// a picture file from assets/ (for one in room/ that comes as both, its name without the .avif or .webp): the texture is there at
// once and fills in when the file arrives. Those of things that aren't in the opening view (o.later) are asked for once the room is up.
const LOADS = []; // what the first view needs before it can be shown (35 waits for these)
let calm; const CALM = new Promise(r => { calm = r; });
function itex(name, o = {}) {
  const t = texOf(null, o), p = (o.later ? CALM : Promise.resolve()).then(() => name.startsWith('room/') ? roomImg(name.slice(5)) : unpack(later(name))).then(im => {
    t.image = im; t.needsUpdate = true; renderer.initTexture(t); im.close(); o.then?.(im); // (straight to the graphics chip, then the copy here can go)
  }).catch(() => { });
  if (!o.later) LOADS.push(p); return t;
}
// some come small, enough for the view of the whole room, and sharp once their object has been picked (goTo, 31)
const sharpUpClose = (obj, mesh, name) => { obj.userData.sharp = () => { obj.userData.sharp = null; const t = itex(name, { later: true, then: () => wear(mesh.material, 'map', t) }); }; };
// What's written on the things in the room: `lines` on a w × h background (a line can also be a bar: { rect: [x, y, w, h] }).
// Drawing them all takes a phone the better part of a second, so they come ready-made in one picture (room/labels.webp, made
// by tools/labels.mjs), where LABELS (13) finds each by a checksum of what it says. One that has changed since is drawn here instead.
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
const SHEET = { value: null }; // that picture, as a uniform all the materials with a label share
function labelTex(w, h, bg, lines, { font = '600 64px "IBM Plex Sans"', color = '#111', align = 'left', pad = 24 } = {}) { // returns a texture, or { u: SHEET, at: its place there }
  let key = 2166136261; for (const c of JSON.stringify([w, h, bg, lines, font, color, align, pad])) key = Math.imul(key ^ c.codePointAt(), 16777619) >>> 0;
  if (LABELS[key] && !window.LABELED) { SHEET.value ??= itex('room/labels.webp'); return { u: SHEET, at: LABELS[key] }; }
  const c = document.createElement('canvas'), t = texOf(c); c.width = w; c.height = h; window.LABELED?.push([key, c, bg]); // (LABELED: tools/labels.mjs collects them)
  LOADS.push(within(Promise.all(lines.map(l => l.t && document.fonts.load(l.font || font, l.t))), 6000).then(() => {
    const g = pen(c); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    lines.forEach(l => {
      g.fillStyle = l.color || color; if (l.rect) return g.fillRect(...l.rect);
      const al = l.align || align; g.font = l.font || font; g.textAlign = al; g.direction = l.rtl ? 'rtl' : 'ltr'; g.textBaseline = 'middle';
      g.fillText(l.t, l.x ?? (al === 'center' ? w / 2 : al === 'right' ? w - pad : pad), l.y);
    });
    t.needsUpdate = true;
  }));
  return t;
}

/* ───────────────────────── groups / picking ───────────────────────── */
const OBJ = {}, GROUPS = []; // name -> Object3D; the names made with group()
const PICK = [];           // meshes for the pointer (filled by settle, 11)
const ACTION = {};         // object name -> item id, or a function
function group(name, parent = scene) { const g = new THREE.Group(); g.name = name; parent.add(g); OBJ[name] = g; GROUPS.push(name); return g; }
function pickable(name, action) { ACTION[name] = action; }

// One shared random sequence, always the same: the skyline, the houses and the tapes' little differences come out of it. Whatever
// uses it sets `seed` first, so changing one part never reshuffles another.
let seed = 1337;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rnd();

const D = .75, GY = -14; // desk top height; street level outside
const WX = .85, WB = .92, WT = 2.0, WZ = -.6, WTH = .16; // the window: half its width, its bottom and top, the wall's inner face and thickness
