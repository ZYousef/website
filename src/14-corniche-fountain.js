// src/14-corniche-fountain.js · Outside, part 5: the Corniche (lamps, palms, traffic), King Fahd's Fountain and the haze.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
// Corniche: street lamps, palms, traffic
const roadA = poly(26), roadB = poly(32);
{
  const lampPts = []; for (let s = .012; s < 1; s += .003) lampPts.push(along(poly(14), s));
  const glow = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 1) }), lampPts.length); DAYFX.push(k => { glow.visible = k < .5; }); // poles are left to the dark: by day the floating globes go
  const m = new THREE.Matrix4(); lampPts.forEach((p, i) => { m.makeTranslation(p.x, GY + 9, p.z); glow.setMatrixAt(i, m); }); outside.add(glow);
  const trunk = new THREE.CylinderGeometry(.35, .55, 11, 5).translate(0, 5.5, 0);
  const fr = []; for (let k = 0; k < 7; k++) { const f = new THREE.SphereGeometry(1, 6, 4).scale(4.2, .5, 1.1).translate(3.6, 0, 0); f.rotateZ(-.45); f.rotateY(k / 7 * Math.PI * 2); f.translate(0, 11, 0); fr.push(f); }
  const crown = mergeGeometries(fr);
  const pts = []; for (let s = .002; s < .55; s += .0045) pts.push(along(poly(20), s));
  const pm = new THREE.MeshLambertMaterial({ color: 0x060708 }), tm = new THREE.MeshLambertMaterial({ color: 0x060708 }); dayCol(pm.color, 0x4e7a34); dayCol(tm.color, 0x7a6a55);
  const ti = new THREE.InstancedMesh(trunk, tm, pts.length), ci = new THREE.InstancedMesh(crown, pm, pts.length);
  pts.forEach((p, i) => { const s = R(.75, 1.15); m.compose(new THREE.Vector3(p.x, GY, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.08, .08), R(0, 6), R(-.08, .08))), new THREE.Vector3(s, s, s)); ti.setMatrixAt(i, m); ci.setMatrixAt(i, m); });
  outside.add(ti, ci);
  const N = 110, lightsG = new THREE.SphereGeometry(.7, 6, 4), bodyG = new THREE.BoxGeometry(1.9, 1.5, 4.5); // headlights by night, car bodies by day
  const cars = new THREE.InstancedMesh(lightsG, new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  const cd = []; for (let i = 0; i < N; i++) { const dir = i % 2; cd.push({ s: .04 + rnd() * .76, v: R(.003, .006) * (dir ? 1 : -1), dir }); cars.setColorAt(i, dir ? new THREE.Color(3, 2.6, 2.1) : new THREE.Color(3, .25, .15)); }
  cars.instanceColor.needsUpdate = true; outside.add(cars);
  { // by day the head- and taillights become car paint: white, silver, grey, black, sand
    const paint = [.85, .55, .3, .05, .6].map((v, k) => k === 4 ? new THREE.Color(.62, .55, .42) : new THREE.Color(v, v, v * 1.02)), nC = [], dC = [], tc = new THREE.Color();
    for (let i = 0; i < N; i++) { const c = new THREE.Color(); cars.getColorAt(i, c); nC.push(c); dC.push(paint[i % 5]); }
    DAYFX.push(k => { for (let i = 0; i < N; i++) cars.setColorAt(i, tc.copy(nC[i]).lerp(dC[i], k)); cars.instanceColor.needsUpdate = true; cars.geometry = k > .5 ? bodyG : lightsG; });
  }
  OBJ.cars = { mesh: cars, data: cd };
}
// King Fahd's Fountain: a dense jet that thins into spray as it climbs, a billowing crown that the wind carries off, a veil of
// water falling back downwind, and mist where it lands. Every part uses one premultiplied blend: at night the spray adds
// floodlit glow to the dark; by day it's sunlit white laid over the sky (alpha follows `day`).
{
  const H = 238;
  const WATER = `uniform float day; ${SUNGLSL}
    vec4 water(float a, float lit, float glow, float boost, float fog, vec3 fogC){ // boost: how much denser it reads by day
      float ad=min(a*boost,1.);
      vec3 night=vec3(.8,.9,1.)*glow*(1.-fog*.7)*a;
      vec3 dayc=mix(vec3(.72,.77,.85),vec3(1.7,1.68,1.6),lit); dayc=mix(dayc,fogC,fog*.7);
      return vec4(mix(night,dayc*ad,day), ad*day); }`;
  const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const core = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, H, 24, 90, true).translate(0, H / 2, 0), new THREE.ShaderMaterial({
    ...PRE, side: THREE.DoubleSide, uniforms: { time: timeU, day: dayU, H: { value: H }, ...fogU },
    vertexShader: `uniform float time,H; varying float vK; varying vec3 vN; varying vec3 vV; varying float vDp; varying vec2 vUv;
      void main(){ vUv=uv; vec3 p=position; float k=p.y/H; vK=k;
        p.xz*=1.+k*.9+k*k*k*9.;                                   // a tight jet that opens into the crown
        p.x+=22.*k*k*k+sin(time*.6+k*5.)*.8*k; p.z+=6.*k*k*k;      // and leans with the wind
        vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*vec3(normal.x,0.,normal.z)); vV=cameraPosition-w.xyz;
        vec4 mv=viewMatrix*w; vDp=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `${FOGGLSL} ${NOISE} ${WATER} uniform float time; varying float vK; varying vec3 vN; varying vec3 vV; varying float vDp; varying vec2 vUv;
      void main(){ vec3 N=normalize(vN); float face=pow(abs(dot(N,normalize(vV))),.7);
        float s=fbm(vec2(vUv.x*12.,vUv.y*10.-time*1.9)), s2=n2(vec2(vUv.x*31.,vUv.y*26.-time*2.6));  // streaks racing upward
        float dens=mix(1.,.28,smoothstep(.04,.7,vK))*(1.-smoothstep(.6,.97,vK))*smoothstep(0.,.012,vK);
        float a=clamp(dens*face*(.3+1.5*s*(.55+.45*s2)),0.,1.)*.92;
        gl_FragColor=water(a, .42+.58*max(dot(N,SUN),0.), (1.45-.9*vK)*.78, 3., fogF(vDp), fogColor); }`,
  }));
  core.position.copy(FOUNTAIN); core.frustumCulled = false; outside.add(core);
  // droplets thrown off the jet: ballistic, drifting downwind
  const N = LITE ? 2600 : 6000, a = new Float32Array(N * 4), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { const vy = R(60, 68.5), sp = R(.2, 2.4) * (1 + rnd() ** 3 * 2), th = R(0, 6.283); a.set([Math.cos(th) * sp, vy, Math.sin(th) * sp, rnd()], i * 4); sz[i] = R(3.5, 9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(a, 4)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const spray = new THREE.Points(g, new THREE.ShaderMaterial({
    ...PRE, uniforms: { time: timeU, day: dayU, base: { value: FOUNTAIN }, scale: ptScaleU, ...fogU },
    vertexShader: `attribute vec4 aP; attribute float aS; uniform float time, scale; uniform vec3 base; varying float vA; varying float vDp;
      void main(){ float g=9.8; float T=2.*aP.y/g; float t=mod(time*.75+aP.w*T,T); float k=t/T;
        vec3 p=base+vec3(aP.x*t+.5*t*t, aP.y*t-.5*g*t*t, aP.z*t+.12*t*t);
        vec4 mv=modelViewMatrix*vec4(p,1.); vDp=-mv.z; gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(aS*mix(.6,2.4,k)*scale/vDp,1.,40.);
        vA=smoothstep(.3,.48,k)*(1.-smoothstep(.8,1.,k)); }`,
    fragmentShader: `${FOGGLSL} ${WATER} varying float vA; varying float vDp; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=water(exp(-d*d*13.)*vA*.1, .75, 1., 3.5, fogF(vDp), fogColor); }`,
  }));
  spray.frustumCulled = false; outside.add(spray);
  // billows: big soft puffs (noise-shaped) for the crown, the falling veil and the mist at the base
  const pr = (sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(9113); // own random stream: leaves the city's alone
  const nzT = (() => { // tileable value-noise: R = billow shape, G = finer grain
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d'), im = cx.createImageData(S, S);
    const grid = n => { const v = Array.from({ length: n * n }, pr); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), at = (i, j) => v[((j % n + n) % n) * n + ((i % n + n) % n)]; return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; }; };
    const o = [grid(4), grid(8), grid(16), grid(32)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S; let r = 0, amp = .5; o.forEach((f, k) => { const n = 4 << k; r += amp * f(u * n, v * n); amp *= .5; }); const i = (y * S + x) * 4; im.data[i] = r / .9375 * 255; im.data[i + 1] = (.6 * o[2](u * 16 + 3, v * 16 + 1) + .4 * o[3](u * 32, v * 32)) * 255; im.data[i + 3] = 255; }
    cx.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
  })();
  const PN = LITE ? 150 : 320, pa = new Float32Array(PN * 4), pb = new Float32Array(PN * 4);
  const gauss = () => (pr() + pr() + pr() - 1.5) / 1.5;
  for (let i = 0; i < PN; i++) { const kind = i < PN * .14 ? 2 : i < PN * .58 ? 0 : 1; pa.set([pr(), pr(), gauss(), pr()], i * 4); pb.set([kind, pr() * 7, pr() * 7, pr()], i * 4); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute('aA', new THREE.BufferAttribute(pa, 4)); pg.setAttribute('aB', new THREE.BufferAttribute(pb, 4));
  const billows = new THREE.Points(pg, new THREE.ShaderMaterial({
    ...PRE, uniforms: { time: timeU, day: dayU, base: { value: FOUNTAIN }, scale: ptScaleU, H: { value: H }, nz: { value: nzT }, ...fogU },
    vertexShader: `attribute vec4 aA; attribute vec4 aB; uniform float time, scale, H; uniform vec3 base; varying float vA; varying float vDp; varying float vKind; varying vec2 vSeed;
      void main(){ float life=fract(time*mix(.022,.04,aA.y)+aA.x); vec3 p; float size, a;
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
        vec4 mv=modelViewMatrix*vec4(p,1.); vDp=-mv.z; gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*scale/vDp,1.,180.); vA=a; vKind=aB.x; vSeed=aB.yz+life*.12; }`,
    fragmentShader: `${FOGGLSL} ${WATER} uniform sampler2D nz; varying float vA; varying float vDp; varying float vKind; varying vec2 vSeed;
      void main(){ vec2 c=gl_PointCoord-.5;
        float n=texture2D(nz,gl_PointCoord*.55+vSeed).r, n2=texture2D(nz,gl_PointCoord*1.4+vSeed*1.7).g;
        float a=smoothstep(.5,.1,length(c)+(n-.5)*.38)*(.35+.65*n2)*vA*.11;
        float lit=clamp(.55-c.y*1.2-c.x*.5,0.,1.);   // tops and the sunny (left) side brighter
        gl_FragColor=water(a, lit, vKind>1.5?.5:vKind>.5?.42:.3, 5.5, fogF(vDp), fogColor); }`,  // at night the floodlights don't reach the crown
  }));
  billows.frustumCulled = false; outside.add(billows);
}
// haze cards (humid air between layers of the city)
{
  const t = ctex(16, 256, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { srgb: false });
  [[-450, 120, .04], [-1050, 220, .06], [-1900, 360, .08], [-3200, 560, .11]].forEach(([z, h, o]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(10000, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(.42, .25, .14), alphaMap: t, transparent: true, opacity: o, depthWrite: false, fog: false }));
    dayCol(p.material.color, new THREE.Color(.66, .82, 1)); dayNum(p.material, 'opacity', o * .4); // by day only a light aerial haze
    p.position.set(0, GY + h / 2 - 10, z); p.renderOrder = 1; outside.add(p);
  });
}

