// src/31-room-state.js · What the room does when something is picked (LIVE.go, LIVE.home: 03 calls them): the camera flies there,
// the TV shows its page, the coffee machine brews. Also the panel's buttons that act on the room.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── state ───────────────────────── */
function goTo(id) { // the panel is already open (select, 03): bring the room along
  cam.zoom = 1; const it = ITEMS[id];
  if (id === 'work' || id.startsWith('job-')) { for (let k = 0; k < 4; k++) narrAvail(k); arProbe(); } // look for recordings early
  tvOn(); // the TV is the hub: picking anything switches it back on
  if (id.startsWith('job-')) loadTape(+id.slice(4)); else channel(id); // a playing tape keeps the screen (see channel)
  narrFocus(); narrUI();
  if (id === 'window') cityNow(); // (a light device only fetches the live city now: 35)
  const v = focusView(it.obj); flyTo(v, id === 'window' ? 1.8 : 1.1); EYE.t = eyeFor(it.obj);
  if (it.zoom) zoomStart(it.obj, v, it.zoom); else zoomEnd(); // diplomas, the résumé: zoomable
  setTimeout(() => current === id && OBJ[it.obj]?.userData.sharp?.(), 400); // (sharpUpClose, 10; not when only passing by)
  if (id === 'resume') OBJ.resume.load();
  if (id === 'xbloom') startBrew();
  if (id === 'sulala') loadPhone();
  if (id === 'sulala' && !brew.on) { PH.page = 'home'; PH.sheet = null; PH.scroll = 0; PH.auto = 0; PH.dirty = true; }
  blip();
}
LIVE.go = goTo;
LIVE.home = () => { zoomEnd(); EYE.t = [1, 1]; cam.zoom = 1; flyTo(homeView()); channel('home'); narrFocus(); narrUI(); };
LIVE.text = on => { // the text version pauses a playing tape; the room picks it up again
  if (on) { NARR.resume = NARR.on; narrStop(); } else if (NARR.resume) { NARR.resume = false; if (TAPE.cur >= 0 && TV.on) narrPlay(TAPE.cur); } narrUI();
};
LIVE.relang = l => { // the panel has changed sides: frame the object in the space it leaves; the tapes follow the site's language
  tagAt(0, 0, null); if (LANG !== l) setLang(l, true); else { narrUI(); drawScreen(); }
  if (current) { const it = ITEMS[current], v = focusView(it.obj); flyTo(v, .8); if (it.zoom) zoomStart(it.obj, v, it.zoom); }
};
LIVE.key = e => { // keys the room takes for itself
  if (screenState.mode === 'menu' && TV.on && /^[1-9]$/.test(e.key) && +e.key <= STORY.length) { menuPick(+e.key - 1); return true; } // the tape menu: 1-4
  if (ZM.on && (e.key === '+' || e.key === '=' || e.key === '-')) { zoomTo(e.key === '-' ? Math.min(1, ZM.z * 1.6) : ZM.z / 1.6, SZ.w / 2, SZ.h / 2, .35); return true; }
  return false;
};
let noiseUntil = 0;
function channel(id) {
  if (!TV.on || (TAPE.cur >= 0 && !id.startsWith('job-'))) return; // off, or a tape is in: the tape keeps the screen
  const menu = id === 'work' || (id === 'home' && current === 'home'); // up close to the TV, or at the tapes: the tape menu
  noiseUntil = performance.now() + 380; screenState = id.startsWith('job-') ? { mode: 'tape', id, t0: performance.now() + 1900 } : menu ? { mode: 'menu', id, hover: -1 } : { mode: 'play', id };
  if (menu) menuLengths(); setTimeout(drawScreen, 140);
}
document.addEventListener('click', e => { // the buttons in the panel that act on the room
  const on = q => e.target.closest(q); if (!LIVE.up) return;
  const pg = on('[data-page]'); if (pg) { OBJ.resume.show(+pg.dataset.page); blip(); return; } // the résumé: which page is on top
  if (on('[data-brew]')) { startBrew(); return; }
  const ls = on('[data-listen]'); if (ls) { const n = +ls.dataset.listen; if (NARR.on && NARR.i === n) { narrStop(); NARR.held = true; } else if (TAPE.cur === n) narrPlay(n); else loadTape(n); return; }
  if (on('[data-eject]')) { ejectNow(); return; }
  const lg = on('[data-lang]'); if (lg) setLang(lg.dataset.lang); // the tapes' language
});
