// src/50-viewer.js · The résumé viewer (#cv): both pages to read and zoom, a highlighter that follows the lines of text, and
// notes; kept in this browser. Download the PDF as it is, or a copy with your highlights and notes on it. Plain DOM and canvas:
// it needs nothing from the 3D room. The page fetches this file, and its styles (viewer.css), when the viewer is first opened (openCV, 03).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the résumé viewer ───────────────────────── */
// Marks are kept per page in page widths (x 0..1 across, y 0..CV_ASPECT down), so they sit in the same place at any zoom and in
// the downloaded copy. They're saved in this browser (localStorage 'zya-cv') and never sent anywhere.
// The highlighter knows where the words are (assets/cv/words.json, made by build.py from the PDF: each page's lines of text and
// their words). Pressed on a line of text, it selects whole words, along the lines and across them like a text selection, and
// marks them line by line ({ r: rects, text }). Pressed beside the text, it's a free marker instead ({ w, p: points }), and a
// pass along a line comes out straight. Tap a highlight to recolour it, put a note by it, or remove it. Highlights are drawn on
// a canvas over each page and blended with multiply, like ink on paper; notes are cards over the page.
// Download saves the PDF as it is; once there are marks it first asks whether to include them, and "Yes" draws them onto a copy
// of resume.pdf with pdf-lib (assets/vendor/, loaded only then): the résumé's text stays vector.
const CV_PAGES = ['cv/page-1.webp', 'cv/page-2.webp'].map(asset), CV_ASPECT = 792 / 612; // the PDF's pages (US Letter) and their pictures
const CV_HL = [['#ffd84d', 'Yellow'], ['#8fe388', 'Green'], ['#ff9ccf', 'Pink'], ['#8fd3ff', 'Blue']];
const CV_W = .024, CV_NOTE = { w: .3, font: .016, pad: .012 }; // the free marker's width and the note cards, in page widths
const CV = { open: false, el: null, tool: matchMedia('(pointer: fine)').matches ? 'hl' : '', color: CV_HL[0][0], zoom: 1, pw: 0, marks: null, words: null, undo: [], ptr: new Map(), draw: null, tap: null, pinch: null, drag: null, sel: null, lib: null }; // (tool: with a mouse, dragging highlights straight away)
const cvIco = {
  hl: bits('........##.', '.......####', '......#####', '.....#####.', '....#####..', '...#####...', '..#.###....', '..##.#.....', '..###......', '...........', '###########'),
  note: bits('###########', '#.........#', '#.#######.#', '#.........#', '#.#####...#', '#.........#', '#.###..####', '#......#.#.', '#......##..', '########...'),
  undo: bits('...#.......', '..##.......', '.########..', '#########..', '.##.....##.', '..#......##', '.........##', '.........##', '........##.', '..#######..', '..#####....'),
  dl: bits('....###....', '....###....', '....###....', '....###....', '#########..', '.#######...', '..#####....', '...###.....', '....#......', '...........', '#########..'),
  close: ICON.close,
};
function cvLoad() {
  let m = null; try { m = JSON.parse(localStorage.getItem('zya-cv')); } catch (e) { }
  if (!m || m.v !== 1 || !Array.isArray(m.pages)) m = { v: 1, pages: [] };
  CV_PAGES.forEach((_, i) => { const p = m.pages[i] ||= {}; p.strokes ||= []; p.notes ||= []; });
  return m;
}
const cvHasMarks = () => CV.marks.pages.some(p => p.strokes.length || p.notes.some(n => n.text.trim()));
function cvSave() { try { localStorage.setItem('zya-cv', JSON.stringify(CV.marks)); } catch (e) { } cvUI(); }
function cvSnap() { CV.undo.push(JSON.stringify(CV.marks)); if (CV.undo.length > 80) CV.undo.shift(); }
function cvUndo() { const s = CV.undo.pop(); if (!s) return; cvSelect(-1); CV.marks = JSON.parse(s); cvSave(); cvRenderAll(); }
const cvPage = i => CV.el.querySelectorAll('.cvpage')[i];
const CV_SAY = { '': 'cv.say', hl: 'cv.say.hl', note: 'cv.say.note' }; // the line under the pages for each tool (words in 01b-interface.js)
function cvMsg(t) { if (CV.el) CV.el.querySelector('.cvmsg').textContent = t || tr(CV_SAY[CV.tool]); }
function cvUI() {
  if (!CV.el) return; const any = cvHasMarks();
  CV.el.querySelector('[data-cvact=undo]').disabled = !CV.undo.length; CV.el.querySelector('[data-cvact=clear]').disabled = !any;
  CV.el.querySelector('[data-cvact=dl]').setAttribute('aria-haspopup', any ? 'menu' : 'false'); // (with marks it asks: with them, or as it is)
}

function cvBuild() {
  CV.marks = cvLoad();
  fetch(asset('cv/words.json')).then(r => r.ok ? r.json() : null).then(d => { CV.words = d && d.v === 1 ? d.pages : null; }).catch(() => { }); // (without it, the free marker only)
  const d = CV.el = document.createElement('div'); d.id = 'cv'; d.hidden = true; d.dataset.tool = '';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', tr('cv.dialog'));
  const tool = (k, label, title) => `<button type="button" class="txt" data-cvtool="${k}" aria-pressed="false" title="${title}">${cvIco[k]}<span>${label}</span>${k === 'hl' ? '<i class="cvdot"></i>' : ''}</button>`;
  d.innerHTML = `<div class="cvbar">
    <div class="cvg" role="toolbar" aria-label="${tr('cv.tools')}">${tool('hl', tr('cv.hl'), tr('cv.hl.t'))}<span class="cvsw" role="group" aria-label="${tr('cv.colour')}" hidden></span>${tool('note', tr('cv.note'), tr('cv.note.t'))}</div>
    <div class="cvg"><button type="button" data-cvact="undo" aria-label="${tr('cv.undo')}" title="${tr('cv.undo.t')}">${cvIco.undo}</button><button type="button" class="txt" data-cvact="clear" title="${tr('cv.clear.t')}">${tr('cv.clear')}</button></div>
    <div class="cvg"><button type="button" data-cvact="out" aria-label="${tr('cv.out')}" title="${tr('cv.out.t')}">−</button><button type="button" class="txt cvz" data-cvact="fit" title="${tr('cv.fit.t')}">100%</button><button type="button" data-cvact="in" aria-label="${tr('cv.in')}" title="${tr('cv.in.t')}">+</button></div>
    <div class="cvg cvdl"><button type="button" class="pill cvget" data-cvact="dl" title="${tr('cv.dl.t')}">${cvIco.dl}<span>${tr('cv.dl')}</span></button><div class="cvmenu" role="menu" aria-label="${tr('cv.ask')}" hidden><p class="cvq">${tr('cv.ask')}</p><button type="button" role="menuitem" data-cvact="dlmarked">${cvIco.dl}<span>${tr('cv.yes')}</span></button><button type="button" role="menuitem" data-cvact="dlplain">${cvIco.dl}<span>${tr('cv.no')}</span></button></div></div>
    <button type="button" class="cvx" data-cvact="close" aria-label="${tr('cv.close')}" title="${tr('cv.close.t')}">${cvIco.close}</button>
  </div>
  <div class="cvpages"><div class="cvcol">${CV_PAGES.map((src, i) => `<div class="cvpage" data-p="${i}"><img src="${src}" alt="${tr('cv.page', i + 1, CV_PAGES.length)}" draggable="false"><canvas aria-hidden="true"></canvas><div class="cvnotes"></div></div>`).join('')}</div></div>
  <p class="cvmsg" aria-live="polite"></p>`;
  document.body.appendChild(d); CV.scroll = d.querySelector('.cvpages');
  const col = d.querySelector('.cvcol');
  d.addEventListener('click', e => {
    const t = e.target.closest('[data-cvtool]'); if (t) { cvTool(t.dataset.cvtool === CV.tool ? '' : t.dataset.cvtool); return; } // a second press puts it away
    const sw = e.target.closest('[data-cvcol]'); if (sw) { CV.color = sw.dataset.cvcol; cvTool('hl'); return; }
    const del = e.target.closest('[data-cvdel]'); if (del) { const n = del.closest('.cvnote'), i = +n.closest('.cvpage').dataset.p; cvSnap(); CV.marks.pages[i].notes.splice(+n.dataset.k, 1); cvSave(); cvNotes(i); return; }
    if (e.target.closest('.cvpop')) { cvPopAct(e.target.closest('button')); return; }
    const a = e.target.closest('[data-cvact]'); if (!a) return; const act = a.dataset.cvact;
    if (act !== 'dl') cvMenu(false);
    if (act === 'close') cvClose(); else if (act === 'undo') cvUndo(); else if (act === 'dl') cvDownload();
    else if (act === 'dlmarked') cvMarked(CV.el.querySelector('[data-cvact=dl]')); else if (act === 'dlplain') cvPlain();
    else if (act === 'clear') { cvSelect(-1); cvSnap(); CV.marks.pages.forEach(p => { p.strokes = []; p.notes = []; }); cvSave(); cvRenderAll(); cvMsg(tr('cv.cleared')); }
    else if (act === 'in' || act === 'out') cvSetZoom(CV.zoom * (act === 'in' ? 1.25 : .8)); else if (act === 'fit') cvSetZoom(1);
  });
  // highlighting, pinning notes, tapping a highlight; two fingers pan and pinch whatever the tool
  d.addEventListener('pointerdown', e => { if (!e.target.closest('.cvdl')) cvMenu(false); }); // (a press anywhere else folds the download menu)
  col.addEventListener('pointerdown', e => {
    if (e.target.closest('.cvpop')) return;
    const bar = e.target.closest('.cvnbar'); if (bar && !e.target.closest('button')) return cvDragStart(e, bar.closest('.cvnote'));
    const pg = e.target.closest('.cvpage'); if (!pg || e.target.closest('.cvnote')) return;
    CV.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (CV.ptr.size === 2) { cvCancel(); cvPinchStart(); return; } if (CV.ptr.size > 2 || CV.pinch) return;
    const i = +pg.dataset.p, q = cvPt(e, pg); cvSelect(-1);
    CV.tap = { i, id: e.pointerId, x: e.clientX, y: e.clientY, q };
    if (CV.tool === 'hl') { // on a line of text: select words along the lines; beside the text: a free marker
      e.preventDefault(); try { pg.setPointerCapture(e.pointerId); } catch (x) { }
      const at = cvTextAt(i, q);
      CV.draw = at ? { i, id: e.pointerId, from: at, s: { t: 'hl', c: CV.color, ...cvTextRange(i, at, at) } } : { i, id: e.pointerId, s: { t: 'hl', c: CV.color, w: CV_W, p: [+q[0].toFixed(4), +q[1].toFixed(4)] } };
    } else if (CV.tool === 'note') e.preventDefault(); // (no mousedown after the tap to take the new note's focus away)
  });
  col.addEventListener('pointermove', e => {
    if (CV.drag && CV.drag.id === e.pointerId) return cvDragMove(e);
    if (CV.ptr.has(e.pointerId)) CV.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (CV.pinch) return cvPinchMove();
    const D = CV.draw;
    if (D && D.id === e.pointerId) {
      const pg = cvPage(D.i), T = CV.tap; if (T && Math.hypot(e.clientX - T.x, e.clientY - T.y) < 5) return; // (not a drag yet)
      CV.tap = null;
      if (D.from) { const to = cvTextNear(D.i, cvPt(e, pg)); if (to) Object.assign(D.s, cvTextRange(D.i, D.from, to)); }
      else { const p = D.s.p; for (const ev of e.getCoalescedEvents?.() || [e]) { const q = cvPt(ev, pg); if (Math.hypot(q[0] - p[p.length - 2], q[1] - p[p.length - 1]) > .0012) p.push(+q[0].toFixed(4), +q[1].toFixed(4)); } }
      cvRender(D.i); return;
    }
    if (e.pointerType === 'mouse' && !e.buttons) { const pg = e.target.closest('.cvpage'); if (pg && !e.target.closest('.cvnote,.cvpop')) cvHover(pg, cvPt(e, pg)); }
  });
  const up = e => {
    if (CV.drag && CV.drag.id === e.pointerId) return cvDragEnd();
    CV.ptr.delete(e.pointerId);
    if (CV.pinch) { if (CV.ptr.size < 2) CV.pinch = null; return; }
    const T = CV.tap, D = CV.draw, done = e.type === 'pointerup';
    if (D && D.id === e.pointerId) { CV.draw = null; if (done && !T) cvFinish(D); else cvRender(D.i); }
    if (T && T.id === e.pointerId) { // a tap: on a highlight, its menu; with the note tool, a note
      CV.tap = null; if (!done || Math.hypot(e.clientX - T.x, e.clientY - T.y) > 8) return;
      const hit = cvHit(T.i, T.q);
      if (hit >= 0) cvSelect(T.i, hit); else if (CV.tool === 'note') cvAddNote(T.i, T.q);
    }
  };
  col.addEventListener('pointerup', up); col.addEventListener('pointercancel', up);
  col.addEventListener('dblclick', e => { if (CV.tool || e.target.closest('.cvnote,.cvpop')) return; const r = CV.scroll.getBoundingClientRect(); cvSetZoom(CV.zoom > 1.3 ? 1 : 2, e.clientX - r.left, e.clientY - r.top); });
  CV.scroll.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = CV.scroll.getBoundingClientRect(); cvSetZoom(CV.zoom * Math.exp(-e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  // notes: typing saves as you go (one undo step per visit to a note), the bar drags it, × deletes it
  col.addEventListener('focusin', e => { if (e.target.matches('.cvnote textarea')) CV.before = JSON.stringify(CV.marks); });
  col.addEventListener('focusout', e => { if (e.target.matches('.cvnote textarea') && CV.before && CV.before !== JSON.stringify(CV.marks)) { CV.undo.push(CV.before); cvUI(); } CV.before = null; });
  col.addEventListener('input', e => { const ta = e.target.closest('.cvnote textarea'); if (!ta) return; const n = ta.closest('.cvnote'); CV.marks.pages[+n.closest('.cvpage').dataset.p].notes[+n.dataset.k].text = ta.value; cvGrow(ta); cvSave(); });
  addEventListener('resize', () => { if (CV.open) cvSetZoom(CV.zoom); });
}
function cvTool(k) {
  CV.tool = k; CV.el.dataset.tool = k; CV.el.style.setProperty('--hc', CV.color); cvSelect(-1); // (--hc: the dot on the Highlight button)
  CV.el.querySelectorAll('[data-cvtool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cvtool === k));
  const sw = CV.el.querySelector('.cvsw'); sw.hidden = k !== 'hl';
  sw.innerHTML = CV_HL.map(([c], k) => `<button type="button" data-cvcol="${c}" style="--c:${c}" aria-pressed="${CV.color === c}" aria-label="${tr('cv.colours')[k]}" title="${tr('cv.colours')[k]}"></button>`).join('');
  cvMsg();
}
const cvPt = (e, pg) => { const r = pg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; }; // in page widths

/* the lines of text (CV.words[i]: [{ y: [top, bottom], w: [[x0, x1, text], …] }, …], top to bottom) */
function cvLineAt(i, y, near) { // the line whose band holds y (with a little give), or with near, whichever line is closest
  const L = CV.words?.[i]; if (!L?.length) return -1; let best = -1, bd = 1e9;
  for (let l = 0; l < L.length; l++) { const [a, b] = L[l].y, d = y < a ? a - y : y > b ? y - b : 0; if ((near || d <= (b - a) * .3) && d < bd) { bd = d; best = l; } }
  return best;
}
function cvWordAt(W, x) { // the word in a line nearest to x
  let k = 0; for (let j = 0; j < W.length; j++) if (x >= W[j][0]) k = j;
  if (k + 1 < W.length && x > W[k][1] && W[k + 1][0] - x < x - W[k][1]) k++;
  return k;
}
function cvTextAt(i, q) { // pressed on a line of text (or just beside its first or last word)? Then { l, k }, else null
  const l = cvLineAt(i, q[1], false); if (l < 0) return null; const W = CV.words[i][l].w;
  return q[0] < W[0][0] - .015 || q[0] > W[W.length - 1][1] + .015 ? null : { l, k: cvWordAt(W, q[0]) };
}
function cvTextNear(i, q) { const l = cvLineAt(i, q[1], true); return l < 0 ? null : { l, k: cvWordAt(CV.words[i][l].w, q[0]) }; }
function cvTextRange(i, A, B) { // the words from A to B, either way round, as one rectangle per run of words on each line
  const [a, b] = A.l < B.l || (A.l === B.l && A.k <= B.k) ? [A, B] : [B, A], L = CV.words[i], r = [], text = [];
  for (let l = a.l; l <= b.l; l++) {
    const { y: [y0, y1], w: W } = L[l], k0 = l === a.l ? a.k : 0, k1 = l === b.l ? b.k : W.length - 1, h = y1 - y0, pad = h * .12;
    let s = k0; // a wide gap (tab-aligned columns) starts a new rectangle
    for (let k = k0; k <= k1; k++) if (k === k1 || W[k + 1][0] - W[k][1] > h * 2) { r.push([+(W[s][0] - pad).toFixed(4), +y0.toFixed(4), +(W[k][1] + pad).toFixed(4), +y1.toFixed(4)]); s = k + 1; }
    text.push(W.slice(k0, k1 + 1).map(w => w[2]).join(' '));
  }
  return { r, text: text.join('\n') };
}

/* zoom: 1 = the page fits the width (at most 880 px across) */
function cvBase() { const w = CV.scroll.clientWidth; return Math.max(240, Math.min(w - (w < 600 ? 16 : 56), 880)); } // (minus the column's padding, 8 px a side on phones)
function cvSetZoom(z, ax, ay) { // ax, ay: the point in the scroller that stays where it is
  const S = CV.scroll, old = CV.pw || cvBase() * CV.zoom; CV.zoom = Math.min(4, Math.max(.5, z)); const pw = cvBase() * CV.zoom; CV.pw = pw;
  ax ??= S.clientWidth / 2; ay ??= S.clientHeight / 2; const cx = S.scrollLeft + ax, cy = S.scrollTop + ay, k = pw / old;
  CV.el.style.setProperty('--pw', pw.toFixed(1) + 'px'); S.scrollLeft = cx * k - ax; S.scrollTop = cy * k - ay;
  CV.el.querySelector('.cvz').textContent = Math.round(CV.zoom * 100) + '%'; cvSelect(-1);
  clearTimeout(CV.rt); CV.rt = setTimeout(() => CV_PAGES.forEach((_, i) => cvRender(i)), 90); // (the canvas stretches meanwhile)
}
function cvPinchStart() { const [a, b] = [...CV.ptr.values()]; CV.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: CV.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
function cvPinchMove() {
  const P = CV.pinch, [a, b] = [...CV.ptr.values()], r = CV.scroll.getBoundingClientRect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  CV.scroll.scrollLeft -= mx - P.mx; CV.scroll.scrollTop -= my - P.my; P.mx = mx; P.my = my;
  cvSetZoom(P.z * Math.hypot(a.x - b.x, a.y - b.y) / P.d, mx - r.left, my - r.top);
}
function cvCancel() { if (CV.draw) { const i = CV.draw.i; CV.draw = null; cvRender(i); } CV.tap = null; } // a second finger: the first one's mark doesn't count

/* highlights */
function cvInk(g, strokes, W) { // highlights (in page widths) onto a canvas W px across: line rectangles, or a marker's path
  g.lineJoin = 'round';
  for (const s of strokes) {
    g.globalAlpha = s.t === 'hl' ? .55 : 1; g.fillStyle = g.strokeStyle = s.c; g.beginPath();
    if (s.r) { for (const [x0, y0, x1, y1] of s.r) g.rect(x0 * W, y0 * W, (x1 - x0) * W, (y1 - y0) * W); g.fill(); continue; } // (one fill: overlaps don't darken)
    const p = s.p; g.lineWidth = s.w * W; g.lineCap = s.t === 'hl' ? 'butt' : 'round';
    g.moveTo(p[0] * W, p[1] * W); if (p.length === 2) g.lineTo(p[0] * W + .5, p[1] * W);
    for (let k = 2; k < p.length; k += 2) g.lineTo(p[k] * W, p[k + 1] * W);
    g.stroke();
  }
  g.globalAlpha = 1;
}
function cvRender(i) {
  if (!CV.pw) return; const c = cvPage(i).querySelector('canvas'), r = Math.min(2.5, devicePixelRatio || 1), W = Math.round(CV.pw * r), H = Math.round(CV.pw * CV_ASPECT * r);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'); g.clearRect(0, 0, W, H); cvInk(g, CV.marks.pages[i].strokes, W);
  if (CV.draw && CV.draw.i === i && !CV.tap) cvInk(g, [CV.draw.s], W);
}
function cvRenderAll() { CV_PAGES.forEach((_, i) => { cvRender(i); cvNotes(i); }); cvUI(); }
function cvFinish(D) {
  const s = D.s;
  if (s.p) { // a free mark: a pass along a line comes out straight; a dab marks nothing
    const p = s.p; let x0 = 1, x1 = 0, y0 = 9, y1 = 0, ys = 0; for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); y0 = Math.min(y0, p[k + 1]); y1 = Math.max(y1, p[k + 1]); ys += p[k + 1]; }
    if (x1 - x0 < .006 && y1 - y0 < .006) { cvRender(D.i); return; }
    if (y1 - y0 < .012 && x1 - x0 > .015) { const y = +(ys / (p.length / 2)).toFixed(4); s.p = [x0, y, x1, y]; }
  }
  cvSnap(); const S = CV.marks.pages[D.i].strokes; S.push(s); cvSave(); cvRender(D.i); cvSelect(D.i, S.length - 1);
}
function cvBounds(s) { // [x0, y0, x1, y1] around a highlight
  if (s.r) return s.r.reduce((b, r) => [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])], [9, 9, -9, -9]);
  const b = [9, 9, -9, -9]; for (let k = 0; k < s.p.length; k += 2) { b[0] = Math.min(b[0], s.p[k]); b[1] = Math.min(b[1], s.p[k + 1]); b[2] = Math.max(b[2], s.p[k]); b[3] = Math.max(b[3], s.p[k + 1]); }
  return [b[0] - s.w / 2, b[1] - s.w / 2, b[2] + s.w / 2, b[3] + s.w / 2];
}
function cvHit(i, q) { // the topmost highlight under q, or -1
  const S = CV.marks.pages[i].strokes;
  for (let k = S.length - 1; k >= 0; k--) { const s = S[k]; if (s.r ? s.r.some(([x0, y0, x1, y1]) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1) : cvNear(s.p, q, s.w / 2 + .004)) return k; }
  return -1;
}
function cvNear(p, q, r) { // is q within r of the polyline p?
  if (p.length === 2) return Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
  for (let k = 0; k + 3 < p.length; k += 2) {
    const ax = p[k], ay = p[k + 1], dx = p[k + 2] - ax, dy = p[k + 3] - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - ax) * dx + (q[1] - ay) * dy) / L)) : 0;
    if (Math.hypot(q[0] - ax - t * dx, q[1] - ay - t * dy) < r) return true;
  }
  return false;
}
function cvHover(pg, q) { // the pointer says what a press would do: select text, open a highlight, or mark freely
  const i = +pg.dataset.p, on = cvHit(i, q) >= 0;
  pg.style.cursor = CV.tool === 'hl' ? (cvTextAt(i, q) ? 'text' : on ? 'pointer' : 'crosshair') : CV.tool === 'note' ? 'copy' : on ? 'pointer' : '';
}
// a highlight's menu: its colour, a note by it, remove it
function cvSelect(i, k) {
  CV.el?.querySelectorAll('.cvpop').forEach(p => p.remove()); CV.sel = k >= 0 ? { i, k } : null; if (!CV.sel) return;
  const s = CV.marks.pages[i].strokes[k], b = cvBounds(s), pop = document.createElement('div'); pop.className = 'cvpop'; pop.setAttribute('role', 'toolbar'); pop.setAttribute('aria-label', 'Highlight');
  pop.innerHTML = CV_HL.map(([c], k) => `<button type="button" data-pcol="${c}" style="--c:${c}" aria-pressed="${s.c === c}" aria-label="${tr('cv.colours')[k]}" title="${tr('cv.colours')[k]}"></button>`).join('')
    + `<button type="button" class="txt" data-pnote>${cvIco.note}<span>${tr('cv.note')}</span></button><button type="button" class="txt" data-pdel title="${tr('cv.remove.t')}">${tr('cv.remove')}</button>`;
  cvPage(i).appendChild(pop);
  const w = pop.offsetWidth, h = pop.offsetHeight, above = b[1] * CV.pw - h - 8;
  pop.style.left = Math.max(4, Math.min(b[0] * CV.pw, CV.pw - w - 4)) + 'px'; pop.style.top = (above > 4 ? above : b[3] * CV.pw + 8) + 'px';
}
function cvPopAct(btn) {
  if (!btn || !CV.sel) return; const { i, k } = CV.sel, S = CV.marks.pages[i].strokes, s = S[k];
  if (btn.dataset.pcol) { cvSnap(); s.c = CV.color = btn.dataset.pcol; CV.el.style.setProperty('--hc', CV.color); cvTool(CV.tool); cvSave(); cvRender(i); cvSelect(i, k); } // (the next highlight takes it too)
  else if (btn.hasAttribute('data-pdel')) { cvSnap(); S.splice(k, 1); cvSave(); cvRender(i); cvSelect(-1); cvMsg(tr('cv.removed')); }
  else if (btn.hasAttribute('data-pnote')) { const b = cvBounds(s); cvSelect(-1); cvAddNote(i, [b[0] + .02, b[3] + .022]); } // just under it
}

/* notes */
function cvAddNote(i, q) {
  cvSnap(); CV.marks.pages[i].notes.push({ x: +Math.min(Math.max(q[0] - .02, 0), 1 - CV_NOTE.w).toFixed(4), y: +Math.min(Math.max(q[1] - .012, 0), CV_ASPECT - .08).toFixed(4), text: '' });
  cvSave(); cvNotes(i); if (CV.tool === 'note') cvTool(''); cvMsg(tr('cv.writing'));
  const ta = cvPage(i).querySelectorAll('.cvnote textarea'); ta[ta.length - 1]?.focus({ preventScroll: true });
}
function cvNotes(i) {
  const box = cvPage(i).querySelector('.cvnotes');
  box.innerHTML = CV.marks.pages[i].notes.map((n, k) => `<div class="cvnote" data-k="${k}" style="left:${n.x * 100}%;top:${n.y / CV_ASPECT * 100}%"><div class="cvnbar"><span>${tr('cv.note')}</span><button type="button" data-cvdel aria-label="${tr('cv.delnote')}" title="${tr('cv.delnote')}">×</button></div><textarea dir="auto" rows="1" placeholder="${tr('cv.write')}" aria-label="${tr('cv.note')}">${esc(n.text)}</textarea></div>`).join('');
  box.querySelectorAll('textarea').forEach(cvGrow);
}
function cvGrow(ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
function cvDragStart(e, el) {
  e.preventDefault(); const i = +el.closest('.cvpage').dataset.p, n = CV.marks.pages[i].notes[+el.dataset.k];
  try { el.setPointerCapture(e.pointerId); } catch (x) { } CV.drag = { id: e.pointerId, el, n, i, x: e.clientX, y: e.clientY, nx: n.x, ny: n.y, before: JSON.stringify(CV.marks), moved: false };
}
function cvDragMove(e) {
  const D = CV.drag, w = cvPage(D.i).getBoundingClientRect().width, n = D.n;
  n.x = +Math.min(Math.max(D.nx + (e.clientX - D.x) / w, 0), 1 - CV_NOTE.w).toFixed(4); n.y = +Math.min(Math.max(D.ny + (e.clientY - D.y) / w, 0), CV_ASPECT - .04).toFixed(4);
  D.el.style.left = n.x * 100 + '%'; D.el.style.top = n.y / CV_ASPECT * 100 + '%'; D.moved = true;
}
function cvDragEnd() { const D = CV.drag; CV.drag = null; if (D.moved) { CV.undo.push(D.before); cvSave(); } }
function cvNoteCard(g, n, W) { // a note as a card on a canvas W px across: what the downloaded copy shows
  const pad = CV_NOTE.pad * W, fs = CV_NOTE.font * W, w = CV_NOTE.w * W, x = n.x * W, y = n.y * W, text = n.text.trim(), maxW = w - 2 * pad;
  const rtl = /^[^A-Za-z֐-ࣿ]*[֐-ࣿ]/.test(text); g.direction = rtl ? 'rtl' : 'ltr';
  g.font = `400 ${fs}px "IBM Plex Sans", "IBM Plex Sans Arabic", sans-serif`; const lines = [];
  for (const par of text.split('\n')) {
    let line = '';
    for (let word of par.split(' ')) {
      while (g.measureText(word).width > maxW && word.length > 1) { let k = word.length - 1; while (k > 1 && g.measureText(word.slice(0, k)).width > maxW) k--; if (line) { lines.push(line); line = ''; } lines.push(word.slice(0, k)); word = word.slice(k); }
      const t = line ? line + ' ' + word : word; if (line && g.measureText(t).width > maxW) { lines.push(line); line = word; } else line = t;
    }
    lines.push(line);
  }
  const lh = fs * 1.4, h = pad * 2 + lines.length * lh;
  g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = fs * .7; g.shadowOffsetY = fs * .15; g.fillStyle = '#fff3a6';
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, fs * .3) : g.rect(x, y, w, h); g.fill(); g.restore();
  g.fillStyle = '#2b2414'; g.textBaseline = 'top'; g.textAlign = rtl ? 'right' : 'left';
  lines.forEach((l, k) => g.fillText(l, rtl ? x + w - pad : x + pad, y + pad + k * lh + fs * .12));
  g.direction = 'ltr'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}

/* download: the PDF as it is (a plain link), or a copy with the highlights and notes drawn on */
const cvLib = () => window.PDFLib ? Promise.resolve(window.PDFLib) : (CV.lib ??= new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = asset('vendor/pdf-lib.min.js'); s.onload = () => res(window.PDFLib); s.onerror = () => { CV.lib = null; rej(new Error('pdf-lib did not load')); }; document.head.appendChild(s);
}));
async function cvLayer(i, kind, W, H) { // page i's highlights or notes as a PNG three times the PDF page's size in points
  const c = document.createElement('canvas'); c.width = Math.round(W * 3); c.height = Math.round(H * 3); const g = c.getContext('2d'), m = CV.marks.pages[i];
  if (kind === 'ink') cvInk(g, m.strokes, c.width);
  else { try { await Promise.all(['400 40px "IBM Plex Sans"', '400 40px "IBM Plex Sans Arabic"'].map(f => document.fonts.load(f))); } catch (e) { } m.notes.filter(n => n.text.trim()).forEach(n => cvNoteCard(g, n, c.width)); }
  return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
}
// the quick download: straight away, unless there are marks, when it asks whether to put them on the copy
function cvDownload() { cvSelect(-1); if (!cvHasMarks()) return cvPlain(); const m = CV.el.querySelector('.cvmenu'); cvMenu(m.hidden); if (!m.hidden) m.querySelector('button').focus(); }
function cvMenu(open) { const m = CV.el?.querySelector('.cvmenu'); if (!m) return; m.hidden = !open; CV.el.querySelector('[data-cvact=dl]').setAttribute('aria-expanded', open); }
function cvPlain() { const a = document.createElement('a'); a.href = SITE.resume; a.download = SITE.resumeFile; document.body.appendChild(a); a.click(); a.remove(); cvMsg(tr('cv.getting')); }
function cvSaveAs(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); }
async function cvMarked(btn) {
  if (!cvHasMarks()) return cvPlain();
  if (btn.disabled) return; btn.disabled = true; cvMsg(tr('cv.making'));
  try {
    const [{ PDFDocument, BlendMode }, bytes] = await Promise.all([cvLib(), fetch(SITE.resume).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })]);
    const doc = await PDFDocument.load(bytes), pages = doc.getPages();
    for (let i = 0; i < Math.min(pages.length, CV_PAGES.length); i++) {
      const page = pages[i], m = CV.marks.pages[i], box = page.getMediaBox(), at = { x: box.x, y: box.y, width: box.width, height: box.height };
      if (m.strokes.length) page.drawImage(await doc.embedPng(await cvLayer(i, 'ink', box.width, box.height)), { ...at, blendMode: BlendMode.Multiply });
      if (m.notes.some(n => n.text.trim())) page.drawImage(await doc.embedPng(await cvLayer(i, 'notes', box.width, box.height)), at);
    }
    doc.setTitle(`${SITE.name} · Resume, with notes`);
    cvSaveAs(new Blob([await doc.save()], { type: 'application/pdf' }), SITE.resumeFile.replace(/\.pdf$/, '-with-notes.pdf'));
    cvMsg(tr('cv.made'));
  } catch (e) { cvMsg(tr('cv.failed')); }
  btn.disabled = false;
}

/* open and close (from any [data-cv] button, or #cv in the address: openCV, 03) */
function cvOpen() {
  if (!CV.el) cvBuild(); if (CV.open) return;
  CV.open = true; CV.from = document.activeElement; CV.hash = location.hash; CV.el.hidden = false; document.body.classList.add('cvopen');
  if (location.hash !== '#cv') history.replaceState(null, '', '#cv');
  CV.pw = 0; cvTool(CV.tool); cvSetZoom(CV.zoom); CV.scroll.scrollTop = 0; cvRenderAll(); cvMsg();
  CV.el.querySelector('.cvx').focus({ preventScroll: true });
}
function cvRelang() { if (CV.el && !CV.open) { CV.el.remove(); CV.el = null; } } // the site's language changed: built again, in it, next time it opens
function cvClose() {
  if (!CV.open) return; CV.open = false; cvSelect(-1); CV.el.hidden = true; document.body.classList.remove('cvopen'); document.activeElement?.blur?.();
  history.replaceState(null, '', CV.hash && CV.hash !== '#cv' ? CV.hash : location.pathname + location.search);
  CV.from?.focus?.({ preventScroll: true });
}
addEventListener('hashchange', () => { if (location.hash !== '#cv' && CV.open) cvClose(); });
addEventListener('keydown', e => { // while it's open the keys are the viewer's (the page's own handler, 03, stands aside)
  if (!CV.open) return; const typing = e.target.closest?.('textarea,input');
  if (e.key === 'Escape') { e.preventDefault(); const menu = !CV.el.querySelector('.cvmenu').hidden; if (typing) e.target.blur(); else if (menu) { cvMenu(false); CV.el.querySelector('[data-cvact=dl]').focus(); } else if (CV.sel) cvSelect(-1); else cvClose(); }
  else if (e.key === 'Tab') { const f = [...CV.el.querySelectorAll('button:not(:disabled),a[href],textarea')].filter(x => x.offsetParent); if (f.length && e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (f.length && !e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  else if (!typing) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); cvUndo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && CV.sel) { e.preventDefault(); cvPopAct(CV.el.querySelector('.cvpop [data-pdel]')); }
    else if (e.key === '+' || e.key === '=') cvSetZoom(CV.zoom * 1.25); else if (e.key === '-') cvSetZoom(CV.zoom * .8); else if (e.key === '0') cvSetZoom(1);
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'd') cvDownload();
    else if (!e.ctrlKey && !e.metaKey && !e.altKey) { const t = { h: 'hl', n: 'note' }[e.key.toLowerCase()]; if (t) cvTool(CV.tool === t ? '' : t); }
  }
  e.stopImmediatePropagation();
}, true);
