// src/45-billboard.js · Easter egg: an LED billboard on a roof over the old town, offering ad space (BILLBOARD in 01-content.js). Click it
// in the window view to email. After it come the last steps of the city: all its small lights, and joining what can be drawn together.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the billboard ───────────────────────── */
const BB = { i: 0, next: 0, t: 0, wipe: 1, tex: null }; // i: frame on screen (ads and the contact card alternate), wipe: 0→1 while changing
const bbFrames = BILLBOARD.ads.flatMap(ad => [{ lines: ad, hold: 3.2 }, { lines: BILLBOARD.contact, hold: 2.6, contact: true }]);
part(() => {
  const W = 28, H = 10; BB.tex = ctex(640, Math.round(640 * H / W), () => { }); BB.cv = BB.tex.image;
  const g = group('billboard', outside); GROUPS.pop(); g.position.set(118, GY + 27, -262); g.rotation.y = Math.atan2(-118, 262); // on a roof, turned to face the room
  const steel = plainM('#33363b'), box = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel); o.position.set(x, y, z); g.add(o); };
  box(W + .9, H + .9, .6, 0, H / 2, -.05); box(W + .9, .45, .5, 0, H + .22, .45); box(W + .9, .45, .5, 0, -.22, .45); box(W, .25, 1.4, 0, -.4, .55); box(W * .7, .5, .5, 0, -6, -.1); // cabinet, lips above and below the screen, catwalk, brace
  [-.32, .32].forEach(f => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, 27, 10), steel); o.position.set(f * W, -13.5, -.1); g.add(o); }); // legs down to the roof
  // the screen stands 40 cm proud of the cabinet and is pulled forward in depth: ~280 m away, surfaces closer than ~10 cm flicker against each other
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W, H), outM({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { tex: { value: BB.tex } }, fragmentShader: `uniform sampler2D tex; void main(){ gl_FragColor=air(texture2D(tex,vL.xy/vec2(${W}.,${H}.)+.5).rgb*mix(1.7,1.15,day)+.004,vW); }` }));
  scr.position.set(0, H / 2, .65); g.add(scr); drawBillboard(); CITYFX.push((t, dt, raw) => stepBillboard(raw));
});
function drawBillboard() { // the frame on screen, with the next one wiping in from the top while it changes
  const cv = BB.cv, g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const paint = (f, clipTop, clipBot) => {
    g.save(); g.beginPath(); g.rect(0, clipTop, W, clipBot - clipTop); g.clip();
    g.fillStyle = '#050403'; g.fillRect(0, clipTop, W, clipBot - clipTop);
    const lines = f.lines, n = lines.length, ar = s => /[\u0600-\u06FF]/.test(s);
    lines.forEach((t, k) => {
      const small = f.contact && k === 0; let s = small ? 44 : n === 1 ? 140 : 104; const font = () => { g.font = `${small ? 500 : 700} ${s}px Handjet`; };
      font(); while (g.measureText(t).width > W - 50 && s > 20) { s -= 4; font(); }
      g.fillStyle = f.contact ? (small ? '#9fd8ff' : '#ffffff') : k ? '#ffd27a' : '#ffb347'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = ar(t) ? 'rtl' : 'ltr';
      g.fillText(t, W / 2, n === 1 ? H / 2 : f.contact ? (small ? H * .24 : H * .63) : H * (k ? .72 : .3)); g.direction = 'ltr';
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
function pickBillboard(x, y) { aimAt(x, y); return ray.intersectObject(OBJ.billboard, true).length ? 'billboard' : null; } // (34)
ACTION.billboard = () => { location.href = `mailto:${BILLBOARD.email}?subject=${encodeURIComponent(BILLBOARD.subject)}`; };

/* ───────────────────────── the last steps ───────────────────────── */
part(() => { // the city's small lights, all in one cloud of points
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(LIGHTS.p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(LIGHTS.c, 4));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...GLINT, uniforms: { ...U, scale: ptScaleU },
    vertexShader: `attribute vec4 aC; uniform float scale,uDay; varying vec3 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float s=aC.w*scale/-mv.z; gl_PointSize=clamp(s,1.6,16.); vC=aC.rgb*(1.-uDay)*(.12+.88*exp(mv.z*.0009))*min(1.,.35+s*.4); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*(exp(-d*d*40.)+.30*exp(-d*d*11.)),1.); }` }));
  pts.frustumCulled = false; pts.renderOrder = 20; outside.add(pts); DAYFX.push(k => { pts.visible = k < 1; });
});
part(() => { // what's painted the same colour becomes one mesh, then nothing out there moves by itself any more
  outside.updateMatrixWorld(true); const by = new Map(), v = new THREE.Vector3();
  outside.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.join) by.set(o.material, [...(by.get(o.material) ?? []), o]); });
  for (const [mat, list] of by) {
    const P = [], N = [], I = []; for (const o of list) {
      const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, b = P.length / 3; _nm.extractRotation(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { P.push(...v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); N.push(...v.fromBufferAttribute(n, i).applyMatrix4(_nm)); }
      const x = o.geometry.index; for (let i = 0; i < (x ? x.count : p.count); i++) I.push(b + (x ? x.array[i] : i)); if (o.parent !== OBJ.billboard) { o.removeFromParent(); o.geometry.dispose(); } else o.visible = false; // (the billboard's own parts stay, unseen, for the pointer)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; outside.add(m);
  }
  outside.updateMatrixWorld(true); outside.traverse(o => { if (!o.isGroup && !o.renderOrder) o.renderOrder = 10; }); outside.matrixWorldAutoUpdate = false; // (drawn after the room, so what the walls hide costs nothing)
});
