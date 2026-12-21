// src/01b-interface.js · THE INTERFACE'S WORDS, in English and Arabic side by side: buttons, hints, hover labels, the text
// version's headings, the résumé viewer's tools. tr('key') gives the one for the site's language (UILANG); a function entry takes
// the values it needs (tr('tv.chapter', 2)). Plus the content in the site's language (siteL, itemL, jobL…: 01-content.js with
// 01a-arabic.js laid over it in Arabic).
// Files are joined by their first digit into one script each (build.py): top-level names are shared across all of them.
/* ───────────────────────── the interface's words ───────────────────────── */
const ord = n => AR_ORD[n - 1] ?? n; // 1 → الأول (chapters are counted in words in Arabic)
const WORDS = {
  // the bar, the hint, the small buttons' menu, the text version
  'close': ['Close', 'إغلاق'], 'menu': ['More', 'المزيد'],
  'brand': ['Yousef Alzahrani, home', 'يوسف الزهراني، الرئيسية'],
  'nav': ['Sections', 'الأقسام'],
  'nav.about': ['About', 'عني'], 'nav.work': ['Work', 'الخبرات'], 'nav.projects': ['Projects', 'المشاريع'], 'nav.contact': ['Contact', 'تواصل'], 'nav.window': ['Outside', 'النافذة'],
  'lang.btn': ['عربي', 'English'], // the switch names the other language, in that language
  'lang.title': ['اقرأ الموقع بالعربية', 'Read the site in English'],
  'panel': ['Details', 'التفاصيل'],
  'hint.d': ['Click anything on the desk, or the window. Esc goes back, arrow keys browse.', 'انقر أي شيء على المكتب، أو النافذة. Esc للرجوع، والأسهم للتنقل.'],
  'hint.m': ['Tap anything on the desk, or the window.', 'اضغط أي شيء على المكتب، أو النافذة.'],
  'room.btn': ['3D room', 'الغرفة ثلاثية الأبعاد'],
  'room.load': ['Load the 3D room', 'حمّل الغرفة ثلاثية الأبعاد'], // (where the picture of it stays: no graphics chip, data saver)
  'text': ['Text version', 'النسخة النصية'],
  'lofi.skills': ['Skills', 'المهارات'], 'lofi.projects': ['Projects', 'المشاريع'], 'lofi.experience': ['Experience', 'الخبرات'],
  'lofi.education': ['Education', 'التعليم'], 'lofi.awards': ['Awards', 'الجوائز'], 'lofi.contact': ['Contact', 'التواصل'], 'lofi.email': ['Email:', 'البريد:'],
  // the small buttons, top right (top left in Arabic; behind the menu button on phones)
  'tape.eject': ['Eject the tape', 'أخرج الشريط'],
  'tape.in': [n => `Chapter ${n} is in the deck. Eject it.`, n => `الفصل ${ord(n)} في المشغّل. اضغط لإخراجه.`],
  'day.on': ['Daytime. Switch to night', 'نهار. بدّل إلى الليل'], 'day.off': ['Night. Switch to day', 'ليل. بدّل إلى النهار'],
  'day.title': [(d, pick) => `${d ? 'Daytime' : 'Night'}${pick ? ', picked for this visit' : ', from your system setting'}. Press to switch.`,
    (d, pick) => `${d ? 'نهار' : 'ليل'}${pick ? '، اخترته لهذه الزيارة' : '، حسب إعداد جهازك'}. اضغط للتبديل.`],
  'sound': ['Sound', 'الصوت'], 'sound.on': ['Sound is on. Press to mute.', 'الصوت يعمل. اضغط لكتمه.'], 'sound.off': ['Sound is off. Press to turn it on.', 'الصوت مكتوم. اضغط لتشغيله.'],
  // the picture's sharpness: what the button says when open (on phones), next to its icon, and on hover
  'res.auto': ['Sharpness: automatic', 'الوضوح: تلقائي'], 'res.hd': ['Sharpness: HD', 'الوضوح: عالٍ'], 'res.light': ['Sharpness: light', 'الوضوح: خفيف'],
  'res.auto.s': ['Auto', 'آلي'], 'res.hd.s': ['HD', 'HD'], 'res.light.s': ['Light', 'خفيف'],
  'res.auto.t': ['As sharp as this device runs smoothly. Press for HD, every pixel of the screen.', 'بأوضح ما يعمل به جهازك بسلاسة. اضغط للوضوح العالي بكل نقاط الشاشة.'],
  'res.hd.t': ['HD: every pixel of the screen, always. Press for the light picture, easy on the battery.', 'وضوح عالٍ بكل نقاط الشاشة دائمًا. اضغط للصورة الخفيفة، ألطف على البطارية.'],
  'res.light.t': ['Light: fewer pixels, easy on the battery. Press to let the device decide.', 'صورة خفيفة ألطف على البطارية. اضغط ليقرّر جهازك.'],
  // the panels
  'cv.view': ['View resume', 'اعرض السيرة الذاتية'],
  'prev': ['Previous', 'السابق'], 'next': ['Next', 'التالي'], 'more': ['Show more', 'اعرض المزيد'], 'less': ['Show less', 'اعرض أقل'],
  'home.note': ['Everything on the desk is a piece of my work. The TV plays my story on four tapes: pick one on its screen. Or start with the phone or the books.', 'كل ما على المكتب قطعة من عملي. يروي التلفاز قصتي على أربعة أشرطة: اختر واحدًا من شاشته. أو ابدأ بالهاتف أو الكتب.'],
  'skills.meta': ['What runs on the box', 'ما يعمل على الجهاز'],
  'work.meta': ['Four tapes, newest on top. Played bottom to top, they tell one story.', 'أربعة أشرطة، أحدثها في الأعلى. شغّلها من الأسفل إلى الأعلى تروِ لك قصة واحدة.'],
  'work.play': ['▶ Play the story from chapter 1', '▶ شغّل القصة من الفصل الأول'],
  'ch.play': ['▶ PLAY', '▶ تشغيل'], 'ch.tapes': [n => `${n} TAPES`, n => `${n} أشرطة`],
  'ch.chapter': [(c, n) => `CHAPTER ${c} OF ${n}`, (c, n) => `الفصل ${c} من ${n}`],
  'job.note': [(c, ch) => `${LANG === 'ar' ? `Chapter ${c}, in Arabic: <span lang="ar">${esc(ch.ar.title)}</span>` : `Chapter ${c}: ${esc(ch.title)}`}. It keeps playing while you look around the room. The TV’s red power button, or the deck’s slot, stops it.`,
    (c, ch) => `${LANG === 'ar' ? `الفصل ${ord(c)}: ${esc(ch.ar.title)}` : `الفصل ${ord(c)}، بالإنجليزية: <span lang="en">${esc(ch.title)}</span>`}. يبقى الشريط يعمل وأنت تتجول في الغرفة، ويوقفه زر التشغيل الأحمر في التلفاز أو فتحة المشغّل.`],
  'listen': [t => `▶ Listen · ${t}`, t => `▶ استمع · ${t}`], 'resume': [t => `▶ Resume · ${t}`, t => `▶ تابع · ${t}`], 'pause': ['❚❚ Pause', '❚❚ إيقاف مؤقت'],
  'eject': ['⏏ Eject', '⏏ إخراج'], 'job.next': [c => `Chapter ${c} →`, c => `الفصل ${ord(c)} ←`], 'job.first': ['↺ From chapter 1', '↺ من الفصل الأول'], 'job.all': ['All experience', 'كل الخبرات'],
  'tapes.en': ['Play the tapes in English', 'شغّل الأشرطة بالإنجليزية'], 'tapes.ar': ['Play the tapes in Arabic', 'شغّل الأشرطة بالعربية'],
  'projects.meta': ['Each one is an object in the room', 'لكل مشروع قطعة في الغرفة'],
  'dip.hint.d': ['Click the diploma to zoom in · scroll to zoom · drag to move', 'انقر الشهادة للتكبير · مرّر للتكبير والتصغير · اسحب للتحريك'],
  'dip.hint.m': ['Tap the diploma to zoom in · drag to move · pinch to zoom out, and pinch on to step back', 'اضغط الشهادة للتكبير · اسحب للتحريك · قرّب إصبعيك للتصغير، واستمر للرجوع'],
  'dip.org': ['KFUPM', 'جامعة الملك فهد للبترول والمعادن'], 'dip.both': ['← Both degrees', '→ الشهادتان'],
  'contact.body': [e => `The quickest way to reach me is email. Address: <b>${e}</b>`, e => `أسرع طريقة للتواصل معي هي البريد الإلكتروني: <b>${e}</b>`],
  'window.meta': [d => `The Corniche ${d ? 'by day' : 'at night'}, looking north`, d => `الكورنيش ${d ? 'نهارًا' : 'ليلًا'}، باتجاه الشمال`],
  'window.note': ['Click anywhere or press Esc to step back inside.', 'انقر في أي مكان أو اضغط Esc للعودة إلى الداخل.'],
  'resume.hint.d': ['Click the page to zoom in · its page number (1/2) turns the page · scroll to zoom · drag to move', 'انقر الصفحة للتكبير · رقمها (1/2) يقلبها · مرّر للتكبير والتصغير · اسحب للتحريك'],
  'resume.hint.m': ['Tap the page to zoom in · tap its page number (1/2) to turn the page · drag · pinch to zoom out, and pinch on to step back', 'اضغط الصفحة للتكبير · اضغط رقمها (1/2) لقلبها · اسحب للتحريك · قرّب إصبعيك للتصغير، واستمر للرجوع'],
  'resume.meta': ['Two pages, the long version of this desk', 'صفحتان بالإنجليزية، النسخة المطوّلة من هذا المكتب'],
  'resume.note': ['The viewer has a highlighter and notes. Download it from there, as it is or with your notes on it.', 'في العارض قلم تظليل وملاحظات، ومنه تنزّلها كما هي أو مع ملاحظاتك.'],
  'resume.p1': ['Page 1 on top', 'الصفحة 1 في الأعلى'], 'resume.p2': ['Page 2 on top', 'الصفحة 2 في الأعلى'],
  // hover labels in the room
  'tag.lamp': ['Desk lamp', 'مصباح المكتب'], 'lamp.on': ['Turn on', 'أشعله'], 'lamp.off': ['Turn off', 'أطفئه'],
  'tag.power': ['TV power', 'زر التلفاز'], 'tv.on': ['Turn on', 'شغّله'], 'tv.off': ['Switch off', 'أطفئه'], 'tv.stop': ['Stop the tape and switch off', 'أوقف الشريط وأطفئه'],
  'tag.deck': ['Tape deck', 'مشغّل الأشرطة'], 'deck.eject': ['Eject the tape', 'أخرج الشريط'], 'deck.play': ['Play the story', 'شغّل القصة'],
  'tag.ad': ['Your ad here', 'أعلن هنا'], 'tag.tv': ['TV', 'التلفاز'],
  'tv.chapter': [n => `Play chapter ${n}`, n => `شغّل الفصل ${ord(n)}`], 'tv.pick': ['Choose a tape', 'اختر شريطًا'],
  'tv.tape': [n => `Chapter ${n} · ▾ for the others, ⏻ stops it`, n => `الفصل ${ord(n)} · ▾ لبقية الفصول، و⏻ يوقفه`],
  'tag.resume': ['Resume', 'السيرة الذاتية'], 'tag.ms': ["Master's diploma", 'شهادة الماجستير'], 'tag.bs': ["Bachelor's diploma", 'شهادة البكالوريوس'],
  'zoom.in': ['Click to zoom in', 'انقر للتكبير'], 'zoom.out': ['Click to zoom out · drag to move', 'انقر للتصغير · اسحب للتحريك'],
  'phone.app': ['Scroll or tap the app', 'مرّر أو اضغط في التطبيق'],
  'page.turn': [n => `Turn the page<small>to page ${n} of 2</small>`, n => `اقلب الصفحة<small>إلى الصفحة ${n} من 2</small>`],
  // the résumé viewer (50-viewer.js)
  'cv.dialog': ['Resume viewer', 'عارض السيرة الذاتية'], 'cv.tools': ['Tools', 'الأدوات'],
  'cv.hl': ['Highlight', 'تظليل'], 'cv.hl.t': ['Highlight text (H)', 'ظلّل النص (H)'], 'cv.colour': ['Highlight colour', 'لون التظليل'],
  'cv.note': ['Note', 'ملاحظة'], 'cv.note.t': ['Add a note (N)', 'أضف ملاحظة (N)'],
  'cv.undo': ['Undo', 'تراجع'], 'cv.undo.t': ['Undo (Ctrl+Z)', 'تراجع (Ctrl+Z)'],
  'cv.clear': ['Clear', 'مسح الكل'], 'cv.clear.t': ['Remove all your highlights and notes (Undo brings them back)', 'احذف كل تظليلاتك وملاحظاتك (التراجع يعيدها)'],
  'cv.out': ['Zoom out', 'تصغير'], 'cv.out.t': ['Zoom out (−)', 'تصغير (−)'], 'cv.fit.t': ['Fit the width (0)', 'ملء العرض (0)'], 'cv.in': ['Zoom in', 'تكبير'], 'cv.in.t': ['Zoom in (+)', 'تكبير (+)'],
  'cv.dl': ['Download', 'تنزيل'], 'cv.dl.t': ['Download the résumé (D)', 'نزّل السيرة الذاتية (D)'],
  'cv.ask': ['Include your highlights and notes?', 'هل تريد تضمين تظليلاتك وملاحظاتك؟'], 'cv.yes': ['Yes, include them', 'نعم، ضمّنها'], 'cv.no': ['No, the résumé as it is', 'لا، السيرة كما هي'],
  'cv.close': ['Close the viewer', 'أغلق العارض'], 'cv.close.t': ['Close (Esc)', 'إغلاق (Esc)'],
  'cv.page': [(i, n) => `Resume, page ${i} of ${n}`, (i, n) => `السيرة الذاتية، الصفحة ${i} من ${n}`],
  'cv.colours': [['Yellow', 'Green', 'Pink', 'Blue'], ['أصفر', 'أخضر', 'وردي', 'أزرق']],
  'cv.remove': ['Remove', 'إزالة'], 'cv.remove.t': ['Remove this highlight (Delete)', 'أزل هذا التظليل (Delete)'],
  'cv.delnote': ['Delete this note', 'احذف هذه الملاحظة'], 'cv.write': ['Write a note…', 'اكتب ملاحظة…'],
  'cv.say': ['Download gets the PDF. Once you’ve highlighted or added notes, it offers a copy with them on it too. Your marks stay in this browser.', 'زر «تنزيل» يحفظ ملف PDF، وبعد أن تظلّل أو تضيف ملاحظات يعرض عليك نسخة تحملها أيضًا. تبقى علاماتك في هذا المتصفح.'],
  'cv.say.hl': ['Drag across the text to highlight it, or start beside the text to mark anywhere. Tap a highlight to recolour it, add a note or remove it.', 'اسحب على النص لتظليله، أو ابدأ بجانبه لتعلّم أي مكان. اضغط على أي تظليل لتغيير لونه أو إضافة ملاحظة أو إزالته.'],
  'cv.say.note': ['Tap the page where the note should go.', 'اضغط في الصفحة حيث تريد الملاحظة.'],
  'cv.cleared': ['All highlights and notes removed. Undo brings them back.', 'حُذفت كل التظليلات والملاحظات. التراجع يعيدها.'],
  'cv.removed': ['Highlight removed. Undo brings it back.', 'أُزيل التظليل. التراجع يعيده.'],
  'cv.writing': ['Write your note. Drag its top bar to move it.', 'اكتب ملاحظتك. اسحب شريطها العلوي لتحريكها.'],
  'cv.getting': ['Downloading the résumé (PDF).', 'جارٍ تنزيل السيرة الذاتية (PDF).'],
  'cv.making': ['Making your copy…', 'جارٍ تجهيز نسختك…'],
  'cv.made': ['Downloaded: your copy with highlights and notes.', 'نُزّلت نسختك مع التظليلات والملاحظات.'],
  'cv.failed': ['That copy couldn’t be made just now. Check the connection and try again, or download the PDF as it is.', 'تعذّر تجهيز النسخة الآن. تحقّق من الاتصال وحاول مجددًا، أو نزّل ملف PDF كما هو.'],
};
const tr = (k, ...a) => { const w = WORDS[k]; if (!w) return k; const v = UILANG === 'ar' && w[1] != null ? w[1] : w[0]; return typeof v === 'function' ? v(...a) : v; };
// the content in the site's language: the English, with the Arabic laid over it where there is some
const inAr = () => UILANG === 'ar';
const siteL = () => inAr() ? { ...SITE, ...ARABIC.SITE } : SITE;
const itemL = id => inAr() && ARABIC.ITEMS[id] ? Object.defineProperties(Object.create(ITEMS[id]), Object.getOwnPropertyDescriptors(ARABIC.ITEMS[id])) : ITEMS[id]; // (getters stay lazy: the window's line asks DAY only when read)
const jobL = i => inAr() ? { ...JOBS[i], ...ARABIC.JOBS[i] } : JOBS[i];
const eduL = i => inAr() ? { ...EDU[i], ...ARABIC.EDU[i] } : EDU[i];
const awardsL = () => inAr() ? AWARDS.map((a, i) => ({ ...a, ...ARABIC.AWARDS[i] })) : AWARDS;
const skillsL = () => inAr() ? ARABIC.SKILLS : SKILLS;
const linksL = () => inAr() ? LINKS.map(l => [ARABIC.LINKS[l[0]] ?? l[0], l[1], l[2]]) : LINKS;
