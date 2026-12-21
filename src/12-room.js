// src/12-room.js · The room: limewashed walls, the window in its sea-green frame with a roshan lattice over it, the sill, the
// linen curtain and the walnut desk.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── room ───────────────────────── */
// The desk top, the wall round the window and the sill are big and flat, so their light comes as pictures (light.webp, a tile per
// light) rather than from their corners, together with a picture of the surface: walnut or limewash, mapped by position.
const woodT = itex('room/walnut.webp', { rep: [1, 1] }), limeT = itex('room/lime.webp', { rep: [1, 1] });
const lightT = itex('room/light.webp', { srgb: false });
const LIGHT_TILES = [0, 1, 2].map(() => [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0))); // where in it each surface (wall, sill, desk) finds each light (from light.bin, 35); empty: the corners' own light
const FLAT = `
uniform sampler2D tex,lm; uniform vec4 uT[4]; uniform vec4 uAt; uniform vec3 uTint; varying vec3 vP,vN; varying vec4 vC,vL; varying vec2 vS,vUv;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP);
#ifdef WALL
  vec2 p=vP.xy; float a=texture2D(tex,p*.43+.13).r, b=texture2D(tex,p.yx*1.31).r, f=texture2D(tex,p*4.1).r;
  float g=(a-.5)*.42+(b-.5)*.2+(f-.5)*.16; vec3 alb=uTint*(1.+g); float r=.93;
#else
  vec2 p=vP.xz; vec3 w=texture2D(tex,vec2(p.x/2.4+.5,p.y/.95+.574)).rgb;
  vec3 alb=w*uTint; float r=mix(.30,.46,w.r*1.6);
#endif
  vec2 q=clamp((p-uAt.xy)/uAt.zw,.002,.998); vec4 L=uT[0].z>0.?vec4(texture2D(lm,uT[0].xy+q*uT[0].zw).r,texture2D(lm,uT[1].xy+q*uT[1].zw).r,texture2D(lm,uT[2].xy+q*uT[2].zw).r,texture2D(lm,uT[3].xy+q*uT[3].zw).r):vL;
  if(max(vN.y,vN.z)<.93) L=vL; // (the rounded edges keep the light of their corners)
  gl_FragColor=show(lit(vP,N,V,alb,r,0.,L),1.);
}`;
const flatU = (tex, tint, at, k) => ({ tex: { value: tex }, lm: { value: lightT }, uT: { value: LIGHT_TILES[k] }, uTint: { value: new THREE.Color(...tint) }, uAt: { value: new THREE.Vector4(...at) } });
const flatSurface = (o, k, tex, tint, at) => { o.material = new THREE.ShaderMaterial({ defines: k ? {} : { WALL: 1 }, uniforms: { ...U, ...flatU(tex, tint, at, k) }, vertexShader: VERT, fragmentShader: SHOW + LIGHT + FLAT }); o.userData.flat = true; return live(o); };
const VIEW_AT = [-.66, -.26, 1.26, .72].map(v => v.toFixed(3)); // the part of the view that picture shows, as slopes: left, bottom, width, height (tools/stills.mjs draws the same)
const LIME = '#cdb79c', SEA = '#1f625d', TEAK = '#6b4128';

part(() => {
  const g = group('room'), wall = group('wall', g);
  // the back wall as one sheet with the window cut out of it
  const xs = [...cutsOf(4.4 - 2 * WX, .16).slice(0, -1).filter(v => v < 0).map(v => v - WX), ...cutsOf(2 * WX, .1), ...cutsOf(4.4 - 2 * WX, .16).filter(v => v > 0).map(v => v + WX)], ys = [...cutsOf(WB, .15).map(v => v + WB / 2), ...cutsOf(WT - WB, .1).slice(1).map(v => v + (WB + WT) / 2), ...cutsOf(3 - WT, .15).slice(1).map(v => v + (3 + WT) / 2)];
  const P = [], N = [], Q = [], I = []; ys.forEach(y => xs.forEach(x => { P.push(x, y, WZ); N.push(0, 0, 1); Q.push(x, y); }));
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2; if (Math.abs(mx) < WX && my > WB && my < WT) continue; const a = j * xs.length + i, b = a + xs.length; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sheet.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); sheet.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); sheet.setIndex(I);
  flatSurface(add(sheet, stdM(LIME, .93), wall), 0, limeT, [.60, .49, .375], [-1.45, .72, 2.9, 1.5]); // (uAt: the part of the wall light.webp covers: x, y, width, height)
  // the window's reveals, the other walls, the floor and the ceiling
  const lime = stdM(LIME, .93), side = (w, h, x, y, z, rx, ry, m = lime, s = .3) => add(PL(w, h, s), m, g, x, y, z, rx, ry);
  side(WTH, WT - WB, -WX, (WB + WT) / 2, WZ - WTH / 2, 0, Math.PI / 2, lime, .06); side(WTH, WT - WB, WX, (WB + WT) / 2, WZ - WTH / 2, 0, -Math.PI / 2, lime, .06); side(2 * WX, WTH, 0, WT, WZ - WTH / 2, Math.PI / 2, 0, lime, .08);
  side(4, 3, -2.2, 1.5, 1.4, 0, Math.PI / 2); side(4, 3, 2.2, 1.5, 1.4, 0, -Math.PI / 2); side(4.4, 4, 0, 0, 1.4, -Math.PI / 2, 0, stdM('#3a2a20', .8)); side(4.4, 4, 0, 3, 1.4, Math.PI / 2, 0, stdM('#b9a68e', .95));
});
part(() => {
  // the frame: two casements under a lattice, painted the sea-green of the old town's roshans
  const g = group('frame', OBJ.room), sea = stdM(SEA, .42), dark = stdM('#184e4b', .45), fz = WZ - .07, ft = .05;
  const bar = (w, h, d, x, y, z = fz, m = sea) => add(RB(w, h, d, .005, 1, .05), m, g, x, y, z);
  bar(2 * WX, ft, .075, 0, WB + ft / 2); bar(2 * WX, ft, .075, 0, WT - ft / 2); bar(ft, WT - WB, .075, -WX + ft / 2, (WB + WT) / 2); bar(ft, WT - WB, .075, WX - ft / 2, (WB + WT) / 2);
  bar(.052, 1.78 - WB, .066, 0, (WB + 1.78) / 2); bar(2 * WX - .06, .05, .07, 0, 1.78);
  [-1, 1].forEach(s => { const c = s * WX / 2; bar(.022, 1.78 - WB - .06, .04, s * .045, (WB + 1.78) / 2, fz + .004, dark); bar(.022, 1.78 - WB - .06, .04, s * (WX - .06), (WB + 1.78) / 2, fz + .004, dark); bar(WX - .1, .02, .036, c, WB + .062, fz + .004, dark); bar(WX - .1, .02, .036, c, 1.744, fz + .004, dark); bar(WX - .1, .016, .03, c, 1.35, fz + .002, dark); });
  [-1, 1].forEach(s => { add(RB(.012, .06, .012, .004), stdM('#c79a4a', .3, 1), g, s * .012 + s * .004, 1.33, fz + .042); add(RB(.012, .012, .03, .004), stdM('#c79a4a', .3, 1), g, s * .016, 1.33, fz + .045); }); // the casements' brass handles
  // the lattice: turned spindles on a grid, drawn in the shader so it stays crisp from across the room and up close
  const lat = add(PL(2 * WX - .1, WT - 1.78 - .06, .08), sea, g, 0, (1.80 + WT - .045) / 2, fz + .008); live(lat);
  lat.material = new THREE.ShaderMaterial({ uniforms: U, transparent: true, vertexShader: VERT, fragmentShader: SHOW + LIGHT + `varying vec3 vP,vN; varying vec4 vC,vL; varying vec2 vS,vUv;
    void main(){ vec2 p=vec2(vP.x,vP.y-1.805)/.0262, c=abs(fract(p)-.5), d=abs(fract(p+.5)-.5); float px=max(fwidth(p.x),.002);
      float knob=length(fract(p)-.5)-.27, rod=min(c.x,c.y)-.085-.05*cos(max(c.x,c.y)*12.6), s=min(knob,rod); float a=1.-smoothstep(-px*.5,px*.5+.01,s);
      vec2 g=(fract(p)-.5); vec3 N=normalize(vec3(knob<rod?g*2.6:(c.x<c.y?vec2(g.x*9.,0.):vec2(0.,g.y*9.)),1.)); vec3 V=normalize(cameraPosition-vP);
      if(a<.02) discard; gl_FragColor=show(lit(vP,N,V,vC.rgb*(.55+.45*smoothstep(0.,-.12,s)),.45,0.,vL),a); }` }); lat.renderOrder = 45; lat.userData.flat = true;
});
part(() => {
  const g = OBJ.room, fz = WZ - .07;
  // the glass, a little fogged along the bottom (the night outside is warmer than the room), all but clear by day
  const fog = new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP=position+vec3(0.,1.35,0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: SHOW + `uniform float k; varying vec3 vP; float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash1(i),hash1(i+vec2(1.,0.)),f.x),mix(hash1(i+vec2(0.,1.)),hash1(i+1.),f.x),f.y); }
      void main(){ float y=(vP.y-.94)/.84, e=1.-smoothstep(0.,.07,min(.80-abs(vP.x),abs(vP.x)-.02)), n=n2(vP.xy*9.)*.6+n2(vP.xy*31.)*.4; float a=(.50*exp(-y*7.)+.16*e*(1.-y))*smoothstep(.12,.75,n+.35*exp(-y*4.))+.035; a*=k*mix(1.,.35,uDay);
        gl_FragColor=show(mix(vec3(.50,.34,.33),vec3(.9,1.,1.1),uDay),a); }` });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(2 * WX - .1, 1.78 - WB - .06), fog); gl.position.set(0, 1.35, fz + .002); gl.renderOrder = 50; gl.userData.nopick = true; g.add(gl); OBJ.fogU = fog.uniforms.k;
  const wg = group('window'), wp = new THREE.Mesh(new THREE.PlaneGeometry(2 * WX, WT - WB), HOLD); wp.position.set(0, (WB + WT) / 2, fz + .04); wp.visible = false; wg.add(wp); // (unseen: what the pointer hits)
  pickable('window', 'window');
  // the sill
  const sill = group('sill', g); flatSurface(add(RB(2 * WX + .2, .035, .2, .008, 2, .06), stdM(TEAK, .42), sill, 0, WB - .005, WZ + .03), 1, woodT, [1.02, .98, .95], [-.95, WZ - .07, 1.9, .2]);
  // the curtain, drawn back to the right, and its brass rod
  const cg = new THREE.PlaneGeometry(.55, 1.95, 72, 18), p = cg.attributes.position, wave = (x, y) => Math.sin(x * 46 + y * .25) * (.020 + .006 * (y + .97)) + Math.sin(x * 13 + 1) * .012 + Math.sin(x * 97) * .003;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (1 - .10 * Math.exp(-((y + .15) ** 2) * 3)) + .02 * Math.exp(-((y + .15) ** 2) * 3)); p.setZ(i, wave(x, y)); } cg.computeVertexNormals();
  add(two(cg), stdM('#c9b899', .96), group('curtain', g), 1.04, 1.14, WZ + .075);
  add(new THREE.CylinderGeometry(.011, .011, 2.6, 12, 24), stdM('#b98a3e', .32, 1), g, .1, 2.125, WZ + .08, 0, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(.017, .0028, 6, 16), stdM('#b98a3e', .32, 1), g, .80 + i * .062, 2.122, WZ + .08, 0, Math.PI / 2, 0);
});
part(() => {
  // The view: until the live city has been built (40 to 45) and on devices that do without it, a picture of it (room/view-night.webp and
  // view-day.webp, drawn by tools/stills.mjs) hangs behind the window. It's looked up by direction, so it stays put like the far thing it is.
  const u = { ...U, a: { value: 1 }, pn: { value: null }, pd: { value: null }, got: { value: new THREE.Vector2(0, 0) } };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D pn,pd; uniform vec2 got,uRes; uniform float a,uDay; varying vec3 vP; void main(){ vec3 d=vP-cameraPosition; vec2 t=(d.xy/-d.z-vec2(${VIEW_AT.slice(0, 2)}))/vec2(${VIEW_AT.slice(2)});
      vec3 n=mix(vec3(.62,.36,.30),vec3(.10,.13,.31),smoothstep(.3,1.,t.y)), k=mix(vec3(.80,.86,.88),vec3(.42,.63,.90),smoothstep(.3,1.,t.y)); vec2 q=gl_FragCoord.xy/uRes-.5;
      if(got.x>0.) n=mix(n,texture2D(pn,t).rgb,got.x); if(got.y>0.) k=mix(k,texture2D(pd,t).rgb,got.y); gl_FragColor=vec4(mix(n,k,uDay)*(1.-dot(q,q)*.42),a); }` }));
  o.position.set(0, 2, -60); o.renderOrder = 30; o.frustumCulled = false; o.userData.nopick = true; scene.add(o); OBJ.pano = o;
  const load = (day, first) => { const k = day ? 'pd' : 'pn'; if (u[k].value || !o.visible) return; u[k].value = itex(`room/view-${day ? 'day' : 'night'}.webp`, { srgb: false, later: !first, then: () => { u.got.value[day ? 'y' : 'x'] = 1; } }); };
  OBJ.panoFor = load; load(DAY.t, true);
});
part(() => { // the desk
  const g = group('desk', OBJ.room), teak = stdM(TEAK, .55);
  flatSurface(add(RB(2.4, .045, .95, .014, 3, .045), stdM(TEAK, .42), g, 0, D - .0225, -.07), 2, woodT, [1, 1, 1], [-1.2, -.545, 2.4, .95]);
  const under = OBJ.room; add(BX(2.3, .15, .02, .12), teak, under, 0, D - .125, .37); add(BX(.05, D - .05, .85, .12), teak, under, -1.15, (D - .05) / 2, -.07); add(BX(.05, D - .05, .85, .12), teak, under, 1.15, (D - .05) / 2, -.07);
});
