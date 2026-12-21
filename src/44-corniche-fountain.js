// src/44-corniche-fountain.js · Outside, part 5: the Corniche (lamps, palms, traffic) and King Fahd's Fountain.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
part(() => { // the Corniche: street lamps and palms along the promenade
  seed = -511306486;
  for (let s = .012; s < 1; s += .003) { const p = along(poly(14), s); lightAt(p.x, GY + 9, p.z, [1, .56, .24], 4.4); }
  const pos = [], nor = [], idx = [], tri = (...v) => { const b = pos.length / 3; v.forEach(q => { pos.push(q[0], q[1], q[2]); nor.push(q[3], q[4], q[5]); }); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, b = (k + 1) / 5 * 6.283, c = [Math.cos(a), Math.sin(a)], d = [Math.cos(b), Math.sin(b)]; tri([c[0] * .5, 0, c[1] * .5, c[0], 0, c[1]], [c[0] * .3, 11, c[1] * .3, c[0], 0, c[1]], [d[0] * .5, 0, d[1] * .5, d[0], 0, d[1]], [d[0] * .3, 11, d[1] * .3, d[0], 0, d[1]]); } // the trunk
  for (let k = 0; k < 11; k++) { // the fronds: they rise a little, then arch over
    const a = k * 2.4, up = k % 3 ? 1.1 : 2.3, arc = [[0, 0, .5], [1.7, up * .8, .95], [3.4, up * .55, .8], [4.9, -1.1 + up * .2, .12]], c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < 3; i++) { const [r0, y0, w0] = arc[i], [r1, y1, w1] = arc[i + 1], v = (r, y, w) => [c * r - s * w, 11 + y - Math.abs(w) * .35, s * r + c * w, c * .3, .9, s * .3]; tri(v(r0, y0, -w0), v(r1, y1, -w1), v(r0, y0, 0), v(r1, y1, 0)); tri(v(r0, y0, 0), v(r1, y1, 0), v(r0, y0, w0), v(r1, y1, w1)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const pts = []; for (let s = .002; s < .55; s += .0045) pts.push(along(poly(20), s));
  const palms = new THREE.InstancedMesh(g, outM({ side: THREE.DoubleSide, uniforms: {}, fragmentShader: `void main(){ vec3 N=normalize(vN); if(N.y<0.) N=-N; float leaf=step(10.9,vL.y+step(1.,length(vL.xz))*9.); vec3 alb=mix(vec3(.22,.17,.12),vec3(.10,.19,.055)*(.7+.12*length(vL.xz)),leaf);
    gl_FragColor=air(mix(alb*(dusk(N)+vec3(1.,.5,.2)*.42*exp(-abs(vL.y-9.)*.35)),alb*sunny(N)*1.1,day),vW); }` }), pts.length), m = new THREE.Matrix4();
  pts.forEach((p, i) => { const s = R(.75, 1.15); m.compose(new THREE.Vector3(p.x, GY, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.08, .08), R(0, 6), R(-.08, .08))), new THREE.Vector3(s, s, s)); palms.setMatrixAt(i, m); });
  palms.frustumCulled = false; outside.add(palms);
});
part(() => { // traffic: the graphics chip moves the cars along the road by itself. By night you see their lights, by day the cars.
  const N = 110, NR = 40, road = [26, 32].flatMap(off => Array.from({ length: NR + 1 }, (_, i) => { const p = along(poly(off), .04 + .76 * i / NR); return new THREE.Vector2(p.x, p.z); }));
  const car = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const dir = i % 2; car.set([rnd(), R(.003, .006) / .76 * (dir ? 1 : -1), dir, i % 5], i * 4); } // where along the road, how fast, which side, what paint
  const DRIVE = `uniform vec2 road[${2 * NR + 2}]; vec2 at(float s,float side){ float f=fract(s)*${NR}.; int i=int(f)+(side>.5?0:${NR + 1}); return mix(road[i],road[i+1],fract(f)); }`;
  const body = new THREE.BoxGeometry(1.9, 1.5, 4.5); body.setAttribute('aCar', new THREE.InstancedBufferAttribute(car, 4));
  const cars = new THREE.InstancedMesh(body, outM({ uniforms: { road: { value: road } }, vertexShader: `attribute vec4 aCar; varying vec3 vW,vN,vC; uniform float uTime; ${DRIVE} void main(){ float s=aCar.x+aCar.y*uTime; vec2 p=at(s,aCar.z), d=normalize(at(s+.002,aCar.z)-p+1e-5); mat3 r=mat3(d.y,0.,-d.x, 0.,1.,0., d.x,0.,d.y);
      vec3 q=position; q.xz*=q.y>.2?vec2(.82,.62):vec2(1.); vW=r*q+vec3(p.x,${(GY + 1.2).toFixed(1)},p.y); vN=r*normal; vC=aCar.w<.5?vec3(.62):aCar.w<1.5?vec3(.38):aCar.w<2.5?vec3(.18):aCar.w<3.5?vec3(.03):vec3(.40,.34,.24); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `varying vec3 vW,vN,vC; void main(){ vec3 N=normalize(vN); gl_FragColor=air(vC*mix(dusk(N),sunny(N),day),vW); }` }), N);
  cars.frustumCulled = false; outside.add(cars);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aCar', new THREE.BufferAttribute(car, 4));
  const lamps = new THREE.Points(g, new THREE.ShaderMaterial({ ...GLINT, uniforms: { ...U, scale: ptScaleU, road: { value: road } },
    vertexShader: `attribute vec4 aCar; varying vec3 vC; uniform float uTime,uDay,scale; ${DRIVE} void main(){ vec2 p=at(aCar.x+aCar.y*uTime,aCar.z); vec4 mv=viewMatrix*vec4(p.x,${(GY + 1.6).toFixed(1)},p.y,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(5.*scale/-mv.z,1.5,14.); vC=(aCar.z>.5?vec3(1.,.9,.72):vec3(1.,.13,.07))*(1.-uDay)*(.4+.6*exp(mv.z*.0006)); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*(exp(-d*d*42.)+.25*exp(-d*d*12.)),1.); }` }));
  lamps.frustumCulled = false; lamps.renderOrder = 21; outside.add(lamps);
});
// King Fahd's Fountain: a dense jet that thins into spray as it climbs, a billowing crown that the wind carries off, a veil of
// water falling back downwind, and mist where it lands. By night it's floodlit from below, by day it's sunlit white.
part(() => {
  const H = 238, few = GPU.tier === 'low', PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const WATER = `vec4 water(float a,float lit,float glow,float boost,vec3 W){ // a: how much of it, lit: by the sun, glow: by the floodlights, boost: how much denser it reads by day
      vec4 o=air(mix(vec3(.12,.12,.19)+vec3(.95,1.02,1.12)*glow,mix(vec3(.50,.56,.66),vec3(1.12,1.10,1.05),lit),day),W); return vec4(o.rgb,1.)*min(a*mix(1.25,boost,day),1.); }`;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, H, 24, 90, true).translate(0, H / 2, 0), outM({ ...PRE, side: THREE.DoubleSide, uniforms: {},
    vertexShader: `uniform float uTime; varying float vK; varying vec3 vN,vV,vW; varying vec2 vUv;
      void main(){ vUv=uv; vec3 p=position; float k=p.y/${H}.; vK=k;
        p.xz*=1.+k*.9+k*k*k*9.;                                       // a tight jet that opens into the crown
        p.x+=22.*k*k*k+sin(uTime*.6+k*5.)*.8*k; p.z+=6.*k*k*k;         // and leans with the wind
        vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(normal.x,0.,normal.z)); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NOISE} ${WATER} varying float vK; varying vec3 vN,vV,vW; varying vec2 vUv;
      void main(){ vec3 N=normalize(vN); float face=pow(abs(dot(N,normalize(vV))),.7);
        float s=fbm(vec2(vUv.x*12.,vUv.y*10.-time*1.9)), s2=n2(vec2(vUv.x*31.,vUv.y*26.-time*2.6));  // streaks racing upward
        float dens=mix(1.,.28,smoothstep(.04,.7,vK))*(1.-smoothstep(.6,.97,vK))*smoothstep(0.,.012,vK);
        gl_FragColor=water(clamp(dens*face*(.3+1.5*s*(.55+.45*s2)),0.,1.)*.92,.42+.58*max(dot(N,SUN),0.),1.15-.75*vK,3.,vW); }` }));
  core.position.copy(FOUNTAIN); core.frustumCulled = false; core.renderOrder = 22; outside.add(core);
  // droplets thrown off the jet: ballistic, drifting downwind
  const N = few ? 1600 : 4600, a = new Float32Array(N * 4), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { const vy = R(60, 68.5), sp = R(.2, 2.4) * (1 + rnd() ** 3 * 2), th = R(0, 6.283); a.set([Math.cos(th) * sp, vy, Math.sin(th) * sp, rnd()], i * 4); sz[i] = R(3.5, 9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(a, 4)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const spray = new THREE.Points(g, outM({ ...PRE, uniforms: { base: { value: FOUNTAIN }, scale: ptScaleU },
    vertexShader: `attribute vec4 aP; attribute float aS; uniform float uTime,scale; uniform vec3 base; varying float vA; varying vec3 vW;
      void main(){ float g=9.8, T=2.*aP.y/g, t=mod(uTime*.75+aP.w*T,T), k=t/T; vW=base+vec3(aP.x*t+.5*t*t,aP.y*t-.5*g*t*t,aP.z*t+.12*t*t);
        vec4 mv=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aS*mix(.6,2.4,k)*scale/-mv.z,1.,40.); vA=smoothstep(.3,.48,k)*(1.-smoothstep(.8,1.,k)); }`,
    fragmentShader: `${WATER} varying float vA; varying vec3 vW; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=water(exp(-d*d*13.)*vA*.10,.75,.55,3.5,vW); }` }));
  spray.frustumCulled = false; spray.renderOrder = 23; outside.add(spray);
  // billows: big soft puffs (noise-shaped) for the crown, the falling veil and the mist at the base
  const pr = (sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(9113); // own random stream: leaves the city's alone
  const nz = ctex(128, 128, (cx, S) => { // tileable value noise: R = billow shape, G = finer grain
    const im = cx.createImageData(S, S), grid = n => { const v = Array.from({ length: n * n }, pr); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), at = (i, j) => v[((j % n + n) % n) * n + ((i % n + n) % n)]; return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; }; };
    const o = [grid(4), grid(8), grid(16), grid(32)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S; let r = 0, amp = .5; o.forEach((f, k) => { const n = 4 << k; r += amp * f(u * n, v * n); amp *= .5; }); const i = (y * S + x) * 4; im.data[i] = r / .9375 * 255; im.data[i + 1] = (.6 * o[2](u * 16 + 3, v * 16 + 1) + .4 * o[3](u * 32, v * 32)) * 255; im.data[i + 3] = 255; }
    cx.putImageData(im, 0, 0);
  }, { srgb: false, rep: [1, 1] });
  const PN = few ? 130 : 300, pa = new Float32Array(PN * 4), pb = new Float32Array(PN * 4), gauss = () => (pr() + pr() + pr() - 1.5) / 1.5;
  for (let i = 0; i < PN; i++) { const kind = i < PN * .14 ? 2 : i < PN * .58 ? 0 : 1; pa.set([pr(), pr(), gauss(), pr()], i * 4); pb.set([kind, pr() * 7, pr() * 7, pr()], i * 4); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute('aA', new THREE.BufferAttribute(pa, 4)); pg.setAttribute('aB', new THREE.BufferAttribute(pb, 4));
  const billows = new THREE.Points(pg, outM({ ...PRE, uniforms: { base: { value: FOUNTAIN }, scale: ptScaleU, nz: { value: nz } },
    vertexShader: `attribute vec4 aA; attribute vec4 aB; uniform float uTime,scale; uniform vec3 base; varying float vA,vKind; varying vec2 vSeed; varying vec3 vW; const float H=${H}.;
      void main(){ float life=fract(uTime*mix(.022,.04,aA.y)+aA.x); vec3 p; float size, a;
        if(aB.x<.5){        // crown: out of the top of the jet, swelling and carried downwind
          p=base+vec3(0.,H*(.78+.18*aB.w),0.)+vec3(20.,0.,5.)*(.5+1.6*life)+vec3(aA.z*(12.+30.*life),14.*life-38.*life*life,aA.z*(4.+10.*life));
          size=(30.+62.*life)*(.7+.6*aA.w); a=smoothstep(0.,.2,life)*(1.-smoothstep(.5,1.,life));
        } else if(aB.x<1.5){ // veil: falling back to the sea downwind
          p=base+vec3(28.+62.*life+aA.z*16.,H*(.86-.86*life*life*.9-.1*life),7.+18.*life+aA.z*5.);
          size=(26.+38.*life)*(.7+.6*aA.w); a=smoothstep(0.,.12,life)*(1.-smoothstep(.72,1.,life))*.75;
        } else {             // mist where it lands
          p=base+vec3(36.+aA.z*36.+22.*life,5.+12.*life,aA.z*14.);
          size=(38.+52.*life)*(.8+.4*aA.w); a=smoothstep(0.,.2,life)*(1.-smoothstep(.5,1.,life))*.6;
        }
        vW=p; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*scale/-mv.z,1.,180.); vA=a; vKind=aB.x; vSeed=aB.yz+life*.12; }`,
    fragmentShader: `${WATER} uniform sampler2D nz; varying float vA,vKind; varying vec2 vSeed; varying vec3 vW;
      void main(){ vec2 c=gl_PointCoord-.5; float n=texture2D(nz,gl_PointCoord*.55+vSeed).r, n2=texture2D(nz,gl_PointCoord*1.4+vSeed*1.7).g, a=smoothstep(.5,.1,length(c)+(n-.5)*.38)*(.35+.65*n2)*vA*.11;
        gl_FragColor=water(a,clamp(.55-c.y*1.2-c.x*.5,0.,1.),vKind>1.5?.40:vKind>.5?.30:.26,5.5,vW); }` })); // (tops and the sunny left side brighter; at night the floodlights don't reach the crown)
  billows.frustumCulled = false; billows.renderOrder = 24; outside.add(billows);
});
