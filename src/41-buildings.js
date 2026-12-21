// src/41-buildings.js · Outside, part 2: the building facade shader (windows, floors, shops; night and day) and the street grid of ordinary buildings.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
const facet = g => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
// buildings: instanced, three shapes; facades (apartments, offices, shops, slabs) are computed from world position in the shader
const bldM = outM({
  uniforms: { uType: { value: 0 }, uSeed: { value: .5 }, uDark: { value: 0 }, uH: { value: 1 } },
  vertexShader: `attribute float aSeed; attribute float aType; uniform float uType, uSeed, uH; varying vec3 vW; varying vec3 vN; flat varying float vS; flat varying float vT; flat varying float vH; varying float vLy;
    void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vH=400.; vS=uSeed; vT=uType;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vH=length(instanceMatrix[1].xyz); vS=aSeed; vT=aType;
      #endif
      vLy=position.y/uH; vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uDark; varying vec3 vW; varying vec3 vN; flat varying float vS; flat varying float vT; flat varying float vH; varying float vLy;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      float v=vW.y-(${GY.toFixed(1)});
      float gold=step(2.5,vT), res=step(vT,.5), off=max(step(.5,vT)*step(vT,1.5),gold), hot=step(1.5,vT)*(1.-gold);
      vec3 stone=mix(vec3(.05,.043,.036),vec3(.075,.066,.056),h(vec2(vS,7.)));
      vec3 base=mix(stone,mix(vec3(.012,.016,.024),vec3(.05,.036,.016),gold),off);
      base+=vec3(.5,.26,.11)*exp(-v*.11)*.32*(1.-off*.6);
      base*=.85+.3*vLy*hot;
      vec3 Nn=normalize(vN), c=base*.42+mix(vec3(.62,.54,.46),vec3(.16,.20,.30),off)*dusk(Nn);
      // by day: sunlit plaster, white hotels, blue and gold glass; faces away from the sun pick up a little sky
      float sd=max(dot(Nn,SUN),0.), lam=.17+.92*sd+.10*max(Nn.y,0.);
      float hq=h(vec2(vS,11.)); // cream, off-white, pale grey or sand plaster, a little lighter or darker each
      vec3 plas=(hq<.3?vec3(1.,.82,.56):hq<.6?vec3(1.15,1.,.78):hq<.82?vec3(.95,.92,.86):vec3(.95,.72,.47))*(.9+.2*h(vec2(vS,7.)));
      plas=mix(plas,vec3(1.18,1.15,1.08),hot);
      vec3 gls=mix(vec3(.12,.19,.27),vec3(.4,.26,.1),gold)*(.75+.5*sd);
      vec3 dwall=mix(plas*lam,gls,off)+vec3(.02,.03,.05);
      vec3 dc=dwall;
      if(abs(vN.y)<.5){
        vec2 t=normalize(vec2(-vN.z,vN.x)); float u=dot(vW.xz,t)+vS*53.;
        float fh=mix(3.2,3.9,off), bw=mix(2.7,1.6,off);
        vec2 q=vec2(u/bw,v/fh);
        float fl=floor(q.y), fy=fract(q.y), bay=floor(q.x), fx=fract(q.x);
        float win=mix(step(.2,fx)*step(fx,.8)*step(.3,fy)*step(fy,.8), step(.05,fx)*step(fx,.95)*step(.1,fy)*step(fy,.93), off)*step(1.,fl);
        float near=clamp(1.6-max(fwidth(q.x),fwidth(q.y))*14.,0.,1.)*(1.-off); // close by: a bar down the middle, a rail across, and a plaster surround
        float bars=near*max(1.-smoothstep(.012,.03,abs(fx-.5)),1.-smoothstep(.012,.028,abs(fy-.62))), rim=near*step(.155,fx)*step(fx,.845)*step(.255,fy)*step(fy,.845)*(1.-win)*step(1.,fl);
        float unit=floor(bay/3.);
        float r=h(vec2(unit,fl)+vS*41.7), r2=h(vec2(bay,fl)+vS*13.3);
        float on=step(mix(.6,.5,hot),r)*step(.22,r2);
        on=mix(on, step(.5,h(vec2(fl,vS*9.1)))*step(.12,r2), off); on*=step(uDark,h(vec2(fl*3.1,bay*.37)+vS));
        float kind=h(vec2(unit*1.3,fl*.7)+vS);
        vec3 wc=kind<.48?vec3(1.,.6,.3):kind<.88?vec3(.86,.92,1.):vec3(.42,.58,1.)*(.85+.15*sin(time*2.+unit));
        wc=mix(wc,mix(vec3(.9,.95,1.),vec3(1.,.8,.5),gold),off*.6);
        float inten=(.32+.85*h(vec2(bay*.7,fl*1.1)+vS))*mix(1.,.4,step(.72,r2))*(.72+.4*fy);
        vec3 dark=mix(vec3(.01,.011,.013),mix(vec3(.025,.035,.055),vec3(.09,.065,.028),gold)*(.6+.6*vLy),off);
        inten*=1.-near*.28*smoothstep(.3,.8,abs(fx-.5)*2.)*step(.5,h(vec2(bay,fl*1.7)+vS)); // (curtains)
        vec3 detail=mix(c*(1.+.45*rim),mix(dark,wc*inten*1.35,on)*(1.-.8*bars),win);
        detail+=res*vec3(.05,.042,.034)*(1.-smoothstep(0.,.09,fy))*(.5+.5*h(vec2(fl,vS)));
        detail+=off*vec3(.03,.035,.045)*step(.94,fx);
        float fw=max(fwidth(q.x),fwidth(q.y)); float aa=clamp(1.7-fw*2.4,0.,1.);
        float fill=mix(.3,.78,off), litp=mix(.3,.45,off)*(1.-uDark*.9);
        vec3 avg=mix(c,mix(dark,mix(vec3(.95,.72,.5),vec3(.9,.92,.95),off*.6)*.42,litp),fill);
        c=mix(avg,detail,aa);
        float sx=floor(u/5.); float sAA=clamp(1.4-fwidth(u/5.)*2.,0.,1.); float seg=step(.62,h(vec2(sx,vS*3.)))*step(.2,fract(u/5.))*step(fract(u/5.),.85); float shop=mix(.22,seg,sAA)*step(.7,v)*step(v,3.)*(1.-off*.5);
        vec3 sc=h(vec2(sx,5.))<.7?vec3(1.,.82,.58):(h(vec2(sx,2.))<.5?vec3(.35,1.,.5):vec3(1.,.3,.22)); sc=mix(vec3(1.,.78,.55),sc,sAA);
        c=mix(c,sc*.62,shop*.75*clamp(1.5-fwidth(v)*1.2,.35,1.));
        c+=step(.993,vLy)*step(60.,vH)*step(.62,vS)*mix(vec3(.85,.93,1.),vec3(1.,.72,.42),step(.8,vS))*1.1*(off+hot)*(1.-day);
        if(day>0.){
          vec3 wg=mix(vec3(.035,.042,.05)+vec3(.03,.045,.07)*fy,gls*(.8+.5*fy)+vec3(.1,.14,.2)*smoothstep(.5,1.,fy)*(.4+.6*h(vec2(bay,fl)+vS)),off);
          vec3 ddet=mix(dwall*(1.+.16*rim),mix(wg,dwall*.62,bars),win)*(1.-.3*res*(1.-smoothstep(0.,.09,fy)));
          dc=mix(mix(dwall,wg,fill*.6),ddet,aa); dc=mix(dc,vec3(.09,.075,.06),shop*.6);
        }
      }
      c=mix(c,dc,day);
      gl_FragColor=air(c,vW); }`,
});
const towerMat = (type, sd, dark, H) => { const m = bldM.clone(); m.uniforms = { ...U, uType: { value: type }, uSeed: { value: sd }, uDark: { value: dark }, uH: { value: H } }; return m; }; // one tower's own facade
const TALL = [];
part(() => {
  seed = -1689424543; // (each file starts the shared random sequence at a fixed place, so the skyline stays the same whatever changes elsewhere)
  const B = { box: [], oct: [], cyl: [] };
  const push = (shape, x, z, w, d, h, ry, type) => { B[shape].push([x, z, w, d, h, ry, type]); if (h > 105) TALL.push([x, z, h]); };
  const okLand = (x, z) => x > coastX(z) + 45 && !(x < 340 && z > -440);
  // residential fabric on the street grid: 1-3 buildings per block, 3-12 storeys, the odd 12-20 storey block
  for (let kz = 0; kz < 53; kz++) for (let kx = -3; kx < 27; kx++) {
    const x0 = kx * 110 + 8, x1 = (kx + 1) * 110 - 8, z1 = -140 - kz * 70 - 8, z0 = -140 - (kz + 1) * 70 + 8;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (cx < coastX(cz) + 70 || (cx < 380 && cz > -480) || rnd() < .08) continue;
    const n = rnd() < .5 ? 2 : rnd() < .7 ? 1 : 3, pw = (x1 - x0) / n;
    for (let k = 0; k < n; k++) {
      const w = Math.min(pw - 4, R(18, 42)), d = Math.min(z1 - z0 - 4, R(18, 46));
      const x = x0 + k * pw + pw / 2 + R(-1, 1) * (pw - 4 - w) / 2, z = cz + R(-1, 1) * (z1 - z0 - 4 - d) / 2;
      const f = rnd() < .1 ? Math.round(R(12, 20)) : Math.round(3 + rnd() ** 1.6 * 8);
      push('box', x, z, w, d, f * 3.2 + 1, 0, rnd() < .12 ? 2 : 0);
    }
  }
  const geos = { box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), oct: new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(.5, .5, 1, 28).translate(0, .5, 0) };
  const m = new THREE.Matrix4(), sc = new THREE.Vector3();
  Object.entries(B).forEach(([k, list]) => {
    if (!list.length) return; const g = geos[k];
    const im = new THREE.InstancedMesh(g, bldM, list.length); const seeds = new Float32Array(list.length), types = new Float32Array(list.length);
    list.forEach(([x, z, w, d, h, ry, ty], i) => { m.makeRotationY(ry); m.scale(sc.set(w, h, d)); m.setPosition(x, GY, z); im.setMatrixAt(i, m); seeds[i] = rnd(); types[i] = ty; });
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1)); g.setAttribute('aType', new THREE.InstancedBufferAttribute(types, 1));
    im.frustumCulled = false; outside.add(im);
  });
  // rooftop water tanks, stair rooms and AC units break up the low-rise skyline
  const roofs = []; B.box.forEach(([x, z, w, d, h, ry]) => { if (h > 45) return; const n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) roofs.push([x + R(-.3, .3) * w, z + R(-.3, .3) * d, R(2, 4.5), R(1.6, 3.4), R(2, 4.5), ry, h]); });
  const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), plainM('#8a8174'), roofs.length); rm.material.join = false;
  roofs.forEach(([x, z, w, hh, d, ry, h], i) => { m.makeRotationY(ry); m.scale(sc.set(w, hh, d)); m.setPosition(x, GY + h, z); rm.setMatrixAt(i, m); });
  rm.frustumCulled = false; outside.add(rm);
  // NCB-style triangular tower by the old town
  const tri = new THREE.Mesh(facet(new THREE.CylinderGeometry(26, 26, 150, 3, 1).translate(0, 75, 0)), towerMat(1, .3, .45, 150));
  tri.position.set(360, GY, -520); tri.rotation.y = .4; outside.add(tri); TALL.push([360, -520, 150]);
});
