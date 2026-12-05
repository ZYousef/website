// src/22-xbloom-sardi-model.js · Desk: the xBloom Studio, Sardi's books and headphones, and the architectural model (real estate).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
{ // xBloom Studio (Moonlight White), from product photos: full-height right column with A/B/C knobs and dot-matrix LED,
  // cantilevered grinder block over the top-left, dripper on an arm in the open bay, black ribbed drip tray. 170 × 204 × 426 mm.
  const x = group('xbloom'); x.position.set(-.87, D, -.22); x.rotation.y = .42;
  const body = new THREE.MeshPhysicalMaterial({ color: 0xebe8e1, roughness: .46, metalness: 0, clearcoat: .35, clearcoatRoughness: .4 });
  const blk = stdM(0x141414, .5), blkGloss = stdM(0x101010, .22), silver = stdM(0xd4d6d8, .22, 1);
  const Wd = .17, Dp = .204, H = .426, T = .02;
  // drip tray with ribbed grate
  add(new THREE.BoxGeometry(Wd + .004, T, Dp + .004), blk, x, 0, T / 2, 0);
  const rib = ctex(512, 64, (c, w, h) => { c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { c.fillStyle = '#3a3a3a'; c.fillRect(i, 0, 8, h); } }, { srgb: true, rep: [1, 1] });
  add(new THREE.PlaneGeometry(.1, .15), stdM(0xffffff, .35, .2, { map: rib, bumpMap: rib, bumpScale: 1.5 }), x, -.035, T + .0006, .02, -Math.PI / 2, 0, 0, false);
  // right column (full height)
  add(RB(.075, H - T, Dp, .0035, 2), body, x, .0475, T + (H - T) / 2, 0);
  // seam between column and grinder block
  add(new THREE.BoxGeometry(.003, H - .255 - .002, Dp + .0005), stdM(0x6d6a64, .6), x, .0095, .255 + (H - .255) / 2, 0, 0, 0, 0, false);
  // grinder block: chamfered front-top edge, hinged lid with a silver lip
  const prof = new THREE.Shape(); [[-.102, .255], [.102, .255], [.102, .392], [.064, .426], [-.102, .426]].forEach(([z, y], i) => i ? prof.lineTo(z, y) : prof.moveTo(z, y));
  const gGeo = new THREE.ExtrudeGeometry(prof, { depth: .091, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 2 });
  gGeo.rotateY(-Math.PI / 2); gGeo.translate(.006, 0, 0);
  add(gGeo, body, x, .0, 0, 0);
  const lidAng = Math.atan2(.034, .038);
  add(new THREE.BoxGeometry(.086, .002, .05), stdM(0xe2dfd8, .38), x, -.0395, .4095, .083, lidAng);
  add(new THREE.CylinderGeometry(.0018, .0018, .086, 12), silver, x, -.0395, .392, .1025, 0, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(.084, .0015, .15), stdM(0xe4e1da, .4), x, -.0395, .4268, -.025); // top lid
  // A / B / C knobs and the dot-matrix display on the column front
  const lab = labelTex(256, 48, '#ebe8e1', [{ t: 'A', y: 26, x: 50, font: '500 30px "IBM Plex Sans"', color: '#7d7a74' }, { t: 'B', y: 26, x: 118, font: '500 30px "IBM Plex Sans"', color: '#7d7a74' }, { t: 'C', y: 26, x: 186, font: '500 30px "IBM Plex Sans"', color: '#7d7a74' }]);
  add(new THREE.PlaneGeometry(.06, .0112), stdM(0xffffff, .5, 0, { map: lab }), x, .0475, .336, Dp / 2 + .0004, 0, 0, 0, false);
  [-.0168, 0, .0168].forEach(dx => { add(new THREE.CylinderGeometry(.0058, .0062, .009, 32), blkGloss, x, .0475 + dx, .32, Dp / 2 + .0045, Math.PI / 2); add(new THREE.CylinderGeometry(.0015, .0015, .0005, 8), silver, x, .0475 + dx + .003, .3225, Dp / 2 + .0093, Math.PI / 2); });
  const ledC = document.createElement('canvas'); ledC.width = 400; ledC.height = 120;
  const ledTex = new THREE.CanvasTexture(ledC); ledTex.colorSpace = THREE.SRGBColorSpace; ledTex.anisotropy = ANISO;
  add(new THREE.PlaneGeometry(.058, .0175), new THREE.MeshStandardMaterial({ color: 0xebe8e1, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 1.6, roughness: .45 }), x, .0475, .293, Dp / 2 + .0005, 0, 0, 0, false);
  OBJ.xbLed = { c: ledC, t: ledTex };
  // spout under the grinder block
  add(new THREE.CylinderGeometry(.011, .013, .006, 32), silver, x, -.04, .251, .035);
  add(new THREE.CylinderGeometry(.0025, .0025, .008, 12), silver, x, -.04, .245, .035);
  // dripper arm + ring holder + Omni Dripper with paper filter
  add(new THREE.BoxGeometry(.052, .01, .026), blk, x, -.016, .205, .035);
  add(new THREE.TorusGeometry(.046, .0045, 12, 64), blk, x, -.04, .21, .035, Math.PI / 2);
  const drP = [[.034, 0], [.037, .003], [.044, .058], [.046, .065], [.042, .065], [.04, .058], [.033, .006], [0, .006]].map(([a, b]) => new THREE.Vector2(a, b));
  add(new THREE.LatheGeometry(drP, 64), stdM(0xefeae2, .3), x, -.04, .17, .035);
  add(new THREE.CylinderGeometry(.04, .031, .048, 48, 1, true), stdM(0xf5f1ea, .85, 0, { side: THREE.DoubleSide }), x, -.04, .2, .035);
  // glass server on the tray, with the coffee that fills it
  const carafe = [[0, 0], [.045, 0], [.049, .012], [.049, .075], [.034, .102], [.035, .118], [.038, .12]].map(([a, b]) => new THREE.Vector2(a, b));
  add(new THREE.LatheGeometry(carafe, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .14, transmission: 0, transparent: true, opacity: .22, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide }), x, -.04, T, .035, 0, 0, 0, false).renderOrder = 2;
  const coffee = add(new THREE.CylinderGeometry(.047, .045, 1, 48).translate(0, .5, 0), stdM(0x2a1307, .1), x, -.04, T + .002, .035, 0, 0, 0, false);
  coffee.scale.y = .012; OBJ.xbCoffee = coffee;
  const water = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.25, 1.15), transparent: true, opacity: .55, depthWrite: false });
  const s1 = add(new THREE.CylinderGeometry(.0017, .0021, 1, 8).translate(0, -.5, 0), water, x, -.04, .241, .035, 0, 0, 0, false); s1.scale.y = .045;
  const s2 = add(new THREE.CylinderGeometry(.0012, .0016, 1, 8).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0x3a1a08, transparent: true, opacity: .85 }), x, -.04, .17, .035, 0, 0, 0, false);
  s1.visible = s2.visible = false; OBJ.xbStreams = [s1, s2]; OBJ.xbTop = .17;
  const st = ctex(128, 128, c => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  OBJ.xbSteam = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false, color: 0xfff4e6 })); s.position.set(-.04, .14, .035); s.scale.setScalar(.03); x.add(s); OBJ.xbSteam.push({ s, ph: i / 7 }); }
  pickable('xbloom', 'xbloom');
}
{ // Sardi: books + headphones
  const s = group('sardi'); s.position.set(.7, D, .22); s.rotation.y = -.35;
  const covers = [['#142d4e', '#e1ecb6'], ['#28594c', '#ebe3ce'], ['#7a3b2a', '#f2e6cf']];
  covers.forEach(([c, ink], i) => {
    const h = .028 - i * .004, y = [0, .028, .052][i];
    const b = new THREE.Group(); b.position.set(R(-.008, .008), y, R(-.008, .008)); b.rotation.y = R(-.12, .12); s.add(b);
    const pages = stdM(0xeee4cf, .9);
    const top = i === 2 ? labelTex(520, 740, c, [{ t: 'سردي', y: 340, font: '600 150px "IBM Plex Sans Arabic"', color: '#e1ecb6', align: 'center', rtl: true }, { t: 'SARDI', y: 470, font: '600 60px "IBM Plex Mono"', color: '#e1ecb6', align: 'center' }, { t: 'كتابك، ملخّصًا بصوت', y: 610, font: '400 40px "IBM Plex Sans Arabic"', color: '#c9d6e6', align: 'center', rtl: true }]) : null;
    const coverM = stdM(c, .6), topM = top ? stdM(0xffffff, .6, 0, { map: top }) : coverM;
    add(new THREE.BoxGeometry(.15, h, .215), [pages, coverM, topM, coverM, pages, pages], b, 0, h / 2, 0);
  });
  const hp = new THREE.Group(); hp.position.set(0, .07, 0); hp.rotation.set(0, .5, 0); s.add(hp);
  const band = new THREE.TorusGeometry(.085, .008, 10, 40, Math.PI);
  add(band, stdM(0x1b1b1b, .4), hp, 0, .012, 0, -Math.PI / 2, 0, 0);
  [-1, 1].forEach(k => add(new THREE.CylinderGeometry(.042, .042, .03, 40), stdM(0x232120, .45), hp, k * .085, .042, 0, 0, 0, Math.PI / 2));
  [-1, 1].forEach(k => add(new THREE.TorusGeometry(.032, .01, 10, 32), stdM(0x3a3633, .9), hp, k * .066, .042, 0, 0, Math.PI / 2));
  pickable('sardi', 'sardi');
}
{ // real estate: architectural model on the sill (placeholder project)
  const r = group('realestate'); r.position.set(-.42, WB + .012, WZ + .05); r.rotation.y = .15;
  const wm = stdM(0xf1ede6, .7), glassish = stdM(0x9fb7c4, .15, .2);
  add(RB(.2, .008, .12, .002), stdM(0x6d5a46, .7), r, 0, .004, 0);
  add(new THREE.BoxGeometry(.09, .05, .06), wm, r, -.03, .033, -.01);
  add(new THREE.BoxGeometry(.06, .03, .05), wm, r, .04, .023, .01);
  add(new THREE.BoxGeometry(.1, .004, .07), wm, r, -.025, .06, -.01);
  add(new THREE.BoxGeometry(.05, .02, .002), glassish, r, -.03, .03, .021);
  [[.08, .04], [.075, -.035], [-.08, .045]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(.0015, .0015, .02, 6), stdM(0x5a3b20, .8), r, x, .018, z); add(new THREE.SphereGeometry(.012, 12, 8), stdM(0x4f6b3a, .9), r, x, .032, z); });
  // key on the sill
  add(new THREE.TorusGeometry(.009, .0022, 8, 24), brass, r, .06, .01, .045, Math.PI / 2);
  add(new THREE.BoxGeometry(.028, .002, .006), brass, r, .082, .01, .045);
  pickable('realestate', 'realestate');
}
