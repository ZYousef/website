// src/11-materials.js · The room's light and its shaders, the shapes things are built from (RB, BX, two), and settle(), which
// turns the parts of an object into one mesh and gives it its baked light.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the room's light ───────────────────────── */
// Nothing in the room is lit while it runs: how much of each light reaches every point was worked out beforehand, bounces and
// soft shadows included (tools/bake.py, Blender), and comes with the page as assets/room/light.bin and light.avif. For each point
// that's four numbers: the desk lamp, the window (sky), the sun through the lattice, and how open the spot is (AO). The shader
// only multiplies them by the lights' colours, so the lamp, the TV and day/night can still be switched and faded.
// When something has moved or changed since the last bake its numbers don't fit any more, and it gets a rough estimate instead
// (guessLight): everything still works, only less refined, until tools/bake.py is run again.
const LAMP = { p: new THREE.Vector3(-.3756, 1.1664, -.056), d: new THREE.Vector3(.1, -1, .55).normalize(), on: { value: 1 } }; // the bulb and where the shade points (the lamp is built to match, 21)
const TVF = { x: 0, y: D + .06 + .215, z: -.2 + .183 }; // the middle of the TV's screen
const crtOn = { value: 1 }, crtC = { value: new THREE.Color(.10, .42, .5) }; // how bright the TV is, and the colour it throws on the desk
const lightK = { value: new THREE.Vector4(1, 1, 1, 1) }; // the brightest value of each channel in the bake (the numbers are stored 0 to 1, as square roots)
const eyeU = { value: 1 }; // how wide the eye is open: up close on something in a dark corner it adapts (eyeFor, 30)
const U = { uTime: timeU, uEye: eyeU, uDay: dayU, uRes: resU, uLamp: LAMP.on, uCrt: crtOn, uCrtC: crtC, uK: lightK, uLP: { value: LAMP.p }, uLD: { value: LAMP.d } };

// What every shader shares: the film curve (AgX with a little punch), a soft vignette, and a dither so dark gradients don't band.
// show() takes linear light and returns the pixel; every fragment shader in src/ ends with it.
const SHOW = `
#define TEX(t,p) texture2D(t,vec2((p).x,1.-(p).y))
uniform float uTime,uDay,uEye; uniform vec2 uRes;
float hash1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 film(vec3 c){
  c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*max(c,0.);
  c=clamp((log2(max(c,1e-7))+12.47393)/16.5,0.,1.); vec3 a=c*c,b=a*a;
  c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  c=pow(max(c,0.),vec3(1.18)); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.3);
  return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;
}
vec4 show(vec3 c,float a){
  vec2 q=gl_FragCoord.xy/uRes-.5; c*=uEye*mix(1.5,1.15,uDay)*(1.-dot(q,q)*.62);
  return vec4(clamp(film(c),0.,1.)+(hash1(gl_FragCoord.xy)-.5)/200.,a);
}`;

// The light at a point, and what a shiny surface there mirrors. There's no environment map: the few things worth seeing in a
// reflection are worked out in place, the window with its bars, the TV's front, the lamp and the dim room around them.
const LIGHT = `
uniform float uLamp,uCrt; uniform vec3 uCrtC,uLP,uLD; uniform vec4 uK;
float inBox(vec2 p,vec2 c,vec2 h,float b){ vec2 s=smoothstep(vec2(b),vec2(-b),abs(p-c)-h); return s.x*s.y; }
vec3 windowC(float y){ // what the window shows, from its sill (0) to its top (1), as a colour to light by
  vec3 n=mix(vec3(.95,.50,.30),vec3(.42,.30,.44),smoothstep(0.,.45,y)); n=mix(n,vec3(.10,.15,.36),smoothstep(.35,1.,y));
  return mix(n*.8,mix(vec3(1.5,1.42,1.28),vec3(.85,1.25,1.75),smoothstep(.05,.9,y))*1.25,uDay);
}
vec3 mirror(vec3 P,vec3 R,float r){ // the room as seen from P in direction R; r blurs it
  float up=R.y*.5+.5; vec3 c=mix(mix(vec3(.030,.020,.016),vec3(.07,.055,.055),up),mix(vec3(.16,.13,.11),vec3(.55,.52,.48),up),uDay);
  c+=vec3(1.,.55,.27)*.22*uLamp*exp(-dot(P+R*.9-vec3(-.45,1.05,-.55),P+R*.9-vec3(-.45,1.05,-.55))*1.6); // the wall lit by the lamp
  if(R.z<-.01){
    float t=(${WZ.toFixed(2)}-P.z)/R.z; if(t>0.){ vec2 h=P.xy+R.xy*t; float b=.008+r*r*t*1.5+r*.02, y=clamp((h.y-${WB.toFixed(2)})/${(WT - WB).toFixed(2)},0.,1.);
      float w=inBox(h,vec2(0.,${((WB + WT) / 2).toFixed(3)}),vec2(.80,.49),b);
      w*=1.-(1.-smoothstep(.02-b,.026+b,abs(h.x)))*.9; w*=1.-(1.-smoothstep(.014-b,.022+b,abs(h.y-1.78)))*.9;
      c=mix(c,windowC(y),w); }
    float s=(${TVF.z.toFixed(3)}-P.z)/R.z; if(s>0.){ vec2 h=P.xy+R.xy*s; float b=.006+r*r*s*1.3+r*.015;
      c=mix(c,vec3(.10,.085,.07)*mix(.5,3.,uDay),inBox(h,vec2(0.,${(D + .06 + .185).toFixed(3)}),vec2(.215,.18),b));
      c+=uCrtC*uCrt*1.7*inBox(h,vec2(0.,${TVF.y.toFixed(3)}),vec2(.15,.112),b*1.4); }
  }
  return c;
}
float lattice(vec3 P){ // the sun comes through a lattice in the west wall, out of the picture on the left: its pattern where the beam meets P
  vec3 S=vec3(-.7204,.5003,.4803); vec3 H=P+S*((-2.2-P.x)/S.x); vec2 q=vec2(H.z,H.y);
  float w=inBox(q,vec2(.94,2.3),vec2(.92,.95),.03); vec2 k=q*13.; float m=sin(k.x)*sin(k.y), n=cos((k.x+k.y)*.5)*cos((k.x-k.y)*.5);
  return w*smoothstep(-.35,.55,m+n*.55)*(.55+.45*smoothstep(.02,.06,abs(q.x-.94)));
}
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 alb,float r,float metal,vec4 L){
  L*=L; float ao=L.w; vec3 e=uK.xyz*L.xyz;
  vec3 ld=uLP-P; float d2=dot(ld,ld); vec3 l=ld*inversesqrt(d2);
  vec3 E=mix(vec3(1.,.47,.20),vec3(1.,.70,.42),smoothstep(.0,.45,e.x))*e.x*uLamp*1.9;             // the lamp: bounced light is redder
  E+=mix(vec3(.62,.52,.86)*.85,vec3(1.02,1.12,1.25)*2.3,uDay)*e.y;                                  // the window
  E+=vec3(1.,.83,.60)*5.2*uDay*e.z*lattice(P);                                                      // the sun
  vec3 tv=vec3(${TVF.x.toFixed(1)},${TVF.y.toFixed(3)},${TVF.z.toFixed(3)})-P; float t2=dot(tv,tv); tv*=inversesqrt(t2);
  E+=uCrtC*uCrt*.075*max(0.,-tv.z)*(max(0.,dot(N,tv))*.85+.15)/(t2+.03)*ao;                         // the TV
  E+=mix(vec3(.066,.050,.058),vec3(.42,.38,.33),uDay)*ao*(.75+.25*N.y);                             // whatever is left in the room
  vec3 c=alb*(1.-metal)*E;
  vec3 R=reflect(-V,N); float nv=clamp(dot(N,V),0.,1.); vec3 f0=mix(vec3(.04),alb,metal), F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);
  float so=clamp(pow(nv+ao,exp2(-12.*r-1.))-1.+ao,0.,1.);
  c+=F*so*mix(mirror(P,R,r),E*.8,smoothstep(.45,.9,r));
  float a=r*r+.012, vis=clamp(e.x*3.*d2,0.,1.); vec3 H=normalize(l+V); float nh=max(0.,dot(N,H)), q=nh*nh*(a*a-1.)+1.; // the lamp's own highlight
  c+=F*vec3(1.,.74,.46)*uLamp*vis*smoothstep(.45,.75,dot(-l,uLD))*max(0.,dot(N,l))*min(a*a/(q*q),60.)*.035/d2;
  return c;
}`;

const VERT = `
attribute vec4 aC,aS,aL; varying vec3 vP,vN; varying vec4 vC,vL; varying vec2 vS,vUv;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vC=vec4(aC.rgb*aC.rgb,aC.a); vS=aS.xy; vL=aL; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `
varying vec3 vP,vN; varying vec4 vC,vL; varying vec2 vS,vUv;
uniform sampler2D map,emap; uniform float kind,mK,eK; uniform vec4 uT[4],uAt; uniform vec3 uTint;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP), alb=vC.rgb, own=vec3(0.); vec4 L=vL; float r=vS.x, a=1.;
  if(kind<.5){ // an object: the corners' colour, under a picture (map) and with one that glows by itself (emap) if it has them
    vec2 q=uAt.xy+vec2(vUv.x,1.-vUv.y)*uAt.zw; vec4 t=texture2D(map,q); alb*=mix(vec3(1.),t.rgb,mK); a=mix(1.,t.a,mK); own=vC.rgb*vC.a*vC.a*40.+texture2D(emap,q).rgb*eK; // (uAt: which part of the picture)
  } else if(kind<2.5){ // the walnut and the limewash: a picture of the surface laid over it by position, and its light from another
    vec2 p=kind<1.5?vP.xz:vP.xy;
    if(kind<1.5){ vec3 w=TEX(map,vec2(p.x/2.4+.5,p.y/.95+.574)).rgb; alb=w*uTint; r=mix(.30,.46,w.r*1.6); }
    else alb=uTint*(1.+(TEX(map,p*.43+.13).r-.5)*.42+(TEX(map,p.yx*1.31).r-.5)*.2+(TEX(map,p*4.1).r-.5)*.16);
    if(uT[0].z>0.){ vec2 q=clamp((p-uAt.xy)/uAt.zw,.002,.998); vec4 l=vec4(TEX(emap,uT[0].xy+q*uT[0].zw).r,TEX(emap,uT[1].xy+q*uT[1].zw).r,TEX(emap,uT[2].xy+q*uT[2].zw).r,TEX(emap,uT[3].xy+q*uT[3].zw).r);
      if(max(vN.y,vN.z)>=.93) L=l; } // (the rounded edges keep the light of their corners)
  } else { // the roshan lattice: turned spindles on a grid, drawn here so they stay crisp from across the room and up close
    vec2 p=vec2(vP.x,vP.y-1.805)/.0262, g=fract(p)-.5, c=abs(g); float px=max(fwidth(p.x),.002), knob=length(g)-.27, rod=min(c.x,c.y)-.085-.05*cos(max(c.x,c.y)*12.6), s=min(knob,rod);
    N=normalize(vec3(knob<rod?g*2.6:(c.x<c.y?vec2(g.x*9.,0.):vec2(0.,g.y*9.)),1.)); alb*=.55+.45*smoothstep(0.,-.12,s); a=1.-smoothstep(-px*.5,px*.5+.01,s);
  }
  gl_FragColor=show(lit(vP,N,V,alb,r,vS.y,L)+own,a);
}`;
// The one material of everything in the room that's lit, so the graphics chip has a single big shader to get ready: colour,
// roughness and light come with the corners. k: what an object adds to that (map, emap, eK: how bright), or, for the few big
// surfaces (12), which kind it is and the rest of the numbers above.
const NO_TILES = [0, 1, 2, 3].map(() => new THREE.Vector4()), picU = p => p?.u ?? { value: p ?? null }, picAt = p => p?.at ?? [0, 0, 1, 1]; // (a picture is a texture or, from labelTex (10), a part of the one with all the labels)
const roomMat = (k = {}, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, kind: { value: k.kind ?? 0 }, map: picU(k.map), mK: { value: k.map ? 1 : 0 }, emap: picU(k.emap), eK: { value: k.emap ? k.eK ?? 1 : 0 },
  uT: { value: k.tiles ?? NO_TILES }, uAt: { value: new THREE.Vector4(...k.at ?? picAt(k.map ?? k.emap)) }, uTint: { value: new THREE.Color(...k.tint ?? [1, 1, 1]) } }, vertexShader: VERT, fragmentShader: SHOW + LIGHT + FRAG, ...o });
const wear = (m, key, p) => { m.uniforms[key] = picU(p); m.uniforms.uAt.value.set(...picAt(p)); }; // another picture for something that has one
const PLAIN = roomMat(), HOLD = PLAIN; // (HOLD: what a part wears until settle() dresses it)
const CORNERS = speck({ position: [3], normal: [4, Int8Array], uv: [2], aC: [4, Uint8Array], aS: [4, Uint8Array], aL: [4, Uint8Array] }); // (what settle() gives the corners of every shape: all the same, or the chip would get this shader ready once for each kind)
early(PLAIN, CORNERS);
// a flat colour that isn't lit (LEDs, the bulb); m.color is its colour, brighter than 1 allowed
function flatM(color, o = {}) {
  const c = new THREE.Color(...[].concat(color)), m = new THREE.ShaderMaterial({ uniforms: { ...U, c: { value: c }, a: { value: o.opacity ?? 1 } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: SHOW + 'uniform vec3 c; uniform float a; void main(){ gl_FragColor=show(c,a); }', transparent: (o.opacity ?? 1) < 1, depthWrite: (o.opacity ?? 1) >= 1 });
  m.color = c; return m;
}
// Clear things (the carafe, the glass over the diplomas, the TV's front): nothing but their reflections, laid over what's behind
function glassM(rough = .1, tint = .05, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: 1 }, tint: { value: tint }, rough: { value: rough }, boost: { value: o.boost ?? 1 } }, transparent: true, depthWrite: false, side: o.side ?? THREE.FrontSide,
    vertexShader: 'varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: SHOW + LIGHT + `varying vec3 vP,vN; uniform float k,tint,rough,boost; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float f=.04+.96*pow(1.-max(0.,dot(N,V)),5.);
      vec3 l=uLP-vP; float d2=dot(l,l); l*=inversesqrt(d2); float h=pow(max(0.,dot(N,normalize(l+V))),mix(900.,60.,rough));
      vec3 c=mirror(vP,R,rough)*f+vec3(1.,.74,.46)*uLamp*h*.6*smoothstep(.45,.75,dot(-l,uLD)); vec4 o=show(c*k*boost,1.); float a=clamp(max(o.r,max(o.g,o.b)),0.,1.); gl_FragColor=vec4(o.rgb/max(a,.02),max(a*.92,tint*k)); }` });
}
early(glassM()); early(flatM('#000'));

/* glows: the soft light in the air around the lamp, the TV and the small LEDs (all in one draw) */
const GLOWS = [], powU = { value: .7 }; // { p: world position, s: size in metres (or [w, h]), c: colour, k: 0 always · 1 with the lamp · 2 with the TV · 3 not by day · 4 the TV's power button, b: [speed, phase, share lit] to blink, z: how far it's pulled towards you }
const GLOWM = new THREE.ShaderMaterial({ uniforms: { ...U, uPow: powU }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  vertexShader: `attribute vec2 corner; attribute vec3 size,blink; attribute vec4 col; varying vec2 q; varying vec3 vC; uniform float uLamp,uCrt,uDay,uPow,uTime; void main(){ q=corner; float k=col.w; vC=col.rgb*(k<.5?1.:k<1.5?uLamp:k<2.5?uCrt:k<3.5?1.-uDay:uPow)*mix(1.,.45,uDay);
    if(blink.x>0.) vC*=sin(uTime*blink.x+blink.y)*.5+.5<blink.z?.18:1.; vec4 p=modelViewMatrix*vec4(position,1.); p.xy+=corner*size.xy; p.z+=size.z; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec2 q; varying vec3 vC; void main(){ float r=max(0.,1.-dot(q,q)); gl_FragColor=vec4(clamp(vC*(r*r*r*.55+pow(r,14.)*.45),0.,1.),1.); }` });
early(GLOWM, speck({ position: [3], corner: [2], size: [3], col: [4], blink: [3] }));
function glowMesh() {
  const n = GLOWS.length, at = (size, f) => { const a = new Float32Array(n * 4 * size); GLOWS.forEach((g, i) => { for (let k = 0; k < 4; k++) a.set(f(g, k), (i * 4 + k) * size); }); return new THREE.BufferAttribute(a, size); }, idx = [];
  for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', at(3, g => g.p.toArray())); geo.setAttribute('corner', at(2, (g, k) => [k & 1 ? 1 : -1, k & 2 ? 1 : -1]));
  geo.setAttribute('size', at(3, g => [...[].concat(g.s, g.s).slice(0, 2), g.z ?? .05])); geo.setAttribute('col', at(4, g => [...g.c, g.k ?? 0])); geo.setAttribute('blink', at(3, g => g.b ?? [0, 0, 1]));
  const m = new THREE.Mesh(geo, GLOWM); m.frustumCulled = false; m.renderOrder = 60; m.userData.nopick = true; scene.add(m); return m;
}

/* ───────────────────────── shapes ───────────────────────── */
// The light sits on the corners of the triangles, so big flat sides are cut into smaller squares (step, in metres) to hold it.
const cutsOf = (L, step) => { const n = Math.max(1, Math.round(L / step)), o = []; for (let i = 0; i <= n; i++) o.push(-L / 2 + L * i / n); return o; };
function boxOf(size, r, s, step) { // a box w × h × d with edges rounded by r in s steps
  const flat = size.map(L => L / 2 - r), cuts = flat.map(a => { const c = cutsOf(2 * a, step), e = []; for (let k = s; k >= 1; k--) e.push(-a - r * Math.tan(Math.PI / 4 * k / s)); return r ? [...e, ...c, ...e.map(v => -v).reverse()] : c; });
  const pos = [], nor = [], uv = [], idx = [];
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, A = cuts[u], B = cuts[v], base = pos.length / 3;
    for (const b of B) for (const a of A) {
      const c = [0, 0, 0], n = [0, 0, 0]; c[ax] = sg * flat[ax]; c[u] = Math.max(-flat[u], Math.min(flat[u], a)); c[v] = Math.max(-flat[v], Math.min(flat[v], b));
      n[ax] = sg * (r || 1); n[u] = a - c[u]; n[v] = b - c[v]; const l = Math.hypot(...n); for (let k = 0; k < 3; k++) { n[k] /= l; pos.push(c[k] + n[k] * r); nor.push(n[k]); } uv.push(a / size[u] + .5, b / size[v] + .5);
    }
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const p = base + j * A.length + i, q = p + 1, t = p + A.length, w = t + 1; sg > 0 ? idx.push(p, q, t, t, q, w) : idx.push(p, t, q, q, t, w); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const RB = (w, h, d, r = .004, s = r < .006 ? 1 : 2, step = .04) => boxOf([w, h, d], Math.min(r, w / 2.01, h / 2.01, d / 2.01), s, step);
const BX = (w, h, d, step = .04) => boxOf([w, h, d], 0, 0, step);
const PL = (w, h, step = .04) => new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / step)), Math.max(1, Math.round(h / step)));
function two(g) { // both sides of a thin surface (a shade, a paper filter): the back is the front turned over
  const n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index ? [...g.index.array] : [...Array(n).keys()], o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P], 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute([...N, ...[...N].map(v => -v)], 3));
  const J = []; for (let i = 0; i < I.length; i += 3) J.push(I[i] + n, I[i + 2] + n, I[i + 1] + n); o.setIndex([...I, ...J]); return o;
}

/* ───────────────────────── parts ───────────────────────── */
// stdM describes a surface: colour, roughness (0 polished to 1 chalky), metalness (0 or 1), and optionally a picture (map) or a
// picture that glows by itself (emissiveMap, with emissiveIntensity). Thin things seen from both sides need two() round their shape.
// add() puts a shape with such a surface into a group. Plain parts are only notes: once an object is complete, settle() joins
// them into one mesh per named group, so keep live() around anything that moves or changes by itself.
const stdM = (color, r = .6, m = 0, o = {}) => ({ c: new THREE.Color(color), r, m, ...o });
function add(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const own = mat.isMaterial, o = new THREE.Mesh(geo, own ? mat : HOLD); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (!own) o.userData.m = mat;
  parent.add(o); return o;
}
const live = o => { o.userData.live = true; return o; };
const _w = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _iv = new THREE.Matrix4(), _nm = new THREE.Matrix4();
function guessLight(p, n, out, o) { // no bake for this one: the four lights at world point p facing n, roughly
  const lx = LAMP.p.x - p.x, ly = LAMP.p.y - p.y, lz = LAMP.p.z - p.z, d2 = lx * lx + ly * ly + lz * lz + .002, d = Math.sqrt(d2);
  const cone = Math.min(1, Math.max(0, (-(lx * LAMP.d.x + ly * LAMP.d.y + lz * LAMP.d.z) / d - .5) / .28)), lamp = Math.max(0, (n.x * lx + n.y * ly + n.z * lz) / d) * cone * .16 / d2 + .035;
  let sky = 0; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .55 - p.x, y = 1.2 + (i > 2 ? .5 : 0) - p.y, z = Math.min(-.02, WZ - p.z), q = x * x + y * y + z * z; sky += Math.max(0, n.x * x + n.y * y + n.z * z) * -z / (q * q + .02); }
  const open = Math.min(1, .62 + .38 * n.y * .5 + Math.min(.3, Math.max(0, p.y - D) * 1.2));
  out[o] = Math.sqrt(Math.min(1, lamp)) * 255; out[o + 1] = Math.sqrt(Math.min(1, sky * .09 + .03)) * 255; out[o + 2] = Math.sqrt(Math.max(0, -.7204 * n.x + .5003 * n.y + .4803 * n.z)) * 255; out[o + 3] = Math.sqrt(open) * 255;
}
const SETTLED = []; // every lit mesh, with its name in the bake (tools/bake.mjs) and the checksum of its shape
const sumOf = a => { let h = 0; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ Math.round(a[i] * 2000), 16777619) >>> 0; return h; };
function dress(geo, mesh, key) { // makes room for the light on a finished geometry, which sits in the scene as `mesh`
  geo.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(geo.attributes.position.count * 4), 4, true)); SETTLED.push([key, mesh, sumOf(geo.attributes.position.array)]);
}
// The light itself (light.bin, read by 35), the last thing to go on, as it's usually the last to arrive. BAKE: { k: brightest values,
// g: { name: [first corner, how many, checksum, average lamp and window light] }, d: the four numbers per corner, t: the tiles of light.avif }.
// A shape that has changed since it was worked out gets a guess.
let BAKE = null;
function lightUp(bake) {
  BAKE = bake; if (bake) { lightK.value.fromArray(bake.k); bake.t.forEach(t => LIGHT_TILES[t[0]][t[1]].fromArray(t.slice(2))); }
  for (const [key, mesh, sum] of SETTLED) {
    const { position: P, normal: N, aL } = mesh.geometry.attributes, L = aL.array, n = P.count, b = bake?.g[key], fits = b && b[1] === n && b[2] === sum; let l = 0, w = 0;
    if (fits) { L.set(bake.d.subarray(b[0] * 4, (b[0] + n) * 4)); l = b[3]; w = b[4]; } else {
      mesh.updateWorldMatrix(true, false); _nm.extractRotation(mesh.matrixWorld); if (bake) (bake.stale ||= []).push(key);
      for (let i = 0; i < n; i++) { guessLight(_w.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld), _n.fromBufferAttribute(N, i).applyMatrix4(_nm), L, i * 4); l += L[i * 4] ** 2 / n / 65025; w += L[i * 4 + 1] ** 2 / n / 65025; }
    }
    aL.needsUpdate = true; mesh.userData.lit = [n, l * n * lightK.value.x, w * n * lightK.value.y]; // (what it gets from the lamp and the window altogether, for eyeFor in 30)
  }
}
let ZEROS = null; const noUV = n => ZEROS?.count >= n ? ZEROS : (ZEROS = new THREE.BufferAttribute(new Float32Array(Math.max(n, 6000) * 2), 2)); // (joined parts have no pictures: they share these)
const paint = (C, S, i, n, m) => { const e = m.glow ? Math.sqrt(Math.min(1, m.glow / 40)) : 0, c = [m.c.r, m.c.g, m.c.b].map(v => Math.sqrt(Math.min(1, v)) * 255); for (let k = i; k < i + n; k++) { C.set(c, k * 4); C[k * 4 + 3] = e * 255; S[k * 4] = m.r * 255; S[k * 4 + 1] = m.m * 255; } };
function settle(name) { // join a named group's plain parts, dress the rest, and register what the pointer can hit
  const g = OBJ[name], plain = [], own = []; g.updateWorldMatrix(true, true); _iv.copy(g.matrixWorld).invert();
  (function walk(o) { for (const c of o.children) { if (c.name && OBJ[c.name] === c) continue; const m = c.userData.m; if (m) (c.userData.live || m.map || m.emissiveMap ? own : plain).push(c); walk(c); } })(g);
  if (plain.length) {
    let nv = 0, ni = 0; for (const o of plain) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), S = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    for (const o of plain) {
      const a = o.geometry.attributes.position, b = o.geometry.attributes.normal, n = a.count, X = o.geometry.index; _m.multiplyMatrices(_iv, o.matrixWorld); _nm.extractRotation(_m);
      for (let k = 0; k < n; k++) { _w.fromBufferAttribute(a, k).applyMatrix4(_m).toArray(P, (v + k) * 3); _n.fromBufferAttribute(b, k).applyMatrix4(_nm).multiplyScalar(127).toArray(N, (v + k) * 4); }
      paint(C, S, v, n, o.userData.m); const c = X ? X.count : n; for (let k = 0; k < c; k++) I[i + k] = v + (X ? X.array[k] : k); v += n; i += c; o.removeFromParent(); o.geometry.dispose();
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); geo.setAttribute('uv', noUV(nv)); geo.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); geo.setAttribute('aS', new THREE.BufferAttribute(S, 4, true)); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(geo, PLAIN); g.add(m); dress(geo, m, name);
  }
  own.forEach((o, k) => {
    const m = o.userData.m, b = o.geometry.attributes.normal, n = b.count, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4); paint(C, S, 0, n, m);
    for (let k = 0; k < n; k++) _n.fromBufferAttribute(b, k).multiplyScalar(127).toArray(N, k * 4); o.geometry.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    o.geometry.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); o.geometry.setAttribute('aS', new THREE.BufferAttribute(S, 4, true)); dress(o.geometry, o, `${name}#${k}`);
    if (m.map || m.emissiveMap) o.material = roomMat({ map: m.map, emap: m.emissiveMap, eK: m.emissiveIntensity });
  });
}
function pickables() { // after settling: every mesh answers for the nearest named thing around it that does something
  PICK.length = 0; scene.traverse(o => { if (!o.isMesh || o.userData.nopick) return; for (let p = o; p; p = p.parent) if (p.name && ACTION[p.name] !== undefined && OBJ[p.name] === p) { o.userData.pick = p.name; PICK.push(o); return; } });
}
