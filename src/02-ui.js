// src/02-ui.js · Small helpers, the button icons, the detail panel's HTML, the text version, and the no-WebGL fallback.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── helpers ───────────────────────── */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let seed = 1337;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rnd();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────────────────────── panel / UI (works without WebGL) ───────────────────────── */
// icons for the round buttons, bottom right (24-unit line drawings, coloured by the button)
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d.split('|').map(p => `<path d="${p}"/>`).join('')}</svg>`;
const ICON = {
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  moon: svgI('M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'),
  soundOn: svgI('M4 9h4l5-4v14l-5-4H4z|M16 9a4 4 0 0 1 0 6|M18.5 6.5a7.5 7.5 0 0 1 0 11'),
  soundOff: svgI('M4 9h4l5-4v14l-5-4H4z|M16.5 9.5l5 5M21.5 9.5l-5 5'),
  doc: svgI('M6 3h9l4 4v14H6z|M14 3v5h5M9 12h7M9 15.5h7M9 19h4'),
  cube: svgI('M12 3l8 4.5v9L12 21l-8-4.5v-9z|M4 7.5l8 4.5 8-4.5M12 12v9'),
};
const panel = $('#panel');
// the résumé: one button opens it in the viewer (src/02-viewer.js), whose Download saves the PDF
const cvLinks = () => `<button class="pill" type="button" data-cv>${tr('cv.view')}</button>`;
function linkHTML(l) { return `<a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])} <small dir="ltr">${esc(l[2] || '')}</small></a>`; } // (handles and addresses read left to right in Arabic too)
function rowsJobs(clickable) {
  return `<ul class="rows">${JOBS.map((_, i) => jobL(i)).map((j, i) => `<li>${clickable ? `<button data-go="job-${i}">${esc(j.t)}</button>` : `<b>${esc(j.t)}</b>`}<span>${esc(j.when)}</span><p>${esc(j.org)}</p></li>`).join('')}</ul>`;
}
// the tapes' language switch: shown once an Arabic recording is up, or with ?lang= in the address (langOn, src/33-deck.js)
const langPill = () => LANG === 'ar' ? `<button class="pill" data-lang="en" lang="en"${langOn() ? '' : ' hidden'} title="${tr('tapes.en')}">In English</button>`
  : `<button class="pill" data-lang="ar" lang="ar"${langOn() ? '' : ' hidden'} title="${tr('tapes.ar')}">بالعربي</button>`;
// Only the tapes play anything, so only they say PLAY. Every other section is a page of text on the TV, so it carries a
// teletext page number (P100 is home; ch 06 → P105) and the two diplomas are its sub-pages 1/2 and 2/2.
const pageCode = id => 'P' + (99 + +ITEMS[id].ch) + (id === 'degree-ms' ? ' 1/2' : id === 'degree-bs' ? ' 2/2' : '');
function panelHTML(id) { // the detail panel for an item, in the site's language
  const it = itemL(id), S = siteL(), ar = inAr(), list = a => a.map(x => `<li>${esc(x)}</li>`).join('');
  const skillsH = () => skillsL().map(s => `<h3 class="sk">${esc(s[0])}</h3><ul class="tags">${list(s[1])}</ul>`).join('');
  // under the title: the Arabic name in English, the English name in Arabic (for the items that have both)
  const alt = !ITEMS[id].ar ? '' : ar ? `<p class="alt"><span lang="en" dir="ltr">${esc(ITEMS[id].title)}</span></p>` : `<p class="ar" lang="ar" dir="rtl">${esc(ITEMS[id].ar)}</p>`;
  let h = `<div class="ch">${id === 'work' ? `<span>${tr('ch.play')}</span><span>${tr('ch.tapes', STORY.length)}</span>` : `<span>TELETEXT</span><span>${pageCode(id)}</span>`}</div><h2>${esc(it.title)}</h2>${alt}`;
  if (id === 'home' || id === 'about') {
    h += `<p class="meta">${esc(S.role)} · ${esc(S.city)}</p><p>${esc(S.bio)}</p>`;
    if (id === 'about') h += skillsH() + `<ul class="rows">${EDU.map((_, i) => eduL(i)).map(e => `<li><b>${esc(e.t)}</b><span>${esc(e.when)}</span><p>${esc(e.org)} · ${esc(e.extra)}</p></li>`).join('')}</ul>`;
    h += `<div class="links">${cvLinks()}${linksL().slice(0, 3).map(linkHTML).join('')}</div>`;
    if (id === 'home') h += `<p class="note">${tr('home.note')}</p>`;
  } else if (id === 'skills') {
    h += `<p class="meta">${tr('skills.meta')}</p>` + skillsH();
  } else if (id === 'work') {
    h += `<p class="meta">${tr('work.meta')}</p><div class="links"><button class="pill" data-go="job-${STORY[0].job}">${tr('work.play')}</button>${langPill()}</div>${rowsJobs(true)}`;
  } else if (id.startsWith('job-')) {
    const n = +id.slice(4), j = jobL(n), c = chapterOf(n), nx = STORY[c + 1];
    h = `<div class="ch"><span>${tr('ch.play')}</span><span>${tr('ch.chapter', c + 1, STORY.length)}</span></div><h2>${esc(j.t)}</h2><p class="meta">${esc(j.org)} · ${esc(j.when)}</p><p class="note">${tr('job.note', c + 1, STORY[c])}</p><ul>${list(j.pts)}</ul>`
      + `<div class="links"><button class="pill" data-listen="${n}" aria-pressed="false" hidden>▶</button><button class="pill" data-eject hidden>${tr('eject')}</button>${langPill()}<button class="pill" data-go="job-${nx ? nx.job : STORY[0].job}">${nx ? tr('job.next', c + 2) : tr('job.first')}</button><button class="pill" data-go="work">${tr('job.all')}</button></div>`;
  } else if (id === 'projects') {
    h += `<p class="meta">${tr('projects.meta')}</p><ul class="rows">${PROJECTS.map(p => { const q = itemL(p); return `<li><button data-go="${p}">${esc(q.title)}${!ar && q.ar ? ` <span lang="ar">${esc(q.ar)}</span>` : ''}</button><span>${esc(q.tag)}</span><p>${esc(q.body[0])}</p></li>`; }).join('')}</ul>`;
  } else if (id === 'awards' || id === 'medal') {
    h += `<ul class="rows">${awardsL().map(a => `<li><b>${esc(a.t)}</b><span>${esc(a.when)}</span><p>${esc(a.place)} · ${esc(a.obj)}</p></li>`).join('')}</ul>`;
  } else if (id === 'education') {
    h += EDU.map((_, i) => eduL(i)).map(e => `<h3 class="ed">${esc(e.t)}</h3><p class="meta">${esc(e.org)} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul>`).join('');
  } else if (it.edu !== undefined) { // one diploma, up close
    const e = eduL(it.edu);
    h += `<p class="note zoomhint"><span class="d">${tr('dip.hint.d')}</span><span class="m">${tr('dip.hint.m')}</span></p>`
      + `<p class="meta">${esc(e.field ?? e.t.replace(/^[^ ]+ degree in /, ''))} · ${tr('dip.org')} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul>`
      + `<div class="links"><button class="pill" data-go="education">${tr('dip.both')}</button></div>`;
  } else if (id === 'contact') {
    h += `<p class="meta">${esc(S.city)}</p><p>${tr('contact.body', esc(S.email))}</p><div class="links">${linksL().map(linkHTML).join('')}${cvLinks()}</div>`;
  } else if (id === 'window') {
    return h + `<p class="meta">${tr('window.meta', !!DAY.t)}</p><p class="note">${tr('window.note')}</p>`;
  } else if (id === 'resume') {
    h += `<p class="note zoomhint"><span class="d">${tr('resume.hint.d')}</span><span class="m">${tr('resume.hint.m')}</span></p>`
      + `<p class="meta">${tr('resume.meta')}</p><div class="links">${cvLinks()}</div>`
      + `<p class="note">${tr('resume.note')}</p>`
      + `<div class="links"><button class="pill" data-page="1">${tr('resume.p1')}</button><button class="pill" data-page="2">${tr('resume.p2')}</button></div>`;
  } else {
    h += `<p class="meta">${esc(it.meta)}</p>${it.body.map(p => `<p>${esc(p)}</p>`).join('')}`;
    if (it.tags.length) h += `<ul class="tags">${list(it.tags)}</ul>`;
    if (it.links || it.extra) h += `<div class="links">${(it.links || []).map(linkHTML).join('')}${it.extra || ''}</div>`;
  }
  const i = ORDER.indexOf(id), prev = ORDER[(i - 1 + ORDER.length) % ORDER.length], next = ORDER[(i + 1) % ORDER.length];
  const nl = k => k.startsWith('job-') ? itemL(k).title : itemL(k).hint, [bk, fw] = ar ? ['→', '←'] : ['←', '→']; // (arrows point the way the page reads)
  h += `<div class="pnav"><button class="pill" data-go="${prev}" aria-label="${tr('prev')}">${bk} ${esc(nl(prev))}</button><button class="pill" data-go="${next}" aria-label="${tr('next')}">${esc(nl(next))} ${fw}</button></div>`;
  return h;
}
function buildLofi() { // the text version, in the site's language
  const S = siteL(), ar = inAr(), list = a => a.map(x => `<li>${esc(x)}</li>`).join(''), sep = ar ? '، ' : ', ';
  $('#lofiWrap').innerHTML = `<p id="lofiStatus"></p><h1>${esc(ar ? SITE.ar : SITE.name)}</h1>${ar ? `<p class="alt"><span lang="en" dir="ltr">${esc(SITE.name)}</span></p>` : `<p class="ar" lang="ar" dir="rtl">${esc(SITE.ar)}</p>`}<p class="meta">${esc(S.role)} · ${esc(S.city)}</p><p>${esc(S.bio)}</p>
  <div class="links">${cvLinks()}${linksL().map(linkHTML).join('')}</div>
  <h2 id="t-skills">${tr('lofi.skills')}</h2>${skillsL().map(s => `<h3>${esc(s[0])}</h3><ul class="tags">${list(s[1])}</ul>`).join('')}
  <h2 id="t-projects">${tr('lofi.projects')}</h2>${PROJECTS.map(p => { const q = itemL(p); return `<h3>${esc(q.title)}${!ar && q.ar ? ` · <span lang="ar">${esc(q.ar)}</span>` : ''}</h3><p class="meta">${esc(q.meta)}</p>${q.body.map(b => `<p>${esc(b)}</p>`).join('')}${q.tags.length ? `<ul class="tags">${list(q.tags)}</ul>` : ''}${q.links ? `<div class="links">${q.links.map(linkHTML).join('')}</div>` : ''}`; }).join('')}
  <h2 id="t-experience">${tr('lofi.experience')}</h2>${JOBS.map((_, i) => jobL(i)).map(j => `<h3>${esc(j.t)}</h3><p class="meta">${esc(j.org)} · ${esc(j.when)}</p><ul>${list(j.pts)}</ul>`).join('')}
  <h2 id="t-education">${tr('lofi.education')}</h2>${EDU.map((_, i) => eduL(i)).map(e => `<h3>${esc(e.t)}</h3><p class="meta">${esc(e.org)} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul>`).join('')}
  <h2 id="t-awards">${tr('lofi.awards')}</h2><ul>${awardsL().map(a => `<li>${esc(a.t)}${sep}${esc(a.place)}${sep}${esc(a.when)}</li>`).join('')}</ul>
  <h2 id="t-contact">${tr('lofi.contact')}</h2><p>${tr('lofi.email')} <b>${esc(S.email)}</b></p><div class="links">${linksL().map(linkHTML).join('')}${cvLinks()}</div>`;
}
buildLofi();
let lofi = false;
function setLofi(on) {
  if (!on && !BOOT.ready) return; // no room to go back to yet
  lofi = on; $('#lofi').classList.toggle('on', on); document.body.classList.toggle('lofi', on); if (on) $('#lofi').scrollTop = 0;
  bootUI(); // the button says where it goes: in the text version, to the 3D room (once it's ready)
  if (on) document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', false));
  else if (BOOT.enter) { const go = BOOT.enter; BOOT.enter = null; $('#bLofi').classList.remove('ready'); go(); } // first time in, after a slow start
  try { // the text version pauses a playing tape; the room picks it up again
    if (on) { NARR.resume = NARR.on; narrStop(); } else if (NARR.resume) { NARR.resume = false; if (TAPE.cur >= 0 && TV.on) narrPlay(TAPE.cur); }
    narrUI();
  } catch (e) { /* not set up yet (text-only start) */ }
}
$('#bLofi').onclick = () => setLofi(!lofi);
// in the text version the header links scroll the page instead of flying the camera
const LOFI_SEC = { skills: 't-skills', work: 't-experience', projects: 't-projects', education: 't-education', awards: 't-awards', contact: 't-contact' };
function lofiGo(id) { const el = LOFI_SEC[id] && document.getElementById(LOFI_SEC[id]); $('#lofi').scrollTo({ top: el ? el.offsetTop - 96 : 0, behavior: reduced ? 'auto' : 'smooth' }); }

/* the loading screen, and the text version when the room is slow or can't run */
// The words, this text version and the résumé viewer (02-viewer.js) work at once; the 3D room follows (three.js, then building
// the scene and compiling its shaders: 03 to 35). After BOOT_OFFER ms the loading screen offers the text version, and after
// BOOT_SWITCH ms it goes there by itself while the room keeps loading behind. Once the room is up, the "3D room" button (bottom
// right) lights up and the line at the top of the text version says so; nothing moves until the visitor asks. If the room
// can't run at all (no WebGL2, three.js never arrives, the GPU gives up twice), the text version is the whole site (textOnly).
const BOOT = { ready: false, text: false, failed: false, enter: null };
const BOOT_OFFER = 3500, BOOT_SWITCH = 10000;
document.documentElement.dataset.room = 'loading'; // loading | ready | failed (the smoke test reads it too)
function bootUI() { // the status line at the top of the text version, and the text version / 3D room button
  const s = $('#lofiStatus'), b = $('#bLofi'), wait = lofi && !BOOT.ready;
  if (s) s.innerHTML = BOOT.failed ? '' : BOOT.ready ? `<button class="pill" data-lofi-close>${tr('boot.back')}</button>` : `<span class="wait">${tr('boot.wait')}</span>`;
  b.hidden = BOOT.failed; b.disabled = wait; b.classList.toggle('wait', wait); b.setAttribute('aria-pressed', lofi);
  b.innerHTML = lofi ? `${ICON.cube}<span>${wait ? tr('room.loading') : tr('room.btn')}</span>` : ICON.doc;
  const label = lofi ? tr(wait ? 'room.wait' : 'room.back') : tr('text'); b.setAttribute('aria-label', label); b.title = label;
}
function bootToText(why) { // why: 'slow' (the room keeps loading behind the text version) or 'failed' (it never will)
  if (why === 'failed') { BOOT.failed = true; document.documentElement.dataset.room = 'failed'; } else if (BOOT.ready || BOOT.text) return;
  BOOT.text = true; $('#boot').classList.add('gone'); ['#bDay', '#hint'].forEach(q => $(q).hidden = true);
  if (!lofi) setLofi(true); else bootUI();
}
function textOnly() { bootToText('failed'); }
function roomReady(enter) { // the room is up; enter() frames its first view, now or when the visitor leaves the text version
  BOOT.ready = true; document.documentElement.dataset.room = 'ready'; $('#bDay').hidden = false;
  if (BOOT.failed) return;
  if (BOOT.text && lofi) { BOOT.enter = () => { $('#hint').hidden = false; enter(); }; $('#bLofi').classList.add('ready'); bootUI(); return; }
  $('#hint').hidden = false; $('#boot').classList.add('gone'); enter();
}
$('#bootSkip').onclick = () => bootToText('slow');
setTimeout(() => { if (!BOOT.ready && !BOOT.text) $('#bootSkip').hidden = false; }, BOOT_OFFER);
setTimeout(() => { if (!BOOT.ready) bootToText('slow'); }, BOOT_SWITCH);
bootUI();
/* the site's language: the header, and switching it */
function headerUI() { // the words that sit in index.html: header, hint, loading screen, labels; in the site's language
  const ar = inAr(), br = $('.brand');
  br.innerHTML = ar ? `يوسف الزهراني<span lang="en" dir="ltr">YOUSEF ALZAHRANI</span>` : `YOUSEF ALZAHRANI<span lang="ar" dir="rtl">يوسف الزهراني</span>`; br.setAttribute('aria-label', tr('brand'));
  $('nav').setAttribute('aria-label', tr('nav')); document.querySelectorAll('nav [data-go]').forEach(b => b.textContent = tr('nav.' + b.dataset.go));
  const L = $('#bLang'); L.textContent = tr('lang.btn'); L.lang = ar ? 'en' : 'ar'; L.title = tr('lang.title'); L.setAttribute('aria-label', tr('lang.title'));
  $('#hint').innerHTML = `<span class="d">${tr('hint.d')}</span><span class="m">${tr('hint.m')}</span>`; $('#bootSkip').textContent = tr('boot.skip');
  panel.setAttribute('aria-label', tr('panel')); $('#lofi').setAttribute('aria-label', tr('text'));
  $('#bTape').setAttribute('aria-label', tr('tape.eject')); $('#bSound').setAttribute('aria-label', tr('sound')); $('#bRes').setAttribute('aria-label', tr('res'));
  document.title = ar ? `${SITE.ar} · ${SITE.name}` : SITE.name;
}
headerUI();
function setUILang(l) { // the header's switch: the whole site in the other language, and the tapes with it (setLang, 33)
  if (l === UILANG || (l !== 'ar' && l !== 'en')) return;
  UILANG = l; const d = document.documentElement; d.lang = l; d.dir = l === 'ar' ? 'rtl' : 'ltr';
  try { localStorage.setItem('zya-lang', l); localStorage.removeItem('zya-tapes'); } catch (e) { }
  headerUI(); buildLofi(); bootUI(); cvRelang();
  try { // the room's own parts, once they exist (a text-only start never builds them)
    dayUI(); soundUI(); resUI(); tag.style.opacity = 0;
    if (LANG !== l) setLang(l, true); else { narrUI(); drawScreen(); }
    if (current) { // the panel changes sides: refill it and frame the object in the space it leaves
      fillPanel(current); sheetPeek(peeking()); fitPeek();
      const it = ITEMS[current], v = focusView(it.obj); flyTo(v, .8); if (it.zoom) zoomStart(it.obj, v, it.zoom);
    }
  } catch (e) { /* not set up yet */ }
}
$('#bLang').onclick = () => setUILang(inAr() ? 'en' : 'ar');
// in the text version, until the room's own handlers exist (31), and for good if it never comes: the header scrolls the page
document.addEventListener('click', e => {
  if (!lofi || (BOOT.ready && !BOOT.failed)) return; const b = e.target.closest('[data-go]'); if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation(); lofiGo(b.dataset.go);
});
// web fonts, so every canvas label in the room is drawn with the right face (03 waits for these, at most 1.5 s)
const FONTS_LOAD = Promise.race([Promise.all(['64px VT323', '600 40px "IBM Plex Sans Arabic"', '400 40px "IBM Plex Sans Arabic"', '500 40px "IBM Plex Mono"', '600 40px "IBM Plex Mono"', '600 40px "IBM Plex Sans"', '500 40px "IBM Plex Sans"', '400 40px "IBM Plex Sans"', '700 40px Amiri', '400 40px Amiri', '600 40px "EB Garamond"', 'italic 400 40px "EB Garamond"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

