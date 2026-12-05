// src/15-billboard.js · Easter egg: an LED billboard on a roof over the old town, offering ad space (BILLBOARD in 01-content.js). Click it in the window view to email.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── the billboard ───────────────────────── */
const BB = { i: 0, next: 0, t: 0, wipe: 1, tex: null }; // i: frame on screen (ads and the contact card alternate), wipe: 0→1 while changing
const bbFrames = BILLBOARD.ads.flatMap(ad => [{ lines: ad, hold: 3.2 }, { lines: BILLBOARD.contact, hold: 2.6, contact: true }]);
{
  const W = 28, H = 10, cv = document.createElement('canvas'); cv.width = 640; cv.height = Math.round(640 * H / W);
  const bg = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = ANISO; BB.tex = tex; BB.cv = cv;
  const g = group('billboard', outside); g.position.set(118, GY + 27, -262); g.rotation.y = Math.atan2(-118, 262); // on a roof, turned to face the room
  const steel = stdM(0x2a2c30, .6, .4);
  add(new THREE.BoxGeometry(W + .9, H + .9, .6), steel, g, 0, H / 2, -.05, 0, 0, 0, false);                         // cabinet (front face at z .25)
  // the screen stands 40 cm proud of the cabinet and is pulled forward in depth: ~280 m away, surfaces closer than ~10 cm
  // flicker against each other as the view moves (depth precision), which is what the first version did
  const scrM = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(2.1, 2.1, 2.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); dayCol(scrM.color, new THREE.Color(1.25, 1.25, 1.25)); // glows at night, readable by day
  add(new THREE.PlaneGeometry(W, H), scrM, g, 0, H / 2, .65, 0, 0, 0, false);
  add(new THREE.BoxGeometry(W + .9, .45, .5), steel, g, 0, H + .22, .45, 0, 0, 0, false); add(new THREE.BoxGeometry(W + .9, .45, .5), steel, g, 0, -.22, .45, 0, 0, 0, false); // bezel lips above and below the screen
  add(new THREE.BoxGeometry(W, .25, 1.4), steel, g, 0, -.4, .55, 0, 0, 0, false);                                 // catwalk
  [-.32, .32].forEach(f => add(new THREE.CylinderGeometry(.45, .55, 27, 10), steel, g, f * W, -13.5, -.1, 0, 0, 0, false)); // legs down to the roof
  add(new THREE.BoxGeometry(W * .7, .5, .5), steel, g, 0, -6, -.1, 0, 0, 0, false);
  drawBillboard();
}
function drawBillboard() { // the frame on screen, with the next one wiping in from the top while it changes
  const cv = BB.cv, g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const paint = (f, clipTop, clipBot) => {
    g.save(); g.beginPath(); g.rect(0, clipTop, W, clipBot - clipTop); g.clip();
    g.fillStyle = '#050403'; g.fillRect(0, clipTop, W, clipBot - clipTop);
    const lines = f.lines, n = lines.length, ar = s => /[\u0600-\u06FF]/.test(s);
    lines.forEach((t, k) => {
      const small = f.contact && k === 0, size = small ? 40 : n === 1 ? 150 : 106;
      g.font = ar(t) && !small ? `600 ${size * .8}px "IBM Plex Sans Arabic"` : `${size}px VT323`;
      let s = size; while (g.measureText(t).width > W - 50 && s > 20) { s -= 4; g.font = ar(t) && !small ? `600 ${s * .8}px "IBM Plex Sans Arabic"` : `${s}px VT323`; }
      g.fillStyle = f.contact ? (small ? '#9fd8ff' : '#ffffff') : k ? '#ffd27a' : '#ffb347';
      g.shadowColor = g.fillStyle; g.shadowBlur = 10; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = ar(t) ? 'rtl' : 'ltr';
      const y = n === 1 ? H / 2 : f.contact ? (small ? H * .24 : H * .63) : H * (k ? .72 : .3);
      g.fillText(t, W / 2, y); g.direction = 'ltr';
    });
    g.restore();
  };
  const cut = Math.round(H * BB.wipe);
  paint(bbFrames[BB.next], 0, cut); if (cut < H) paint(bbFrames[BB.i], cut, H);
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y + 3, W, 1); // LED rows
  if (cut > 0 && cut < H) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, cut - 2, W, 3); }
  BB.tex.needsUpdate = true;
}
function stepBillboard(dt) {
  if (BB.wipe < 1) { BB.wipe = Math.min(1, BB.wipe + dt / .35); if (BB.wipe === 1) BB.i = BB.next; drawBillboard(); return; }
  BB.t += dt; if (BB.t < bbFrames[BB.i].hold) return;
  BB.t = 0; BB.next = (BB.i + 1) % bbFrames.length; BB.wipe = 0;
}
function pickBillboard(x, y) { mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); return ray.intersectObject(OBJ.billboard, true).length ? 'billboard' : null; }
ACTION.billboard = () => { location.href = `mailto:${BILLBOARD.email}?subject=${encodeURIComponent(BILLBOARD.subject)}`; };
