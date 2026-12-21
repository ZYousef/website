// src/23-diplomas.js · Wall: the two KFUPM diplomas.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
part(() => { // framed degrees on the left pier, laid out like Yousef's real KFUPM diplomas. They're pictures, drawn once by
  // tools/diplomas.mjs (the lettering needs five typefaces nobody has to download for this): a small one for the room, and a big
  // one, sharp enough for the small print, that's fetched when one is looked at up close (sharpDip).
  const d = group('degrees'), DIPS = OBJ.dips = [{ y: 1.645, id: 'ms' }, { y: 1.37, id: 'bs' }];
  DIPS.forEach((D, i) => {
    const g = group(i ? 'dipBS' : 'dipMS', d); g.position.set(-1.1, D.y, WZ + .012); // each one its own close-up (degree-ms, degree-bs)
    const fr = stdM('#17181b', .3), w = .27, h = .205, b = .012; add(BX(w, h, .012, .05), fr, g, 0, 0, -.003); // thin black frame, paper straight behind the glass like the originals
    [[0, h / 2 - b / 2, w, b], [0, b / 2 - h / 2, w, b], [w / 2 - b / 2, 0, b, h - 2 * b], [b / 2 - w / 2, 0, b, h - 2 * b]].forEach(([x, y, W, H]) => add(RB(W, H, .02, .002, 1, .05), fr, g, x, y, .001));
    D.paper = add(PL(.246, .181, .03), stdM('#e4dccb', .8, 0, { map: itex(`room/diploma-${D.id}.webp`) }), g, 0, 0, .0036);
    D.glass = live(add(PL(.246, .181, .3), glassM(.05, 0, { boost: 1.4 }), g, 0, 0, .0082)); D.glass.renderOrder = 53; D.name = g.name;
  });
  OBJ.sharpDip = i => { const D = DIPS[i]; if (!D || D.big) return; D.big = itex(`room/diploma-${D.id}-big.webp`, { later: true, then: () => { D.paper.material.uniforms.map.value = D.big; } }); };
  // reading one up close, its glass all but clears (the reflected window would sit over the print)
  OBJ.stepDipGlass = dt => DIPS.forEach(D => { const k = D.glass.material.uniforms.k, want = ZM.on && ZM.obj === D.name && ZM.z < .95 ? .12 : 1; if (Math.abs(want - k.value) > .001) k.value += (want - k.value) * Math.min(1, dt * 5); });
  pickable('dipMS', 'degree-ms'); pickable('dipBS', 'degree-bs'); // the frame group 'degrees' is the Education view of both
});
