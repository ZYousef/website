// src/40-sky-land-sea.js · Outside, part 1: what everything out there shares (the sky's colours, the air, noise), then the sky, the
// coastline, the land and the sea. The city is its own script (city.js), fetched once the room is up (cityNow, 35).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── outside: Jeddah ───────────────────────── */
// By night it's the blue hour: the sun has just gone down over the Red Sea (on the left), the sky runs from amber through dusty
// rose to indigo, and the city's lights are on. By day it's a hazy afternoon with the sun behind you, in the south-west.
const outside = group('outside'); outside.visible = false; GROUPS.pop(); // (drawn once it's complete: cityNow; never settled, its materials light themselves)
const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${GPU.tier === 'low' ? 3 : 4};i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
const AIR = SHOW + `
#define time uTime
#define day uDay
const vec3 SUN=vec3(-.7204,.5003,.4803); // by day: mid-afternoon, behind the view, so the facades you see are sunlit
vec3 skyN(vec3 d){ // the blue hour in direction d
  float y=max(d.y,0.), w=smoothstep(.62,-.62,d.x); // w: how far towards the sunset
  vec3 c=mix(mix(vec3(.20,.105,.135),vec3(1.02,.40,.135),w*w),mix(vec3(.105,.075,.165),vec3(.40,.165,.215),w),smoothstep(0.,.075,y));
  c=mix(c,mix(vec3(.040,.050,.165),vec3(.105,.080,.225),w),smoothstep(.05,.20,y)); return mix(c,vec3(.009,.017,.075),smoothstep(.15,.52,y)); }
vec3 skyD(vec3 d){ // and in the afternoon: pale and hazy low down, blue overhead
  float y=max(d.y,0.); vec3 c=mix(vec3(.76,.78,.76),vec3(.34,.56,.88),smoothstep(0.,.17,y)); return mix(c,vec3(.065,.23,.68),smoothstep(.10,.62,y)); }
vec3 skyAt(vec3 d){ return day<=0.?skyN(d):day>=1.?skyD(d):mix(skyN(d),skyD(d),day); }
vec3 dusk(vec3 N){ return vec3(.036,.044,.108)*(.62+.38*N.y)+vec3(.40,.16,.09)*max(dot(N,vec3(-.94,.12,-.32)),0.); } // what the evening sky puts on a wall facing N
vec3 sunny(vec3 N){ return vec3(.15,.18,.25)+vec3(1.12,.95,.68)*max(dot(N,SUN),0.)+vec3(.06,.08,.12)*max(N.y,0.); }
vec4 air(vec3 c,vec3 W){ // humid air: far things fade into the sky behind them, low ones sooner than towers. Ends every shader out here.
  vec3 v=W-cameraPosition; float l=length(v), h=max(W.y-(${GY.toFixed(1)}),0.), k=l*mix(.00040,.00029,day), f=1.-exp(-k*k); f=max(f,(1.-exp(-l*.00055))*exp(-h/38.)*mix(.55,.30,day)); v/=l;
  return show(mix(c,skyAt(normalize(vec3(v.x,max(v.y,.012),v.z))),f),1.); }`;
const OUTVS = `varying vec3 vL,vW,vN; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vL=position;
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const outM = o => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...o.uniforms }, vertexShader: o.vertexShader ?? OUTVS, fragmentShader: AIR + (o.vertexShader && o.vertexShader !== OUTVS ? '' : 'varying vec3 vL,vW,vN;') + o.fragmentShader });
// a plain painted thing: its colour, and light of its own by night (glow) and by day (gday)
const lin = c => new THREE.Color(...[].concat(c));
const plainM = (c, glow = 0, gday = 0) => { const m = outM({ uniforms: { c: { value: lin(c) }, e: { value: lin(glow || [0, 0, 0]) }, f: { value: lin(gday || [0, 0, 0]) } }, fragmentShader: 'uniform vec3 c,e,f; void main(){ vec3 N=normalize(vN); gl_FragColor=air(mix(c*dusk(N)+e,c*sunny(N)+f,day),vW); }' }); m.join = true; return m; };
const put = (mesh, x = 0, y = 0, z = 0) => { mesh.position.set(x, y, z); outside.add(mesh); return mesh; };
// every small light in the city, from the street lamps to the ships, is a point in one cloud (built last, 45): x, y, z, colour, size in metres
const LIGHTS = { p: [], c: [] }; const lightAt = (x, y, z, c, s = 3.2) => { LIGHTS.p.push(x, y, z); LIGHTS.c.push(...c, s); };

part(() => { // the sky, with thin clouds lit from below, a few stars and the young moon following the sun down
  const m = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), outM({ side: THREE.BackSide, depthWrite: false, uniforms: {},
    fragmentShader: `${NOISE}
    void main(){ vec3 d=normalize(vW-cameraPosition); float y=d.y; vec3 c=skyAt(vec3(d.x,max(y,0.),d.z));
      vec2 cp=vec2(d.x*1.6,1.)/max(y+.06,.05)+vec2(time*.003,0.); float cl=fbm(vec2(cp.x*1.1,cp.y*.55)), w=smoothstep(.62,-.62,d.x);
      if(day<1.){ float a=smoothstep(.50,.80,cl)*smoothstep(.03,.09,y)*(1.-smoothstep(.22,.42,y)); vec3 n=mix(c,mix(vec3(.16,.09,.14),vec3(.95,.36,.20),w*w)*mix(1.,.45,smoothstep(.06,.26,y)),a*.62);
        vec2 q=(d.xy/-d.z-vec2(-.235,.222))*mat2(.86,.5,-.5,.86); float px=fwidth(q.x)*.8, r=.0098, disc=smoothstep(r+px,r-px,length(q)), cut=smoothstep(r*1.02-px,r*1.02+px,length(q-vec2(.0052,.0020))); // the crescent
        if(d.z<0.){ n+=vec3(1.,.90,.72)*2.6*disc*cut+vec3(.55,.45,.42)*.10*exp(-dot(q,q)*900.); vec2 g=d.xy/-d.z*70., gi=floor(g); float s=h1(gi+7.); n+=vec3(.8,.85,1.)*step(.965,s)*smoothstep(.10,.0,length(fract(g)-.5-(vec2(h1(gi),h1(gi+3.))-.5)*.7))*smoothstep(.14,.4,y)*.7; }
        c=mix(n,c,day); }
      if(day>0.){ float a=smoothstep(.52,.82,cl)*smoothstep(.02,.10,y)*(1.-smoothstep(.30,.60,y)); c=mix(c,mix(vec3(.80,.86,.92),vec3(1.25,1.22,1.16),smoothstep(.55,.85,cl)),a*.65*day); }
      gl_FragColor=show(c,1.); }` }));
  m.renderOrder = 12; m.frustumCulled = false; outside.add(m);
});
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
part(() => { // land
  const sh = new THREE.Shape(); sh.moveTo(COAST[0][0], -COAST[0][1]); COAST.forEach(([x, z]) => sh.lineTo(x, -z)); sh.lineTo(6000, 6000); sh.lineTo(6000, -40); sh.lineTo(COAST[0][0], -COAST[0][1]);
  const lg = new THREE.ShapeGeometry(sh); lg.rotateX(-Math.PI / 2); lg.translate(0, GY + .5, 0);
  outside.add(new THREE.Mesh(lg, outM({
    uniforms: { coast: coastU },
    vertexShader: OUTVS,
    fragmentShader: `${NOISE} ${CXAT}
      float band(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x); }
      void main(){
        vec2 p=vW.xz; float cd=p.x-cxAt(p.y); // cd: metres from the water
        float nn=n2(p*.05)*.6+n2(p*.31)*.4;
        vec3 col=vec3(.040,.038,.056)*(.75+.5*nn);
        float ez=abs(fract((p.y+140.)/70.+.5)-.5)*70., nx=abs(fract(p.x/110.+.5)-.5)*110.;
        float aE=fwidth(ez)+.01, aN=fwidth(nx)+.01, fp=max(fwidth(p.x),fwidth(p.y)), avg=smoothstep(2.,9.,fp); // fp: metres per pixel
        float old=step(p.x,380.)*step(-480.,p.y)*step(36.,cd);
        float rE=mix(1.-smoothstep(6.-aE,6.+aE,ez),12./70.,avg), rN=mix(1.-smoothstep(6.-aN,6.+aN,nx),12./110.,avg);
        float road=(1.-(1.-rE)*(1.-rN))*step(32.,cd)*(1.-old);
        col=mix(col,vec3(.047,.046,.066),road);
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
        col=mix(col,vec3(.050,.043,.050),lane*old); col+=sodium*(corner*.10+lane*.018)*old;
        // the Corniche: the beach, a tiled promenade under the lamps, a lawn with the palms, and the road with its dashed lines (the cars: 44)
        float bw=max(.14,fp*.55), prom=band(cd,9.5,17.4,bw), lawn=band(cd,17.4,22.,bw), way=band(cd,23.,35.4,bw), edge=band(cd,22.,23.,bw)+band(cd,35.4,38.,bw);
        float dash=(max(band(cd,26.,26.22,bw),band(cd,32.2,32.42,bw))*step(.45,fract(p.y/9.))+band(cd,29.05,29.4,bw))*min(1.,.22/bw+.12);
        float lit=(.55+.45*exp(-pow(abs(mod(p.y,18.)-9.),2.)/22.)); vec3 lampy=sodium*lit;
        col=mix(col,vec3(.085,.066,.058)*(.9+.1*step(.5,fract(cd*.5)))+lampy*.26*exp(-pow((cd-14.)/7.,2.)),prom);
        col=mix(col,vec3(.026,.040,.026)*(.7+.6*nn)+lampy*.07,lawn); col=mix(col,vec3(.046,.044,.062)+lampy*.085*exp(-(cd-18.)*.06),way); col=mix(col,vec3(.10,.085,.082),edge); col+=vec3(.30,.26,.24)*dash*way;
        float beach=smoothstep(12.,9.,cd)*smoothstep(-1.,2.,cd);
        col=mix(col,vec3(.055,.048,.04)*(.8+.4*nn),beach);
        float sw0=max(3.,fp*1.6); col+=vec3(.55,.6,.65)*.14*smoothstep(sw0,0.,abs(cd-.5))*(3./sw0)*(.55+.45*sin(p.y*.07+time*.7));
        if(day>0.){ // sunlit sand-coloured ground, grey asphalt, pale pavements, promenade tiles, beach and surf
          vec3 dc=vec3(.42,.32,.20)*(.8+.4*nn);
          dc=mix(dc,vec3(.11,.11,.12)*(.9+.2*nn),road); dc=mix(dc,vec3(.54,.46,.35),walk);
          dc=mix(dc,vec3(.36,.26,.16)*(.8+.3*n2(p*.4)),lot*step(32.,cd));
          dc=mix(dc,vec3(.34,.29,.22)*(.9+.2*nn),lane*old); dc=mix(dc,vec3(.72,.58,.42)*(.9+.1*step(.5,fract(cd*.5)))*(.96+.04*step(.5,fract(p.y*.33))),prom);
          dc=mix(dc,vec3(.13,.25,.055)*(.75+.5*nn),lawn); dc=mix(dc,vec3(.125,.125,.135)*(.92+.16*nn),way); dc=mix(dc,vec3(.62,.55,.45),edge); dc=mix(dc,vec3(.85),dash*way);
          dc=mix(dc,vec3(.92,.63,.31)*(.85+.3*nn),beach);
          float sw=max(2.5,fp*1.6); dc+=vec3(1.4)*smoothstep(sw,0.,abs(cd-.5))*(2.5/sw)*(.5+.5*sin(p.y*.07+time*.7)); // surf: never thinner than a pixel
          col=mix(col,dc,day); }
        gl_FragColor=air(col,vW); }`,
  })));
});
const FOUNTAIN = new THREE.Vector3(-250, GY, -1120);
part(() => { // the sea: it mirrors the sky, more the flatter you look across it
  put(new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2).translate(0, GY, -3000), outM({ uniforms: { fount: { value: FOUNTAIN }, coast: coastU },
    fragmentShader: `${NOISE} ${CXAT} uniform vec3 fount;
    void main(){ if(vW.z<40. && vW.z>-6000. && vW.x>cxAt(vW.z)+1.5) discard; // under the land: not drawn (it would flicker through the ground far away)
      vec3 V=normalize(cameraPosition-vW); float fp=fwidth(vW.x)+fwidth(vW.z), k=1.-smoothstep(3.,16.,fp);
      float w=mix(.5,n2(vW.xz*vec2(.05,.016)+vec2(time*.04,time*.1))*.6+n2(vW.xz*vec2(.22,.07)-time*.18)*.4,k); // far off, the ripples average out instead of sparkling
      vec3 N=normalize(vec3((w-.5)*.16,1.,(w-.5)*.30)), R=reflect(-V,N); R.y=abs(R.y); float fr=.03+.97*pow(1.-clamp(dot(N,V),0.,1.),4.);
      float shore=smoothstep(-90.,0.,vW.x-(${COAST[3][0].toFixed(1)}));
      vec3 c=mix(mix(vec3(.006,.012,.030),mix(vec3(.022,.090,.19),vec3(.030,.27,.30),shore*.9)*(.8+.4*w),day),skyAt(R),clamp(fr,0.,1.)*mix(.85,.72,day));
      if(day<1.){ vec2 tf=normalize(fount.xz-cameraPosition.xz), tp=normalize(vW.xz-cameraPosition.xz); float dF=length(fount.xz-cameraPosition.xz), dP=length(vW.xz-cameraPosition.xz);
        c+=(1.-day)*(vec3(.75,.85,1.)*smoothstep(.9975,1.,dot(tf,tp))*step(dP,dF+20.)*smoothstep(dF*.35,dF,dP)*pow(w,2.5)*1.1+vec3(1.,.5,.2)*pow(w,5.)*.5*shore); } // the fountain's and the promenade's lights in the water
      if(day>0.) c+=day*(vec3(1.,.95,.84)*pow(max(dot(reflect(-V,vec3(0.,1.,0.)),SUN),0.),35.)*w*w*2.4+vec3(.7)*pow(w,7.)*(.25+.5*shore));
      gl_FragColor=air(c,vW); }` })));
});
