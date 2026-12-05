// src/32-lamp-daynight-sound.js · The lamp, the day/night switch (setDay), the room's ambient sound and small effects (sfx).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* lamp + sound */
let lampOn = true;
function toggleLamp(quiet) { shadowFrames = 2; lampOn = !lampOn; lampLight.intensity = lampOn ? 2.4 : 0; lampFill.intensity = lampOn ? .35 : 0; OBJ.bulb.material.color.setRGB(...(lampOn ? [3.2, 2.3, 1.5] : [.15, .12, .1])); if (quiet !== true) blip(); }

/* day and night */
const bDay = $('#bDay'), themeMeta = document.querySelector('meta[name=theme-color]');
function applyDay(k) { dayU.value = k; DAYFX.forEach(f => f(k)); }
function dayUI() {
  const d = !!DAY.t; document.body.classList.toggle('day', d); themeMeta?.setAttribute('content', d ? '#e7e1d6' : '#0b0a0a');
  bDay.innerHTML = d ? ICON.sun : ICON.moon;
  bDay.setAttribute('aria-label', tr(d ? 'day.on' : 'day.off')); bDay.title = tr('day.title', d, !!DAY.pick);
}
function setDay(day, pick) {
  if (pick) { DAY.pick = day ? 'day' : 'night'; try { sessionStorage.setItem('zya-day', DAY.pick); } catch (e) {} }
  if (+day === DAY.t) return dayUI(); DAY.t = +day; dayUI();
  if (lampOn === !!day) toggleLamp(true); // the desk lamp goes off for the day and back on at dusk
  if (current === 'window') fillPanel('window');
  if (screenState.mode === 'play' || screenState.mode === 'menu') drawScreen();
  if (reduced) { DAY.v = DAY.t; applyDay(DAY.v); }
}
bDay.onclick = () => { setDay(!DAY.t, true); blip(); };
DAY.set = setDay; dayUI();
let actx = null, master = null, soundOn = false, noiseBuf = null;
const ROOM = .3, ROOM_UNDER = .13, ROOM_OUT = .24; // room sound level: normally, under the tape's voice, under it while you look outside
function sfx(kind) {
  if (!soundOn || !actx) return; const t = actx.currentTime;
  if (kind === 'off' || kind === 'on') { // the set: a soft thump and the line whine falling (off), a tick and a rising crackle (on)
    const n = actx.createBufferSource(); n.buffer = noiseBuf; const f = actx.createBiquadFilter(); f.type = kind === 'off' ? 'lowpass' : 'highpass'; f.frequency.value = kind === 'off' ? 700 : 2400;
    const ng = actx.createGain(); ng.gain.setValueAtTime(kind === 'off' ? .5 : .0001, t); ng.gain.exponentialRampToValueAtTime(kind === 'off' ? .001 : .25, t + (kind === 'off' ? .18 : .12)); ng.gain.exponentialRampToValueAtTime(.0001, t + .45);
    n.connect(f).connect(ng).connect(master); n.start(t, Math.random() * 2, .5);
    const o = actx.createOscillator(), og = actx.createGain(); o.frequency.setValueAtTime(kind === 'off' ? 7800 : 60, t); o.frequency.exponentialRampToValueAtTime(kind === 'off' ? 900 : 140, t + .35);
    og.gain.setValueAtTime(kind === 'off' ? .012 : .12, t); og.gain.exponentialRampToValueAtTime(.0001, t + .4); o.connect(og).connect(master); o.start(t); o.stop(t + .42); return;
  }
  if (kind === 'chirp') { [0, .12].forEach((o, i) => { const os = actx.createOscillator(), g = actx.createGain(); os.frequency.value = i ? 1760 : 1320; g.gain.setValueAtTime(.06, t + o); g.gain.exponentialRampToValueAtTime(.0001, t + o + .1); os.connect(g).connect(master); os.start(t + o); os.stop(t + o + .12); }); return; }
  if (kind === 'tape') { const n = actx.createBufferSource(); n.buffer = noiseBuf; const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; const ng = actx.createGain(); ng.gain.setValueAtTime(.7, t); ng.gain.exponentialRampToValueAtTime(.001, t + .16); n.connect(lp).connect(ng).connect(master); n.start(t, .4, .2); const o = actx.createOscillator(), og = actx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + .14); og.gain.setValueAtTime(.3, t); og.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(og).connect(master); o.start(t); o.stop(t + .22); return; }
  if (kind === 'page') { // a page turned over on the desk: a short swish of paper
    const n = actx.createBufferSource(); n.buffer = noiseBuf; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .9;
    f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(3800, t + .22);
    const g = actx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .3);
    n.connect(f).connect(g).connect(master); n.start(t, Math.random() * 2, .32); return;
  }
  const s = actx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = actx.createBiquadFilter(), g = actx.createGain();
  if (kind === 'grind') { f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .2); g.gain.setValueAtTime(.5, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 1.9); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 2); }
  if (kind === 'pour') { f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .5); g.gain.setValueAtTime(.22, t + 9.6); g.gain.linearRampToValueAtTime(0, t + 10.3); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 10.4); }
}
function ensureAudio() {
  if (actx) return; actx = new AudioContext(); master = actx.createGain(); master.gain.value = 0; master.connect(actx.destination);
  const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0); let last = 0; noiseBuf = buf;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
  // the sea: the same surf noise in each ear but 1.7 s apart, so it's wide and all round you rather than a point in the middle
  const surf = actx.createChannelMerger(2); [0, 1.7].forEach((o, ch) => { const src = actx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(surf, 0, ch); src.start(0, o); });
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  const wave = actx.createGain(); wave.gain.value = .38; const lfo = actx.createOscillator(); lfo.frequency.value = .09; const lg = actx.createGain(); lg.gain.value = .35; lfo.connect(lg).connect(wave.gain); lfo.start();
  surf.connect(lp).connect(wave).connect(master);
  const hum = actx.createOscillator(); hum.frequency.value = 50; const hg = actx.createGain(); hg.gain.value = .015; hum.connect(hg).connect(master); hum.start();
  const whine = actx.createOscillator(); whine.frequency.value = 15734 / 2; const wg = actx.createGain(); wg.gain.value = TV.on ? .0025 : 0; whine.connect(wg).connect(master); whine.start(); TV.whine = wg; // the set's line whine stops when it's off
  const car = () => { if (!soundOn) return setTimeout(car, 4000); const s = actx.createBufferSource(); s.buffer = buf; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; const g = actx.createGain(); const t = actx.currentTime; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + 1.6); f.frequency.linearRampToValueAtTime(260, t + 3.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 3.8);
    const way = Math.random() < .5 ? -1 : 1, p = actx.createStereoPanner ? actx.createStereoPanner() : actx.createGain(); // it passes from one side to the other
    if (p.pan) { p.pan.setValueAtTime(-.75 * way, t); p.pan.linearRampToValueAtTime(.75 * way, t + 3.8); }
    s.connect(f).connect(g).connect(p).connect(master); s.start(t, Math.random() * 2, 4); setTimeout(car, 5000 + Math.random() * 9000); };
  setTimeout(car, 3000);
}
function blip() { if (!soundOn || !actx) return; const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(400, t + .06); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .08); o.connect(g).connect(master); o.start(t); o.stop(t + .1); }
function toggleSound(forTape) {
  try { ensureAudio(); actx.resume(); } catch (e) { return; }
  soundOn = !soundOn; master.gain.setTargetAtTime(soundOn ? ROOM : 0, actx.currentTime, .3);
  soundUI(); blip();
  if (!soundOn) narrStop(); // sound off pauses the tape where it is; sound on picks it up again
  else if (forTape !== true && TAPE.cur >= 0 && TV.on && NARR.i === TAPE.cur && !NARR.held && NARR.chain && !NARR.chain.el.ended) narrPlay(TAPE.cur);
}
function soundUI() { const b = $('#bSound'); b.setAttribute('aria-pressed', soundOn); b.innerHTML = soundOn ? ICON.soundOn : ICON.soundOff; b.title = tr(soundOn ? 'sound.on' : 'sound.off'); }
$('#bSound').onclick = () => toggleSound(); soundUI();

