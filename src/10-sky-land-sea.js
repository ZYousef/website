// src/10-sky-land-sea.js · Outside, part 1: shared shader bits (fog, noise), the sky, stars and moon, the coastline, the land and the sea.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── outside: Jeddah at night ───────────────────────── */
const GY = -14; // street level relative to the room
const fogU = { fogColor: { value: FOG.color }, fogDensity: { value: FOG.density } }; dayNum(fogU.fogDensity, 'value', .00036);
const FOGGLSL = `uniform vec3 fogColor; uniform float fogDensity; float fogF(float d){ return 1.0 - exp(-fogDensity*fogDensity*d*d); }`;
const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${LITE ? 3 : 5};i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
const timeU = { value: 0 };
const ptScaleU = { value: 800 }; // pixels per world unit at distance 1, set on resize
const outside = group('outside');
// sky: deep night overhead, sodium light dome over the city, a low humid cloud deck lit from below
outside.add(new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: timeU, day: dayU },
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float time, day; varying vec3 vD; ${NOISE} ${SUNGLSL}
    void main(){ vec3 d=normalize(vD); float y=d.y;
      float city=smoothstep(-.55,.45,d.x);
      vec3 top=vec3(.003,.005,.013), mid=vec3(.016,.017,.028);
      vec3 hor=mix(vec3(.04,.038,.046),vec3(.15,.075,.034),city);
      vec3 c=mix(hor,mid,smoothstep(0.,.12,y)); c=mix(c,top,smoothstep(.12,.7,y));
      c+=vec3(.11,.05,.02)*city*exp(-max(y,0.)*16.);
      vec2 cp=d.xz/max(y,.035)*.9+vec2(time*.0025,0.);
      float cl=fbm(cp*1.4); cl=smoothstep(.48,.86,cl)*smoothstep(.015,.08,y)*(1.-smoothstep(.3,.65,y));
      vec3 cc=mix(vec3(.018,.017,.022),vec3(.15,.075,.034),city*exp(-y*5.));
      c=mix(c,cc,cl*.8);
      if(day>0.){ // hazy blue afternoon: pale at the horizon, a warm glow and disc around the sun, white cumulus
        float mu=max(dot(d,SUN),0.); vec3 dh=vec3(.72,.92,1.12);
        vec3 dc=mix(dh,vec3(.33,.6,1.2),smoothstep(0.,.13,y)); dc=mix(dc,vec3(.14,.34,.97),smoothstep(.13,.36,y)); dc=mix(dc,vec3(.065,.2,.72),smoothstep(.36,.8,y));
        dc+=vec3(1.,.8,.5)*pow(mu,5.)*.45+vec3(1.,.95,.85)*pow(mu,120.)*2.+vec3(4.)*smoothstep(.9997,.9999,mu);
        float cf=fbm(cp*1.4), dcl=smoothstep(.6,.86,cf)*smoothstep(.015,.07,y)*(1.-smoothstep(.28,.6,y));
        dc=mix(dc,mix(vec3(.9,.98,1.08),vec3(1.9,1.88,1.8),smoothstep(.62,.9,cf)),dcl*.8);
        dc=mix(dc,dh,exp(-max(y,0.)*14.)*.5);
        c=mix(c,dc,day); }
      gl_FragColor=vec4(c,1.); }`,
})));
// stars (few: humid air) and a hazy moon over the sea
{
  const n = 160, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const th = R(0, Math.PI * 2), ph = R(.4, 1.35), r = 4500; a.set([Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r, Math.sin(th) * Math.cos(ph) * r], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffeedd, size: 1.2, sizeAttenuation: false, transparent: true, opacity: .35, fog: false })); outside.add(stars); dayNum(stars.material, 'opacity', 0);
  const mt = ctex(256, 256, (c, w) => { let gr = c.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,236,210,1)'); gr.addColorStop(.1, 'rgba(255,232,200,1)'); gr.addColorStop(.12, 'rgba(255,210,170,.28)'); gr.addColorStop(.45, 'rgba(255,180,130,.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 }));
  s.position.set(-1900, 1050, -3600); s.scale.set(800, 800, 1); outside.add(s); dayNum(s.material, 'opacity', 0);
}
// coastline (sea on the left, city on the right)
const COAST = [[-40, 40], [-70, -160], [-30, -380], [-100, -600], [-70, -860], [-170, -1120], [-130, -1500], [-300, -2100], [-380, -3000], [-500, -4200], [-700, -6000]];
const coastU = { value: COAST.map(([x, z]) => new THREE.Vector2(x, z)) };
const CXAT = `uniform vec2 coast[${COAST.length}]; float cxAt(float z){ float cx=-700.; for(int i=0;i<${COAST.length - 1};i++){ vec2 a=coast[i], b=coast[i+1]; if(z<=a.y && z>=b.y) cx=mix(a.x,b.x,(z-a.y)/(b.y-a.y)); } return cx; }`;
const coastX = z => { for (let i = 0; i < COAST.length - 1; i++) { const [x0, z0] = COAST[i], [x1, z1] = COAST[i + 1]; if (z <= z0 && z >= z1) return x0 + (x1 - x0) * (z - z0) / (z1 - z0); } return -700; };
const poly = (off) => COAST.map(([x, z]) => new THREE.Vector3(x + off, 0, z));
function along(pts, s) { // s in [0,1) along polyline
  let L = 0; const seg = []; for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); L += l; }
  let d = s * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) return pts[i].clone().lerp(pts[i + 1], d / seg[i]); d -= seg[i]; } return pts[pts.length - 1].clone();
}
{ // land
  const sh = new THREE.Shape(); sh.moveTo(COAST[0][0], -COAST[0][1]); COAST.forEach(([x, z]) => sh.lineTo(x, -z)); sh.lineTo(6000, 6000); sh.lineTo(6000, -40); sh.lineTo(COAST[0][0], -COAST[0][1]);
  const lg = new THREE.ShapeGeometry(sh); lg.rotateX(-Math.PI / 2); lg.translate(0, GY + .5, 0);
  outside.add(new THREE.Mesh(lg, new THREE.ShaderMaterial({
    uniforms: { ...fogU, time: timeU, day: dayU, coast: coastU },
    vertexShader: `varying vec3 vW; varying float vDp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vDp=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `${FOGGLSL} ${NOISE} ${CXAT} uniform float time, day; varying vec3 vW; varying float vDp;
      void main(){
        vec2 p=vW.xz; float cd=p.x-cxAt(p.y);
        float nn=n2(p*.05)*.6+n2(p*.31)*.4;
        vec3 col=vec3(.017,.015,.013)*(.75+.5*nn);
        float ez=abs(fract((p.y+140.)/70.+.5)-.5)*70., nx=abs(fract(p.x/110.+.5)-.5)*110.;
        float aE=fwidth(ez)+.01, aN=fwidth(nx)+.01, fp=max(fwidth(p.x),fwidth(p.y)), avg=smoothstep(2.,9.,fp); // fp: metres per pixel
        float old=step(p.x,380.)*step(-480.,p.y)*step(36.,cd);
        float rE=mix(1.-smoothstep(6.-aE,6.+aE,ez),12./70.,avg), rN=mix(1.-smoothstep(6.-aN,6.+aN,nx),12./110.,avg);
        float road=(1.-(1.-rE)*(1.-rN))*step(32.,cd)*(1.-old);
        col=mix(col,vec3(.03,.028,.026),road);
        float walk=mix(max(smoothstep(aE+.6,0.,abs(ez-7.)),smoothstep(aN+.6,0.,abs(nx-7.))),.05,avg)*step(32.,cd)*(1.-old);
        col+=vec3(.03,.026,.02)*walk;
        float lx=abs(mod(p.x+12.5,25.)-12.5), lz=abs(mod(p.y+152.5,25.)-12.5);
        float pool=max(exp(-(lx*lx+ez*ez)/80.),exp(-(lz*lz+nx*nx)/80.));
        float far=clamp(max(fwidth(p.x),fwidth(p.y))*.09,0.,1.);
        pool=mix(pool,max(exp(-ez*ez/110.),exp(-nx*nx/110.))*.42,far)*step(32.,cd)*(1.-old);
        vec3 sodium=vec3(1.,.5,.2);
        col+=sodium*pool*.24;
        vec2 blk=floor(vec2(p.x/110.,(p.y+140.)/70.)); float lot=step(.9,h1(blk*1.7+3.))*(1.-road);
        col+=lot*vec3(.055,.046,.032)*(.6+.4*n2(p*.4))*step(32.,cd);
        vec2 cs=vec2(26.,21.); vec2 q=p/cs; vec2 qi=floor(q); vec2 qf=fract(q)-.5; vec2 bd=(.5-abs(qf))*cs;
        float lane=mix(1.-smoothstep(1.4,2.6,min(bd.x,bd.y)),.3,smoothstep(1.,4.,fp));
        float corner=exp(-dot(bd,bd)/14.)*step(.35,h1(qi*3.1));
        col=mix(col,vec3(.024,.02,.017),lane*old); col+=sodium*(corner*.11+lane*.012)*old;
        float prom=smoothstep(42.,34.,cd)*smoothstep(10.,14.,cd);
        col=mix(col,vec3(.06,.044,.032)+sodium*.045*exp(-pow(abs(mod(p.y,25.)-12.5),2.)/18.),prom);
        float beach=smoothstep(12.,9.,cd)*smoothstep(-1.,2.,cd);
        col=mix(col,vec3(.055,.048,.04)*(.8+.4*nn),beach);
        float sw0=max(3.,fp*1.6); col+=vec3(.55,.6,.65)*.14*smoothstep(sw0,0.,abs(cd-.5))*(3./sw0)*(.55+.45*sin(p.y*.07+time*.7));
        if(day>0.){ // sunlit sand-coloured ground, grey asphalt, pale pavements, promenade tiles, beach and surf
          vec3 dc=vec3(.39,.31,.21)*(.8+.4*nn);
          dc=mix(dc,vec3(.11,.11,.12)*(.9+.2*nn),road); dc=mix(dc,vec3(.54,.46,.35),walk);
          dc=mix(dc,vec3(.36,.26,.16)*(.8+.3*n2(p*.4)),lot*step(32.,cd));
          dc=mix(dc,vec3(.41,.33,.22),lane*old); dc=mix(dc,vec3(.7,.57,.4)*(.92+.08*sin(p.y*.8)),prom);
          dc=mix(dc,vec3(.92,.63,.31)*(.85+.3*nn),beach);
          float sw=max(2.5,fp*1.6); dc+=vec3(1.4)*smoothstep(sw,0.,abs(cd-.5))*(2.5/sw)*(.5+.5*sin(p.y*.07+time*.7)); // surf: never thinner than a pixel
          col=mix(col,dc,day); }
        col=mix(col,fogColor,fogF(vDp)); gl_FragColor=vec4(col,1.); }`,
  })));
}
// sea
const FOUNTAIN = new THREE.Vector3(-250, GY, -1120);
outside.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2).translate(0, GY, -3000), new THREE.ShaderMaterial({
  uniforms: { time: timeU, day: dayU, cam: { value: new THREE.Vector3() }, fount: { value: FOUNTAIN }, coast: coastU, ...fogU },
  vertexShader: `varying vec3 vW; varying float vDp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vDp=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `${FOGGLSL} ${NOISE} ${SUNGLSL} ${CXAT} uniform float time, day; uniform vec3 cam; uniform vec3 fount; varying vec3 vW; varying float vDp;
    void main(){ if(vW.z<40. && vW.z>-6000. && vW.x>cxAt(vW.z)+1.5) discard; // under the land: not drawn (it used to flicker through the ground far away)
      vec3 V=normalize(cam-vW); float fr=pow(1.-clamp(V.y,0.,1.),5.);
      float w=n2(vW.xz*vec2(.05,.016)+vec2(time*.04,time*.1))*.6+n2(vW.xz*vec2(.22,.07)-time*.18)*.4;
      w=mix(w,.5,smoothstep(3.,14.,fwidth(vW.x)+fwidth(vW.z))); // far off, the ripples average out instead of sparkling
      vec3 c=mix(vec3(.002,.006,.01),vec3(.09,.06,.05),clamp(fr*.95+w*.04,0.,1.));
      vec2 tf=normalize(fount.xz-cam.xz), tp=normalize(vW.xz-cam.xz);
      float a=dot(tf,tp); float dF=length(fount.xz-cam.xz), dP=length(vW.xz-cam.xz);
      float path=smoothstep(.9975,1.,a)*step(dP,dF+20.)*smoothstep(dF*.35,dF,dP);
      c+=vec3(.85,.92,1.)*path*pow(w,2.5)*1.6;
      float shore=smoothstep(-90.,0.,vW.x-(${COAST[3][0].toFixed(1)}));
      c+=vec3(1.,.55,.25)*pow(w,5.)*.35*shore;
      if(day>0.){ // Red Sea blue, turquoise near the shore, the sky in it at grazing angles, the sun's glitter path
        vec3 dc=mix(vec3(.034,.1,.19),vec3(.05,.25,.29),shore*.85)*(.8+.4*w);
        dc=mix(dc,vec3(.54,.74,.98),clamp(fr*.95+w*.04,0.,1.));
        float sp=pow(max(dot(reflect(-V,vec3(0.,1.,0.)),SUN),0.),35.);
        dc+=vec3(1.,.95,.84)*sp*pow(w,2.)*3.2+vec3(.9)*pow(w,7.)*(.25+.5*shore);
        c=mix(c,dc,day); }
      c=mix(c,fogColor,fogF(vDp)); gl_FragColor=vec4(c,1.); }`,
})), { name: 'sea' }));
