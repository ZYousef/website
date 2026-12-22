// src/02-ui.js · Small helpers, the icons, the detail panel's HTML, the text version's HTML, and the words around the room.
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── helpers ───────────────────────── */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The icons are pixel drawings, like teletext's own block graphics: one string per row, # for a filled square.
const bits = (...rows) => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true"><path d="${rows.map((r, y) => [...r.matchAll(/#+/g)].map(m => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`;
const ICON = {
  sun: bits('.....#.....', '.#...#...#.', '..#.....#..', '....###....', '...#####...', '##.#####.##', '...#####...', '....###....', '..#.....#..', '.#...#...#.', '.....#.....'),
  moon: bits('...####....', '..###......', '.###.......', '.###.......', '####.......', '####.......', '####......#', '.###.....##', '.####...##.', '..#######..', '....####...'),
  soundOn: bits('....#......', '...##...#..', '..###....#.', '#####.#..#.', '#####..#..#', '#####..#..#', '#####..#..#', '#####.#..#.', '..###....#.', '...##...#..', '....#......'),
  soundOff: bits('....#......', '...##......', '..###......', '#####.#...#', '#####..#.#.', '#####...#..', '#####..#.#.', '#####.#...#', '..###......', '...##......', '....#......'),
  doc: bits('.#######...', '.#.....##..', '.#.....###.', '.#.###...#.', '.#.......#.', '.#.#####.#.', '.#.......#.', '.#.#####.#.', '.#.......#.', '.#.......#.', '.#########.'),
  cube: bits('.....#.....', '...##.##...', '.##.....##.', '#.##...##.#', '#...###...#', '#....#....#', '#....#....#', '#....#....#', '.##..#..##.', '...##.##...', '.....#.....'),
  eject: bits('.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '...........', '###########', '###########'),
  close: bits('##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##'),
  more: bits('...........', '##...##..##', '##...##..##', '...........'),
};
ICON.more = bits('###########', '###########', '...........', '...........', '###########', '###########', '...........', '...........', '###########', '###########');

/* ───────────────────────── panels ───────────────────────── */
const panel = $('#panel');
// The site is laid out like a teletext service: every section is a page with a number (P100 is home; chapter 06 is P105) and
// belongs to one of the four coloured keys along the bottom, which are also the keys on the TV. keyOf gives the key's name.
const KEY_OF = { home: 'blue', work: 'green', contact: 'cyan', window: 'white' };
for (const id of ['about', 'skills', 'awards', 'medal', 'education', 'degree-ms', 'degree-bs', 'resume']) KEY_OF[id] = 'red';
const keyOf = id => KEY_OF[id] ?? (id.startsWith('job-') ? 'green' : 'yellow');
const NAV_OF = { red: 'about', green: 'work', yellow: 'projects', cyan: 'contact', white: 'window' };
// the résumé: one button opens it in the viewer (src/50-viewer.js), whose Download saves the PDF
const cvLinks = () => `<button class="pill" type="button" data-cv>${tr('cv.view')}</button>`;
function linkHTML(l) { return `<a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])} <small dir="ltr">${esc(l[2] || '')}</small></a>`; } // (handles and addresses read left to right in Arabic too)
function rowsJobs(clickable) {
  return `<ul class="rows">${JOBS.map((_, i) => jobL(i)).map((j, i) => `<li>${clickable ? `<button data-go="job-${i}">${esc(j.t)}</button>` : `<b>${esc(j.t)}</b>`}<span>${esc(j.when)}</span><p>${esc(j.org)}</p></li>`).join('')}</ul>`;
}
// the tapes' language switch: shown once an Arabic recording is up (AR.avail, 33), or when Arabic is in play already
const AR = { avail: false };
function langOn() { return AR.avail || LANG === 'ar' || UILANG === 'ar' || /[?&]lang=/.test(location.search); }
const langPill = () => LANG === 'ar' ? `<button class="pill" data-lang="en" lang="en"${langOn() ? '' : ' hidden'} title="${tr('tapes.en')}">In English</button>`
  : `<button class="pill" data-lang="ar" lang="ar"${langOn() ? '' : ' hidden'} title="${tr('tapes.ar')}">بالعربي</button>`;
// a page's number: P100 + its chapter; the four tapes and the two diplomas are sub-pages (P103 2/4)
const pageCode = id => 'P' + (99 + +ITEMS[id].ch) + (id === 'degree-ms' ? ' 1/2' : id === 'degree-bs' ? ' 2/2' : id.startsWith('job-') ? ` ${chapterOf(+id.slice(4)) + 1}/${STORY.length}` : '');
function panelHTML(id) { // the detail panel for an item, in the site's language
  const it = itemL(id), S = siteL(), ar = inAr(), list = a => a.map(x => `<li>${esc(x)}</li>`).join('');
  const skillsH = () => skillsL().map(s => `<h3 class="sk">${esc(s[0])}</h3><ul class="tags">${list(s[1])}</ul>`).join('');
  // under the title: the Arabic name in English, the English name in Arabic (for the items that have both)
  const alt = !ITEMS[id].ar ? '' : ar ? `<p class="alt"><span lang="en" dir="ltr">${esc(ITEMS[id].title)}</span></p>` : `<p class="ar" lang="ar" dir="rtl">${esc(ITEMS[id].ar)}</p>`;
  const top = (t, a = '') => `<div class="band"><p class="pg"><b dir="ltr">${pageCode(id)}</b><span>${id === 'work' || id.startsWith('job-') ? tr('ch.tapes', STORY.length) : 'ZYATEXT'}</span></p><h2>${esc(t)}</h2>${a}</div>`;
  let h = top(it.title, alt);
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
    h = top(j.t) + `<p class="meta">${esc(j.org)} · ${esc(j.when)}</p><p class="note">${tr('job.note', c + 1, STORY[c])}</p><ul>${list(j.pts)}</ul>`
      + `<div class="links"><button class="pill" data-listen="${n}" aria-pressed="false" hidden>▶</button><button class="pill" data-eject hidden>${tr('eject')}</button>${langPill()}<button class="pill" data-go="job-${nx ? nx.job : STORY[0].job}">${nx ? tr('job.next', c + 2) : tr('job.first')}</button><button class="pill" data-go="work">${tr('job.all')}</button></div>`;
  } else if (id === 'projects') {
    h += `<p class="meta">${tr('projects.meta')}</p><ul class="rows">${PROJECTS.map(p => { const q = itemL(p); return `<li><button data-go="${p}">${esc(q.title)}${!ar && q.ar ? ` <span lang="ar">${esc(q.ar)}</span>` : ''}</button><span>${esc(q.tag)}</span><p>${esc(q.body[0])}</p></li>`; }).join('')}</ul>`;
  } else if (id === 'awards' || id === 'medal') {
    h += `<ul class="rows">${awardsL().map(a => `<li><b>${esc(a.t)}</b><span>${esc(a.when)}</span><p>${esc(a.place)} · ${esc(a.obj)}</p></li>`).join('')}</ul>`;
  } else if (id === 'education') {
    h += EDU.map((_, i) => eduL(i)).map(e => `<h3 class="ed">${esc(e.t)}</h3><p class="meta">${esc(e.org)} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul>`).join('');
  } else if (it.edu !== undefined) { // one diploma, up close
    const e = eduL(it.edu);
    h += `<p class="note live"><span class="d">${tr('dip.hint.d')}</span><span class="m">${tr('dip.hint.m')}</span></p>`
      + `<p class="meta">${esc(e.field ?? e.t.replace(/^[^ ]+ degree in /, ''))} · ${tr('dip.org')} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul>`
      + `<div class="links"><button class="pill" data-go="education">${tr('dip.both')}</button></div>`;
  } else if (id === 'contact') {
    h += `<p class="meta">${esc(S.city)}</p><p>${tr('contact.body', esc(S.email))}</p><div class="links">${linksL().map(linkHTML).join('')}${cvLinks()}</div>`;
  } else if (id === 'window') {
    return h + `<p class="meta">${tr('window.meta', !!DAY.t)}</p><p class="note">${tr('window.note')}</p>`;
  } else if (id === 'resume') {
    h += `<p class="note live"><span class="d">${tr('resume.hint.d')}</span><span class="m">${tr('resume.hint.m')}</span></p>`
      + `<p class="meta">${tr('resume.meta')}</p><div class="links">${cvLinks()}</div>`
      + `<p class="note">${tr('resume.note')}</p>`
      + `<div class="links live"><button class="pill" data-page="1">${tr('resume.p1')}</button><button class="pill" data-page="2">${tr('resume.p2')}</button></div>`;
  } else {
    h += `<p class="meta">${esc(it.meta)}</p>${it.body.map(p => `<p>${esc(p)}</p>`).join('')}`;
    if (it.tags.length) h += `<ul class="tags">${list(it.tags)}</ul>`;
    if (it.links || it.extra) h += `<div class="links">${(it.links || []).map(linkHTML).join('')}${it.extra || ''}</div>`;
  }
  const i = ORDER.indexOf(id), prev = ORDER[(i - 1 + ORDER.length) % ORDER.length], next = ORDER[(i + 1) % ORDER.length];
  const nl = k => k.startsWith('job-') ? itemL(k).title : itemL(k).hint, [bk, fw] = ar ? ['→', '←'] : ['←', '→']; // (arrows point the way the page reads)
  h += `<div class="pnav"><button class="pill" data-go="${prev}" aria-label="${tr('prev')}">${bk}&nbsp;${esc(nl(prev))}</button><button class="pill" data-go="${next}" aria-label="${tr('next')}">${esc(nl(next))}&nbsp;${fw}</button></div>`;
  return h;
}
function buildLofi() { // the text version, in the site's language: the same words as the panels, on one page
  const S = siteL(), ar = inAr(), list = a => a.map(x => `<li>${esc(x)}</li>`).join(''), sep = ar ? '، ' : ', ';
  const sec = (id, key, w, body) => `<section class="k-${key}"><h2 id="t-${id}">${tr(w)}</h2><div>${body}</div></section>`;
  $('#lofiWrap').innerHTML = `<div class="lead"><h1>${esc(ar ? SITE.ar : SITE.name)}</h1>${ar ? `<p class="alt"><span lang="en" dir="ltr">${esc(SITE.name)}</span></p>` : `<p class="alt" lang="ar" dir="rtl">${esc(SITE.ar)}</p>`}<p class="meta">${esc(S.role)} · ${esc(S.city)}</p><p class="bio">${esc(S.bio)}</p>
  <div class="links">${cvLinks()}${linksL().map(linkHTML).join('')}</div></div>`
  + sec('experience', 'green', 'lofi.experience', JOBS.map((_, i) => jobL(i)).map(j => `<article><h3>${esc(j.t)}</h3><p class="meta">${esc(j.org)} · ${esc(j.when)}</p><ul>${list(j.pts)}</ul></article>`).join(''))
  + sec('projects', 'yellow', 'lofi.projects', PROJECTS.map(p => { const q = itemL(p); return `<article><h3>${esc(q.title)}${!ar && q.ar ? ` <span lang="ar">${esc(q.ar)}</span>` : ''}</h3><p class="meta">${esc(q.meta)}</p>${q.body.map(b => `<p>${esc(b)}</p>`).join('')}${q.tags.length ? `<ul class="tags">${list(q.tags)}</ul>` : ''}${q.links ? `<div class="links">${q.links.map(linkHTML).join('')}</div>` : ''}</article>`; }).join(''))
  + sec('skills', 'red', 'lofi.skills', skillsL().map(s => `<article><h3>${esc(s[0])}</h3><ul class="tags">${list(s[1])}</ul></article>`).join(''))
  + sec('education', 'red', 'lofi.education', EDU.map((_, i) => eduL(i)).map(e => `<article><h3>${esc(e.t)}</h3><p class="meta">${esc(e.org)} · ${esc(e.when)} · ${esc(e.extra)}</p><ul>${list(e.pts)}</ul></article>`).join(''))
  + sec('awards', 'red', 'lofi.awards', `<ul>${awardsL().map(a => `<li>${esc(a.t)}${sep}${esc(a.place)}${sep}${esc(a.when)}</li>`).join('')}</ul>`)
  + sec('contact', 'cyan', 'lofi.contact', `<p>${tr('lofi.email')} <b>${esc(S.email)}</b></p><div class="links">${linksL().map(linkHTML).join('')}${cvLinks()}</div>`);
}
// in the text version the keys scroll the page instead of flying the camera
const LOFI_SEC = { skills: 't-skills', work: 't-experience', projects: 't-projects', education: 't-education', awards: 't-awards', contact: 't-contact' };
function lofiGo(id) { const el = LOFI_SEC[id.startsWith('job-') ? 'work' : id] && document.getElementById(LOFI_SEC[id.startsWith('job-') ? 'work' : id]), box = $('#lofi'); box.scrollTo({ top: el ? el.getBoundingClientRect().top + box.scrollTop - box.clientTop - 10 : 0, behavior: reduced ? 'auto' : 'smooth' }); }

/* ───────────────────────── the words around the room ───────────────────────── */
const LANG_AR = $('#bLang').innerHTML; // (the word عربي, drawn, so an English page needn't fetch the Arabic letters for it)
function chromeUI() { // the bar, the small buttons, the hint and the labels, in the site's language (index.html has them in English)
  const ar = inAr(), S = siteL();
  $('.brand').innerHTML = `<b>${esc(ar ? SITE.ar : SITE.name)}</b><span>${esc(S.role)}</span>`; $('.brand').setAttribute('aria-label', tr('brand'));
  $('nav').setAttribute('aria-label', tr('nav')); document.querySelectorAll('nav [data-go]').forEach(b => b.textContent = tr('nav.' + b.dataset.go)); $('#bar [data-cv]').textContent = tr('cv.view');
  const L = $('#bLang'); L.innerHTML = ar ? `<b>${tr('lang.btn')}</b>` : LANG_AR; L.lang = ar ? 'en' : 'ar'; L.title = tr('lang.title'); L.setAttribute('aria-label', tr('lang.title'));
  $('#hint').innerHTML = `<span class="d">${tr('hint.d')}</span><span class="m">${tr('hint.m')}</span>`;
  panel.setAttribute('aria-label', tr('panel')); $('#lofi').setAttribute('aria-label', tr('text'));
  const put = (id, icon, label, title) => { const b = $(id); b.innerHTML = `${icon}<span>${label}</span>`; b.setAttribute('aria-label', label); b.title = title ?? label; };
  put('#bMore', ICON.more, tr('menu')); put('#bTape', ICON.eject, tr('tape.eject'));
  document.title = ar ? `${SITE.ar} · ${SITE.name}` : SITE.name;
}
