// src/03-panel.js · Getting around: select() and back(), the detail panel (a sheet from the bottom on phones), the keyboard, the
// text version, day and night, and the language switch. All of it works on the still picture, before the 3D room is up.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the room, from here ───────────────────────── */
// The 3D room comes later (04 loads it, 35 starts it). LIVE is how this part of the site talks to it: the room fills in these
// functions once it's up. Until then they do nothing and the still picture leans towards whatever is picked (stillTo, 04).
const LIVE = { up: false, go() { }, home() { }, day() { }, relang() { }, text() { }, key() { return false; } };
const setRoom = s => { document.documentElement.dataset.room = s; }; // loading | ready | still (a picture is all this device gets, unless asked) | failed

/* ───────────────────────── select and back ───────────────────────── */
let current = null, lofi = false;
const navUI = () => { const k = current && NAV_OF[keyOf(current)]; document.querySelectorAll('nav [data-go]').forEach(b => b.setAttribute('aria-current', !lofi && b.dataset.go === k)); };
function select(id, push = true) {
  if (!ITEMS[id]) return;
  if (lofi) setLofi(false);
  const was = current; current = id; fillPanel(id); panel.inert = false; panel.classList.add('open'); panel.classList.toggle('mini', id === 'window');
  document.body.classList.toggle('out', id === 'window'); document.body.classList.add('open'); sheetPeek(id !== 'window'); fitPeek(); navUI(); hintDone();
  if (LIVE.up) LIVE.go(id, was); else stillTo(id);
  if (push && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}
function back(up = true) { // up: a close-up inside another (a single diploma) steps back to that first
  if (!current) return;
  if (up && ITEMS[current].parent) return select(ITEMS[current].parent);
  current = null; document.body.classList.remove('out', 'open'); panel.classList.remove('open'); panel.inert = true; sheetPeek(true); navUI();
  if (LIVE.up) LIVE.home(); else stillTo(null);
  history.replaceState(null, '', location.pathname + location.search);
}
function hintDone() { $('#hint').classList.add('gone'); }

/* ───────────────────────── the panel ───────────────────────── */
// Phones (≤760 px): the sheet opens as a short peek, the title and first lines, and the camera frames the object in the space above
// it (freeArea, 30). Tap the sheet or swipe it up to read the rest; swipe down, tap the handle or tap the room to tuck it back;
// swipe the peek down to close it. Wider screens have the panel at the side and ignore all of this.
function isPhone() { return innerWidth <= 760; }
function peekPx() { return Math.round(Math.min(210, Math.max(150, innerHeight * .26))); }
function fillPanel(id) {
  panel.className = panel.className.replace(/\bk-\w+/g, '').trim() + ' k-' + keyOf(id);
  panel.innerHTML = `<button class="grab" type="button" aria-label="${tr('more')}" aria-expanded="false"><i></i></button><button class="x" type="button" data-go="home" aria-label="${tr('close')}" title="${tr('close')} (Esc)">${ICON.close}</button><div class="pc">${panelHTML(id)}</div>`;
  panel.querySelector('.pc').scrollTop = 0;
}
function fitPeek() { // end the peek just past a whole block (the title, a heading, a row of links) when one ends in range, so nothing
  // is cut mid-line; 22 px of the next block show under the fade to say there's more. Otherwise cut at the full peek height.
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

/* ───────────────────────── clicks and keys ───────────────────────── */
document.addEventListener('click', e => {
  const on = q => e.target.closest(q), more = $('#controls');
  if (on('#bMore')) { const o = !more.classList.contains('on'); more.classList.toggle('on', o); $('#bMore').setAttribute('aria-expanded', o); return; }
  if (!on('#controls') || on('#bLofi,#bTape')) { more.classList.remove('on'); $('#bMore').setAttribute('aria-expanded', false); }
  if (on('[data-cv]')) { e.preventDefault(); openCV(); return; }
  if (on('.grab')) { sheetPeek(!peeking()); return; }
  if (peeking() && isPhone() && on('#panel') && !on('a,button')) { sheetPeek(false); return; } // tap the peek: open it up
  const b = on('[data-go]'); if (!b) return; e.preventDefault(); const go = b.dataset.go;
  if (lofi && go !== 'window') return lofiGo(go);
  go === 'home' ? back(b.classList.contains('x')) : select(go);
});
let typed = '', typedAt = 0;
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea') || document.body.classList.contains('cvopen') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (lofi) { if (e.key === 'Escape') setLofi(false); return; }
  if (LIVE.key(e)) return; // (the tape menu's 1 to 4, zooming)
  if (e.key === 'Escape') back();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = ORDER.indexOf(current ?? 'home'), fw = (e.key === 'ArrowRight') !== inAr(); select(ORDER[(i + (fw ? 1 : -1) + ORDER.length) % ORDER.length]); } // (in Arabic, left is forward)
  if (/^\d$/.test(e.key)) { // a page number, typed as on a teletext remote: 1 0 5
    if (performance.now() - typedAt > 1600) typed = ''; typed += e.key; typedAt = performance.now();
    if (typed.length === 3) { const id = typed === '100' ? null : ORDER.find(k => pageCode(k).startsWith('P' + typed)); if (id) select(id); else if (typed === '100') back(false); typed = ''; }
  }
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'cv') openCV(); else if (!lofi && ITEMS[h] && h !== current && h !== 'home') select(h, false); });
addEventListener('resize', () => { if (current) fitPeek(); });

/* ───────────────────────── the text version ───────────────────────── */
function setLofi(on) {
  if (on) back(false); // (an open panel would stay in front of it)
  if (on && !$('#lofiWrap').firstChild) buildLofi();
  lofi = on; $('#lofi').classList.toggle('on', on); document.body.classList.toggle('lofi', on); if (on) $('#lofi').scrollTop = 0;
  textUI(); navUI(); LIVE.text(on);
}
function textUI() { // the button says where it goes
  const b = $('#bLofi'), t = tr(lofi ? 'room.btn' : 'text'); b.innerHTML = `${lofi ? ICON.cube : ICON.doc}<span>${t}</span>`; b.setAttribute('aria-pressed', lofi); b.setAttribute('aria-label', t); b.title = t;
}
$('#bLofi').onclick = () => setLofi(!lofi);

/* ───────────────────────── day and night, the language ───────────────────────── */
const themeMeta = $('meta[name=theme-color]');
function dayUI() {
  const d = !!DAY.t, b = $('#bDay'), t = tr(d ? 'day.on' : 'day.off'); document.documentElement.classList.toggle('day', d); themeMeta.setAttribute('content', d ? '#f2f6f4' : '#0a0d1a');
  b.innerHTML = `${d ? ICON.sun : ICON.moon}<span>${t}</span>`; b.setAttribute('aria-label', t); b.title = tr('day.title', d, !!DAY.pick);
}
function setDay(day, pick) {
  if (pick) { DAY.pick = day ? 'day' : 'night'; try { sessionStorage.setItem('zya-day', DAY.pick); } catch (e) { } }
  if (+day === DAY.t) return dayUI(); DAY.t = +day; dayUI(); if (current === 'window') fillPanel('window'); stillPic(); LIVE.day();
}
$('#bDay').onclick = () => setDay(!DAY.t, true);
lightQ.addEventListener?.('change', e => { if (!DAY.pick) setDay(e.matches); });
function setUILang(l) { // the whole site in the other language, and the tapes with it (setLang, 33)
  if (l === UILANG || (l !== 'ar' && l !== 'en')) return;
  UILANG = l; const d = document.documentElement; d.lang = l; d.dir = l === 'ar' ? 'rtl' : 'ltr'; store('zya-lang', l); store('zya-tapes', null); if (!LIVE.up) LANG = l;
  wordsUI(); if ($('#lofiWrap').firstChild) buildLofi(); stillPic();
  if (current) { fillPanel(current); sheetPeek(peeking()); fitPeek(); }
  LIVE.relang(l); window.cvRelang?.();
}
$('#bLang').onclick = () => setUILang(inAr() ? 'en' : 'ar');
function wordsUI() { chromeUI(); textUI(); dayUI(); window.soundUI?.(); window.resUI?.(); }

/* ───────────────────────── the résumé viewer ───────────────────────── */
// Its code (50-viewer.js) and styles (viewer.css) are only fetched when someone opens it.
let cvCode = null; const loadCSS = name => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = asset(name); l.onload = ok; l.onerror = no; document.head.append(l); });
function openCV() { (cvCode ??= Promise.all([loadCSS('viewer.css'), loadJS('cv.js')])).then(() => cvOpen()).catch(() => { cvCode = null; location.href = SITE.resume; }); } // (no connection for it: the PDF itself)
