// src/43-albalad.js · Outside, part 4: Al-Balad, the old town's coral houses and their roshans.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
part(() => {
  seed = -983125150;
  // Hijazi coral-stone houses with stacked wooden roshan bays, plaster bands and parapets, lit from the street. All of it is boxes
  // of six kinds, drawn in one go: 0 coral stone, 1 plaster, 2 plain wood, 3 a roshan (a wooden bay with a lattice), 4 one with the light on, 5 metal.
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
  const at = [], kind = [];
  const houses = [[95, -175], [128, -215], [72, -248], [165, -185], [112, -292], [195, -258], [152, -335], [235, -305], [62, -365], [212, -388], [270, -350], [300, -420], [40, -300]];
  houses.forEach(([hx, hz]) => {
    const w = R(11, 17), d = R(10, 15), floors = 4 + Math.floor(rnd() * 3), fh = 3.7, h = floors * fh + 1.2, H = new THREE.Matrix4().makeRotationY(R(-.3, .3)).setPosition(hx, GY, hz);
    const push = (k, x, y, z, sx, sy, sz, ry = 0, out = 0) => { L.compose(P.set(x + Math.sin(ry) * sz * out, y, z + Math.cos(ry) * sz * out), Q.setFromAxisAngle(UPY, ry), S.set(sx, sy, sz)); at.push(M.multiplyMatrices(H, L).clone()); kind.push(k[0], k[1] ?? 0); };
    const wood = lit => lit ? [4, 0] : [3, Math.floor(rnd() * 4)];
    push([0], 0, 0, 0, w, h, d);
    for (let f = 1; f <= floors; f++) push([1], 0, f * fh - .2, d / 2 + .14, w + .2, .35, .25, 0, -.5); // plaster bands at each floor
    [[0, d / 2, w, 0], [w / 2, 0, d, Math.PI / 2]].forEach(([fx, fz, len, ry], fi) => { // roshans up the street face (and one side)
      const cols = Math.max(1, Math.floor(len / 4.2)); for (let k = 0; k < cols; k++) {
        if (rnd() < (fi ? .55 : .2)) continue;
        const off = -len / 2 + (k + .5) * len / cols, bw = R(2.4, 3.1), depth = R(.8, 1.2), tall = rnd() < .45, ox = fi ? fx : off, oz = fi ? off : fz;
        if (tall) { const f1 = floors - 1 - Math.floor(rnd() * 2), y0 = fh + .3, hh = f1 * fh - .9; push(wood(rnd() < .45), ox, y0, oz, bw, hh, depth, ry, .5); push([2], ox, y0 + hh, oz, bw + .5, .5, depth + .35, ry, .5); }
        else for (let f = 1; f < floors; f++) { if (rnd() < .25) continue; push(wood(rnd() < .4), ox, f * fh + .35, oz, bw, fh - 1, depth, ry, .5); push([2], ox, f * fh + fh - .65, oz, bw + .4, .4, depth + .3, ry, .5); }
      }
    });
    push([1], 0, h, 0, w + .25, .8, d + .25); // the parapet
    push([4, 9], R(-w / 4, w / 4), .2, d / 2 - .9, R(2.2, 3.4), 2.8, 1, 0, .5); // a shop or a door at street level
  });
  // the plainer houses between them, right up to the street below: a parapet round each roof, and what lives up there: a stair room, a water tank, air conditioners
  const fill = []; for (let kx = -5; kx < 15; kx++) for (let kz = 1; kz < 23; kz++) {
    const x = kx * 26 + 13, z = -kz * 21 - 10.5; if (x < coastX(z) + 50 || rnd() < .06) continue; if (houses.some(([hx, hz]) => Math.abs(hx - x) < 17 && Math.abs(hz - z) < 15)) continue;
    const w = R(18.5, 22.5), d = R(14.5, 17.5), hh = (z > -170 ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 3)) * 3.6, tint = Math.floor(rnd() * 4), H = new THREE.Matrix4().makeTranslation(x + R(-1, 1), GY, z + R(-.8, .8)); fill.push(H.clone().scale(S.set(w, hh, d)));
    const box = (k, t, bx, by, bz, sx, sy, sz) => { L.compose(P.set(bx, by, bz), Q.identity(), S.set(sx, sy, sz)); at.push(M.multiplyMatrices(H, L).clone()); kind.push(k, t); };
    for (const s of [-1, 1]) { box(1, tint, 0, hh, s * (d / 2 - .1), w + .3, .95, .3); box(1, tint, s * (w / 2 - .1), hh, 0, .3, .95, d); }
    const sx = R(-.3, .3) * w, sz = R(-.28, .1) * d; box(1, tint, sx, hh, sz, R(3, 4.4), 2.7, R(3, 4)); if (rnd() < .75) box(5, 0, sx + R(-.6, .6), hh + 2.7, sz, 1.7, 1.5, 1.7); // (the tank stands on the stair room)
    for (let n = Math.floor(rnd() * 4); n > 0; n--) box(5, 1, R(-.42, .42) * w, hh, R(-.4, .4) * d, 1.1, .9, .6);
  }
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(kind), 2));
  const im = new THREE.InstancedMesh(g, outM({ uniforms: {},
    vertexShader: `attribute vec2 aK; flat varying vec2 vK; varying vec3 vM,vF,vW,vN; void main(){ vK=aK; vF=normal; vM=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `flat varying vec2 vK; varying vec3 vM,vF,vW,vN; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 N=normalize(vN), alb, glow=vec3(0.); float v=max(vW.y-(${GY.toFixed(1)}),0.), u=abs(vF.x)>.5?vM.z:vM.x, y=vM.y, px=max(fwidth(u),fwidth(y)), wall=step(abs(vF.y),.5);
      if(vK.x<.5){ float cy=y/.46, row=floor(cy), cx=u/.95+.5*mod(row,2.), k=(1.-smoothstep(.12,.4,px))*wall; // coral blocks in courses, patched with plaster
        alb=vec3(.60,.52,.41)*(1.+k*((h(vec2(floor(cx),row))-.5)*.26-.22*max(step(.86,fract(cy)),step(.93,fract(cx)))))*(.92+.16*h(floor(vec2(u,y)/vec2(3.1,2.3)))); }
      else if(vK.x<1.5) alb=vK.y<.5?vec3(.70,.65,.56):vK.y<1.5?vec3(.80,.77,.70):vK.y<2.5?vec3(.74,.58,.45):vec3(.62,.60,.56);
      else if(vK.x>4.5) alb=vK.y<.5?vec3(.82,.83,.82):vec3(.50,.51,.50)*(1.-.4*step(.5,fract(y*9.))*wall);
      else { int c=int(vK.y+.5); vec3 w=c==0?vec3(.20,.115,.065):c==1?vec3(.075,.17,.145):c==2?vec3(.19,.16,.12):vec3(.07,.145,.18); // brown, sea-green, weathered, blue
        alb=w; if(vK.x>2.5 && wall>.5){ vec2 q=vec2(u/.78,y/1.18)+.5, f=fract(q), id=floor(q); float fr=1.-smoothstep(.0,.04+px,min(min(f.x,1.-f.x)-.08,min(f.y,1.-f.y)-.07));
          float d=min(abs(fract((u+y)*3.6)-.5),abs(fract((u-y)*3.6)-.5)), hole=mix(smoothstep(.12,.2,d),.42,smoothstep(.05,.14,px)), low=step(mod(id.y,3.),.5); // panels: every third row is solid, the others are lattice
          alb=w*(1.-.55*hole*(1.-fr)*(1.-low))*(1.+.35*fr);
          float r=h(id+vec2(vW.x-vM.x,2.)); glow=vec3(1.,.56,.22)*step(3.5,vK.x)*(1.-fr)*(vK.y>8.?1.5:mix(hole*(.45+.55*r),1.15,step(.82,r))*(1.-low*.9)); } }
      vec3 up=vec3(1.,.52,.22)*exp(-v*.15)*.62*(.6+.4*wall);
      gl_FragColor=air(mix(alb*(dusk(N)+up)+glow,alb*sunny(N)*(1.-.25*step(2.5,vK.x)*step(vK.x,4.5)*(1.-wall)),day),vW); }` }), at.length);
  at.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; outside.add(im);
  const fg = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); fg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(fill.map(() => rnd())), 1)); fg.setAttribute('aType', new THREE.InstancedBufferAttribute(new Float32Array(fill.length), 1));
  const fm = new THREE.InstancedMesh(fg, bldM, fill.length); fill.forEach((m, i) => fm.setMatrixAt(i, m)); fm.frustumCulled = false; outside.add(fm);
  // warm street lamps in the lanes
  const lane = [1, .58, .26]; houses.forEach(([x, z]) => { for (let i = 0; i < 2; i++) { const lx = x + R(-10, 10); lightAt(lx, GY + 4.5, z + R(6, 11), lane, 3); } });
  for (let i = 0; i < 70; i++) { const z = R(-110, -470); lightAt(R(Math.max(coastX(z) + 40, -10), 360), GY + 4.5, z, lane, 3); }
  // the minaret by the old town (green-lit, as across Saudi cities)
  const stone = plainM('#c2b093', [.17, .115, .06]), m = new THREE.Group(); m.position.set(250, GY, -230); outside.add(m);
  m.add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 34, 12).translate(0, 17, 0), stone), new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1.4, 16).translate(0, 30, 0), stone), new THREE.Mesh(new THREE.ConeGeometry(1.8, 6, 12).translate(0, 37, 0), stone));
  m.add(new THREE.Mesh(new THREE.TorusGeometry(3.5, .25, 6, 24).rotateX(Math.PI / 2).translate(0, 31, 0), plainM('#4e8c62', [.12, 1.05, .32])));
});
