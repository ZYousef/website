// src/23-diplomas.js · Wall: the two KFUPM diplomas (drawDip, DIPS).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
{ // framed degrees on the left pier, laid out like Yousef's real KFUPM diplomas: green calligraphy and blackletter, bilingual columns,
  // graduation date, registrar and president lines. The university emblem, the real signatures, the verification QR and the ID
  // line are deliberately not reproduced: the seal is a generic gold foil rosette, the signatures and QR are made up.
  const d = group('degrees'), GREEN = '#2c6a35', INK = '#2c2a26';
  // Arabic faces picked against the originals: the Thuluth heading → Amiri Bold with its harakat, the Diwani lines → Gulzar
  // (flowing, high-contrast nastaliq), the Naskh body (names, degree) → Noto Naskh Arabic. No free font is true Thuluth or Diwani.
  const BL = '"UnifrakturMaguntia", "EB Garamond", serif', DWN = 'Gulzar, Amiri, serif', NSK = '"Noto Naskh Arabic", Amiri, serif';
  // the university's name: the Thuluth calligraphy lifted from the photo of the real diploma (assets/diploma.js), tinted green
  let headInk = null; const headImg = new Image();
  headImg.onload = () => { const cv = document.createElement('canvas'); cv.width = headImg.naturalWidth; cv.height = headImg.naturalHeight; const o = cv.getContext('2d'); o.drawImage(headImg, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = GREEN; o.fillRect(0, 0, cv.width, cv.height); headInk = cv; redrawDips(); };
  if (typeof DIP_HEAD === 'string') headImg.src = DIP_HEAD;
  const mul = sd => () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const fit = (c, txt, x, y, font, px, maxW) => { c.font = font.replace('#', px); const m = c.measureText(txt).width; if (m > maxW) c.font = font.replace('#', Math.floor(px * maxW / m)); c.fillText(txt, x, y); };
  const drawDip = (c, w, h, D, seed) => {
    const r = mul(seed), X = f => f * w;
    c.setTransform(w / 1600, 0, 0, w / 1600, 0, 0); w = 1600; h = 1131; // layout in a fixed 1600-wide space, drawn at any texture size
    c.fillStyle = '#f2efe5'; c.fillRect(0, 0, w, h);
    const gr = c.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, w * .75); gr.addColorStop(0, 'rgba(255,255,252,.45)'); gr.addColorStop(1, 'rgba(150,135,100,.12)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    // faint security background: rows of small rosettes across the middle
    c.strokeStyle = 'rgba(110,112,100,.045)'; c.lineWidth = 1.3;
    for (let row = 0, y = 330; y < 960; y += 44, row++) for (let x = 110 + (row % 2) * 22; x < w - 100; x += 44) { c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    // titles
    if (headInk) { const tw = w * .68, th = tw * headInk.height / headInk.width; c.drawImage(headInk, (w - tw) / 2, 214 - th, tw, th); } // the real Thuluth heading
    else { c.fillStyle = GREEN; c.direction = 'rtl'; fit(c, 'جَامِعَةُ المَلِكِ فَهْدٍ لِلبِتْرُولِ وَالمَعَادِنِ', w / 2, 166, '700 #px Amiri, serif', 110, w * .66); c.direction = 'ltr'; } // until it decodes
    c.fillStyle = GREEN; fit(c, 'King Fahd University of Petroleum & Minerals', w / 2, 286, `400 #px ${BL}`, 66, w * .69);
    // English column
    const L = X(.27), Rr = X(.75), en = (t, y, px = 25, col = INK) => { c.fillStyle = col; fit(c, t, L, y, `400 #px ${BL}`, px, 560); };
    en('Based on the powers vested in the University Council', 345); en('and upon the recommendation of the faculty', 379);
    en('Yousef Abdullah Fares Almofadhali', 468, 40, GREEN); en('Alzahrani', 512, 40, GREEN);
    en('has been conferred the degree of', 583);
    en(D.en, 650, 33, GREEN);
    let y = 700; if (D.honEn) { en(D.honEn, y, 26); y += 66; } else y += 8;
    en('With all the rights, privileges and honors', y); en('thereunto appertaining', y + 34);
    // Arabic column
    const arF = (t, yy, px, font, col = INK, maxW = 540) => { c.fillStyle = col; c.direction = 'rtl'; fit(c, t, Rr, yy, font, px, maxW); c.direction = 'ltr'; };
    arF('استناداً إلى الصلاحيات المخولة لمجلس الجامعة', 340, 32, `400 #px ${DWN}`, INK, 470); arF('وبناءً على التوصيات المرفوعة من هيئة التدريس', 384, 32, `400 #px ${DWN}`, INK, 470);
    arF('تقـــرر منـــح', 424, 20, `400 #px ${NSK}`);
    arF('يوسف بن عبدالله بن فارس المفضلي الزهراني', 494, 34, `700 #px ${NSK}`, GREEN);
    arF('درجـــة', 583, 21, `400 #px ${NSK}`);
    arF(D.ar, 650, 30, `700 #px ${NSK}`, GREEN);
    let ya = 712; if (D.honAr) { arF(D.honAr, ya - 8, 23, `700 #px ${NSK}`); ya += 60; } else ya += 14;
    arF('مع ما يلازم هذه الدرجة من حقوق وامتيازات.', ya, 30, `400 #px ${DWN}`, INK, 450);
    // graduation date
    c.fillStyle = INK; c.direction = 'rtl'; c.font = `400 18px ${NSK}`; c.fillText('تاريخ التخرج', w / 2, 822); c.direction = 'ltr';
    c.font = '400 20px "EB Garamond"'; c.fillText('Graduation date', w / 2, 848); c.font = '600 27px "EB Garamond"'; c.fillText(D.date, w / 2, 880);
    // decorative QR (random modules, encodes nothing) + Verify
    const qx = X(.14) - 50, qy = 900, m = 100 / 25; c.fillStyle = '#1d1d1b';
    for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) { const fin = (a, b) => a < 7 && b < 7; const inF = fin(i, j) || fin(24 - i, j) || fin(i, 24 - j); if (inF) continue; if (r() < .48) c.fillRect(qx + i * m, qy + j * m, m, m); }
    [[0, 0], [18, 0], [0, 18]].forEach(([i, j]) => { c.fillRect(qx + i * m, qy + j * m, 7 * m, 7 * m); c.fillStyle = '#f2efe5'; c.fillRect(qx + (i + 1) * m, qy + (j + 1) * m, 5 * m, 5 * m); c.fillStyle = '#1d1d1b'; c.fillRect(qx + (i + 2) * m, qy + (j + 2) * m, 3 * m, 3 * m); });
    c.font = '400 15px "EB Garamond"'; c.fillText('Verify', X(.14), 1022);
    // signatures (made-up strokes) and titles
    const sig = (x, yy) => { // looping cursive stroke (a trochoid with uneven loop heights), a tall first letter and a return flourish
      c.strokeStyle = 'rgba(24,34,98,.9)'; c.lineCap = 'round'; c.lineJoin = 'round';
      const loops = 5 + (r() * 3 | 0), len = 150, a = len / (loops * Math.PI * 2), amps = Array.from({ length: loops + 1 }, (_, k) => (k === 0 ? 30 : 9) + r() * 16), tilt = .35;
      c.beginPath();
      for (let i = 0; i <= 320; i++) { const t = i / 320 * loops * Math.PI * 2, k = Math.floor(t / (Math.PI * 2)), dy = -amps[k] * Math.sin(t); const px = x - len / 2 + a * t + 10 * Math.cos(t + Math.PI) - dy * tilt, py = yy + dy; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.lineWidth = 2.3; c.stroke();
      c.beginPath(); c.moveTo(x + len / 2 + 6, yy - 4); c.bezierCurveTo(x + len / 2 + 40, yy + 26, x - 30, yy + 36 + r() * 8, x - len / 2 - 26, yy + 14); c.lineWidth = 1.7; c.stroke();
    };
    sig(X(.33), 930); sig(X(.70), 930);
    c.fillStyle = INK; c.direction = 'rtl'; c.font = `400 21px ${NSK}`; c.fillText('مسجل الجامعة', X(.33), 990); c.fillText('رئيس الجامعة', X(.70), 990); c.direction = 'ltr';
    c.font = '400 21px "EB Garamond"'; c.fillText('University Registrar', X(.33), 1022); c.fillText('University President', X(.70), 1022);
    // generic gold foil rosette where the emblem sits on the original
    c.save(); c.translate(w / 2, 975);
    for (let i = 0; i < 48; i++) { c.rotate(Math.PI * 2 / 48); c.fillStyle = i % 2 ? '#c49d45' : '#ddbb64'; c.beginPath(); c.moveTo(-4.5, -50); c.lineTo(0, -64); c.lineTo(4.5, -50); c.closePath(); c.fill(); }
    const sg = c.createRadialGradient(-15, -15, 5, 0, 0, 52); sg.addColorStop(0, '#f2da90'); sg.addColorStop(.6, '#c9a043'); sg.addColorStop(1, '#9f7b2a'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 51, 0, 7); c.fill();
    c.strokeStyle = 'rgba(105,76,18,.5)'; c.lineWidth = 1.6; [43, 24].forEach(rad => { c.beginPath(); c.arc(0, 0, rad, 0, 7); c.stroke(); });
    for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, -41); c.stroke(); }
    c.restore();
    // blind emboss, bottom right: white relief rings, no emblem
    c.save(); c.translate(X(.85), 965);
    [[0, 'rgba(255,255,255,.55)'], [1.6, 'rgba(120,110,90,.16)']].forEach(([o, col]) => { c.strokeStyle = col; c.lineWidth = 2.2; [72, 64, 34].forEach(rad => { c.beginPath(); c.arc(o, o, rad, 0, 7); c.stroke(); }); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; c.beginPath(); c.arc(o + Math.cos(a) * 49, o + Math.sin(a) * 49, 3, 0, 7); c.stroke(); } });
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    noise(c, c.canvas.width, c.canvas.height, .025, c.canvas.width * c.canvas.height / 30, 1.2, r);
  };
  const DIPS = [
    { y: 1.645, seed: 2025, en: 'Master of High Performance and Cloud Computing', ar: 'ماجستير في الحوسبة عالية الأداء والحوسبة السحابية', date: 'May 28, 2025' },
    { y: 1.37, seed: 2022, en: 'Bachelor of Science in Computer Science', ar: 'بكالوريوس علوم في علوم الحاسب الآلي', honEn: 'with Third Honors', honAr: 'مع مرتبة الشرف الثالثة', date: 'Jan. 5, 2022' },
  ];
  const DW = LITE ? 1200 : 1600, DH = Math.round(DW / 1.4147);
  DIPS.forEach((D, i) => {
    const g = group(i ? 'dipBS' : 'dipMS', d); g.position.set(-1.1, D.y, WZ + .012); // each one its own close-up (degree-ms, degree-bs)
    add(RB(.27, .205, .022, .003), stdM(0x141210, .38, .1), g, 0, 0, 0); // thin black frame, paper straight behind the glass like the originals
    D.w = DW; D.tex = ctex(DW, DH, (c, w, h) => drawDip(c, w, h, D, D.seed));
    D.paper = add(new THREE.PlaneGeometry(.246, .174), stdM(0xffffff, .82, 0, { map: D.tex }), g, 0, 0, .0114, 0, 0, 0, false);
    const gl = add(new THREE.PlaneGeometry(.25, .18), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .14, transparent: true, opacity: .14, envMapIntensity: 1.6, depthWrite: false }), g, 0, 0, .0125, 0, 0, 0, false); gl.renderOrder = 3;
    D.glass = gl; D.name = g.name;
  });
  // the calligraphy and blackletter faces load in the background; redraw the diplomas once they arrive (no wait at boot)
  // (load() resolves with no faces while the font stylesheet is still arriving, so keep trying for a while)
  const want = [ ['400 30px Gulzar', 'جامعة'], ['700 30px "Noto Naskh Arabic"', 'جامعة'], ['400 30px "Noto Naskh Arabic"', 'جامعة'], ['400 40px UnifrakturMaguntia', 'King']];
  function redrawDips() { if (DIPS[0].tex) DIPS.forEach(D => { const cv = document.createElement('canvas'); cv.width = D.w; cv.height = Math.round(D.w / 1.4147); drawDip(cv.getContext('2d'), cv.width, cv.height, D, D.seed); D.tex.image = cv; D.tex.needsUpdate = true; }); } // fresh canvas: no second pixel readback
  // zoomed in close (the degree close-ups), a diploma is redrawn at 2048 px across so its small print stays sharp; a new texture,
  // since a GPU texture keeps the size it was made with
  // reading one up close, its glass all but clears (the reflected window lattice would sit over the print)
  OBJ.stepDipGlass = dt => DIPS.forEach(D => {
    const m = D.glass.material, want = ZM.on && ZM.obj === D.name && ZM.z < .95 ? .02 : .14; if (Math.abs(want - m.opacity) < .001) return;
    m.opacity += (want - m.opacity) * Math.min(1, dt * 5); m.envMapIntensity = 1.6 * m.opacity / .14;
  });
  OBJ.sharpDip = i => {
    const D = DIPS[i]; if (!D || D.w >= 2048) return; D.w = 2048; const old = D.tex;
    D.tex = ctex(2048, Math.round(2048 / 1.4147), (c, w, h) => drawDip(c, w, h, D, D.seed)); D.paper.material.map = D.tex; D.paper.material.needsUpdate = true; old.dispose();
  };
  const upgrade = (tries = 0) => Promise.all(want.map(([f, t]) => document.fonts.load(f, t))).then(found => {
    if (found.every(a => a.length)) redrawDips();
    else if (tries < 10) setTimeout(() => upgrade(tries + 1), 1500);
  }).catch(() => {});
  upgrade();
  pickable('dipMS', 'degree-ms'); pickable('dipBS', 'degree-bs'); // the frame group 'degrees' is the Education view of both
}
