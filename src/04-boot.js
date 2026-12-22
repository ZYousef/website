// src/04-boot.js · Starting up: the still picture that's there from the first moment and what can be clicked on it, what this
// device's graphics can do (GPU), and fetching the 3D room behind the picture.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the still picture ───────────────────────── */
// A visitor sees the room at once: a picture of it, drawn from the real scene by tools/stills.mjs (day and night, wide and tall,
// English and Arabic; index.html's first script picks one and asks for it before anything else). It's a working page, not a loading
// screen: everything on the desk can be clicked (HOTSPOTS, 03a: where each object is in the picture), and picking something
// leans the picture towards it. The 3D room is fetched meanwhile and fades in over it once it can move (roomUp).
// Where 3D wouldn't run well (no WebGL2, no graphics chip, data saver on) the picture is what stays, with a button to load it anyway.
const stage = $('#stage'), still = $('#still'), tag = $('#tag');
const stillTall = () => stage.clientWidth / stage.clientHeight < .9;
const stillName = () => `room/still-${DAY.t ? 'day' : 'night'}-${stillTall() ? 'tall' : 'wide'}-${UILANG}`;
function stillHTML(n) { return `<source type="image/avif" srcset="${asset(n + '.avif')}"><img src="${asset(n + '.webp')}" alt="" draggable="false">`; }
function stillPic() { // the picture for this time of day, language and screen shape (crossfading if one is already up)
  const n = stillName(); if (LIVE.up || still.dataset.n === n) return; still.dataset.n = n;
  const p = document.createElement('picture'); p.innerHTML = stillHTML(n); const im = p.querySelector('img');
  const old = [...still.children]; p.className = 'in'; still.append(p); im.decode().then(() => { p.className = ''; setTimeout(() => old.forEach(o => o.remove()), 600); }, () => p.remove());
}
const stillBox = () => { const W = stage.clientWidth, H = stage.clientHeight, a = stillTall() ? .5 : 1.4, w = Math.max(W, H * a), h = w / a; return { x: (W - w) / 2, y: (H - h) / 2, w, h, W, H }; }; // where the whole picture lies (its edges are cut off, as with background-size: cover)
const hotOf = name => HOTSPOTS[stillTall() ? 'tall' : 'wide'].find(h => h[0] === name);
function hotAt(x, y) { // the object at a point on the page (smallest first, so small things in front of big ones win)
  const B = stillBox(), u = (x - B.x) / B.w, v = (y - B.y) / B.h; return HOTSPOTS[stillTall() ? 'tall' : 'wide'].find(h => u > h[2] && u < h[4] && v > h[3] && v < h[5]);
}
function stillTo(id) { // lean towards an item's object, into the space the panel leaves free
  let t = ''; const h = id && id !== 'home' && [].concat(ITEMS[id].obj).map(hotOf).find(Boolean);
  if (h) {
    const B = stillBox(), ph = isPhone(), side = ph ? 0 : panel.offsetWidth, fw = B.W - side, fh = B.H - (ph ? sheetPeekH() : 0), w = (h[4] - h[2]) * B.w, k = (h[5] - h[3]) * B.h;
    const z = Math.min(1.8, Math.max(1.12, Math.min(fw * .62 / w, fh * .62 / k))), cx = B.x + (h[2] + h[4]) / 2 * B.w, cy = B.y + (h[3] + h[5]) / 2 * B.h, fx = (inAr() ? side : 0) + fw / 2;
    const lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v)); t = `translate(${lim(fx - cx * z, B.W - (B.x + B.w) * z, -B.x * z).toFixed(1)}px,${lim(fh / 2 - cy * z, B.H - (B.y + B.h) * z, -B.y * z).toFixed(1)}px) scale(${z.toFixed(3)})`;
  }
  still.style.transform = t;
}
function tagAt(x, y, html) { // the label by the pointer (null hides it)
  if (html == null) { tag.style.opacity = 0; return; } tag.innerHTML = html; tag.style.left = x + 'px'; tag.style.top = y + 'px';
  const left = inAr() ? x - 30 - tag.offsetWidth > 0 : x + 30 + tag.offsetWidth > innerWidth; // (in Arabic it sits left of the pointer, where there's room)
  tag.style.transform = left ? 'translate(calc(-100% - 14px),14px)' : 'translate(14px,14px)'; tag.style.opacity = 1;
}
still.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const h = !current && hotAt(e.clientX, e.clientY); still.style.cursor = h ? 'pointer' : ''; if (!h) return tagAt(0, 0, null); const it = itemL(h[1]); tagAt(e.clientX, e.clientY, `${esc(it.tag)}<small>${esc(it.hint)}</small>`); });
still.addEventListener('pointerleave', () => tagAt(0, 0, null));
still.addEventListener('click', e => { tagAt(0, 0, null); if (current) return back(); const h = hotAt(e.clientX, e.clientY); if (h) select(h[1]); });
addEventListener('resize', () => { if (!LIVE.up) { stillPic(); stillTo(current); } });

/* ───────────────────────── what this device can do ───────────────────────── */
// GPU.tier says how sharp the room may start (QUALITY, 10): it then measures its own frames and moves up or down from there.
const GPU = { canvas: null, gl: null, name: '', tier: 'mid' }, FORCE3D = /[?&]3d\b/.test(location.search); // (?3d in the address: load it whatever the device)
function gpuTier(n) {
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(n)) return 'none';
  const num = r => +(n.match(r)?.[1] ?? 0), adreno = num(/adreno\D*(\d{3})/i), mali = num(/mali-g(\d+)/i), touch = matchMedia('(pointer: coarse)').matches;
  if (adreno) return adreno >= 640 ? 'mid' : 'low';
  if (/mali|powervr|videocore|vivante|tegra/i.test(n)) return mali >= 76 && mali < 100 || mali >= 310 ? 'mid' : 'low';
  if (/apple/i.test(n)) return touch && !/\bM\d/.test(n) ? 'mid' : 'high';
  if (/nvidia|geforce|quadro|\brtx\b|\bgtx\b|radeon (rx|pro)|\barc\b/i.test(n)) return 'high';
  if (/iris|\bxe\b|radeon|vega|adreno|immortalis|xclipse/i.test(n)) return 'mid';
  return /intel|\bhd graphics|\buhd/i.test(n) ? 'low' : 'mid';
}
function gpuStart() { // the canvas and its context, made while the code is still on its way; false if the picture should stay
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: false, antialias: true, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !FORCE3D }); if (!gl) return false;
  const x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); Object.assign(GPU, { canvas: c, gl, name: n, tier: gpuTier(n) });
  if (GPU.tier === 'none') { GPU.tier = 'low'; if (!FORCE3D) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return false; } }
  stage.append(c); return true;
}

/* ───────────────────────── fetching the room ───────────────────────── */
const ROOM_JS = ['vendor/three-room.min.js', 'base.js', 'desk.js', 'live.js']; // index.html's first script has asked for these already
// What the code will want as soon as it's here (itex in 10, readBake in 35) is asked for ahead of it, once the still picture has
// arrived. The browser unpacks these pictures on a thread of its own (createImageBitmap), so the page doesn't stop for them.
const WARM = {}, bitmap = url => fetch(url, { priority: 'low' }).then(r => r.ok ? r.blob() : Promise.reject(new Error(url))).then(b => createImageBitmap(b));
const roomImg = n => WARM[n] ??= (WARM.avif ? bitmap(asset(`room/${n}.avif`)).catch(() => bitmap(asset(`room/${n}.webp`))) : bitmap(asset(`room/${n}.webp`))); // (every picture for the room comes as both; AVIF is half the size)
function warmUp() {
  if (WARM.bake) return; WARM.avif = /\.avif/.test(still.querySelector('img')?.currentSrc); WARM.bake = fetch(asset('room/light.bin'), { priority: 'low' }).catch(() => null);
  for (const n of ['walnut', 'lime', 'light', 'diploma-ms', 'diploma-bs', `view-${DAY.t ? 'day' : 'night'}`]) roomImg(n).catch(() => { });
}
const loadJS = name => new Promise((ok, no) => { const s = document.createElement('script'); s.src = asset(name); s.async = false; s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error(name)); }; document.head.append(s); }); // (in order)
const roomAt = k => $('#load').style.setProperty('--at', k); // the line along the top of the bar, 0 to 1
async function loadRoom(tries = 2) {
  if (!gpuStart()) return roomStill();
  setRoom('loading'); let n = 0; roomAt(.06); const im = still.querySelector('img'); if (im && !im.complete) { im.addEventListener('load', warmUp); im.addEventListener('error', warmUp); setTimeout(warmUp, 1500); } else warmUp();
  try { await Promise.all(ROOM_JS.map(f => loadJS(f).then(() => roomAt(.06 + .12 * ++n)))); }
  catch (e) { GPU.canvas.remove(); if (tries && !window.THREE) setTimeout(loadRoom, 4000, tries - 1); else roomFailed(e.message); } // (a lost connection: try again in a moment)
}
function roomStill() { setRoom('still'); const b = $('#load3d'); b.hidden = false; b.textContent = tr('room.load'); } // the picture stays; a button by the hint loads the room all the same
$('#load3d').onclick = () => { location.search = (location.search ? location.search + '&' : '?') + '3d'; };
function roomFailed(why) { console.warn('zya.sa: the 3D room stopped (' + why + '), the picture stays'); LIVE.up = false; stage.classList.remove('live'); GPU.canvas?.remove(); setRoom('failed'); ['#bSound', '#bRes', '#bTape'].forEach(q => $(q).hidden = true); still.dataset.n = ''; stillPic(); stillTo(current); }
function roomUp() { // (35) the room has drawn its first frames under the picture: fade the picture out
  LIVE.up = true; setRoom('ready'); stage.classList.add('live'); tagAt(0, 0, null); ['#bSound', '#bRes'].forEach(q => $(q).disabled = false); roomAt(1); performance.mark('room');
  setTimeout(() => { still.replaceChildren(); still.dataset.n = ''; }, 900);
}
wordsUI(); stillPic();
{ const h = location.hash.slice(1); if (h === 'cv') openCV(); else if (ITEMS[h] && h !== 'home') select(h, false); }
if (navigator.connection?.saveData && !FORCE3D) roomStill(); else if (document.hidden) loadRoom(); else requestAnimationFrame(() => setTimeout(loadRoom)); // (after the first paint)
