// src/42-landmarks-lights.js · Outside, part 3: Jeddah's real towers (Jeddah Tower, the HQ Business Park, Burj Assila, King's Road Tower and more), mosques, the city's lights, aviation lights and ships.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
// Jeddah's real high-rises along the Corniche (heights scaled ~0.6 like Jeddah Tower; positions compressed into the view)
part(() => { seed = -1758147395; });
const steelDark = plainM('#4b4741');
function spire(g, y, h, r = 1.2) { g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .3, r, h, 8).translate(0, y + h / 2, 0), steelDark)); }
const landmark = (x, z, ry, build) => part(() => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; outside.add(g); build(g); });
const lens = (w, d, h, taper = .15, seg = 28) => { const g = new THREE.CylinderGeometry(.5 * (1 - taper), .5, 1, seg, 1).translate(0, .5, 0); g.scale(w, h, d); return facet(g); };
// Facade for the two towers drawn to look like they do now: uK 0 = a concrete frame under construction (slab edges and open
// storeys, sparse work lights at night) with glass cladding up to uGlass metres, uK 1 = blue reflective glass all the way up
// (office floors lit at night). uFL = storey height. Detail fades to its average once a storey is under a pixel (no shimmer).
function facadeM(kind, sd, glassTop, fl) {
  return outM({
    uniforms: { uK: { value: kind }, uSeed: { value: sd }, uGlass: { value: glassTop }, uFL: { value: fl } },
    fragmentShader: `uniform float uK, uSeed, uGlass, uFL;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 N=normalize(vN); float y=vW.y-(${GY.toFixed(1)}), wall=step(abs(N.y),.5);
        vec2 t2=normalize(vec2(-N.z,N.x)+1e-4); float u=dot(vW.xz,t2);
        float f=y/uFL, fl=floor(f), fy=fract(f), cu=u/3.6, cb=floor(cu), cx=fract(cu);
        float aa=clamp(1.6-max(fwidth(f),fwidth(cu))*2.2,0.,1.)*wall; // 1 = storeys resolved, 0 = averaged
        float sd=max(dot(N,SUN),0.), lam=.24+.86*sd+.12*max(N.y,0.);
        float gTop=uGlass+floor(h(vec2(floor(cb/7.),uSeed))*4.)*uFL; // cladding goes up a few storeys at a time, unevenly
        float glass=max(step(.5,uK),step(y,gTop))*wall;
        // by day: pale concrete slab edges over dark open storeys, columns; blue glass with mullions
        float slab=max(step(.7,fy),step(.95,cx)), prop=step(.8,h(vec2(cb*1.3,fl)+uSeed)); // slab edges, thin columns; some bays full of props
        vec3 conc=vec3(.66,.63,.58)*lam, hole=mix(vec3(.15,.15,.16)*(.75+.35*fy),conc*.55,prop*.7);
        vec3 frameD=mix(mix(hole,conc,.38),mix(hole,conc,slab),aa); frameD=mix(conc*.92,frameD,wall);
        vec3 blue=mix(vec3(.05,.14,.28),vec3(.28,.48,.72),clamp(.3+.5*sd+.25*h(vec2(cb,fl*.5)+uSeed)*aa,0.,1.));
        blue+=vec3(.85,.92,1.)*pow(sd,10.)*.35;
        float mull=max(step(.93,fract(u/1.6)),step(.9,fy));
        vec3 glassD=mix(blue,blue*.6,mull*aa*.6);
        vec3 dc=mix(frameD,glassD,glass);
        // by night: a dark frame with a few work lights (more near the top, where the crews are); dark glass, some lit offices
        float r=h(vec2(cb,fl)+uSeed), top=smoothstep(uGlass*2.,uGlass*3.3,y);
        float work=step(.968-.05*top,r)*step(.2,fy)*step(fy,.8)*step(.15,cx)*step(cx,.85);
        vec3 wl=vec3(1.,.76,.46)*(.7+.7*h(vec2(fl,cb*1.7)));
        vec3 frameN=mix(vec3(.011,.011,.013)+wl*(.035+.06*top)*(1.-aa),mix(vec3(.011,.011,.013),wl*1.3,work),aa);
        float office=step(.55,h(vec2(fl,uSeed*7.)))*step(.5,h(vec2(cb,fl)+uSeed*3.))*step(.18,fy)*step(fy,.82); // some offices still lit
        vec3 ow=vec3(.82,.9,1.)*(.4+.45*h(vec2(cb*.3,fl)));
        vec3 glassN=vec3(.01,.018,.032)+vec3(.02,.03,.05)*fy;
        glassN=mix(glassN+ow*.12*uK*(1.-aa),mix(glassN,ow,office*uK),aa);
        vec3 nc=mix(frameN,glassN,glass); nc=mix(vec3(.01),nc,wall);
        vec3 c=mix(nc,dc,day);
        gl_FragColor=air(c,vW); }`,
  });
}
// Burj Assila / Shangri-La Hotel & Residences (formerly the Sail Tower; 264.7 m, 65 storeys, scaled 0.6), up the Corniche
// just behind the HQ and to its left (where the Sumou twins stood until v12.4): a square tower dressed in some 2,200 fabric
// sails, one per balcony bay. Low down they lie almost flat, so the
// base reads solid and white; higher up they turn edge-on and the tower turns airy. Their positions drift in slow curves.
// Each sail has its own LED: at night a slow warm wave rises through them.
landmark(-104, -1225, .15, g => {
  const H = 159, W = 25, PH = 16;
  const m = outM({
    uniforms: { uH: { value: H } },
    fragmentShader: `uniform float uH;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 N=normalize(vN); float y=vL.y, wall=step(abs(N.y),.5);
        vec2 t2=normalize(vec2(-N.z,N.x)+1e-4); float u=dot(vW.xz,t2);
        float f=y/2.44, fl=floor(f), fy=fract(f), cu=u/2.6, cb=floor(cu), cx=fract(cu);
        float aa=smoothstep(.35,.18,max(fwidth(f),fwidth(cu)))*wall; // 1 = bays resolved, 0 = averaged (no shimmer far off)
        float sd=max(dot(N,SUN),0.), lam=.3+.8*sd+.1*max(N.y,0.), k=clamp((y-${PH}.)/(uH-${PH}.),0.,1.);
        float sw=mix(1.,.55,smoothstep(.05,.85,k)); // how much of each bay its sail covers: less as they turn edge-on
        float px=fract(cx+.32*sin(fl*.23+cb*.61)), sail=step(px,sw*mix(1.,.16,fy)), cov=sw*.58; // a triangle per bay
        vec3 cloth=vec3(.92,.88,.8)*lam, hole=vec3(.16,.17,.19)+vec3(.22,.23,.25)*lam; // white sails; balconies and glass behind
        vec3 dc=mix(mix(hole,cloth,cov),mix(hole,cloth,sail),aa);
        vec3 led=vec3(1.,.84,.62)*(.2+.8*(.5+.5*sin(time*.45-y*.055+u*.04))), dark=vec3(.008,.008,.01);
        float room=step(.72,h(vec2(cb,fl)))*step(.25,fy)*step(fy,.75);
        vec3 nc=mix(dark+led*cov*.35+vec3(.04,.028,.016),mix(dark+vec3(1.,.7,.4)*room*.5,led*.6,sail),aa);
        vec3 c=mix(nc,dc,day); c=mix(mix(vec3(.012),vec3(.5,.48,.44)*lam,day),c,wall);
        gl_FragColor=air(c,vW); }`,
  });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, W).translate(0, H / 2, 0), m));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W + 12, PH, W + 10).translate(0, PH / 2, 2), towerMat(0, .41, .45, PH))); // the podium, unclad
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W - 8, 3.5, W - 8).translate(0, H + 1.75, 0), steelDark)); // plant on the roof
  // three aviation lights (roof middle and two corners): the count keeps the seeded layout after them where it was
  [[0, 0], [-10, -10], [10, 10]].forEach(([dx, dz]) => TALL.push([-104 + dx, -1225 + dz, H + 4]));
});
// Golden Tower
landmark(70, -1440, .2, g => { g.add(new THREE.Mesh(new THREE.BoxGeometry(30, 123, 26).translate(0, 61.5, 0), towerMat(3, .8, .45, 123))); g.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 16).translate(0, 128, 0), towerMat(3, .82, .7, 10))); TALL.push([70, -1440, 133]); });
// King's Road Tower: the world's largest LED facade and "The Pearl" on top
let krtLed;
landmark(175, -1520, -.25, g => {
  g.add(new THREE.Mesh(new THREE.BoxGeometry(58, 102, 34).translate(0, 51, 0), towerMat(1, .7, .35, 102)));
  krtLed = new THREE.Mesh(new THREE.PlaneGeometry(52, 92), outM({
    uniforms: {}, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    fragmentShader: `
      vec3 pal(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
      void main(){ vec2 p=vL.xy/vec2(52.,92.)+.5;
        float w=sin(p.y*5.+time*.45)+sin(p.x*4.-time*.35)+sin((p.x+p.y)*3.5+time*.25);
        float scene=mod(floor(time/10.),3.);
        vec3 c=pal(w*.1+time*.015+scene*.3);
        c=mix(c,vec3(1.,.93,.82)*(.6+.4*sin(p.y*12.-time*1.2)),step(2.,scene)*.85);
        c*=mix(.8,.42,day); gl_FragColor=air(c,vW); }`,
  }));
  krtLed.position.set(0, 50, 18.5); g.add(krtLed);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 8, 12).translate(0, 106, 0), steelDark));
  const pearl = plainM('#c9d2da', [1.1, 1.25, 1.5]); g.add(new THREE.Mesh(new THREE.SphereGeometry(9, 28, 18).translate(0, 118, 0), pearl));
  TALL.push([175, -1520, 128]);
});
// Al Jawhara Tower: elliptical blue-glass tower
landmark(270, -1750, .6, g => { g.add(new THREE.Mesh(lens(36, 24, 112, .08), towerMat(1, .45, .4, 112))); TALL.push([270, -1750, 112]); });
// Beach Tower
landmark(-150, -1760, .1, g => { g.add(new THREE.Mesh(new THREE.BoxGeometry(28, 106, 22).translate(0, 53, 0), towerMat(2, .35, .3, 106))); TALL.push([-150, -1760, 106]); });
// Raffles Residences
landmark(60, -1980, -.3, g => { g.add(new THREE.Mesh(lens(30, 30, 119, .12, 8), towerMat(2, .9, .35, 119))); TALL.push([60, -1980, 119]); });
// Four Seasons Corniche twin towers
[[-200, -2080], [-165, -2120]].forEach(([x, z], i) => landmark(x, z, .2, g => { g.add(new THREE.Mesh(new THREE.BoxGeometry(24, 96 - i * 8, 20).translate(0, 48 - i * 4, 0), towerMat(2, .5 + i * .1, .35, 96 - i * 8))); TALL.push([x, z, 96]); }));
// The Headquarters Business Park (Batley Partners; 235.9 m to the tip, helipad at 231 m, 55 storeys; scaled 0.6), on the
// Corniche in front of the room: a blue glass sail. Its west end, to the sea, is a narrow upright edge; the long south face
// runs east, and the east edge slides down and out in one straight line, so the tower is a thin wedge in plan and a sail in
// elevation. Two-storey sky gardens notch the west end, the top is a pale screen, and a slim pale shaft beside it lifts the
// round helipad that shades the roof garden. It stands on angled pilotis over a sandstone podium.
landmark(-15, -880, 0, g => {
  const XL = -30, YB = 20, HT = 141.6, HR = 138.2, W0 = 60, WT = 15, ZW = 3, ZE = 8.5; // west edge x, base, top (west / east)
  const xr = y => XL + W0 + (WT - W0) * (y - YB) / (HR - YB), zr = x => ZW + (ZE - ZW) * (x - XL) / W0; // east edge; half-depth
  const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), n = v => [v[0], v[1], -v[2]];
  const SWb = [XL, YB, ZW], SWt = [XL, HT, ZW], SEb = [xr(YB), YB, zr(xr(YB))], SEt = [xr(HR), HR, zr(xr(HR))];
  quad(SWb, SEb, SEt, SWt); quad(n(SEb), n(SWb), n(SWt), n(SEt)); // south and north faces
  quad(n(SWb), SWb, SWt, n(SWt)); quad(SEb, n(SEb), n(SEt), SEt); // the west end and the sloping east edge
  quad(SWt, SEt, n(SEt), n(SWt)); quad(SEb, SWb, n(SWb), n(SEb)); // roof (falling east) and underside
  const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sail.computeVertexNormals();
  const mat = shaft => outM({
    uniforms: { uPart: { value: shaft } },
    fragmentShader: `uniform float uPart;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      // a line of width w at the top of each unit of x, filtered: once it's thinner than a pixel it fades to its average
      // (w) instead of crawling as the view moves; band() is a soft-edged stripe from a to b
      float lineAA(float x,float w){float fw=fwidth(x);return mix(smoothstep(1.-w-fw,1.-w+fw,fract(x)),w,smoothstep(w*.5,w*1.5,fw));}
      float band(float y,float a,float b){float fw=fwidth(y);return smoothstep(a-fw,a+fw,y)*(1.-smoothstep(b-fw,b+fw,y));}
      void main(){
        const float XL=${XL}., YB=${YB}., HT=${HT};
        vec3 N=normalize(vN); float y=vL.y, x=vL.x-XL, wall=step(abs(N.y),.5), shaft=step(.5,uPart);
        vec2 t2=normalize(vec2(-N.z,N.x)+1e-4); float u=dot(vW.xz,t2);
        float f=(y-YB)/2.58, fl=floor(f), fy=fract(f), cu=u/1.6, cb=floor(cu), cx=fract(cu);
        float aa=smoothstep(.35,.18,max(fwidth(f),fwidth(cu)))*wall; // windows resolved (1) or averaged (0)
        float sd=max(dot(N,SUN),0.), k=clamp((y-YB)/(HT-YB),0.,1.), S=HT-YB;
        float notch=band(y,YB+S*.07,YB+S*.07+5.)+band(y,YB+S*.27,YB+S*.27+5.)+band(y,YB+S*.47,YB+S*.47+5.)+band(y,YB+S*.66,YB+S*.66+5.)+band(y,YB+S*.85,YB+S*.85+5.);
        notch*=(1.-smoothstep(14.-fwidth(x),14.+fwidth(x),x))*wall*(1.-shaft); float crown=band(y,HT-12.,HT+1.)*wall*(1.-shaft);
        // by day: the sky in the glass, paler up high and along the west edge, slow cloud streaks; floor lines, mullions
        float streak=.5+.5*sin((x*.8-y*.5)*.3+sin(y*.05+x*.02)*2.5);
        vec3 glass=mix(vec3(.02,.055,.19),vec3(.034,.095,.36),.3+.7*k);
        glass=mix(glass,vec3(.06,.18,.62),(.2+.3*k+.15*(1.-smoothstep(2.,4.,x)))*streak*.7);
        glass=glass*(.8+.35*sd)+vec3(.3,.33,.36)*pow(sd,14.)*.6;
        vec3 dc=glass*(1.-.4*lineAA(f,.1)*wall-.18*lineAA(cu,.06)*wall); // floor lines and mullions
        dc=mix(dc,vec3(.09,.2,.4)*(.8+.4*sd),notch); // the sky gardens, set back
        dc=mix(dc,mix(vec3(.3,.42,.55),vec3(.62,.66,.68),lineAA(u/1.3,.18))*(.75+.35*sd),crown); // the pale screen on top
        dc=mix(dc,mix(vec3(.36,.46,.48),vec3(.66,.7,.7),lineAA(u/1.1,.3))*(.75+.35*sd),shaft); // the shaft: pale glass, white fins
        // by night: dark glass, some offices still lit, warm sky gardens, the screen and the shaft softly lit
        vec3 ng=vec3(.006,.012,.03)+vec3(.008,.016,.035)*k;
        float office=step(.58,h(vec2(fl,7.)))*step(.45,h(vec2(cb,fl)+3.))*step(.18,fy)*step(fy,.85);
        vec3 ow=vec3(.75,.86,1.)*(.35+.4*h(vec2(cb*.3,fl)));
        vec3 nc=mix(ng+ow*.09*(1.-aa),mix(ng,ow,office),aa);
        nc=mix(nc,vec3(1.,.68,.38)*.45,notch); nc=mix(nc,vec3(.42,.5,.58)*.3,crown);
        nc=mix(nc,vec3(.5,.62,.7)*.28+vec3(.3,.35,.4)*lineAA(u/1.1,.3)*.15,shaft);
        vec3 c=mix(nc,dc,day); c=mix(mix(vec3(.01),vec3(.42,.43,.45)*(.6+.4*sd),day),c,max(wall,shaft*wall));
        gl_FragColor=air(c,vW); }`,
  });
  g.add(new THREE.Mesh(sail, mat(0)));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(16, 55.4, 3.2).translate(XL + 28, 107.7, 0), mat(1))); // the shaft, rising out of the slope; kept
  // 3+ units inside the sail's faces where it's hidden, or at this distance the depth buffer can't tell them apart and it shows through
  const pad = plainM('#9a9c9e');
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(12.5, 11.6, 2.4, 48).translate(XL + 31, 137.4, 0), pad)); // the helipad
  const ring = plainM('#c4c6c6', [.3, 1.9, .6]);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(12.3, .35, 6, 48).rotateX(Math.PI / 2).translate(XL + 31, 138.7, 0), ring));
  const stone = plainM('#b9ab92');
  for (let i = 0; i < 7; i++) { // angled pilotis between the podium and the tower
    const x = XL + 5 + i * 8.3, z = (i % 2 ? -1 : 1) * (zr(x) - 1.5), p = new THREE.Mesh(new THREE.BoxGeometry(1.3, 8.6, 1.3), stone);
    p.position.set(x, 16.5, z); p.rotation.z = (i % 2 ? .3 : -.3); g.add(p);
  }
  g.add(new THREE.Mesh(new THREE.BoxGeometry(96, 13, 24).translate(XL + 44, 6.5, 0), towerMat(0, .52, .42, 13))); // the podium (parking)
  TALL.push([-15 + XL + 31, -880, 140]); // its light sits on the helipad
});
// mosques: green-lit minarets and floodlit domes across the city
part(() => {
  const shaftM = plainM('#b3a184', [.13, .10, .065]), ringM = plainM('#4e8c62', [.12, 1.05, .32]), domeM = plainM('#c4b394', [.20, .15, .085]);
  [[180, -420], [520, -360], [300, -760], [760, -640], [110, -980], [620, -1100], [980, -900], [420, -1320], [880, -1500], [240, -1900], [700, -2300], [1300, -1200], [1100, -2000]].forEach(([x, z], i) => {
    if (x < coastX(z) + 50) return;
    const g = new THREE.Group(); g.position.set(x, GY, z); outside.add(g);
    const h = R(34, 58);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, h, 10).translate(0, h / 2, 0), shaftM));
    [.62, .86].forEach(k => g.add(new THREE.Mesh(new THREE.TorusGeometry(2.3, .35, 6, 20).rotateX(Math.PI / 2).translate(0, h * k, 0), ringM)));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 5, 10).translate(0, h + 2.5, 0), ringM));
    if (i % 2 === 0) g.add(new THREE.Mesh(new THREE.SphereGeometry(8, 20, 10, 0, 6.283, 0, Math.PI / 2).translate(14, 10, 0), domeM), new THREE.Mesh(new THREE.BoxGeometry(26, 10, 22).translate(14, 5, 0), domeM));
  });
});
// the city's street lights: sodium, along a loose grid, fading into the haze
part(() => {
  const add = (x, z) => { if (x < coastX(z) + 34) return; const y = GY + R(6.5, 8); lightAt(x, y, z, rnd() < .14 ? [.85, .9, 1] : [1, .55, .22]); };
  for (let kz = 0; kz <= 53; kz++) { const z = -140 - kz * 70; for (let x = -325; x < 3000; x += 25) add(x + R(-.6, .6), z + (kz % 2 ? 5.5 : -5.5)); }
  for (let kx = -3; kx <= 27; kx++) { const x = kx * 110; for (let z = -140; z > -3850; z -= 25) add(x + 5.5, z + R(-.6, .6)); }
});
// aviation lights on the tall towers, Jeddah Tower included
const AVIATION = [];
const GLINT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }; // light added to what's behind it, never past white
// Jeddah Tower as it stands now (late 2026): a concrete frame about JT_FLOORS storeys up, of the planned 1 km. Three tapering
// wings stop a little short of the core, each in a band of yellow climbing formwork; the core climbs ahead with luffing cranes
// on top; blue glass cladding reaches about a third of the way. Update JT_FLOORS as it climbs (4 m storeys, scaled 0.6).
const JT_FLOORS = 125;
part(() => {
  const tg = new THREE.Group(); tg.position.set(430, GY, -2100); outside.add(tg);
  const FL = 4 * .6, H = JT_FLOORS * FL, FULL = 600; // core height now; the finished tower's height for the taper
  const mat = facadeM(0, .9, H * .3, FL);
  const wing = (len, wid, top) => { // a wing from the core outward (+z), narrowing and shortening with height like the finished tower
    const g = new THREE.BoxGeometry(1, 1, 1, 1, 12, 1).translate(0, .5, .5); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) * top, k = y / FULL; p.setX(i, p.getX(i) * wid * (1 - k * .5)); p.setZ(i, p.getZ(i) * len * (1 - k * .62)); p.setY(i, y); }
    g.computeVertexNormals(); return g;
  };
  const form = plainM('#c9a23a', [.55, .34, .09]); // yellow formwork, floodlit at night
  const tops = [H * .79, H * .76, H * .82];
  [[50, 26], [47, 25], [52, 27]].forEach(([len, wid], i) => {
    const m = new THREE.Mesh(wing(len, wid, tops[i]), mat); m.rotation.y = i * Math.PI * 2 / 3; tg.add(m);
    const k = tops[i] / FULL, L = len * (1 - k * .62), W = wid * (1 - k * .5); // formwork band wrapped round the wing's top storeys
    const f = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 9, L + .8).translate(0, tops[i] - 2.5, L / 2 + .4), form); f.rotation.y = m.rotation.y; tg.add(f);
  });
  tg.add(new THREE.Mesh(new THREE.CylinderGeometry(13, 16, H, 6).translate(0, H / 2, 0), mat)); // the core, ahead of the wings
  tg.add(new THREE.Mesh(new THREE.CylinderGeometry(14.6, 14.6, 12, 6).translate(0, H - 4, 0), form));
  const hoist = plainM('#8a6a5c'); // construction hoists up two wings
  [[0, 26], [1, 25]].forEach(([i, wid]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, tops[i], 2).translate(wid / 2 + 1.2, tops[i] / 2, 26), hoist); m.rotation.y = i * Math.PI * 2 / 3; tg.add(m); }); // up the side of the wing
  // three luffing cranes on the core: a mast, a jib raised about 40 degrees, a short counter-jib with its weight
  const crane = plainM('#6f8f96');
  const tips = [];
  [[.5, 24, 38], [2.6, 30, 42], [4.6, 20, 34]].forEach(([a, mast, jib], i) => {
    const cg = new THREE.Group(); cg.position.set(Math.cos(a * 2.1) * 6, H + 2, Math.sin(a * 2.1) * 6); cg.rotation.y = a; tg.add(cg);
    cg.add(new THREE.Mesh(new THREE.BoxGeometry(2, mast, 2).translate(0, mast / 2, 0), crane));
    const j = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, jib).translate(0, 0, jib / 2), crane); j.position.y = mast - 3; j.rotation.x = -.7; cg.add(j);
    cg.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 11).translate(0, mast - 3, -5.5), crane), new THREE.Mesh(new THREE.BoxGeometry(3.2, 3, 3).translate(0, mast - 4.5, -10), crane));
    const tip = new THREE.Vector3(0, mast - 3 + Math.sin(.7) * jib, Math.cos(.7) * jib).applyEuler(cg.rotation).add(cg.position); tips.push(tip);
  });
  // five aviation lights, as before (their count feeds the seeded layout that follows): two jib tips, the core, a wing's top
  // and its face halfway up
  [[tips[0].x, tips[0].y, tips[0].z], [tips[1].x, tips[1].y, tips[1].z], [0, H + 3, 0], [0, tops[0] + 2, 20], [0, H * .5, 50 * (1 - H * .5 / FULL * .62) + 1]].forEach(([x, y, z]) => AVIATION.push([430 + x, GY + y, -2100 + z]));
});
part(() => { // red lights on everything tall, blinking out of step
  TALL.forEach(([x, z, h]) => AVIATION.push([x, GY + h + 2, z]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(AVIATION.flat(), 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(AVIATION.map(() => rnd() * 6.28), 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...GLINT, uniforms: { ...U, scale: ptScaleU },
    vertexShader: `attribute float aPh; uniform float uTime, scale; varying float vA; varying float vDp; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vDp=-mv.z; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(14.*scale/vDp,3.,14.); vA=step(.35,fract(uTime*.5+aPh)); }`,
    fragmentShader: `uniform float uDay; varying float vA; varying float vDp; void main(){ float d=length(gl_PointCoord-.5), a=exp(-d*d*30.)+exp(-d*d*7.)*.22; gl_FragColor=vec4(vec3(1.,.16,.10)*a*vA*(.35+.65*exp(-vDp*.0004))*(1.-.75*uDay),1.); }` }));
  pts.frustumCulled = false; pts.renderOrder = 21; outside.add(pts);
});
part(() => { // ships waiting offshore, their deck lights on
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(46, 7, 9).translate(0, 3, 0), plainM('#4a4a4e'), 9), k = new THREE.Matrix4(); m.material.join = false; m.frustumCulled = false;
  for (let i = 0; i < 9; i++) { const x = R(-2600, -700), z = R(-2400, -4800); m.setMatrixAt(i, k.makeTranslation(x, GY, z)); lightAt(x - 12, GY + 9, z, [1, .92, .75], 9); lightAt(x + 14, GY + 8, z, [1, .85, .6], 7); } outside.add(m);
});
