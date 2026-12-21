// src/10-renderer.js · The renderer and how sharp it draws, the scene, the day/night registry (dayU, DAYFX, dayCol, dayNum),
// canvas textures, and the registry of objects you can point at (OBJ, group, pickable).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── renderer / scene ───────────────────────── */
// The canvas and its WebGL2 context were made in 04-boot.js, while three.js was still on its way (GPU: what device this is).
// The room is drawn in one pass straight to the screen: every material does its own light and film curve (11-materials.js), so
// there are no shadow maps, no light passes and no post-processing, and the browser smooths the edges (MSAA) by itself.
const renderer = new THREE.WebGLRenderer({ canvas: GPU.canvas, context: GPU.gl, alpha: false, stencil: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; // (the shaders write the finished colour)
renderer.setClearColor(0x05070c, 1); renderer.info.autoReset = false;
// How sharp. Each kind of GPU starts at what it can afford (QUALITY: millions of pixels a frame), so a good one opens at the
// screen's full resolution and a weak one opens light. While it runs, frame times move it up or down (adaptRes, 35), and where
// it settles is remembered for this device. The quality button overrides that: HD = every pixel of the screen, Light = few.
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
// Everything in the room is made in small steps (part), run one after another with a breather for the page whenever a slice has
// taken a few milliseconds (runParts, called by the boot in 35 and for the city). So the page never freezes while it's built.
// The steps run in the order they're written: rnd() is one shared sequence, and the skyline depends on it.
const PARTS = []; const part = f => PARTS.push(f);
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
async function runParts(slice = 7) {
  let t = performance.now();
  while (PARTS.length) { PARTS.shift()(); if (performance.now() - t > slice) { await breathe(); t = performance.now(); } }
}

/* ───────────────────────── textures ───────────────────────── */
function texOf(img, { srgb = true, rep = null } = {}) {
  const t = new THREE.Texture(img); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  if (img) t.needsUpdate = true; return t;
}
function ctex(w, h, draw, o) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return texOf(c, o); }
// a picture file from assets/ (its URL comes from asset(), 00; for one in room/, without the .avif or .webp): the texture is there
// at once and fills in when the file arrives
const LOADS = []; // what the first view needs before it can be shown (35 waits for these)
function itex(name, o = {}) {
  const t = texOf(null, o), im = new Image(); im.decoding = 'async'; im.src = name.startsWith('room/') ? (warmUp(), roomPic(name.slice(5))) : asset(name);
  const p = im.decode().then(() => { t.image = im; t.needsUpdate = true; o.then?.(im); }).catch(() => { }); if (!o.later) LOADS.push(p);
  return t;
}
function labelTex(w, h, bg, lines, { font = '600 64px "IBM Plex Sans"', color = '#111', align = 'left', pad = 24 } = {}) {
  return ctex(w, h, g => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    lines.forEach(l => {
      g.font = l.font || font; g.fillStyle = l.color || color; g.textAlign = l.align || align; g.direction = l.rtl ? 'rtl' : 'ltr'; g.textBaseline = 'middle';
      const x = (l.align || align) === 'center' ? w / 2 : (l.align || align) === 'right' ? w - pad : pad;
      g.fillText(l.t, l.x ?? x, l.y);
    });
  });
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
