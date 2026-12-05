// src/33-deck.js · The tape deck: playing the recordings, the TV's power button, eject, volume by where you look, sound placed at the TV.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── the tape deck ───────────────────────── */
// A tape plays as soon as it goes in (that click is what lets the browser play sound) and keeps playing while you look around
// the room. It stops when you press the TV's red power button (on the set, or the ⏻ on its screen), click the deck's slot or the
// Eject button to take it out, or the story ends; picking another tape swaps it in. While a tape is in, the screen stays on it.
// Recordings: audio/chapter-1.mp3 … audio/chapter-4.mp3 (chapter 1 = the oldest role, bottom of the stack), each with ~2 s of
// room tone up front for the tape's leader; a tape without a file just types on the screen. The Arabic ones are the same names
// in audio/ar/ (LANG picks which; see setLang below). The voice gets the tape colour
// (band-limited, soft saturation, a little hiss), comes from the TV's direction (HRTF, plus a pan toward whichever side of the
// screen the TV is on, so dragging the view on a phone moves it too; quieter and duller once the TV is out of frame), and is quieter
// when you're looking at something else, quieter and duller when you're looking out of the window.
const TV = { on: true, shut: 0, whine: null };
const NARR = { i: -1, on: false, ok: {}, chain: null, held: false, resume: false, tok: 0 }; // tok: which play() call is current
const tapeSrc = (i, lang = LANG) => `audio/${lang === 'ar' ? 'ar/' : ''}chapter-${chapterOf(i) + 1}.mp3`; // i = JOBS index; chapter 1 = the oldest tape
const mayAutoplay = () => !navigator.userActivation || navigator.userActivation.hasBeenActive; // a deep link can't start sound
function narrAvail(i, lang = LANG) { // resolves to the duration in seconds, or 0 when there is no recording
  return NARR.ok[lang + i] ??= new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = tapeSrc(i, lang); });
}
function narrChain() {
  if (NARR.chain) return NARR.chain;
  // one audio element per language, each through its own gain into the same tape colour, so switching the tapes' language can
  // crossfade from one recording to the other at the same point of the story (voiceTo, below); el is the one playing
  const els = { en: new Audio(), ar: new Audio() }, g = {};
  const hp = actx.createBiquadFilter(), lp = actx.createBiquadFilter(), pk = actx.createBiquadFilter(), sat = actx.createWaveShaper(), out = actx.createGain(), focus = actx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 95; lp.type = 'lowpass'; lp.frequency.value = 7200; pk.type = 'peaking'; pk.frequency.value = 2200; pk.gain.value = 2.5; pk.Q.value = .8;
  const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); } sat.curve = curve;
  // The voice sits in the TV, the way a real set sounds in a room on headphones: the direct sound comes through an HRTF panner at
  // the screen (the listener rides on the camera, see hearFrom; no distance fall-off, the focus gain does near and far), a little
  // of it reaches both ears regardless (the bed), and a small room answers from all round (the convolver). So the TV is heard on
  // its side, but the far ear still hears it instead of going silent.
  const pan = actx.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 1; pan.rolloffFactor = 0;
  const direct = actx.createGain(), bed = actx.createGain(), room = actx.createConvolver(), wet = actx.createGain();
  direct.gain.value = .8; bed.gain.value = .3; wet.gain.value = .26; room.buffer = roomIR();
  OBJ.crt.updateWorldMatrix(true, false); const at = OBJ.crt.localToWorld(new THREE.Vector3(0, .215, .2));
  if (pan.positionX) { pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; } else pan.setPosition(at.x, at.y, at.z);
  // then a gentle lean toward the TV's side of the screen (it helps on speakers; kept small so headphones stay natural), and a
  // shade (low-pass) and gain for when the TV is out of frame (see hearFrom)
  const side = actx.createStereoPanner ? actx.createStereoPanner() : null, shade = actx.createBiquadFilter(), away = actx.createGain();
  shade.type = 'lowpass'; shade.frequency.value = 16000; shade.Q.value = .5;
  out.gain.value = 0; focus.gain.value = 1; hp.connect(lp).connect(pk).connect(sat).connect(out);
  const d = out.connect(pan).connect(direct); if (side) d.connect(side).connect(shade); else d.connect(shade);
  out.connect(bed).connect(shade); shade.connect(away).connect(focus);
  out.connect(room).connect(wet).connect(focus); focus.connect(actx.destination);
  const wn = actx.createBuffer(1, actx.sampleRate, actx.sampleRate), wd = wn.getChannelData(0); for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
  const hs = actx.createBufferSource(); hs.buffer = wn; hs.loop = true; const hf = actx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 3500; const hg = actx.createGain(); hg.gain.value = .012;
  hs.connect(hf).connect(hg).connect(out); hs.start();
  const ended = e => {
    if (NARR.chain.el !== e) return; // (the other language's voice, faded out)
    NARR.on = false; if (soundOn) master.gain.setTargetAtTime(ROOM, actx.currentTime, .8); narrUI();
    const done = NARR.i, nx = STORY[chapterOf(done) + 1]; // the story carries on into the next tape, wherever you are in the room
    if (nx) setTimeout(() => {
      if (TAPE.cur !== done || NARR.on || !TV.on || !soundOn) return; // stopped, swapped, switched off or muted meanwhile
      current === 'job-' + done ? select('job-' + nx.job) : loadTape(nx.job);
    }, 2200);
  };
  for (const l of ['en', 'ar']) { const e = els[l]; e.preload = 'auto'; g[l] = actx.createGain(); g[l].gain.value = l === LANG ? 1 : 0; actx.createMediaElementSource(e).connect(g[l]).connect(hp); e.onended = () => ended(e); }
  return NARR.chain = { el: els[LANG], els, g, swap: 0, out, lp, focus, side, shade, away, at, last: [9, 9] };
}
function narrPlay(i) { // call from a click where possible: browsers only start sound after one
  if (!soundOn) toggleSound(true); // the tape turns the room's sound on
  if (!actx) return; const C = narrChain(), { out } = C, el = C.els[LANG];
  if (C.el !== el) { // the language changed while the tape was stopped (or just before a switch landed): the place carries across
    const p = C.el, pl = p === C.els.ar ? 'ar' : 'en', at = NARR.i === i && p.dataset.k === String(i) && el.dataset.k === String(i) && !p.ended ? p.currentTime : 0;
    const tk = ++C.swap; p.pause(); C.el = el; C.g[pl].gain.setValueAtTime(0, actx.currentTime); C.g[LANG].gain.setValueAtTime(1, actx.currentTime);
    const go = () => { if (C.swap === tk) try { el.currentTime = sameSpot(i, pl, LANG, at); } catch (e) { } }; // (its header may not be in yet)
    if (at > 0) el.readyState >= 1 ? go() : el.addEventListener('loadedmetadata', go, { once: true });
  }
  if (NARR.i !== i || el.dataset.k !== String(i)) { el.preload = 'auto'; el.src = tapeSrc(i); el.dataset.k = i; NARR.i = i; C.back = null; } else if (el.ended) { el.currentTime = 0; C.back = null; }
  NARR.lang = LANG;
  actx.resume(); NARR.on = true; NARR.held = false; const tok = ++NARR.tok;
  const t = actx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(1, t, .05); narrFocus(); hearFrom();
  el.play().catch(() => { // blocked, or no file (a play() that a later pause or load superseded is not news)
    if (NARR.tok !== tok) return; NARR.on = false; out.gain.setTargetAtTime(0, actx.currentTime, .05); if (soundOn) master.gain.setTargetAtTime(ROOM, actx.currentTime, .5); narrUI();
  });
  narrUI(); lineUpOther();
}
function lineUpOther() { // the other language's recording of the tape in the deck, ready to take over if the visitor switches (only its header loads now)
  const C = NARR.chain, i = NARR.i; if (!C || i < 0 || !langOn()) return; const o = C.el === C.els.ar ? 'en' : 'ar', oe = C.els[o];
  if (oe.dataset.k !== String(i)) narrAvail(i, o).then(d => { if (d && NARR.i === i && C.el !== oe && oe.dataset.k !== String(i)) { oe.preload = 'metadata'; oe.src = tapeSrc(i, o); oe.dataset.k = i; } });
}
function narrStop() { // pauses where it is (eject rewinds: the next play of that tape loads it fresh)
  if (!NARR.chain) return; const { els, out } = NARR.chain, t = actx.currentTime, was = NARR.on; NARR.on = false; NARR.tok++; NARR.chain.swap++;
  out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .06); setTimeout(() => { if (!NARR.on) { els.en.pause(); els.ar.pause(); } }, 250); // fade, then stop
  if (was && soundOn) master.gain.setTargetAtTime(ROOM, t, .6); narrUI();
}
function narrFocus() { // full by the TV, softer elsewhere on the desk, softer and duller out of the window
  if (!NARR.chain || !actx) return; const it = current && ITEMS[current], t = actx.currentTime, outside = current === 'window';
  const near = !it || [].concat(it.obj).some(o => o === 'crt' || o === 'overview');
  NARR.chain.focus.gain.setTargetAtTime(outside ? .3 : near ? 1 : .58, t, .4);
  NARR.chain.lp.frequency.setTargetAtTime(outside ? 2300 : 7200, t, .4);
  if (NARR.on && soundOn) master.gain.setTargetAtTime(outside ? ROOM_OUT : ROOM_UNDER, t, .5); // the room's own sound dips under the voice
}
// A small furnished room's answer for the convolver: 7 ms of nothing, then noise that's different in each ear (so it surrounds
// you rather than sitting in the middle), dying away over about half a second and getting darker as it goes.
function roomIR(sec = .6, decay = .075) {
  const n = Math.round(actx.sampleRate * sec), ir = actx.createBuffer(2, n, actx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lo = 0;
    for (let i = 0; i < n; i++) { const t = i / actx.sampleRate, k = Math.min(.92, .2 + t * 2.2); lo = lo * k + (Math.random() * 2 - 1) * (1 - k); d[i] = t < .007 ? 0 : lo * Math.exp(-t / decay); }
  }
  return ir;
}
const _fw = new THREE.Vector3();
const _tv = new THREE.Vector3();
function hearFrom() { // the listener is the camera
  if (!NARR.chain) return; const C = NARR.chain, L = actx.listener, p = camera.position; camera.getWorldDirection(_fw); // (also refreshes the view matrix)
  if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = _fw.x; L.forwardY.value = _fw.y; L.forwardZ.value = _fw.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(p.x, p.y, p.z); L.setOrientation(_fw.x, _fw.y, _fw.z, 0, 1, 0); }
  // s is the TV's place across the screen (0 centre, ±1 the edges, beyond = out of frame). The voice leans a little toward that
  // side (at most 22 %: the HRTF does the real placing) and gets a little quieter and duller once the TV has left the frame.
  // Behind you the lean fades back to the middle. Looking out of the window, narrFocus does the dimming instead.
  _tv.copy(C.at).applyMatrix4(camera.matrixWorldInverse); // camera space: -z ahead, +x right
  const ang = Math.atan2(_tv.x, -_tv.z), half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect), s = ang / half;
  const outside = current === 'window', front = Math.abs(ang) <= Math.PI / 2;
  const to = outside ? 0 : front ? THREE.MathUtils.clamp(Math.sign(s) * Math.max(0, Math.abs(s) - .2) * .3, -.22, .22) : .22 * Math.sin(ang); // (near the middle stays in the middle)
  const off = outside ? 0 : front ? THREE.MathUtils.smoothstep(Math.abs(s), .9, 1.8) : 1;
  if (Math.abs(to - C.last[0]) < .01 && Math.abs(off - C.last[1]) < .01) return; C.last = [to, off];
  const t = actx.currentTime;
  if (C.side) C.side.pan.setTargetAtTime(to, t, .08);
  C.away.gain.setTargetAtTime(1 - .2 * off, t, .15); C.shade.frequency.setTargetAtTime(16000 - 10500 * off, t, .15);
}
function narrUI() {
  const ej = panel.querySelector('[data-eject]'); if (ej) ej.hidden = !(TAPE.cur >= 0 && current === 'job-' + TAPE.cur);
  $('#bTape').hidden = !(TAPE.cur >= 0); $('#bTape').title = TAPE.cur >= 0 ? tr('tape.in', chapterOf(TAPE.cur) + 1) : '';
  const b = panel.querySelector('[data-listen]'); if (!b) return; const n = +b.dataset.listen;
  narrAvail(n).then(d => {
    if (!d || !b.isConnected) return; const el = NARR.chain?.el, mine = NARR.i === n && TAPE.cur === n, playing = NARR.on && mine;
    const mid = mine && el && el.currentTime > 0 && !el.ended, sec = Math.round(d), len = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    b.hidden = false; b.textContent = playing ? tr('pause') : tr(mid ? 'resume' : 'listen', len); b.setAttribute('aria-pressed', playing);
  });
}
function loadTape(n) { // put tape n in the deck and play it (no-op if it's already in)
  if (TAPE.cur === n) return; const had = TAPE.cur >= 0;
  narrStop(); NARR.i = -1; ejectTape(); insertTape(n, had ? .55 : .1); tvOn(); channel('job-' + n);
  if (mayAutoplay()) narrPlay(n); narrUI();
}
const idleChannel = () => current && !current.startsWith('job-') ? current : current ? 'work' : 'home'; // what the TV shows with no tape in
function ejectNow() { // stop, rewind, take the tape out; the screen goes back to whatever you're looking at
  if (TAPE.cur < 0) return; narrStop(); NARR.i = -1; NARR.held = false; ejectTape(); sfx('tape');
  channel(idleChannel()); narrUI();
}
function tvOn() { if (TV.on) return; TV.on = true; noiseUntil = performance.now() + 600; sfx('on'); if (TV.whine) TV.whine.gain.setTargetAtTime(.0025, actx.currentTime, .2); }
function tvPower() { // the red button
  if (!TV.on) { tvOn(); channel(idleChannel()); blip(); return; }
  ejectNow(); TV.on = false; sfx('off'); if (TV.whine) TV.whine.gain.setTargetAtTime(0, actx.currentTime, .05);
}
function deckSlot() { TAPE.cur >= 0 ? ejectNow() : select('job-' + STORY[0].job); }
// The TV's tape menu: a row per chapter. Up close to the TV (home) or at the tapes (work) it's what the idle screen shows;
// with a tape playing, "CHAPTER n/4 ▾" opens it over the tape, which keeps playing, and "◀ BACK TO THE TAPE" returns.
function menuLengths() { const L = LANG; STORY.forEach(ch => narrAvail(ch.job, L).then(d => { if (d && DUR[L + ch.job] !== d) { DUR[L + ch.job] = d; if (screenState.mode === 'menu') drawScreen(); } })); arProbe(); }
function tvMenu() { if (screenState.mode === 'menu') return; screenState = { mode: 'menu', id: 'menu', hover: -1, back: screenState.mode === 'tape' ? screenState : null }; noiseUntil = performance.now() + 200; menuLengths(); drawScreen(); blip(); }
function menuPick(c) {
  const n = STORY[c].job, back = screenState.back;
  if (back && TAPE.cur === n) { screenState = back; drawScreen(); if (current !== 'job-' + n) select('job-' + n); return; } // that one's already in
  select('job-' + n); // frames the TV, puts the tape in and plays it
}
function crtPx(x, y) { // a point on the page to canvas pixels on the TV's screen (same barrel curve as its shader), or null
  mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObject(OBJ.crtScreen, false)[0];
  if (!h) return null; let u = h.uv.x * 2 - 1, v = h.uv.y * 2 - 1; const ox = Math.abs(v) / 5.5, oy = Math.abs(u) / 4.5; u += u * ox * ox; v += v * oy * oy;
  return [(u * .5 + .5) * 1024, (1 - (v * .5 + .5)) * 768];
}
function crtClick(x, y) { // true if the click was handled here: the TV while it's off, the tape menu, the ⏻ and ▾ on the tape screen
  if (!TV.on) { tvOn(); channel(idleChannel()); blip(); return true; }
  const c = crtPx(x, y);
  if (screenState.mode === 'menu') {
    if (langOn() && inBox(c, LANG_AT)) { setLang(LANG === 'ar' ? 'en' : 'ar'); return true; } // EN · عربي
    const r = c ? menuHit(c[1]) : -1; if (r >= 0) { menuPick(r); return true; }
    if (c && screenState.back && c[1] > 650) { screenState = screenState.back; drawScreen(); blip(); return true; } // ◀ back to the tape
    if (current === 'home' || current === 'work') return true; // the rest of the menu screen does nothing
    return false;
  }
  if (TAPE.cur < 0 || screenState.mode !== 'tape') return false;
  if (c && Math.hypot(c[0] - TV_OFF_AT[0], c[1] - TV_OFF_AT[1]) < 75) { tvPower(); return true; }
  const [mx0, mx1, my0, my1] = TAPE_MENU_AT; if (c && c[0] > mx0 && c[0] < mx1 && c[1] > my0 && c[1] < my1) { tvMenu(); return true; }
  if (current !== 'job-' + TAPE.cur) select('job-' + TAPE.cur); return true; // the screen opens the chapter that's playing
}
$('#bTape').onclick = () => { ejectNow(); blip(); };
// The tapes in Arabic (LANG, src/01-content.js). The switch (EN · عربي on the tape menu, a pill on the tape panels) appears once
// audio/ar/chapter-1.mp3 is on the site, straight away with ?lang= in the address, or when the site is in Arabic. It changes the
// tapes only (remembered as 'zya-tapes'); the header's switch (setUILang, 02) changes the whole site and the tapes follow it.
// Mid-tape, playing or paused, the switch carries on from the same place in the other recording (voiceTo, below); before the
// tape has started it starts in the other language; without that recording the screen just types.
const AR = { avail: false };
function langOn() { return AR.avail || LANG === 'ar' || UILANG === 'ar' || /[?&]lang=/.test(location.search); }
function arProbe() { if (!AR.avail) narrAvail(STORY[0].job, 'ar').then(d => { if (d && !AR.avail) { AR.avail = true; langUI(); lineUpOther(); } }); }
function langUI() { panel.querySelectorAll('[data-lang]').forEach(b => b.hidden = !langOn()); if (screenState.mode === 'menu') drawScreen(); }
function setLang(l, follow) { // follow: the site's language changed and the tapes go with it (not remembered on their own)
  if (l === LANG || (l !== 'ar' && l !== 'en')) return; LANG = l; try { if (!follow) localStorage.setItem('zya-tapes', l); } catch (e) { }
  const n = TAPE.cur, C = NARR.chain;
  if (n >= 0 && C && NARR.i === n && C.el.dataset.k === String(n) && C.el.currentTime > 0) voiceTo(l); // mid-tape: same place, other voice
  else if (n >= 0) tapeAfresh(n); // not started yet: start it in the other language
  if (current === 'work' || current?.startsWith('job-')) { fillPanel(current); sheetPeek(peeking()); fitPeek(); }
  menuLengths(); drawScreen(); narrUI(); blip();
}
function tapeAfresh(n) { // tape n from the top, in the tapes' language (playing, unless it was paused on purpose)
  const go = NARR.on || (!NARR.held && soundOn); narrStop(); NARR.i = -1;
  const fresh = { mode: 'tape', id: 'job-' + n, t0: performance.now() + 400 };
  if (screenState.mode === 'tape') screenState = fresh; else if (screenState.back) screenState.back = fresh;
  if (go && TV.on) narrPlay(n);
}
// Switching mid-tape carries the voice across. tapeAt() maps the time in one recording to the same point of the story in the
// other through the chapter's marks (01c: the story's start, its paragraphs and the last word, found in both recordings), and
// phraseAt() moves that back to the start of the phrase it falls in, so the other voice starts on a word instead of in the
// middle of one (the sentence you were in, now in the other language). The new voice starts silent, seeks there, then the two
// crossfade: the old one keeps talking until the new one is ready, so nothing goes quiet. Paused, it lines the other recording
// up for when you resume, and switching straight back (nothing played since) returns to the exact spot.
function tapeAt(i, from, to, t) {
  const c = chapterOf(i), M = TAPE_MARKS[c], ch = STORY[c], S = l => (l === 'ar' ? ch.ar : ch)?.sync;
  let a = M?.[from]?.marks || S(from), b = M?.[to]?.marks || S(to); if (!a || !b) return t;
  if (a.length !== b.length) { a = [a[0], a[a.length - 1]]; b = [b[0], b[b.length - 1]]; }
  if (t <= a[0]) return t * b[0] / a[0]; // the leader and the spoken title
  for (let k = 0; k < a.length - 1; k++) if (t < a[k + 1]) return b[k] + (t - a[k]) / (a[k + 1] - a[k]) * (b[k + 1] - b[k]);
  return b[b.length - 1] + (t - a[a.length - 1]); // after the last word
}
function phraseAt(i, l, t) { // the start of the phrase t falls in (or of one starting just after it), unless that's a long way back
  const M = TAPE_MARKS[chapterOf(i)]?.[l], p = M?.phrases; if (!p || t >= M.marks?.at(-1)) return t; // (after the last word: just the end)
  let s = -1; for (const x of p) { if (x <= t + .3) s = x; else break; }
  return s >= 0 && t - s <= 4.5 ? s : t;
}
function sameSpot(i, was, l, t) { // where the recording in l says what the one in `was` says at t
  const b = NARR.chain.back, s = phraseAt(i, l, tapeAt(i, was, l, t)); // (back: set when a switch lands, see voiceTo)
  if (!b || b.k !== i || b.l !== l) return s;
  if (Math.abs(t - b.at) < .05) return b.t; // straight back with nothing played since: the very spot
  return b.t > s && b.t - s < 6 ? b.t : s; // back to the voice you just left: on from where it stopped, not over what it already said
}
function voiceTo(l) {
  const C = NARR.chain, from = C.el, to = C.els[l], i = NARR.i, tok = ++C.swap, now = actx.currentTime, was = from === C.els.ar ? 'ar' : 'en', o = l === 'ar' ? 'en' : 'ar';
  if (to === from) { if (C.els[o] !== from) C.els[o].pause(); C.g[o].gain.setTargetAtTime(0, now, .03); C.g[l].gain.setTargetAtTime(1, now, .03); return; } // (back before the switch landed)
  const playing = NARR.on && !from.paused; let at = 0;
  if (to.dataset.k !== String(i) || to.error) { to.src = tapeSrc(i, l); to.dataset.k = i; }
  to.preload = 'auto'; C.g[l].gain.cancelScheduledValues(now); C.g[l].gain.setValueAtTime(0, now);
  const seek = () => { if (C.swap !== tok) return; at = from.currentTime; try { to.currentTime = Math.min(sameSpot(i, was, l, at + (playing ? .15 : 0)), (to.duration || 1e4) - .3); } catch (e) { } };
  const fail = () => { if (C.swap === tok) tapeAfresh(i); }; // no recording in that language after all: as if the tape hadn't started
  const land = () => {
    if (C.swap !== tok) return; const t = actx.currentTime; to.removeEventListener('error', fail);
    C.el = to; NARR.lang = l; C.back = { k: i, l: was, t: at, at: to.currentTime };
    C.g[was].gain.setTargetAtTime(0, t, .04); C.g[l].gain.setTargetAtTime(1, t, .04);
    setTimeout(() => { if (C.swap === tok) from.pause(); }, 300); // (unless it's being switched back to by then)
    narrUI(); drawScreen();
  };
  to.addEventListener('seeked', land, { once: true }); to.addEventListener('error', fail, { once: true });
  if (to.readyState >= 1) seek(); else { to.addEventListener('loadedmetadata', seek, { once: true }); if (!playing && to.networkState === 1) to.load(); } // (iPhones load nothing ahead)
  if (playing) to.play().catch(() => { }); // (inside the click: browsers allow it)
}
function resUI() { const mx = resMode === 'max'; $('#bRes').setAttribute('aria-pressed', mx); $('#bRes').title = tr(mx ? 'res.max' : 'res.auto'); }
$('#bRes').onclick = () => { resMode = resMode === 'auto' ? 'max' : 'auto'; store('zya-hd', resMode === 'max' ? '1' : undefined); resUI(); perf.ts = []; perf.cool = 2; applyRes(); };
resUI();

