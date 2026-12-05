// src/03-renderer.js · Renderer, auto resolution, scene and fog, the day/night registry (dayU, DAYFX, dayCol, dayNum), texture helpers and the object/picking registry (OBJ, pickable).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── renderer / scene ───────────────────────── */
// The room needs WebGL2, three.js (started in 00) and the fonts its labels are drawn in; without the first two the text version
// is the whole site. Everything from here on waits for them.
if (!document.createElement('canvas').getContext('webgl2')) { textOnly(); throw new Error('WebGL2 unavailable: showing text version'); }
let THREE_MODS; try { [THREE_MODS] = await Promise.all([THREE_LOAD, FONTS_LOAD]); } catch (e) { textOnly(); throw e; }
const [THREE, { RoundedBoxGeometry }, { RoomEnvironment }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutlinePass }, { ShaderPass }, { OutputPass },
  { mergeGeometries }, { CSS3DRenderer, CSS3DObject }, { FXAAShader }] = THREE_MODS;
const stage = $('#stage');
// quality: LITE trims the costly extras (MSAA, soft shadows, outline, grain, particle counts, ~30 fps cap) on phones, tablets
// and weak machines. Safari reports fewer cores than it has (privacy), so the core count only counts in other browsers.
// iPadOS says it's a Mac; its touch screen gives it away. Resolution is not part of LITE: see RES below.
const UA = navigator.userAgent, APPLE = /AppleWebKit/.test(UA) && !/Chrome|Chromium|Android/.test(UA);
const MOBILE = /Android|iPhone|iPad|Mobi/i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA));
const LITE = MOBILE || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (!APPLE && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { textOnly(); throw e; }
// Resolution follows the frame rate, not the kind of device. It starts sharp (2x, or the screen's own ratio if lower), or
// where this device settled on its last visit; auto mode climbs to the screen's full ratio (a little past it on desktops)
// while frames keep up and steps down when they don't (adaptRes in 35). HD pins the top, and is remembered too.
const NATIVE_DPR = window.devicePixelRatio || 1;
const MAX_DPR = MOBILE ? NATIVE_DPR : Math.max(1, Math.min(NATIVE_DPR * 1.5, 3)), MIN_DPR = Math.min(NATIVE_DPR, .7);
let resMode = stored('zya-hd') === '1' ? 'max' : 'auto';
const RES = { dpr: THREE.MathUtils.clamp(+stored('zya-dpr') || Math.min(NATIVE_DPR, 2), MIN_DPR, MAX_DPR) };
// Reading (src/35-loop-boot.js): once the camera has settled on a focused object, the picture goes to at least the screen's own
// pixel ratio (up to 2×), whatever the device settled on for moving around, so the TV, the phone, the résumé and the diplomas read sharp.
const READ = { on: false, move: 0, ptr: 0 }, READ_DPR = () => Math.min(MAX_DPR, Math.max(RES.dpr, Math.min(2, NATIVE_DPR)));
const dpr = () => resMode === 'max' ? MAX_DPR : READ.on ? READ_DPR() : RES.dpr;
renderer.setPixelRatio(dpr());
// if the GPU gives up (out of memory at a high ratio), come back a step lower; twice in a session, fall back to the text version
renderer.domElement.addEventListener('webglcontextlost', e => {
  e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('zya-lost') || 0; sessionStorage.setItem('zya-lost', n + 1); } catch (x) {}
  store('zya-dpr', Math.max(1, +(dpr() * .7).toFixed(2))); store('zya-hd');
  if (n < 2) setTimeout(() => location.reload(), 300); else textOnly();
});
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; let shadowFrames = 4; // shadows re-render only when something on the desk moves
stage.appendChild(renderer.domElement);
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const FOG = new THREE.FogExp2(new THREE.Color('#1c1512'), 0.00072);
scene.fog = FOG;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

/* ───────────────────────── day and night ───────────────────────── */
// The room follows the system's light/dark setting: light is a hazy Jeddah afternoon, dark the night scene. dayU runs from 0 (night)
// to 1 (day); every shader outside mixes in its day look by it, and DAYFX holds the JS-side values (lights, fog, materials) to blend.
const dayU = { value: 0 }, DAYFX = [];
const SUNGLSL = 'const vec3 SUN=vec3(-.7204,.5003,.4803);'; // mid-afternoon sun in the south-west, behind the view, so the facades you see are sunlit
const dayCol = (color, day) => { const n = color.clone(), d = new THREE.Color(day); DAYFX.push(k => color.copy(n).lerp(d, k)); };
const dayNum = (obj, key, day) => { const n = obj[key]; DAYFX.push(k => { obj[key] = n + (day - n) * k; }); };
dayCol(FOG.color, new THREE.Color(.66, .82, 1)); dayNum(FOG, 'density', .00036); dayNum(scene, 'environmentIntensity', .38); dayNum(renderer, 'toneMappingExposure', .92);

const camera = new THREE.PerspectiveCamera(44, innerWidth / innerHeight, 0.05, 9000); // near 5 cm: close-ups stop at 12 cm, and the far city keeps its depth precision

/* ───────────────────────── texture helpers ───────────────────────── */
function ctex(w, h, draw, { srgb = true, rep = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
// film grain: thousands of faint light/dark specks, written straight into the pixels (one readback instead of thousands of canvas calls; same random sequence as before)
function noise(g, w, h, a, n = 9000, s = 1.5, r = rnd) {
  const img = g.getImageData(0, 0, w, h), d = img.data, sz = Math.max(1, Math.round(s));
  for (let i = 0; i < n; i++) {
    const v = r() < .5 ? 0 : 255, al = a * r(), x0 = r() * w | 0, y0 = r() * h | 0, x1 = Math.min(w, x0 + sz), y1 = Math.min(h, y0 + sz);
    for (let y = y0; y < y1; y++) for (let k = (y * w + x0) * 4, e = (y * w + x1) * 4; k < e; k += 4) { d[k] += (v - d[k]) * al; d[k + 1] += (v - d[k + 1]) * al; d[k + 2] += (v - d[k + 2]) * al; }
  }
  g.putImageData(img, 0, 0);
}
function woodTex(base, dark, w = 2048, h = 512) {
  return ctex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const y = rnd() * h, amp = R(2, 14), f = R(.002, .008), ph = rnd() * 9;
      g.strokeStyle = dark; g.globalAlpha = R(.05, .28); g.lineWidth = R(.6, 3.2); g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * .3);
      g.stroke();
    }
    g.globalAlpha = 1; noise(g, w, h, .05, 30000, 2);
  });
}
const stdM = (color, roughness = .6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
function add(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  parent.add(m); return m;
}
const RB = (w, h, d, r = .004, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
function labelTex(w, h, bg, lines, { font = '600 64px "IBM Plex Mono"', color = '#111', align = 'left', pad = 24, rtl = false } = {}) {
  return ctex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    lines.forEach(l => {
      g.font = l.font || font; g.fillStyle = l.color || color; g.textAlign = l.align || align; g.direction = l.rtl ? 'rtl' : 'ltr'; g.textBaseline = 'middle';
      const x = (l.align || align) === 'center' ? w / 2 : (l.align || align) === 'right' ? w - pad : pad;
      g.fillText(l.t, l.x ?? x, l.y);
    });
    noise(g, w, h, .04, w * h / 60);
  });
}

/* ───────────────────────── groups / picking ───────────────────────── */
const OBJ = {};            // name -> Object3D
const PICK = [];           // meshes for raycast
const ACTION = {};         // obj name -> item id or function
function group(name, parent = scene) { const g = new THREE.Group(); g.name = name; parent.add(g); OBJ[name] = g; return g; }
function pickable(name, action) { ACTION[name] = action; OBJ[name].traverse(o => { if (o.isMesh) { o.userData.pick = name; PICK.push(o); } }); }

const D = 0.75; // desk top height

