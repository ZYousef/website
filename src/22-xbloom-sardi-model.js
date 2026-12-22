// src/22-xbloom-sardi-model.js · Desk: the xBloom Studio, Sardi's books and headphones, and the architectural model (real estate).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
part(() => { // xBloom Studio (Moonlight White), from product photos: full-height right column with A/B/C knobs and dot-matrix LED,
  // cantilevered grinder block over the top-left, dripper on an arm in the open bay, black ribbed drip tray. 170 × 204 × 426 mm.
  const x = group('xbloom'); x.position.set(-.87, D, -.22); x.rotation.y = .42;
  const body = stdM('#e9e4da', .36), blk = stdM(INK, .45), blkGloss = stdM('#101113', .18), silver = stdM('#d4d6d8', .22, 1);
  const Wd = .17, Dp = .204, H = .426, T = .02;
  add(RB(Wd + .004, T, Dp + .004, .003), blk, x, 0, T / 2, 0); for (let i = 0; i < 16; i++) add(BX(.003, .002, .15, .08), stdM('#4a4d52', .4), x, -.082 + i * .0062, T + .001, .02); // drip tray with a ribbed grate
  add(RB(.075, H - T, Dp, .006, 2, .05), body, x, .0475, T + (H - T) / 2, 0); // right column (full height)
  add(BX(.003, H - .255 - .002, Dp + .0005, .1), stdM('#6d6a64', .6), x, .0095, .255 + (H - .255) / 2, 0); // seam between column and grinder block
  // grinder block: chamfered front-top edge, hinged lid with a silver lip
  const prof = new THREE.Shape(); [[-.102, .255], [.102, .255], [.102, .392], [.064, .426], [-.102, .426]].forEach(([z, y], i) => i ? prof.lineTo(z, y) : prof.moveTo(z, y));
  const gGeo = new THREE.ExtrudeGeometry(prof, { depth: .091, steps: 2, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 1 }); gGeo.rotateY(-Math.PI / 2); gGeo.translate(.006, 0, 0); add(gGeo, body, x);
  const lidAng = Math.atan2(.034, .038);
  add(BX(.086, .002, .05), stdM('#e2dfd8', .34), x, -.0395, .4095, .083, lidAng); add(new THREE.CylinderGeometry(.0018, .0018, .086, 8), silver, x, -.0395, .392, .1025, 0, 0, Math.PI / 2); add(BX(.084, .0015, .15), stdM('#e4e1da', .36), x, -.0395, .4268, -.025);
  // A / B / C knobs and the dot-matrix display on the column front
  const lab = labelTex(256, 48, '#e9e4da', ['A', 'B', 'C'].map((t, i) => ({ t, y: 26, x: 48 + i * 68, font: HJ(44, 600), color: '#6d6a64' }))); add(PL(.06, .0112), stdM('#fff', .4, 0, { map: lab }), x, .0475, .336, Dp / 2 + .0004);
  [-.0168, 0, .0168].forEach(dx => { add(new THREE.CylinderGeometry(.0058, .0062, .009, 24), blkGloss, x, .0475 + dx, .32, Dp / 2 + .0045, Math.PI / 2); add(new THREE.CylinderGeometry(.0015, .0015, .0005, 6), silver, x, .0475 + dx + .003, .3225, Dp / 2 + .0093, Math.PI / 2); });
  const ledC = document.createElement('canvas'); ledC.width = 400; ledC.height = 120; const ledTex = texOf(ledC); OBJ.xbLed = { c: ledC, t: ledTex };
  add(PL(.058, .0175), stdM('#101113', .3, 0, { emissiveMap: ledTex, emissiveIntensity: 2.6 }), x, .0475, .293, Dp / 2 + .0005);
  // spout under the grinder block, dripper arm + ring holder + Omni Dripper with paper filter
  add(new THREE.CylinderGeometry(.011, .013, .006, 24), silver, x, -.04, .251, .035); add(new THREE.CylinderGeometry(.0025, .0025, .008, 8), silver, x, -.04, .245, .035);
  add(BX(.052, .01, .026), blk, x, -.016, .205, .035); add(new THREE.TorusGeometry(.046, .0045, 8, 40), blk, x, -.04, .21, .035, Math.PI / 2);
  const V = a => a.map(([p, q]) => new THREE.Vector2(p, q));
  add(new THREE.LatheGeometry(V([[.034, 0], [.037, .003], [.044, .058], [.046, .065], [.042, .065], [.04, .058], [.033, .006], [0, .006]]), 40), stdM('#efeae2', .3), x, -.04, .17, .035); add(two(new THREE.CylinderGeometry(.04, .031, .048, 32, 2, true)), stdM('#f5f1ea', .85), x, -.04, .2, .035);
  // glass server on the tray, with the coffee that fills it
  const glass = live(add(new THREE.LatheGeometry(V([[0, 0], [.045, 0], [.049, .012], [.049, .075], [.034, .102], [.035, .118], [.038, .12]]), 40), glassM(.08, .06, { side: THREE.DoubleSide, boost: 2 }), x, -.04, T, .035)); glass.renderOrder = 52;
  const coffee = live(add(new THREE.CylinderGeometry(.047, .045, 1, 32).translate(0, .5, 0), stdM('#2a1307', .08), x, -.04, T + .002, .035)); coffee.scale.y = .012; OBJ.xbCoffee = coffee;
  const s1 = live(add(new THREE.CylinderGeometry(.0017, .0021, 1, 8).translate(0, -.5, 0), flatM([.8, .78, .72], { opacity: .55 }), x, -.04, .241, .035)); s1.scale.y = .045;
  const s2 = live(add(new THREE.CylinderGeometry(.0012, .0016, 1, 8).translate(0, -.5, 0), flatM('#3a1a08', { opacity: .85 }), x, -.04, .17, .035)); s1.visible = s2.visible = false; OBJ.xbStreams = [s1, s2]; OBJ.xbTop = .17;
  pickable('xbloom', 'xbloom');
});
part(() => { // Sardi: books + headphones
  const s = group('sardi'); s.position.set(.7, D, .22); s.rotation.y = -.35; seed = 777;
  const covers = ['#173a63', '#1f625d', '#b8402f'], pages = stdM('#eee4cf', .9);
  covers.forEach((c, i) => {
    const h = .028 - i * .004, y = [0, .028, .052][i], b = new THREE.Group(), cover = stdM(c, .5); b.position.set(R(-.008, .008), y, R(-.008, .008)); b.rotation.y = R(-.12, .12); s.add(b);
    add(BX(.146, h - .005, .209), pages, b, .001, h / 2, 0); add(BX(.15, .0025, .215), cover, b, 0, h - .00125, 0); add(BX(.15, .0025, .215), cover, b, 0, .00125, 0); add(BX(.0025, h, .215), cover, b, -.07375, h / 2, 0);
    if (i === 2) add(PL(.148, .211), stdM('#fff', .5, 0, { map: labelTex(520, 740, c, [{ t: 'سردي', y: 290, font: HJ(250, 700), color: '#ffe9c9', align: 'center', rtl: true }, { t: 'SARDI', y: 520, font: HJ(104, 600), color: '#ffe9c9', align: 'center' }, { t: 'كتابك، ملخّصًا بصوت', y: 632, font: HJ(56, 500), color: '#ffcfa8', align: 'center', rtl: true }]) }), b, 0, h + .0003, 0, -Math.PI / 2);
  });
  const hp = new THREE.Group(); hp.position.set(0, .07, 0); hp.rotation.set(0, .5, 0); s.add(hp);
  add(new THREE.TorusGeometry(.085, .0075, 8, 36, Math.PI), stdM('#e9e4da', .35), hp, 0, .012, 0, -Math.PI / 2);
  [-1, 1].forEach(k => { add(new THREE.CylinderGeometry(.042, .042, .026, 36), stdM('#e9e4da', .35), hp, k * .087, .042, 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.03, .03, .002, 32), brass, hp, k * .1005, .042, 0, 0, 0, Math.PI / 2); add(new THREE.TorusGeometry(.031, .0105, 8, 28), stdM('#4a3a30', .85), hp, k * .066, .042, 0, 0, Math.PI / 2); });
  pickable('sardi', 'sardi');
});
part(() => { // real estate: architectural model on the sill (placeholder project)
  const r = group('realestate'), wm = stdM('#f1ede6', .7), pane = stdM('#7fa9bb', .12, .1); r.position.set(-.42, WB + .012, WZ + .05); r.rotation.y = .15;
  add(RB(.2, .008, .12, .002), stdM('#8a6a4a', .6), r, 0, .004, 0); add(BX(.09, .05, .06), wm, r, -.03, .033, -.01); add(BX(.06, .03, .05), wm, r, .04, .023, .01); add(BX(.1, .004, .07), wm, r, -.025, .06, -.01);
  add(BX(.05, .02, .002), pane, r, -.03, .03, .021); add(BX(.035, .013, .002), pane, r, .04, .022, .0355); add(BX(.03, .0015, .02), stdM('#3fb2c9', .1), r, -.03, .0088, .043);
  [[.08, .04], [.075, -.035], [-.08, .045]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(.0015, .0015, .02, 5), stdM('#5a3b20', .8), r, x, .018, z); add(new THREE.SphereGeometry(.012, 10, 7), stdM('#5b7d45', .9), r, x, .032, z); });
  add(new THREE.TorusGeometry(.009, .0022, 6, 20), brass, r, .06, .0102, .045, Math.PI / 2); add(BX(.028, .002, .006), brass, r, .082, .0102, .045); // key on the sill
  pickable('realestate', 'realestate');
});
