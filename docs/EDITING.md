# Editing the site: recipes

Work with `python3 dev.py` running and the site open at http://localhost:8000. Save a file in `src/`, refresh, look. When it's right, run `npm run check` (build + smoke test), then commit and deploy.

**If you changed how the room looks** (moved an object, a colour, a label, a new thing on the desk), also run, in this order:
```bash
npm run labels    # if words written on an object changed: all the lettering, in one picture
npm run bake      # if a shape moved or changed: the light in the room, worked out again (needs Blender; about 6 minutes, `-- quick` for a rough one in under a minute)
npm run stills    # always: the pictures of the room that visitors see while it loads (about a minute and a half)
```
Without the first, that label is drawn in the visitor's browser, which takes a little longer. Without the second, what moved is lit flatly (`npm run check` says so). Without the third, visitors see the old room for a moment before the new one fades in. Words in the panels need none of them. `labels` and `stills` need a Chrome and Python with Pillow 11.3 or newer.

Most text lives in `src/01-content.js`. The 3D panels and the text version are both generated from it, so you change things once. The site is also in Arabic: the same content in Arabic is in `src/01a-arabic.js`, and the interface's words (buttons, hints, labels) in both languages are in `src/01b-interface.js`. When you change a line in English, change its Arabic too (see 13).

---

## 1. Bio, role, email, links

`src/01-content.js`:
- `SITE`: name, Arabic name, role, city, email, resume URL and the bio paragraph.
- `LINKS`: the buttons in About, Contact and the text version: `[label, url, small note]`.

A few objects draw their own text, and need changing there too:
- **The business cards** (name, role, email, GitHub): search `src/21-desk-objects.js` for `business cards`, then `npm run labels` and `npm run stills`. The same goes for the tapes' spines and the plates on the trophies.
- **The résumé page** under the lamp is the real PDF (see below); the stand-in drawn in `resume folder` (`src/21-desk-objects.js`) only shows until the pictures load.
- **The CRT's home screen**: `drawScreen()` in `src/20-crt-tapes.js`. It's in the still pictures too, so run `npm run stills` after changing it.

**The résumé** is `public/resume.pdf` (served at zya.sa/resume.pdf). Replace the file and run `python3 build.py`: it redraws the two pages that lie on the desk folder and fill the viewer (`assets/cv/page-1.webp`, `page-2.webp`; needs `pdftoppm` from poppler and Pillow, otherwise the old pictures stay and it says so). Commit the PDF and the two pictures together. The pages stay in English whatever language the site is in.
- **Its download name** is `SITE.resumeFile` (`Yousef-Alzahrani-Resume.pdf`); the copy with notes adds `-with-notes`.
- **On the desk**, the page number printed at the bottom right of the top page ("1/2") turns the page: `resumeCorner()` in `src/34-picking.js` (the hotspot is the bottom-right corner in the page's UV coordinates). Anywhere else on the page zooms.
- **The viewer** (`src/50-viewer.js` and `src/viewer.css`, opened by any button with `data-cv`, or zya.sa/#cv): highlight colours `CV_HL`, the free marker's width `CV_W`, note size `CV_NOTE`. The highlighter follows the lines of text in `assets/cv/words.json`, which `build.py` makes from the PDF with `pdftotext` whenever `resume.pdf` changes (with the page pictures). If the résumé grows past two pages, add its pictures to `CV_PAGES` (and to `resume_pages()` in `build.py`).

## 2. Skills, awards, education

`src/01-content.js`:
- `SKILLS`: `[group name, [skills…]]`. Shown on the Linux box, in About and in the text version.
- `AWARDS`: `{ t, place, when, obj }`. `obj` is the short note under the award saying what stands for it in the room ("the gold cup"). The trophies and the medal themselves are built in `src/21-desk-objects.js`.
- `EDU`: `{ t, org, when, extra, pts }` for the Education panel. The framed diplomas themselves are drawn separately (see 7).

## 3. A job

`src/01-content.js` → `JOBS`, newest first: `{ t, org, when, pts }`. Each job is a tape. Its panel shows the bullet points (`pts`), and its label says `PART n · dates`.

**Changing a job's text** needs nothing else.

**Adding a fifth job (a fifth tape)** takes a few more places:
1. Add it to `JOBS`, newest first.
2. `src/20-crt-tapes.js`, the `tapes` block: add a colour to `cols` and a short label to `['LEAD', 'SENIOR', 'SWE', 'INTERN']`. The stack height comes from the number of jobs.
3. Add a chapter for it to `STORY` (see 4). Every tape is a chapter.
4. `src/01-content.js` → `ITEMS`: add `'job-4': { … }` next to the others, and put `'job-4'` in `ORDER`.
5. Record `audio/chapter-5.mp3` for it, or leave it out: without a recording the screen types the chapter at reading speed.

## 4. The tape story and its recordings

`src/01-content.js` → `STORY`, oldest first. Chapter 1 is the bottom tape.

```js
{ job: 3, title: 'The summer of maps', sync: [5.2, 58.3], text: `…` },
```

- `job`: which `JOBS` entry (tape) this chapter belongs to.
- `text`: what the screen types. Keep it the same as the recording (the "Cassette scripts · zya.sa" doc holds the scripts).
- `sync: [start, end]`: the seconds in the recording where the story's first word starts and its last word ends. The screen spreads the typing between them. After re-recording, play the file, note the two times, and update them.
- Paragraphs are separated by a blank line, and the English and Arabic texts of a chapter need the same paragraphs: that's how the two recordings are lined up (below).

**Recordings** live in `audio/chapter-1.mp3` … `chapter-4.mp3`. The chapter number counts from the oldest job. Record the spoken chapter title and the story in one take, then master it:
```bash
python3 tools/master_audio.py take.m4a audio/chapter-1.mp3
```
It puts 1.9 seconds of silence in front (the tape's leader, while the screen says LOADING and TRACKING) and a little after, sets the loudness (about −18.5 LUFS, peaks under −1.5 dBTP) and the format (mono MP3, 96 kbps), and prints the chapter's `sync`. `python3 build.py` copies the recordings into `dist/audio/`.

**After re-recording a chapter** (in either language), put its new `sync` in `STORY`, then line the two languages up again:
```bash
python3 tools/tape_marks.py
```
It rewrites `src/33a-tape-marks.js`: for each chapter and language, `marks` (the story's start, where each paragraph starts and the last word, found at pauses in both recordings where the text puts the paragraphs) and `phrases` (where the voice starts again after each pause). That's what lets the switch carry on from the same place in the other voice. It prints each paragraph's length in both languages with their ratio; ratios near the others (about 0.9–1.15) mean the match is right. If one is far off, check that both texts have the same paragraphs.

**In Arabic.** Each chapter also has an `ar` part, `{ title, sub, sync, text }`: the title, the role and dates line, its own sync, and what the screen types, in Yousef's words (the Arabic tab of the scripts doc, without the cues; years and the riyals as digits on screen, as in English). Its recordings, in Yousef's voice, are the same names in `audio/ar/` (`audio/ar/chapter-1.mp3` …), mastered the same way; `build.py` copies those too.
- **Which language plays:** the site's language (see 13), unless the visitor picks the other one for the tapes alone with their switch ("EN · عربي" top right of the TV's tape menu, "بالعربي" / "In English" on the tape panels). Mid-tape, playing or paused, switching carries on from the same place in the other voice, from the start of the phrase you were in (`src/33a-tape-marks.js`, above); going back to the voice you left continues where it stopped. Before a tape has started, it starts in the other language.
- **On screen** the Arabic is set right to left from the right edge, in Handjet's Arabic letters. The deck's own labels (PLAY, CHAPTER n/4, the timecode) stay as they are.

How the deck behaves is described in `docs/ARCHITECTURE.md` under "The tape deck": it plays on insert, keeps going while you look around, and stops with the power button or the slot. The TV's tape menu lists the chapters from `STORY` and `JOBS` by itself; its layout is the `'menu'` branch of `drawScreen()` in `src/20-crt-tapes.js`.

## 5. A project's panel

`src/01-content.js` → `ITEMS`. For example:

```js
sardi: { ch: '08', title: 'Sardi', ar: 'سردي', sub: 'BOOKS, NARRATED IN ARABIC', obj: 'sardi', tag: 'Books + headphones', hint: 'Sardi',
  meta: 'In development', body: ['…'], tags: ['Python', …], links: [['label', 'https://…', '↗']] },
```

| Field | What it is |
| --- | --- |
| `ch` | Its number: the TV and the panel show it as a teletext page, P100 + `ch` − 1 (`pageCode`, `src/02-ui.js`). Only the tapes say PLAY. |
| `title`, `ar`, `sub` | The heading, the Arabic name, and the CRT's subtitle line. |
| `obj` | The 3D object the camera frames. An array frames several together. |
| `tag`, `hint` | The hover label and its second line. |
| `meta`, `body`, `tags`, `links` | The panel's contents. `extra` adds raw HTML at the end (used for the xBloom "Brew" button). |

`PROJECTS` sets the order in the Projects panel and the text version. `ORDER` sets the order for the arrow keys.

**Real estate** is still a placeholder: fill in `ITEMS.realestate`.

## 6. A new object on the desk

1. **Content:** add `ITEMS.myproject = { ch: '19', title: …, obj: 'myproject', … }` to `src/01-content.js`, and add `'myproject'` to `PROJECTS` and `ORDER`.
2. **The object:** add a block to a desk file, or a new file such as `src/25-myproject.js` (its name must start with a 2).
   ```js
   part(() => { // my project: a short note on what the object is
     const g = group('myproject'); g.position.set(-.5, D, .1); g.rotation.y = .2; // D = desk height
     add(RB(.12, .06, .08), stdM('#2f6fb0', .5), g, 0, .03, 0);                    // (shape, surface, parent, x, y, z)
     pickable('myproject', 'myproject');                                             // clickable → ITEMS.myproject
   });
   ```
   The desk top spans x −1.2 to 1.2 and z −0.55 (by the window) to 0.4 (your edge), at height `D` = 0.75. `RB` is a box with softened edges and `BX` a plain one; three.js shapes such as `new THREE.CylinderGeometry(…)` work too. `stdM(colour, roughness, metalness, { map })` is a surface. Look at the neighbouring blocks for labels (`labelTex`), and wrap a part that moves by itself in `live()`.
3. **Framing:** the close-up is fitted automatically. To change the angle or size, add `myproject: { dir: [0, .6, 1], fill: .6 }` to `VIEWS` in `src/30-camera.js`:
   - `dir`: where the camera sits relative to the object;
   - `fill`: how much of the free screen it takes;
   - `local: true`: turns `dir` with the object.

   After changing the view of something that was there already, run `node tools/bake.mjs trim` (half a minute, no Blender): the light is only kept for corners that some view shows.
4. `npm run labels`, `npm run bake`, `npm run stills` (see the top): its lettering, its light and shadow, and its place in the opening picture.
5. Check it in both light and dark, on a phone-sized window, and with `npm run check`.

## 7. The diplomas

They're pictures, drawn once by `tools/diplomas.mjs` (`DIPS` there: degree names in English and Arabic, honours and graduation dates; `node tools/diplomas.mjs` draws them again into `assets/room/`, a small one for the room and a big one for reading up close). `src/23-diplomas.js` frames them and hangs them on the wall.

- **The Arabic university name** is lifted from the photo of the real diploma (`assets-src/diploma-heading.webp`, the ink as transparency). To redo it from a better photo, run `python3 tools/extract_heading.py photo.jpg head.png`, adjust the crop box inside the script if the framing differs, and save the result as that file.
- **The other faces:** Gulzar for the flowing lines, Noto Naskh Arabic for names and degrees, UnifrakturMaguntia for the English. They're only used by the tool; visitors never download them.
- **Never reproduce** the emblem, the signatures, the verification QR or the ID line. Keep them generic, as they are now.
- **Close-ups:** each diploma is also its own item (`degree-ms`, `degree-bs` in `ITEMS`, `src/01-content.js`), with `edu` pointing at its `EDU` entry, `zoom: true` and `parent: 'education'` (where Esc goes first). The zoom itself is `ZM` in `src/30-camera.js`: `ZM.tap` is how far a tap zooms (set so the small print reads at about 19 px), `ZM.min` the closest. Any other object can be made zoomable the same way (`zoom: true` plus a `VIEWS` entry).

## 8. Day and night

- **Light in the room:** the colour and strength of each light, by night and by day, are the lines marked `// the lamp`, `// the window`, `// the sun` and `// whatever is left in the room` in `lit()`, `src/11-materials.js`. Changing them needs no bake (that only holds where light reaches), but it does need `npm run stills`.
- **Colours outside:** each outside shader mixes in its daytime look with `day` (0 = night, 1 = day), in `src/40-sky-land-sea.js` and `src/41-buildings.js`.
- **New outside objects:** register how they change by day, or they stay night-coloured (`src/10-renderer.js`):
  - `dayCol(material.color, 0xdaytimeColour)` blends a colour.
  - `dayNum(object, 'property', dayValue)` blends a number, for example a material's opacity.
- **The page:** the CSS variables at the top of `src/site.css`. `:root` holds the night colours, `html.day` the day ones.
- **Default:** it follows the visitor's system setting. The day/night button overrides it for the visit.

## 8b. The skyline

- **Jeddah Tower** is drawn as it stands now. `JT_FLOORS` (top of its block in `src/42-landmarks-lights.js`) is its height in storeys; raise it as the tower climbs. The glass cladding follows at about a third of the height, and the cranes, formwork and lights move with it.
- **Other landmarks** are in the same file, each a `landmark(x, z, rotation, build)` call. The HQ Business Park (in front, on the Corniche) and Burj Assila (just behind it, on its left) have their own facade shaders in their blocks; `facadeM()` is Jeddah Tower's; `towerMat()` is the general one.
- **Fine facade detail** (floor lines, mullions) must fade to its average once it's under a pixel, or it crawls as the view moves: see `lineAA()` in the HQ's shader. And keep separate surfaces of a far tower a few units apart: at 900 m the depth buffer can't tell apart surfaces under a metre apart, and they flicker.
- **Keep the aviation-light count the same** when you edit a tower (five for Jeddah Tower, three for Burj Assila, one `TALL` entry for most others). Their number feeds the seeded layout that follows; see "Traps" in `ARCHITECTURE.md`.

## 9. Sound

- **Room level:** in `src/32-lamp-daynight-sound.js`:
  - `LOUD` is the normal level;
  - `LOUD_UNDER` is the level while a tape talks;
  - `LOUD_OUT` is the level while you look outside.

  The ingredients (waves, hum, cars) are in `ensureAudio()`.
- **The voice:** `narrFocus()` in `src/33-deck.js` sets how loud it is when you look elsewhere (0.58) or outside (0.3, plus a muffling filter).
- **Where the voice comes from:** an HRTF panner at the TV places it; `bed` and the `room` convolver (in `narrChain()`, `src/33-deck.js`) keep both ears hearing it, so raise `bed.gain` for less side-to-side, lower it for more. `hearFrom()` adds a small lean toward the TV's side of the screen (at most 22 %) and, once the TV is out of frame, lowers it by up to 20 % and muffles it a little. `roomIR()` shapes the room (length and decay).
- **Small effects** (clicks, tape clunk, TV on/off, grinder, pour): `sfx()`.

## 10. Colours, fonts and layout of the page

- **Colours:** the CSS variables at the top of `src/site.css`. The four keys (red About, green Work, yellow Projects, cyan Contact) and white Outside are used on the bar, the panels and the TV alike.
- **Fonts:** Handjet (headings, keys, the TV) and IBM Plex Sans with IBM Plex Sans Arabic (text), cut down to the letters the site needs and served from `assets/fonts/`. `tools/fonts.py` makes them; a letter that isn't in there falls back to the system's font. Look at a new one in Arabic on an iPhone too: Chrome joins letters that Safari leaves apart.
- **Buttons:** they're in `index.html` (`#top`, `#bar`), and their icons are `ICON` in `src/02-ui.js`: pixel drawings, one string per row, `#` for a filled square.

## 11. The phone's Sulala screens

`assets/phone/` holds captured screens of sulala.app, 600 px wide: `home`, `coffee` and `search`, with the header and the bar at the bottom (`nav`, on a transparent background) separate because they stay put while the page scrolls. `drawPhone()` in `src/21-desk-objects.js` draws them.
- **To refresh them:** capture the pages at the same width and replace the files.
- **On zya.sa:** the phone shows the live site instead, once sulala.app allows being framed (see `docs/ARCHITECTURE.md`).

## 12. The billboard (easter egg)

A rooftop LED billboard over the old town, seen from the window view. It cycles through `BILLBOARD.ads` in `src/01-content.js` and shows `BILLBOARD.contact` (the address) after each one. Clicking it in the window view starts an email to `BILLBOARD.email`.
- **Ads:** one or two short lines each; the text shrinks to fit. Arabic works too.
- **Timing:** the `hold` values in `src/45-billboard.js`.
- **Position:** `g.position` there. It sits on the right of the window view, so portrait phones don't see it.

## 12b. Loading, and three.js

What loads when is described at the top of `docs/ARCHITECTURE.md`. To keep it quick:
- **What counts is what comes before the picture:** `index.html` with `src/site.css` inside, `page.js` (`src/0*.js`), one font and the still picture, about 105 KB together. `python3 build.py` prints the sizes. Keep new code for the room in `1*` and up.
- **Then what comes before the live room,** about 330 KB. A picture that's part of the opening view goes in the list `ROOM.first` in `index.html`, so it's asked for in the first round. One that isn't should wait: `itex(name, { later: true })`.
- **How sharp the room starts on which device:** `gpuTier()` in `src/04-boot.js` sorts graphics chips by name, and `QUALITY` in `src/10-renderer.js` says how many million pixels each sort starts with. From there it goes by how busy the chip is and adjusts itself (`adaptRes()`, `src/35-loop-boot.js`).
- **Updating three.js:** `npm install three@<version>`, `npm run vendor`, then `npm run check`. If you need another part of three.js, add its name to `EXPORTS` in `tools/vendor.mjs` first.

## 13. Arabic

The whole site follows the visitor's language: Arabic for browsers set to Arabic, English otherwise; the switch in the header ("عربي" / "English") changes it and is remembered. `?lang=ar` or `?lang=en` in the address forces one. In Arabic the page reads right to left: the panel is on the left, the round buttons on the right.

- **The content in Arabic** is `ARABIC` in `src/01a-arabic.js`, the same shape as the English in `src/01-content.js`: `SITE` (role, city, bio), `LINKS` (labels), `SKILLS`, `AWARDS`, `JOBS`, `EDU` (with `field`, the subject alone, for a single diploma's line) and `ITEMS` (title, the TV's line `sub`, the hover label `tag` and `hint`, and for projects `meta`, `body`, `tags`, `extra`). Leave a field out and the English shows.
- **The interface's words** are `WORDS` in `src/01b-interface.js`: each entry is `[English, Arabic]`, and some are small functions that take a number (`'tape.in': [n => …, n => …]`). Code asks for them with `tr('key')`.
- **Names, brands and technical terms** stay in Latin letters (NTIS, Linux, Python, sulala.app). The résumé PDF stays English, and the tapes keep Yousef's own words (`STORY`).
- **A new item** needs its Arabic entry in `ARABIC.ITEMS` (at least `title`, `sub`, `tag`, `hint`); a new button or label needs a `WORDS` entry.
- **Arrows** point the way the page reads: "→" is back and "←" is forward in Arabic.
- **Check both languages:** `npm run check` runs the night pass in English and the day pass in Arabic.

## 14. Check, commit, deploy

```bash
npm run check                    # must say ok for night and day
git add -A && git commit -m "…"  # one change per commit
npm run deploy                   # or npm run archive, and upload the zip in the Cloudflare dashboard
```
