# Changelog

Newest first. Versions match the published preview.

## v13.0 · 22 Dec 2026: there right away, and a new look
The whole site is rebuilt around the first visit (Yousef: most of the time it seems like it's hanged; it must load within 3 to 5 seconds, lower than 3 is preferable; revamp the design, and rework the 3D room too).

- **No loading screen.** A picture of the room is there within about half a second on a good line, and it isn't just a picture: everything on the desk can be clicked from the start, and the panels, the text version and the résumé work. The live room is built behind it and takes its place without a jump, usually within a second or two.
- **Measured on an empty cache, old and new on the same machine** (one without a graphics chip, so a real device is quicker):

  | | before | now |
  | --- | --- | --- |
  | Sent until the room is live | 1.8 MB in 48 requests | 0.4 MB in about 20 |
  | Room live, 20 Mbit/s and 0.1 s to the server | 13.6 s | 1.6 to 2.0 s, picture at 0.5 s |
  | Room live, phone on slow 4G (1.6 Mbit/s), a quarter of the speed | 16.5 s | 3.4 to 3.9 s, picture at 1.2 s |

- **The right sharpness by itself.** The site looks at which graphics chip it's on: a strong one opens at every pixel of the screen, a weak one opens light and so gets there sooner. From then on it goes by how busy the chip is. The old one went by how often frames came, and took a Mac or a phone that was saving its battery (30 frames a second, whatever there is to draw) for a slow one, so capable devices ended up blurry. When nothing moves, every device shows its screen's full sharpness. A device that can't run the room keeps the picture. The button still overrides it: Auto, HD, Light.
- **A new look.** One bar along the bottom with the name, the four coloured keys and View resume; the small buttons at the top. The type is Handjet, the pixel face from the TV, with IBM Plex Sans for reading. The panels take their key's colour. The text version is laid out like a page of its own. The TV's teletext pages (P100 …) run through all of it.
- **The room, reworked.** A walnut desk, limewashed walls, the window in sea green with a roshan lattice over it, and light worked out by Blender: real bounces and soft shadows from the lamp, the dusk outside, and by day the sun falling through the lattice. Everything on the desk is still there and does what it did, and so are the tapes, in both languages, word for word.
- **Arabic joins up on iPhones too** (Yousef: Arabic is broken). Handjet has the rules that join Arabic letters but doesn't list them under Arabic. Chrome uses them anyway, Safari doesn't, and every letter stood apart; `tools/fonts.py` now lists them. On the TV in Arabic the skyline turns round with the page, so the towers stay clear of the words, and the two lines of the name no longer touch.
- **Under it:** the site comes in pieces, each when it's needed, and all the room's files are asked for in one round. three.js is cut down to what the room uses (87 KB instead of 330). 7 shader programs instead of 100, no shadow maps, no lights and no post-processing while it runs. The live city outside comes last.
- **Side by side:** [on a computer](docs/v13-desktop.webp) · [on a phone](docs/v13-phone.webp), before on the left, now on the right.
- **For whoever edits it:** the recipes in `docs/EDITING.md` are up to date. New: after changing how the room looks, its lettering, light and pictures are made again with `npm run labels`, `npm run bake` and `npm run stills`. `npm run deploy` now goes to the Worker behind zya.sa.

## v12.14 · 25 Nov 2026: switch the tapes' language mid-sentence
- **Switching between English and Arabic keeps your place in the story** (Yousef: switch the audio from that point, and resume from the same point jumping between them). Mid-tape, playing or paused, the other voice picks up at the same point of the chapter instead of starting it again. It starts at the beginning of the phrase you were in, so you hear that sentence in the other language rather than half a word, and nothing goes quiet: the old voice keeps talking until the new one is ready, then they crossfade.
- **Jumping back and forth carries on.** Going back to the voice you just left, it continues from where it stopped instead of repeating what it already said; paused, switching there and back returns to the exact spot. Works from the tape panel, the TV menu and the header's language switch.
- How: both recordings of the tape in the deck are loaded (the other one only its header until you switch), and `src/01c-tape-marks.js` says where they line up (each chapter's paragraphs, found in both recordings) and where each phrase starts. **`tools/tape_marks.py`** measures these from the recordings; run it after re-recording a chapter.

## v12.13 · 24 Nov 2026: the whole site in Arabic
- **The site follows the visitor's language** (Yousef: translate the rest of the website). Browsers set to Arabic get Arabic, everyone else English; **"عربي" / "English" in the header** switches it, right where you are, and remembers it. `?lang=ar` / `?lang=en` in the address forces one.
- **In clear Modern Standard Arabic** (Yousef's choice), drafted for his review: every panel, the bio, the jobs, projects, awards, education and skills, the hover labels, the TV's pages, the text version, the loading screen and the résumé viewer's tools. Job titles follow the tapes; names, brands and technical terms stay in Latin letters; the résumé PDF stays English and the tapes keep Yousef's own words. The content is in `src/01a-arabic.js` and the interface's words, English and Arabic side by side, in `src/01b-interface.js`.
- **Right to left:** in Arabic the panel moves to the left and the room is framed in the space on the right, the round buttons and the hint swap sides, menus, arrows and the arrow keys turn around, and the TV draws its pages right to left. Phones keep the bottom sheet, with the switch beside the name.
- The tapes follow the site's language; their own switch (TV menu, tape panel) still changes just the tapes.

## v12.12 · 24 Nov 2026: pinch to step back
- **On a phone, pinch to leave a close-up** (Yousef: hard to get out of the TV, the résumé or a diploma on a phone). Bring two fingers together on any close-up and it steps back, like Esc: to the room, or from one diploma to both. On the zoomable ones (the diplomas, the résumé) the pinch zooms out first; once it's all the way out, pinching on steps back. Spreading the fingers never leaves, and lifting them after a pinch no longer counts as a tap.

## v12.11 · 24 Nov 2026: the tapes in Arabic, in Yousef's voice; one résumé button
- **The four chapters play in Arabic in Yousef's own voice** (`audio/ar/chapter-1.mp3` … `chapter-4.mp3`), mastered like the English ones: about two seconds of leader, −18.5 LUFS, mono 96 kbps. Each chapter's `ar.sync` is measured on its recording (where the story starts after the spoken title, where the last word ends), so the screen types in time with the voice. With the recordings on the site, the switch (EN · عربي on the TV's tape menu, بالعربي on the tape panels) shows by itself.
- **`tools/master_audio.py`** masters a new take the same way and prints its sync.
- **One résumé button, "View resume",** in place of "Resume" / "✎ Open the viewer" with "⤓ PDF" beside it (Home, About, Contact, the Resume panel, the text version). The viewer's Download saves the PDF.

## v12.10 · 24 Nov 2026: Download, a page you can turn, sharp text when reading
- **Download in the résumé viewer** is the orange button at the top right. With no highlights or notes it downloads the PDF as it is, straight away (D does the same). Once you've marked it up, it asks "Include your highlights and notes?": yes, or the résumé as it is.
- **The Resume / PDF button is gone from the header.** The résumé opens from the desk folder, the Resume buttons in the panels and the text version, or zya.sa/#cv.
- **On the desk, the page number turns the page:** up close to the résumé, click or tap its "1/2" (bottom right) for page 2, and "2/2" to go back, with the sound of a page. A click anywhere else still zooms.
- **Sharp text when you stop to read.** On any focused object (the TV, the phone, the résumé, the diplomas, the cards…), once the camera settles the picture goes to at least the screen's own resolution and draws fewer frames instead: weak devices that move around at a low resolution still read the text sharp. Moving, zooming or pinching goes back to the smooth setting until it settles again.
- **Only the tapes say PLAY.** Every other section now reads as a teletext page, "TELETEXT" with a page number (P100 home, P105 Sulala, P114 1/2 and 2/2 the diplomas…), on the TV and in the panel, instead of "▶ PLAY" and "CH 06".

## v12.9 · 24 Nov 2026: a highlighter that follows the lines
- **The résumé viewer is now just reading, highlighting and notes.** The pen and the eraser are gone; Highlight and Note are the two tools (with a mouse, Highlight is on from the start, so dragging over the text highlights it; on a phone, tap Highlight first).
- **Highlights follow the text.** Press on a line and drag: it selects whole words, along the line and down across lines, like selecting text in a PDF, and marks them line by line in neat bars (a wide gap between columns, as in Skills, splits the bar). Press beside the text instead and it's a free marker, so anything else can still be marked; a pass along a line comes out straight. The build reads where every word sits from the PDF (`public/resume-words.json`, made by `pdftotext` alongside the page pictures).
- **Tap a highlight** for its menu: four colours, Note (a note just under it, ready to type) or Remove. Delete removes the selected one too, and Esc closes the menu.
- The phone toolbar keeps to two rows that don't move: the colour is picked in a highlight's menu, and the Highlight button shows it as a dot.

## v12.8 · 24 Nov 2026: a quicker start, a text version that steps in, the résumé viewer
- **three.js now comes from the site itself** (`vendor/three`) instead of a third-party CDN, so the room no longer waits on another server. `tools/vendor.py` refreshes it.
- **No more stuck loading screen.** The words, the text version and the résumé are ready as soon as the page is; the 3D room loads behind them. After 3.5 seconds the loading screen offers "Read the text version", and after 10 it switches there by itself. The room keeps loading; when it's ready the "3D room" button lights up and the top of the page says so, and nothing moves until you press it. If the room can't run at all, the text version is the site.
- **A résumé viewer** (Resume in the header, the Resume, Home, About and Contact panels, the text version, or zya.sa/#cv): both pages up close, with a highlighter (four colours), a pen (three), sticky notes, an eraser, undo and clear, zoom and pinch. Marks stay in the visitor's browser. Download the PDF as it is, or "With my notes": a copy of the PDF with the highlights, drawings and notes on it (the résumé's text stays sharp and selectable; notes can be in Arabic).
- **One-click download:** "Resume | ⤓ PDF" in the header on every page (CV | ⤓ on phones), and "⤓ PDF" next to every Resume button, downloading `Yousef-Alzahrani-Resume.pdf`.

## v12.7 · 24 Nov 2026: the tapes in Arabic
- **The story can now play in Arabic**, in Yousef's own words: each chapter has its Arabic title, role line and text (`ar` in `STORY`), and its recording goes in `audio/ar/` with the same name as the English one. The TV types the Arabic right to left, the tape menu lists the chapters in Arabic, and the tape's panel says which chapter is playing in Arabic. Until a recording is there, the screen types that chapter on its own, as English did before its recordings.
- **A language switch** ("EN · عربي" at the top of the TV's tape menu, "بالعربي" / "In English" on the tape panels) appears by itself once `audio/ar/chapter-1.mp3` is on the site. Before that, `?lang=ar` in the address switches the tapes to Arabic for a preview. The choice is remembered, and switching starts the tape in the deck again in the other language.
- `build.py` copies `audio/ar/` into `dist/` too. The smoke test now runs its daytime pass with the tapes in Arabic.

## v12.6 · 24 Nov 2026: the real résumé on the desk
- **The folder now holds the actual résumé**, page 1 on top and page 2 underneath, drawn from `public/resume.pdf` (it stays in English whatever language the site is in). Open it (the folder, or Resume) and the page fills the view; tap or click it to zoom in far enough to read, drag to move, pinch or scroll to zoom, as with the diplomas. "Page 1" and "Page 2" in the panel choose which page lies on top.
- **`build.py` redraws the pages when `resume.pdf` changes** (public/resume-1.webp and resume-2.webp, 2048 px across). That needs pdftoppm (poppler) and Pillow; without them it keeps the existing pictures and says so. `dev.py` now serves `public/` at the root, like the real site.

## v12.5 · 24 Nov 2026: room sound instead of one-sided sound
- **The TV no longer goes into one ear on headphones.** Turning or dragging the view used to swing the voice almost entirely to one side (a hard stereo pan stacked on the 3D placement), so the other ear went quiet. Now the 3D (HRTF) placement does the work, some of the voice reaches both ears, and a small room answers from all round: with the TV well off to one side it's about 3 to 5 dB louder on that side and still clearly heard on the other. The extra lean toward the TV's side of the screen is kept small, for speakers.
- **The room sounds wider:** the sea is spread across both ears, and passing cars travel from one side to the other.

## v12.4 · 23 Nov 2026: a steadier HQ, Burj Assila beside it
- **The HQ tower no longer flickers by day.** Its pale lift shaft sat less than a depth step behind the blue glass at that distance, so the two fought and the shaft showed through; it now sits well inside. The floor lines, mullions and sky-garden edges are filtered, fading to an even tone once they're thinner than a pixel instead of crawling as the view moves.
- **The Sumou twins are gone; Burj Assila stands in their place**, just behind the HQ and to its left. Its three aviation lights replace theirs one for one, so the rest of the seeded city is unchanged. Its sail pattern fades to its average at a distance too.

## v12.3 · 23 Nov 2026: the TV is a tape player you can drive
- **A tape menu on the TV:** up close to the TV, or looking at the tapes, its screen lists the four chapters (title, job, years, length). The row under the pointer lights up; click or tap one, or press 1 to 4, and that tape goes into the deck and plays. While a tape plays, "CHAPTER n/4 ▾" at the top of the screen opens the menu over it (the tape keeps playing) and "◀ BACK TO THE TAPE" returns. Ejecting while you look at the tapes brings the menu back.

## v12.2 · 23 Nov 2026: the HQ up front, Burj Assila square
- **The Headquarters Business Park moved to the front**, on the Corniche where Burj Assila stood, and was redrawn from photos: a thin wedge in plan, so the west end facing the sea is a narrow upright edge; deep blue reflective glass; two-storey sky gardens notching the west end; a pale screen on top; the round helipad on a pale shaft beside the top, rising out of the sloping edge; angled pilotis over a sandstone podium. Some offices lit at night, the sky gardens warm.
- **Burj Assila (Shangri-La) moved behind it**, up the Corniche, and is now the square tower it is: white fabric sails over the balconies, nearly flat low down and turning edge-on higher up, each with an LED, so at night a slow warm wave rises through them.

## v12 · 23 Nov 2026: readable on phones, today's skyline
- **Phones:** the detail sheet opens as a short peek (title and first lines) and the object is framed in the space above it, instead of half the screen going to text. Tap the sheet or swipe it up to read the rest; swipe down, or tap the room, to tuck it away; swipe the peek down to step back.
- **Diplomas you can read:** each diploma is now its own close-up (`#degree-ms`, `#degree-bs`). Click or tap it to zoom in about that point, far enough to read the small print on a phone, and again to zoom out. Drag to move around, pinch or scroll to zoom, `+`/`-` on a keyboard. Up close the diploma is redrawn at 2048 px and its glass clears. Esc steps back to both degrees, then to the room.
- **The tape's voice follows the TV across the screen:** it pans toward whichever side the TV is on (dragging the view on a phone moves it too), and gets a little quieter and duller once the TV is out of frame. Clearest on headphones; a phone held upright has its two speakers at the top and bottom.
- **Jeddah Tower as it stands now:** a concrete frame about 125 storeys up instead of the finished 1 km needle. Three wings in yellow climbing formwork, the core ahead of them with luffing cranes, blue glass only on the lower third, work lights at night. `JT_FLOORS` in `src/12-landmarks-lights.js` sets the height.
- **The Headquarters Business Park tower:** rebuilt as the blue glass sail it is: a straight back edge, a front edge leaning in to a narrow top with sky-garden notches, and the round helipad on a slim lit shaft beside the top.
- **v12.1, sharper on phones:** phones started at 1.25x and could never go past 2x, even with HD on, because every phone counted as low-end (and Safari under-reports CPU cores). Now everyone starts at 2x (or the screen's own ratio if lower), auto mode climbs to the screen's full ratio while frames keep up (3x on most iPhones) and steps down when they don't, judging by the typical frame rather than one-off hitches. Each device remembers where it settled, and HD stays on once chosen.

## v11 · 23 Nov 2026: maintainable source
- **Source split:** the 2,000-line `app.js` is now `src/`, 22 numbered files (content, UI, renderer, room, city, desk objects, camera, navigation, sound, deck, input, loop). They're joined in name order, so the result is byte-for-byte the same program.
- **`dev.py`:** a local server that rebuilds on every refresh.
- **`build.py`:** now also checks the joined code for syntax errors.
- **`npm run check`:** a smoke test that boots the site at night and by day and opens every item and the text version.
- **Docs:** a new README, `docs/EDITING.md` (recipes) and `docs/ARCHITECTURE.md` (how it works, traps), plus this changelog.
- **v11.2:** the billboard's screen no longer flickers when the view moves. It sat 1 cm in front of its cabinet, too close for the GPU's depth buffer at that distance; now it stands 40 cm proud and is drawn on top.
- **Easter egg:** an LED billboard on a roof outside. It cycles "YOUR AD HERE", "أعلن هنا" and a couple of jokes, with connect@zya.sa after each; click it in the window view to email.
- **Daytime window:** the condensation clears by day (it was a white fade over the bottom of the view), and the distant haze bands are lighter.
- **Ground fix:** the far ground no longer flickers. The sea isn't drawn under the land, the near clipping plane moved from 2 cm to 5 cm, and distant roads, pavements and surf are averaged instead of shimmering.

## v10 · 23 Nov 2026: day and night, the tape deck
- **Day and night:** the room follows the system's light/dark setting.
  - Light mode is a hazy Jeddah afternoon: sunlit city, blue sky and clouds, the Red Sea's blues, the lamp off, a daytime weather reading. The interface turns light too.
  - The ☾/☀ button switches it for the visit.
- **The tape deck:**
  - A tape plays as soon as it's inserted, keeps playing while you look around, and carries on into the next chapter.
  - It stops with the TV's red power button (on the set or ⏻ on the screen; the picture folds to a line), the deck's slot, or Eject.
  - The voice is quieter when you look elsewhere, and quieter and muffled outside. It's placed at the TV in 3D (HRTF).
- **Diplomas:** the Arabic university name is the real Thuluth calligraphy, lifted from the photo of the diploma. The flowing lines are in Gulzar, names and degrees in Noto Naskh Arabic.
- **Sound:** the room's background is about 40% quieter.
- **v10.1–v10.3:**
  - Bottom buttons are now quiet round icons (an eject icon appears only while a tape is in).
  - The window card no longer stays on screen after stepping back inside.
  - The English university name is back on the diplomas.
  - The fountain is realistic: a jet thinning into spray, a crown blown downwind, a falling veil and mist.
- **Deploying:** a Cloudflare setup (`wrangler.jsonc`).

## v9 · 23 Nov 2026: the recordings
- Yousef's four chapter recordings, processed (leader, −18.5 LUFS, mono 96 kbps).
- The CRT types in step with the voice, and one chapter carries into the next.

## v8 · 23 Nov 2026: the story
- The four tapes tell one story in four chapters, with scripts for recording.
- The diplomas were rebuilt from the real KFUPM layout. The emblem, signatures, QR code and ID line are not reproduced.
- Auto resolution: it climbs to native and supersamples on strong GPUs, and steps down when frames run slow.
- The first editing guide.

## v1–v7 · 22–23 Nov 2026: the room
- **The room:** the Jeddah night desk, in the spirit of felixrieseberg.com.
- **The city:**
  - Jeddah's real towers, Al-Balad, the Corniche and the fountain.
  - Every CV item is an object on the desk.
- **Objects:**
  - the phone runs the captured sulala.app screens;
  - the xBloom brew demo;
  - Sardi's books;
  - the network switch for the master's project;
  - awards, contact cards and the résumé.
- **Under the hood:**
  - fitted close-ups;
  - lite mode for phones;
  - a text version and a no-WebGL fallback;
  - the boot watchdog;
  - accessibility fixes from two full reviews.
