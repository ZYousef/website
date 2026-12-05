// src/31-state.js · Navigation: select() and back(), what the TV shows (channel), clicks on panel buttons, keyboard.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── state ───────────────────────── */
let current = null;
function select(id, push = true) {
  if (!ITEMS[id]) return;
  if (lofi) setLofi(false);
  current = id; const it = ITEMS[id];
  fillPanel(id); panel.inert = false; panel.classList.add('open'); panel.classList.toggle('mini', id === 'window'); document.body.classList.toggle('out', id === 'window'); document.body.classList.toggle('sheet', id !== 'window'); sheetPeek(id !== 'window'); fitPeek(); panel.scrollTop = 0; cam.zoom = 1;
  if (id === 'work' || id.startsWith('job-')) { for (let k = 0; k < 4; k++) narrAvail(k); arProbe(); } // look for recordings early
  tvOn(); // the TV is the hub: picking anything switches it back on
  if (id.startsWith('job-')) loadTape(+id.slice(4)); else channel(id); // a playing tape keeps the screen (see channel)
  narrFocus(); narrUI();
  const v = focusView(it.obj); flyTo(v, id === 'window' ? 1.8 : 1.1);
  if (it.zoom) { zoomStart(it.obj, v, it.zoom); if (it.edu !== undefined) setTimeout(() => current === id && OBJ.sharpDip?.(it.edu), 1300); } else zoomEnd(); // diplomas, the résumé: zoomable
  if (id === 'xbloom') startBrew();
  if (id === 'sulala' && !brew.on) { PH.page = 'home'; PH.sheet = null; PH.scroll = 0; PH.auto = 0; PH.dirty = true; }
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.go === id || (b.dataset.go === 'work' && id.startsWith('job')) || (b.dataset.go === 'projects' && PROJECTS.includes(id))));
  if (push && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  blip(); $('#hint').style.opacity = 0;
}
function back(up = true) { // up: a close-up inside another (a single diploma) steps back to that first
  if (!current) return;
  if (up && ITEMS[current].parent) return select(ITEMS[current].parent);
  zoomEnd(); current = null; cam.zoom = 1; document.body.classList.remove('out', 'sheet'); sheetPeek(true); panel.classList.remove('open'); panel.inert = true; flyTo(homeView()); channel('home'); narrFocus(); narrUI();
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', false));
  history.replaceState(null, '', location.pathname + location.search);
}
// Phones (≤760 px): the detail sheet opens as a short peek, the title and first lines, and the camera frames the object in the
// space above it (freeArea). Tap the sheet or swipe it up to read the rest; swipe down, tap the handle or tap the room to tuck it
// back; swipe the peek down to close it. Wider screens keep the side panel and ignore all of this.
function isPhone() { return innerWidth <= 760; }
function peekPx() { return Math.round(THREE.MathUtils.clamp(innerHeight * .26, 150, 200)); }
function fillPanel(id) {
  panel.innerHTML = `<button class="grab" type="button" aria-label="${tr('more')}" aria-expanded="false"><i></i></button><div class="pc">${panelHTML(id)}</div>`;
}
function fitPeek() { // end the peek just past a whole block (title, a heading, a row of links) when one ends in range, so nothing is
  // cut mid-line; 22 px of the next block show under the fade to say there's more. Otherwise cut at the full peek height.
  const pc = panel.querySelector('.pc'); if (!pc || !isPhone() || panel.classList.contains('mini')) return;
  const hi = peekPx(), lo = Math.min(140, hi), full = pc.offsetTop + pc.scrollHeight + 2;
  let cut = 0; for (const el of pc.children) { const b = el.offsetTop + el.offsetHeight; if (b <= hi - 22) cut = Math.max(cut, b); }
  const px = full <= hi ? full : cut + 22 >= lo ? cut + 22 : hi;
  panel.style.setProperty('--peek', px + 'px'); panel.dataset.peek = px;
}
function sheetPeek(on) {
  document.body.classList.toggle('peek', on);
  const g = panel.querySelector('.grab'), pc = panel.querySelector('.pc');
  if (g) { g.setAttribute('aria-expanded', !on); g.setAttribute('aria-label', tr(on ? 'more' : 'less')); }
  if (on && pc) pc.scrollTop = 0;
}
const peeking = () => document.body.classList.contains('peek');
function sheetPeekH() { return +panel.dataset.peek || peekPx(); } // how tall the sheet is when peeking (see fitPeek)
let swipe = null;
panel.addEventListener('touchstart', e => { if (!isPhone() || panel.classList.contains('mini')) return; swipe = { y: e.touches[0].clientY, top: panel.querySelector('.pc')?.scrollTop ?? 0 }; }, { passive: true });
panel.addEventListener('touchend', e => {
  if (!swipe) return; const dy = e.changedTouches[0].clientY - swipe.y, top = Math.max(swipe.top, panel.querySelector('.pc')?.scrollTop ?? 0); swipe = null;
  if (peeking()) { if (dy < -24) sheetPeek(false); else if (dy > 70) back(); }
  else if (dy > 48 && top <= 0) sheetPeek(true);
}, { passive: true });
let noiseUntil = 0;
function channel(id) {
  if (!TV.on || (TAPE.cur >= 0 && !id.startsWith('job-'))) return; // off, or a tape is in: the tape keeps the screen
  const menu = id === 'work' || (id === 'home' && current === 'home'); // up close to the TV, or at the tapes: the tape menu
  noiseUntil = performance.now() + 380; screenState = id.startsWith('job-') ? { mode: 'tape', id, t0: performance.now() + 1900 } : menu ? { mode: 'menu', id, hover: -1 } : { mode: 'play', id };
  if (menu) menuLengths(); setTimeout(drawScreen, 140);
}
document.addEventListener('click', e => {
  const pg = e.target.closest('[data-page]'); if (pg) { OBJ.resume.show(+pg.dataset.page); blip(); return; } // the résumé: which page is on top
  if (e.target.closest('.grab')) { sheetPeek(!peeking()); return; }
  if (peeking() && isPhone() && e.target.closest('#panel') && !e.target.closest('a,button')) { sheetPeek(false); return; } // tap the peek: open it up
  if (e.target.closest('[data-brew]')) { startBrew(); return; }
  const ls = e.target.closest('[data-listen]'); if (ls) { const n = +ls.dataset.listen; if (NARR.on && NARR.i === n) { narrStop(); NARR.held = true; } else if (TAPE.cur === n) narrPlay(n); else loadTape(n); return; }
  if (e.target.closest('[data-eject]')) { ejectNow(); return; }
  const lg = e.target.closest('[data-lang]'); if (lg) { setLang(lg.dataset.lang); return; } // the tapes' language
  if (e.target.closest('[data-lofi-close]')) { setLofi(false); return; }
  const b = e.target.closest('[data-go]'); if (!b) return; e.preventDefault(); const go = b.dataset.go;
  if (lofi && go !== 'window') return lofiGo(go);
  go === 'home' ? back(false) : select(go); });
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea')) return;
  if (lofi) { if (e.key === 'Escape') setLofi(false); return; }
  if (e.key === 'Escape') back();
  if (screenState.mode === 'menu' && TV.on && /^[1-9]$/.test(e.key) && +e.key <= STORY.length) { menuPick(+e.key - 1); return; } // the tape menu: 1-4
  if (ZM.on && (e.key === '+' || e.key === '=' || e.key === '-')) zoomTo(e.key === '-' ? Math.min(1, ZM.z * 1.6) : ZM.z / 1.6, innerWidth / 2, innerHeight / 2, .35);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = ORDER.indexOf(current ?? 'home'), fw = (e.key === 'ArrowRight') !== inAr(); select(ORDER[(i + (fw ? 1 : -1) + ORDER.length) % ORDER.length]); } // (in Arabic, left is forward)
});

