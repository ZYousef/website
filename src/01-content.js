// src/01-content.js · THE WORDS. Bio, links, skills, awards, jobs, the tape story, education and every clickable item's panel. Most edits happen here.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
/* ───────────────────────── content ───────────────────────── */
const SITE = {
  name: 'Yousef Alzahrani', ar: 'يوسف الزهراني',
  role: 'Lead Software Engineer @ NTIS', city: 'Jeddah, Saudi Arabia',
  email: 'yaz@outlook.sa', resume: 'resume.pdf', // public/resume.pdf, served next to the page (zya.sa/resume.pdf)
  resumeFile: 'Yousef-Alzahrani-Resume.pdf', // the name it downloads under (the copy with notes adds -with-notes)
  liveSulala: false, // true = on zya.sa the phone shows the live sulala.app. Only once sulala.app allows being framed by zya.sa (see docs/ARCHITECTURE.md), or the phone shows a 'refused to connect' page
  bio: 'As a Lead Software Engineer at NTIS, I’m passionate about crafting reliable backend systems and diving deep into Linux environments. I streamline deployments with tools like SaltStack and tackle complex hardware-software challenges. Mentoring new engineers and building our team fuels my drive to create impactful tech.',
};
const LINKS = [
  ['Email', 'mailto:' + SITE.email, SITE.email],
  ['LinkedIn', 'https://www.linkedin.com/in/yousefaz/', '/in/yousefaz'],
  ['GitHub', 'https://github.com/ZYousef', 'ZYousef'],
  ['X', 'https://x.com/j0ezh', '@j0ezh'],
];
const SKILLS = [
  ['Languages', ['Python', 'Java']],
  ['Infrastructure', ['Linux System & Development', 'Automation & Scripting', 'DevSecOps', 'CI/CD Pipelines']],
  ['Cloud & HPC', ['Cloud Systems', 'High-Performance Computing']],
  ['AI', ['AI & Machine Learning']],
];
const AWARDS = [ // obj = what stands for it in the room (shown under the award)
  { t: 'Lockheed Martin Senior Project Competition', place: '1st place', when: 'Dec 2021', obj: 'the gold cup' },
  { t: 'NTIS Algorithms Competition', place: '3rd place', when: 'Jan 2024', obj: 'the bronze cup' },
  { t: 'KFUPM Golden Medal Award for Excellence in Writing', place: 'Gold medal', when: 'Apr 2019', obj: 'hanging from the lamp' },
];
const JOBS = [
  { t: 'Lead Software Engineer', org: 'NTIS', when: 'Jul 2025 – Present', pts: ['Drove the software delivery lifecycle from concept to production, contributing to system architecture, development, and deployment for major in-house platforms.', 'Mentored and onboarded new engineers, helping to build and shape the current engineering team.'] },
  { t: 'Senior Software Engineer', org: 'NTIS', when: 'Jan 2025 – Jul 2025', pts: ['Strengthened system infrastructure by developing and maintaining low-level Linux components.', 'Resolved critical hardware-software integration issues, ensuring system compatibility across diverse platforms.'] },
  { t: 'Software Engineer', org: 'NTIS', when: 'Jan 2022 – Jan 2025', pts: ['Enabled reproducible deployments by automating system configuration and management.', 'Awarded Third Place in the NTIS Algorithms Competition (Jan 2024).'] },
  { t: 'Intern', org: 'Futures Business Development', when: 'May 2021 – Jun 2021', pts: ['Developed scripts to automate large-scale geospatial data collection and cleaning via Maps APIs, reducing manual effort and improving accuracy.', 'Integrated machine learning prediction outputs with custom data visualization tools, enabling data-driven insights for business decision-makers.', 'Curtailed company expenses by an estimated 5,000 SAR through automation and thanked by leadership for the cost-saving impact.'] },
];
// The four tapes tell one story, oldest to newest: chapter 1 is the bottom tape. These are the same words as the narration
// scripts (the "Cassette scripts" doc), so the CRT can show them while the voice plays, or type them when there's no recording.
// sync = [seconds into the recording where the story starts after the spoken chapter title, seconds where the last word ends];
// measured on the recordings in audio/ (23 Nov). Re-measure if a chapter is re-recorded, then run tools/tape_marks.py.
// Where the two recordings of a chapter line up, for switching language mid-tape, is in 01c-tape-marks.js (tools/tape_marks.py).
// ar = the same chapter in Arabic, in Yousef's words (the Arabic tab of the scripts doc, without the cues): its title, the role
// and dates line, what the screen types, and its own sync, measured the same way on Yousef's Arabic recordings in audio/ar/
// (24 Nov; the spoken title is "الفصل الأول · صيف الخرايط" and so on).
const STORY = [
  { job: 3, title: 'The summer of maps', sync: [5.2, 58.3], text: `It's late in Jeddah. The air is warm and wet, the kind that fogs the window from the outside. Everything on this desk started somewhere, so let's start there.

Summer 2021. An internship at Futures Business Development.

The job was maps. Location data, more than anyone wanted to collect by hand. So I didn't. I wrote a script that pulled it from Maps APIs, cleaned it, and passed it on. Then I wired machine-learning predictions into custom visualisation tools, so the team could see what the models were saying.

By the end of the summer the automation had saved about 5,000 riyals, and leadership said thank you.

That December, my senior project took first place in the Lockheed Martin competition. A month later I had a degree, and a job.

Small things. But that's where the thread starts: if people are doing it by hand, write it down, and let the machine keep doing it.`,
    ar: { title: 'صيف الخرايط', sub: 'متدرب · مايو إلى يونيو 2021', sync: [4.9, 59.4], text: `الوقت متأخر في جدة. الجو حار ورطب، من النوع اللي يغبّش الشباك من برّا. كل شي على هالمكتب بدأ من مكان، فخلّنا نبدأ من هناك.

صيف 2021. تدريب صيفي في Futures Business Development.

الشغل كان خرايط. بيانات مواقع، أكثر من إن أحد يبغى يجمعها بيده. فما جمعتها بيدي. كتبت سكربت يسحبها من Maps APIs، ينظّفها، ويسلّمها للي بعده. وبعدين ربطت توقعات تعلّم الآلة بأدوات عرض سوّيتها لهم، عشان الفريق يشوف إيش قاعدة تقول النماذج.

مع آخر الصيف، الأتمتة وفّرت حوالي 5,000 ريال، والإدارة قالت شكراً.

في ديسمبر نفس السنة، مشروع تخرّجي أخذ المركز الأول في مسابقة لوكهيد مارتن. وبعدها بشهر صار عندي شهادة، ووظيفة.

أشياء صغيرة. بس من هنا يبدأ الخيط: إذا الناس قاعدين يسوّونها بيدهم، اكتبها، وخلّ الآلة تكمّل عنهم.` } },
  { job: 2, title: 'Write it down', sync: [4.8, 54.9], text: `January 2022. NTIS. The longest tape in the stack: three years.

The first thing I learned there was about servers. A machine set up by hand is a story only one person can tell, and one day that person is on leave, or asleep, or gone.

So I wrote it down, as code. System configuration, automated with SaltStack, so any machine could be rebuilt the same way, every time. Reproducible. That word became a habit, then a rule.

In January 2024 there was the NTIS Algorithms Competition. Third place. The bronze cup is on the sill, by the window.

Out there, the city kept building too. Cranes on the skyline, and a tower that's still climbing.

But the hardest problems were moving lower. Under the code. Into the metal.`,
    ar: { title: 'اكتبها', sub: 'مهندس برمجيات · يناير 2022 إلى يناير 2025', sync: [4.5, 56.7], text: `يناير 2022. NTIS. أطول شريط في الكومة: ثلاث سنين.

أول شي تعلّمته هناك كان عن السيرفرات. جهاز مضبوط باليد، قصة ما يعرف يحكيها إلا شخص واحد، ويجي يوم ويكون هذا الشخص في إجازة، أو نايم، أو راح.

فكتبتها، ككود. إعدادات الأنظمة، مؤتمتة بـ SaltStack، عشان أي جهاز ينبني من جديد بنفس الطريقة، كل مرة. Reproducible. الكلمة هذي صارت عادة، وبعدين صارت قاعدة.

في يناير 2024 كانت مسابقة NTIS للخوارزميات. المركز الثالث. الكاس البرونزي على طرف الشباك.

برّا، المدينة كانت تبني هي كمان. رافعات في الأفق، وبرج لسّا يطلع.

بس أصعب المشاكل كانت تنزل لتحت. تحت الكود. لين الحديد.` } },
  { job: 1, title: 'The gap between two', sync: [5.5, 54.0], text: `2025. Senior engineer. Six months closer to the metal.

Low-level Linux components: the parts that sit under everything, and only get noticed when they break. And the hardware. Two boards that should talk to each other, and don't. A system that works on one platform and not the next.

Those bugs don't live in one place. They live in the gap between two. You learn patience there. Read the logs, then read them again.

That same spring I finished my master's in high-performance and cloud computing. The project was a cloud-edge emergency reporting system for a whole city's infrastructure, and the hard part was the same gap: making the edge and the cloud work as one system, end to end.

By summer, the question had changed. Not "can I fix it?" but "who else can?"`,
    ar: { title: 'الفجوة اللي بين اثنين', sub: 'مهندس أول · يناير إلى يوليو 2025', sync: [5.4, 55.6], text: `2025. مهندس أول. ست شهور أقرب للحديد.

مكوّنات Linux اللي تحت: الأجزاء اللي تحت كل شي، وما أحد ينتبه لها إلا لمّا تخرب. والهاردوير. بوردين المفروض يكلّمون بعض، وما يكلّمون. نظام يشتغل على منصة، وعلى اللي بعدها لا.

هالبقز ما تعيش في مكان واحد. تعيش في الفجوة اللي بين اثنين. هناك تتعلّم الصبر. تقرا اللوقز، وبعدين تقراها مرة ثانية.

نفس الربيع خلّصت الماستر في الحوسبة عالية الأداء والحوسبة السحابية. المشروع كان نظام بلاغات طوارئ بين الـ edge والسحابة، لبنية تحتية لمدينة كاملة، والصعب فيه كان نفس الفجوة: إن الـ edge والسحابة يشتغلون كنظام واحد، من أوله لآخره.

لمّا جا الصيف، السؤال تغيّر. مو "أقدر أصلّحها؟" لكن "مين غيري يقدر؟"` } },
  { job: 0, title: 'Nobody noticing', sync: [5.0, 51.2], text: `July 2025, to now. Lead. The newest tape, so it's the one I'm still recording.

It's past midnight. The Corniche hasn't gone to sleep, and neither has the fountain.

These days the work is the whole road. An idea on a whiteboard, the architecture, the build, the deploy, and the morning it runs in production without anyone noticing. That's the goal. Nobody noticing.

And there are people now. New engineers, onboarded one at a time. Part of the job is shaping the team they're joining, and it's the same lesson as the servers: don't keep it in your head. Write it down, so someone else can carry it.

That's what these tapes are. The maps, the configs, the logs, the gap between two. Written down, so someone else can rebuild it.

Maybe that's you.`,
    ar: { title: 'محد ينتبه', sub: 'Lead · من يوليو 2025 لين الحين', sync: [4.8, 52.0], text: `يوليو 2025، لين اليوم. Lead. أحدث شريط، عشان كذا هو اللي لسّا أسجّل فيه.

الساعة عدّت نص الليل. الكورنيش لسّا ما نام، ولا النافورة.

هالأيام الشغل هو الطريق كله. فكرة على السبورة، المعمارية، البناء، النشر، والصبح اللي يشتغل فيه على الـ production بدون ما أحد ينتبه. هذا هو الهدف. محد ينتبه.

وصار فيه ناس الحين. مهندسين جدد، أدخّلهم واحد واحد. جزء من الشغل إني أشكّل الفريق اللي داخلين عليه، وهو نفس درس السيرفرات: لا تخلّيها في راسك. اكتبها، عشان غيرك يقدر يشيلها.

هذي هي الأشرطة. الخرايط، والإعدادات، واللوقز، والفجوة اللي بين اثنين. مكتوبة، عشان غيرك يقدر يبنيها من جديد.

ويمكن تكون إنت.` } },
];
const chapterOf = job => STORY.findIndex(c => c.job === job); // 0-based chapter for a JOBS index
// The site's language, 'en' or 'ar' (UILANG): index.html's first script settles it before anything draws, from ?lang= in the
// address (remembered), else the visitor's last choice, else the browser's own language, else English, and sets <html lang dir>.
// The Arabic words are in 01a-arabic.js, the interface's in 01b-interface.js; the header's switch changes it (setUILang, 02).
// The tapes' language (LANG: their words, titles and recordings) follows the site, unless the visitor picks the other one on the
// TV's tape menu or a tape's panel (setLang, 33; remembered as 'zya-tapes').
let UILANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
let LANG = (() => { try { const t = localStorage.getItem('zya-tapes'); return t === 'ar' || t === 'en' ? t : UILANG; } catch (e) { return UILANG; } })();
const tapeWords = ch => LANG === 'ar' ? ch.ar : ch; // a chapter's title, text and sync in the tapes' language
const AR_ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع']; // "chapter one" … in Arabic
const EDU = [
  { t: "Master's degree in High Performance and Cloud Computing", org: 'King Fahd University of Petroleum and Minerals (KFUPM)', when: 'May 2025', extra: 'GPA 3.55', pts: ['Masters Project: Led development of a cloud-edge emergency reporting system for citywide infrastructure, focused on building the system and integrating it end to end.'] },
  { t: "Bachelor's degree in Computer Science (Honors)", org: 'King Fahd University of Petroleum and Minerals (KFUPM)', when: 'Jan 2022', extra: 'MGPA 3.58', pts: ['Lockheed Martin Senior Project Competition 1st place, Dec 2021', 'KFUPM Golden Medal Award for Excellence in Writing, Apr 2019'] },
];

// Easter egg: an LED billboard on a roof outside, seen from the window view. It cycles through the ads, showing the
// address after each one; clicking it (in the window view) starts an email. One or two short lines per ad.
const BILLBOARD = {
  email: 'connect@zya.sa', subject: 'About the billboard',
  ads: [['YOUR AD', 'HERE'], ['أعلن هنا'], ['REACH 1 VISITOR', 'GUARANTEED'], ['NO COOKIES.', 'NO POP-UPS.']],
  contact: ['SPACE AVAILABLE · مساحة إعلانية', 'connect@zya.sa'],
};

// Every focusable thing in the room. obj = name of the 3D group it focuses.
const ITEMS = {
  home: { ch: '01', title: SITE.name, ar: SITE.ar, sub: 'LEAD SOFTWARE ENGINEER', obj: 'crt', tag: 'Terminal', hint: 'Home' },
  about: { ch: '02', title: 'About me', sub: 'BACKEND · LINUX · HPC', obj: 'crt', tag: 'Terminal', hint: 'About' },
  skills: { ch: '03', title: 'Skills', sub: 'THE LINUX BOX', obj: ['crt', 'linuxbox'], tag: 'Linux box', hint: 'Skills' },
  work: { ch: '04', title: 'Experience', sub: '4 TAPES', obj: 'tapes', tag: 'Tape stack', hint: 'Experience' },
  'job-0': { ch: '04', title: 'NTIS · Lead', sub: JOBS[0].when.toUpperCase(), obj: 'crt', tag: 'Tape: NTIS lead', hint: 'Play tape' },
  'job-1': { ch: '04', title: 'NTIS · Senior', sub: JOBS[1].when.toUpperCase(), obj: 'crt', tag: 'Tape: NTIS senior', hint: 'Play tape' },
  'job-2': { ch: '04', title: 'NTIS · SWE', sub: JOBS[2].when.toUpperCase(), obj: 'crt', tag: 'Tape: NTIS engineer', hint: 'Play tape' },
  'job-3': { ch: '04', title: 'Futures', sub: JOBS[3].when.toUpperCase(), obj: 'crt', tag: 'Tape: Futures intern', hint: 'Play tape' },
  projects: { ch: '05', title: 'Projects', sub: 'ON THE DESK', obj: 'overview', tag: 'Projects', hint: 'Projects' },
  sulala: { ch: '06', title: 'Sulala', ar: 'سلالة', sub: 'FROM PURCHASE TO CUP', obj: 'phone', tag: 'iPhone', hint: 'Sulala',
    meta: 'On the App Store and the web · sulala.app',
    body: ['Sulala follows a coffee from purchase to cup. It tracks more than 35,000 coffees sold by Saudi roasters and stores, over 12,000 of them unique, from 1,100+ roasters and shops.', 'Find a coffee, see where it’s sold and for how much, rate it, save the recipe you brewed it with, and see what others thought. Arabic-first, on the App Store and at sulala.app.'],
    tags: ['Next.js', 'TypeScript', 'PostgreSQL', 'Python', 'Cloudflare', 'PWA', 'iOS'], links: [['sulala.app', 'https://sulala.app', '↗'], ['App Store', 'https://sulala.app/get/ios', '↗']],
    extra: '<button class="pill" data-go="xbloom">Brew it on the xBloom →</button>' },
  xbloom: { ch: '07', title: 'Sulala × xBloom', sub: 'THE LAST STEP: THE CUP', obj: ['phone', 'xbloom'], tag: 'xBloom Studio', hint: 'Brew a recipe',
    meta: 'Part of Sulala · on the App Store',
    body: ['The end of Sulala’s purchase-to-cup journey: pick the recipe for the coffee you bought and send it from the iPhone app to an xBloom Studio over Bluetooth. The machine grinds, doses and pours it.', 'The phone on the desk is doing it right now.'],
    tags: ['iOS', 'Bluetooth LE', 'Recipes'], extra: '<button class="pill" data-brew>Brew again</button>' },
  sardi: { ch: '08', title: 'Sardi', ar: 'سردي', sub: 'BOOKS, NARRATED IN ARABIC', obj: 'sardi', tag: 'Books + headphones', hint: 'Sardi',
    meta: 'In development',
    body: ['Arabic-first book summaries you listen to. Pick a book from the catalogue and get a faithful summary in Arabic or English, narrated, with read-along.'],
    tags: ['Python', 'LLMs', 'Text-to-speech', 'OCR', 'Arabic RTL'] },
  realestate: { ch: '09', title: 'Real estate', sub: 'DETAILS COMING', obj: 'realestate', tag: 'Architectural model', hint: 'Real estate',
    meta: 'Placeholder',
    body: ['Real estate work. Details to come.'], tags: [] },
  weather: { ch: '10', title: 'GenAI Weather', sub: 'CLOUD-NATIVE WEB APP', obj: 'weather', tag: 'Weather station', hint: 'Weather app',
    meta: 'Project 01',
    body: ['Created a cloud-native web app using Generative AI and weather APIs to deliver real-time, personalized forecasts, built for scalability and responsiveness.'],
    tags: ['Python', 'Microservices', 'RESTful API', 'CRUD', 'ExpressJS', 'React', 'AWS Lambda', 'API Gateway', 'Docker'] },
  trainer: { ch: '11', title: 'AI Trainer', sub: 'REALTIME CURATED FEEDBACK', obj: 'trainer', tag: 'Webcam + dumbbells', hint: 'AI trainer',
    meta: 'Project 02',
    body: ['Developed an AI fitness app that uses computer vision to analyze movements and deliver instant, personalized workout corrections for improved performance and safety.'],
    tags: ['Python', 'Machine Learning', 'OpenCV', 'Kotlin', 'User Experience', 'R&D'] },
  satellite: { ch: '12', title: 'Urban Analytics', sub: 'SATELLITE IMAGERY', obj: 'satellite', tag: 'Satellite print', hint: 'Satellite analytics',
    meta: 'Project 03',
    body: ['Built a system that applies machine learning to satellite images for urban area detection and classification, with a web interface for result visualization.'],
    tags: ['Python', 'Computer Vision', 'Geospatial Analysis', 'Mapping & Visualization', 'Machine Learning'] },
  iot: { ch: '13', title: 'Cloud-edge SOS', sub: "MASTER'S PROJECT · 2025", obj: 'iot', tag: 'Network switch', hint: "Master's project",
    meta: "Master's project · KFUPM · 2025",
    body: ['Led the development of a cloud-edge emergency reporting system for citywide infrastructure. The work was building the system itself and integrating its parts end to end, from the edge to the cloud.'],
    tags: ['System architecture', 'Integration', 'Cloud', 'Edge computing', 'AI'] },
  awards: { ch: '14', title: 'Awards', sub: 'ON THE SILL', obj: 'trophies', tag: 'Trophies', hint: 'Awards' },
  medal: { ch: '14', title: 'Gold Medal', sub: 'EXCELLENCE IN WRITING', obj: 'medal', tag: 'Medal', hint: 'Writing medal' },
  education: { ch: '15', title: 'Education', sub: 'KFUPM', obj: 'degrees', tag: 'Framed degrees', hint: 'Education' },
  // each diploma is its own close-up (edu = its EDU entry; zoom = tap/pinch/scroll to read it; parent = where Esc goes)
  'degree-ms': { ch: '15', title: "Master's degree", sub: 'HPC AND CLOUD · 2025', obj: 'dipMS', tag: "Master's diploma", hint: "Master's degree", edu: 0, zoom: true, parent: 'education' },
  'degree-bs': { ch: '15', title: "Bachelor's degree", sub: 'COMPUTER SCIENCE · 2022', obj: 'dipBS', tag: "Bachelor's diploma", hint: "Bachelor's degree", edu: 1, zoom: true, parent: 'education' },
  contact: { ch: '16', title: 'Get in touch', sub: SITE.email.toUpperCase(), obj: 'cards', tag: 'Business cards', hint: 'Contact' },
  resume: { ch: '17', title: 'Resume', sub: 'PDF', obj: 'resumePage', tag: 'Folder', hint: 'Resume', zoom: { text: 10 / 612 } }, // the real pages, zoomable (10 pt text on a 612 pt page)
  window: { ch: '18', title: 'Jeddah', ar: 'جدة', get sub() { return DAY.t ? 'THE CORNICHE BY DAY' : 'THE CORNICHE AT NIGHT'; }, obj: 'window', tag: 'Window', hint: 'Look outside' },
};
const PROJECTS = ['sulala', 'xbloom', 'sardi', 'realestate', 'weather', 'trainer', 'satellite', 'iot'];
const ORDER = ['home', 'about', 'skills', 'work', 'job-0', 'job-1', 'job-2', 'job-3', ...PROJECTS, 'awards', 'medal', 'education', 'degree-ms', 'degree-bs', 'contact', 'resume', 'window'];

