# How the site works

A map of the code for whoever edits it next. Recipes for common edits are in [EDITING.md](EDITING.md).

## What loads, and when

The first visit is what the site is built around. Everything comes in the order a visitor needs it, and every step works without the ones after it:

1. **`index.html`** (10 KB as sent) is the page with its styles inside. The bar with its buttons and a few blurred pixels of the picture, which are inside the page, show as soon as it arrives. Its first script settles the language, day or night, and which still picture fits the window, and asks for **everything the room needs in one round**: that picture and the pixel font first, then, at low priority, the room's code, its light and its surfaces (`ROOM.first`). Each further round would cost a trip to the server and back, 0.1 s on a good line and more on a phone.
2. **The still picture** (`assets/room/still-<night|day>-<wide|tall>-<en|ar>`, 47 to 70 KB): the room, drawn beforehand from the real scene by `tools/stills.mjs`.
3. **`a/page.js`** (`src/0*.js`): the words, the panels, the text version, the keyboard. From here the site works: everything on the desk can be clicked in the picture (`HOTSPOTS`), which leans towards what was picked (`stillTo()`, 04).
4. **The 3D room**, behind the picture: `a/vendor/three-room.min.js`, `a/base.js` (`1*`), `a/desk.js` (`2*`), `a/live.js` (`3*`), and the pictures and light in `assets/room/`. About 330 KB altogether. It's built in slices, with the graphics chip getting its shaders ready meanwhile, draws its first frame under the picture, and the picture fades out (`roomUp()`).
5. **The live city** outside, `a/city.js` (`4*`). Until it's there, a picture of it stands behind the window (`OBJ.pano`, 12). On a weak graphics chip it stays that way until someone goes to the window.
6. **Only when asked for:** the résumé viewer (`a/cv.js`, `a/viewer.css`), the recordings, the big pictures of the diplomas, `pdf-lib`. The phone's app screens, the reading font and the résumé's pages come a few seconds later by themselves (the end of 35).

`<html data-room>` says where it got to: `loading` → `ready`, or `still` (the picture is what this device gets: no WebGL2, no graphics chip, or data saver on; a button loads the room anyway), or `failed` (the picture stays). Add `?3d` to the address to load the room whatever the device, as the tools here do.

## The files and the build

- **`src/*.js`** is the code, in numbered files. Files that share a first digit are joined in name order into one script: `0*` → `page.js`, `1*` → `base.js`, `2*` → `desk.js`, `3*` → `live.js`, `4*` → `city.js`, `5*` → `cv.js`. They're plain scripts, not modules, so they all share one scope: a name defined in `11-materials.js` is usable in `20-crt-tapes.js`. Something must be defined before code that runs at load time uses it; functions called later, from events or the frame loop, can sit anywhere. **Nothing in `0*` may use `THREE` or a name from a later digit**, because it runs before they arrive: it talks to the room through `LIVE` (03), whose functions the room fills in.
- **`index.html`** is the shell: the first script (above), the bar, the round buttons, the containers, and `gpu0()` (below). It puts four names on `window`: `asset`, `STILL`, `ROOM` and `gpu0`. `src/site.css` goes inside it; `src/viewer.css` is a file of its own.
- **`assets/`** is everything fetched under `a/`: pictures, fonts, the light, three.js. Code gets a file's address from `asset('room/walnut.avif')`.
- **`dev.py`** puts it together on every request, for editing. **`build.py`** does it once into `dist/`: it checks the syntax and that no name is used twice (`node --check`), makes the scripts smaller with esbuild if it's installed, gives every file under `a/` a hash of its contents in its name, and fills in `index.html` (the list of hashes, the styles, the blurred pictures).
- **`public/`** is served as it is, at the root: `resume.pdf`, and `_headers`, which tells Cloudflare to let browsers keep `a/*` for good (a changed file has a new name) and check everything else.
- **three.js 0.180** is one file with only the parts the room uses, made by `npm run vendor` (`tools/vendor.mjs`; 87 KB as sent instead of 330). Its own materials, lights, shadow maps, scene lighting and render passes are not in it: what the renderer keeps for them is cut out too (`PATCHES` there, which stops with a message when a new version of three.js no longer looks as expected).

## Starting the room

1. **`gpu0()`** (`index.html`) makes the canvas and its WebGL2 context right after the first paint, while the scripts are still on their way, and gives the graphics chip a tiny shader to get ready and draw with. The first one takes a chip about 0.3 s whatever it is, and now that time passes while the files travel.
2. **`04-boot.js`:** `loadRoom()` reads what graphics chip it is (`gpuTier()`: `high`, `mid`, `low`) and runs the four scripts in order as they arrive. `warmUp()` unpacks the pictures on the browser's own threads (`createImageBitmap`), so the page doesn't stop for them. A lost connection is tried again twice.
3. **`10`** to **`24`:** the renderer, the materials, the room and the objects. Everything is built from code: no models are downloaded. Files don't build anything as they load; they queue it with `part(() => { … })`, and `runParts()` runs the queue in slices of up to 40 ms with a breather in between, or at once when somebody has tapped something. Each material's shader goes to the chip the moment it exists (`early()`), and between the slices whatever has become ready draws a speck behind the picture (`specks()`), as the first drawing with a shader takes the chip a while too. Nothing ever waits for it: a fence says when it's done.
4. **`35-loop-boot.js`:** `buildRoom()` runs the parts and joins the shapes (`settle()`, 11). The light goes in last (`lightUp()`), so its file never holds anything up. Then one real frame is drawn and waited for, the loop starts, and `roomUp()` fades the picture out. An address with a `#item` opens straight at it.
5. If anything throws on the way, `roomFailed()` puts the picture back and the site carries on without the room.

## The résumé viewer (50-viewer.js)

`#cv` in the address, or any `[data-cv]` button (the Home, About, Contact and Resume panels, the text version), opens it; Esc or × closes it and puts the address back. Its script and styles are fetched on first open (`openCV()`, 03), and then it's built: a toolbar (Highlight, Note, Undo, Clear, zoom, Download), both page pictures (`assets/cv/page-1.webp`, `page-2.webp`) and, per page, a canvas for highlights and a layer of note cards; it also fetches `assets/cv/words.json` (each page's lines of text, top to bottom, with their words' extents). Marks are stored per page in page widths (`CV.marks`, saved to `localStorage['zya-cv']`), so they're independent of the zoom. A press with the highlighter on a line of text (`cvTextAt`) anchors a selection; dragging extends it to the word nearest the pointer on the nearest line (`cvTextNear`), and `cvTextRange` turns the words in between into one rectangle per line (split at wide gaps) plus their text: `{ t: 'hl', c, r, text }`. A press beside the text makes a free marker stroke instead (`{ t: 'hl', c, w, p }`, straightened along a line). `cvInk()` draws both on a canvas blended with `mix-blend-mode: multiply`. A tap on a highlight (`cvHit`) opens its menu (`cvSelect`, `.cvpop`: colour, note, remove). Undo is a stack of snapshots. Pointer events on the pages highlight or pin notes (one finger), and two fingers pan and pinch whatever the tool. While it's open the frame loop draws nothing (`body.cvopen`) and its key handler, registered first in the capture phase, keeps keys from the room. The orange Download (`cvDownload`, or the D key) saves `resume.pdf` as it is straight away (`cvPlain`) while there are no marks; once there are, it asks "Include your highlights and notes?" (`.cvmenu`): "No, the résumé as it is" saves the plain PDF, and "Yes, include them" (`cvMarked`) loads pdf-lib, draws the strokes (multiply) and the note cards as two PNG layers three times the page size onto a copy of `resume.pdf`, and downloads that; the résumé's own text stays vector.

## Registries and shared state

| Name | Defined in | What it is |
| --- | --- | --- |
| `ITEMS`, `ORDER`, `PROJECTS` | 01 | Every focusable thing and its panel content; arrow-key order; project order. |
| `current` | 03 | The open item's id, or `null` at home. |
| `LIVE` | 03 | How the page talks to the room: `up`, and `go()`, `home()`, `day()`, `relang()`, `text()`, `key()`, which 31 and 32 fill in. |
| `STILL`, `ROOM` | `index.html` | Which still picture this visit gets; the room's files that have been asked for. |
| `HOTSPOTS` | 03a | Where each object is in the still pictures. Written by `tools/stills.mjs`. |
| `GPU` | 04 | The canvas, its context, the graphics chip's name and tier. |
| `LABELS`, `SHEET` | 13, 10 | Where each piece of lettering is in the picture with all of it (`labels.webp`). |
| `OBJ` | 10 | Every named 3D group, by name (`group('name')` adds to it). |
| `PICK`, `ACTION` | 10 | Meshes the mouse can hit, and what clicking each named object does: an `ITEMS` id, or a function (lamp, TV power, deck slot). `pickable(name, action)` registers one. |
| `PARTS` | 10 | The building steps still to run (`part()`, `runParts()`). |
| `dayU`, `DAYFX` | 10 | Day/night: `dayU.value` goes 0 (night) to 1 (day) and is a uniform in every shader. `DAYFX` holds the JS-side changes registered with `dayCol()` / `dayNum()`. |
| `U` | 11 | The uniforms every material in the room shares: time, day, lamp, TV, exposure. |
| `ANIMS`, `runAnim()` | 20 | Keyframe moves (the tapes going in and out). |
| `screenState`, `drawScreen()` | 20 | What the CRT shows: `play` (an item's page), `menu` (the tape menu) or `tape` (a chapter). |
| `TAPE`, `TV`, `NARR` | 20, 33 | The deck: which tape is in, whether the TV is on, and the narration's state. |
| `CITYFX` | 35 | The city's own moving parts, called every frame once it's there. |
| `DAY` | 00 | Day/night target `t` and fade position `v`; `setDay()` (03) changes it. |

## A click, from start to finish

1. In the still picture, `hotAt()` (04) finds the object under the pointer. In the live room `pointerup` (34) calls `pickAt()`, which raycasts against `PICK` to get an object name; `ACTION[name]` is either a function (lamp, TV power, deck slot) or an item id. The CRT is special: `crtClick()` checks for the ⏻ on the tape screen first.
2. `select(id)` (03) fills and opens the panel (`panelHTML()`, 02), lights the key it belongs to, and sets the address (`#id`).
3. Then it's the room's turn, `LIVE.go()` → `goTo()` (31): switch the TV on, put a tape in (`loadTape()`, 33) for a job or change the channel (`channel()`), set the voice's volume for that view (`narrFocus()`), and fly the camera (`flyTo(focusView(obj))`, 30). Before the room is up the picture leans towards the object instead (`stillTo()`, 04).
4. `back()` (Esc, or a click on empty space) closes the panel and flies home. A playing tape keeps playing.

In the window view only the billboard can be picked (`pickBillboard()`, 45). Any other click steps back inside.

**The pages have numbers**, as on teletext: `pageCode(id)` (02) is P100 for home, P105 for Sulala, P114 1/2 and 2/2 for the diplomas. Typing three digits goes to that page. Each belongs to one of the coloured keys in the bar (`KEY_OF`), which are also drawn on the TV.

## Camera (30)

Close-ups are fitted, not hand-placed:
- **`VIEWS`** gives each object a direction (`dir`, turned with the object if `local`) and how much of the screen it should fill (`fill`).
- **`fitView()`** projects the object's bounding-box corners and moves the camera until they sit centred in the area not covered by the header and panel. That's beside the panel on wide screens and above the sheet's peek on phones (`freeArea()`, `sheetPeekH()`).
- **Zoomable close-ups** (`ZM`, items with `zoom`: the diplomas, and the résumé page with `zoom: { text: 10 / 612 }` so a tap lands the 10 pt text at about 19 px): the fitted view is the base; zooming narrows the field of view about the tapped point and dragging slides camera and target together. `dipFit()` keeps the object covering the free area once it's bigger than it. Pointer input is in 34 (pinch, drag, wheel; a tap on the object toggles the zoom).
- **Pinching out of a close-up** (34, touch): two fingers coming together to `PINCH_OUT` (0.62) of their spread call `back()`, like Esc: any close-up steps back to the room, one diploma to both. On a zoomable close-up the pinch zooms out first; the step back counts from the spread at which the zoom reached the framed view. While two fingers are down (`multi`), lifting them is never a tap.
- **`homeView()`** is the start view, from `HOME`: one for wide screens and one for tall ones, where it can be dragged sideways. The still pictures are drawn from exactly here, and the live view crops the way the picture does, so the picture turns into the room without a jump. After changing `HOME`, run `npm run stills`. **`windowView()`** is the fixed look outside.
- **`eyeFor()`** opens the exposure up for close-ups in dark corners, from the light baked on the object.
- **`draw()`** (35) adds the gentle mouse parallax, which is off with reduced motion.

## The room's light (11, tools/bake.py)

Nothing in the room is lit while it runs. **`npm run bake`** takes the finished room out of a headless browser, has Blender work out where every light reaches, bounces and soft shadows included, and writes `assets/room/light.bin` (four numbers for the corners of every shape) and `light.avif` (the same for the wall, the sill and the desk top, which are big and flat, as pictures). The four numbers are the desk lamp, the window, the sun through the lattice, and how open the spot is. The shader (`LIGHT`, 11) multiplies them by the lights' colours, so the lamp and day/night still switch and fade, and adds what moves: the TV's glow and the reflections of the window, the TV and the lamp (`mirror()`), which are worked out in place instead of from an environment map.

- **Only corners somebody can see are sent.** The bake keeps all of them in `tools/light-full.bin`; for visitors, a corner that no view ever shows repeats the one before it, which packs to nearly nothing. So after changing a camera view (`HOME`, `VIEWS`), run `node tools/bake.mjs trim` (half a minute, no Blender), or a side that's now in view may be lit wrongly.
- One material does nearly the whole room (`roomMat()`): colour, roughness, metalness, glow and light come with the corners. `add(shape, stdM(…), group, x, y, z)` only notes a part; `settle()` joins an object's parts into one mesh. The corners of every shape carry the same things in the same form, so the chip gets this one big shader ready once.
- **If you change or move something, its old light doesn't fit** (a checksum tells) and it gets a rough estimate (`guessLight()`) until the bake is run again. Everything works, only flatter. `BAKE.stale` in the console lists what needs it, and `npm run check` fails until it's done.
- **The lettering** (tape spines, card, book, plates) is drawn beforehand into one picture by `npm run labels`. `labelTex()` looks a label up by a checksum of its words and drawing code; one that has changed is drawn on the spot instead, which looks the same but takes longer.
- The film curve, the vignette and the dither are at the end of every shader (`SHOW`), so there's no second pass over the picture.

## The city (40–45)

- **Seeded sequences (`rnd()`) lay out the whole city.** Each file sets `seed` before it uses it, so changing one doesn't reshuffle the others, but adding or removing an `rnd()` call inside a file changes everything laid out after it there. New random things should use their own generator, like the fountain's `pr`.
- **Building facades** are computed in one shader (`bldM`, 41): windows, floors, shopfronts, lit rooms at night, sunlit plaster and glass by day. Each building's seed is a `flat varying`; leave it flat, or the facades sparkle.
- **Land and sea** share the coastline (`COAST`, `CXAT`). The sea isn't drawn under the land, which avoids far-away depth fighting. Distant ground detail (roads, pavements, surf) is averaged rather than sampled, so it doesn't shimmer.
- **The billboard** (45) is an easter egg: a canvas LED screen that wipes between ads (`stepBillboard()`).
- **The fountain** (44) is a jet, droplets and big noise-shaped puffs. All three use one premultiplied blend (`water()`), which adds glow at night and lays white over the sky by day.

## Day and night

- `DAY.t` is the target, from the system setting or the day/night button. `draw()` (35) fades `DAY.v` toward it over about 1.8 s and calls `applyDay()`, which sets `dayU` and runs every `DAYFX` entry. With reduced motion the change is instant. Before the room is up, the other still picture fades in.
- **Outside:** every shader mixes in its day look by `day`.
- **Room:** the window's light changes from the last of the dusk to a bright sky, the sun comes through a lattice on the left, the lamp switches off, and the page gets its day colours (`html.day` in `src/site.css`).

## The phone sheet (03)

On screens up to 760 px wide the panel is a bottom sheet. `select()` opens it as a peek: `fitPeek()` ends it just past a whole block (title, a heading, a row of links) between 140 and 200 px or so, and `freeArea()` frames the object above that. The sheet is a `.grab` handle plus a scrolling `.pc` body; `body.peek` hides the rest behind a fade. Taps and swipes are handled in 03 (`touchstart`/`touchend`, so scrolling inside still works), and a tap on the room tucks an open sheet away before it picks anything.

## The tape deck (33)

**The TV's tape menu:** `screenState.mode === 'menu'` (drawn in `drawScreen()`, 20). `channel()` shows it for `home` when the TV is in focus and for `work`; `tvMenu()` opens it over a playing tape (keeping that screen in `screenState.back`). Rows are `menuRow()`/`menuHit()` in canvas pixels; `crtPx()` turns a page point into those pixels through the same barrel curve as the screen shader, for clicks (`crtClick()`, `menuPick()`) and the hover highlight (34). Keys 1-4 pick too.

**The site's language:** `UILANG` ('en' | 'ar', 01). The first script in `index.html`, before anything draws, settles it from `?lang=` (saved as `localStorage['zya-lang']`), else the saved choice, else the browser's first language (`ar…` → Arabic), else English, and sets `<html lang dir>`; 01 reads it back from there. Everything that writes words asks `tr()` or the `…L()` accessors (01b), so a missing Arabic line falls back to the English. `chromeUI()` (02) puts the words that live in `index.html` (bar, hint, labels) in the right language; the switch, `#bLang`, calls `setUILang()` (03), which sets `<html lang dir>`, rewrites the bar, the text version and (on its next opening) the résumé viewer (`cvRelang`), and once the room is up refills the open panel, re-frames its object (the panel has changed sides) and switches the tapes with it. In Arabic the panel is on the left and the round buttons and the hint on the right on wide screens, and `freeArea()` (30) frames objects in the space on the right; phones keep the bottom sheet. The TV's pages (`drawScreen()`, 20) are drawn right to left with the English name under the title; its teletext line, the deck's labels and the tape menu's chrome stay as they are. The arrow keys turn around in Arabic (left is forward).

**The tapes' language:** `LANG` ('en' | 'ar', 01) follows `UILANG` unless the visitor picks the other one for the tapes alone (TV menu or tape panel; saved as `'zya-tapes'`, cleared when the site's language changes). It picks each chapter's words (`tapeWords(ch)`: the chapter itself, or its `ar`) and the recording (`tapeSrc()`: `audio/` or `audio/ar/`). `narrAvail()` and `DUR` are keyed by language and tape ('ar3'). `langOn()` (33) says whether to offer the switch: once `arProbe()` finds `audio/ar/chapter-1.mp3`, or when the address has `?lang=` or Arabic is already chosen. The switch is `LANG_AT` on the menu screen (`langSwitch()` draws it; `crtClick()` and the hover in 34 hit-test it, hover = -2) and the `[data-lang]` pill on the tape panels; both call `setLang()`, which redraws the screen, refills the panel and carries the voice across (below).

**Switching language mid-tape (33):** the chain has one `<audio>` per language (`NARR.chain.els.en` and `.ar`), each through its own gain (`g.en`, `g.ar`) into the same tape colour; `chain.el` is the one being heard. While a tape plays, `lineUpOther()` gives the other element the same tape (only its header loads). On a tape that has started, `setLang()` calls `voiceTo(l)`: the other element starts silent (playing too, if the tape is, since the click is what lets it), seeks to `sameSpot()`, and on `seeked` the two gains crossfade (τ 40 ms) and the old element pauses 300 ms later. `sameSpot()` is `phraseAt(tapeAt(t))`: `tapeAt()` maps a time in one recording to the other, piecewise linear through the chapter's `marks` (33a: the story's start, each paragraph's start, the last word; without them, the two `sync` ends), and `phraseAt()` moves that back to the start of its phrase (`phrases`, 33a; at most 4.5 s back, and not after the last word). `chain.back`, set when a switch lands, keeps where the voice you left stopped: going straight back with nothing played returns there exactly, and going back after a little carries on from there instead of repeating. `chain.swap` is a token that every switch, stop and language change at play bumps, so the `loadedmetadata` and `seeked` of a superseded switch do nothing. A tape that hasn't started yet starts again in the other language (`tapeAfresh()`), and so does a switch whose recording won't load. Only the heard element ends the chapter (`ended` checks `chain.el`). `src/33a-tape-marks.js` is written by `tools/tape_marks.py` from the recordings (EDITING §4).

- A tape plays as soon as it goes in: the click that inserts it is the user gesture browsers require before playing sound. A deep link to a tape waits for "▶ Listen".
- It keeps playing while you look around, and the TV stays on it (`channel()` won't change the screen while a tape is in).
- It stops with the TV's power button (`tvPower()`), the deck's slot (`deckSlot()`) or Eject (`ejectNow()`).
- Sound off pauses it, and sound on resumes it. The text version also pauses it.
- When a chapter ends, the next tape goes in by itself.

The audio graph:

```
<audio> en → gain ┐
<audio> ar → gain ┴→ highpass 95 Hz → lowpass (7.2 kHz, or 2.3 kHz looking outside) → presence peak → soft saturation → gain (fades)
   gain → HRTF panner at the TV → direct 0.8 → gentle lean (StereoPanner, ±0.22) ┐
   gain → bed 0.3 (both ears) ───────────────────────────────────────────────────┴→ shade + away (TV out of frame) ┐
   gain → room (convolver, roomIR) → wet 0.26 ──────────────────────────────────────────────────────────────────────┴→ focus gain (1, 0.58 elsewhere, 0.3 outside) → speakers
hiss (high-passed noise) → gain ↗
room ambience (waves wide in stereo, hum, CRT whine, cars passing side to side) → master (LOUD, dipped under the voice) → speakers
```

The listener rides on the camera (`hearFrom()`), so with headphones the voice comes from the TV's direction. The bed and the room keep the far ear hearing it, as in a real room: with the TV well off to one side it's about 3–5 dB louder on that side, never one-sided. `NARR.tok` makes sure a stale `play()` failure can't override a newer action.

## Rendering and performance

| Mechanism | Where | What it does |
| --- | --- | --- |
| Where it starts | `gpuTier()` (04), `QUALITY` (10) | The graphics chip's name decides how many pixels a frame the room opens with: 9 million on a strong one (that's full resolution nearly everywhere), 3 on a middling one, 1.3 on a weak one. Where the device settled last time beats the guess (`localStorage` `zya-dpr2`). |
| Automatic sharpness | `adaptRes()`, `timeGPU()` (35) | Goes by how long the graphics chip works on a frame: its own clock where the browser passes it on, else a fence. Behind: fewer pixels. Done early: more, up to the screen's own. A step up that turned out too much becomes the ceiling, so it settles. **How often frames come is no measure:** a phone or laptop that's saving its battery gets 30 a second however little there is to draw. |
| Sharp when still | `readCheck()`, `READ`, `restFps()` (35) | Once nothing moves, the picture goes to the screen's own pixels at fewer frames a second. A weak device only gives up pixels while it has to be quick. |
| The quality button | `resMode` (10, 33) | Auto (the above), HD (every pixel, always) or Light (few pixels, no live city). Remembered in `zya-q`. |
| One pass | 11 | The room goes straight to the screen: no shadow maps, no lights, no post-processing, 7 shader programs and about 65 draw calls (the first version had 100 programs). The browser's MSAA smooths the edges. |
| Pauses | `frame()` | Nothing is drawn in a background tab, behind the text version or behind the résumé viewer. |
| A lost context | 10 | If the graphics chip gives up, the page reloads a step lower; a second time, the still picture stays. |

Test heavy additions on a real mid-range phone: `?3d` in headless Chrome only proves that it works, not how fast.

## Phone, xBloom and the live app

- **The phone** draws captured sulala.app screens (`assets/phone/`, `loadPhone()`, `drawPhone()`, state in `PH`). You can scroll it and tap through it.
- **The live app:** with `SITE.liveSulala: true`, the phone on zya.sa becomes a live iframe of sulala.app (`CAN_FRAME`). It's off by default because sulala.app has to allow it first: remove `X-Frame-Options: DENY`, and add `frame-ancestors 'self' https://zya.sa https://www.zya.sa` to its CSP. Until then the frame would show the browser's "refused to connect" page.
- **xBloom:** `startBrew()` (24) runs the brew demo; the timings are in `PHASES`.

## Accessibility

- **Text version:** the same content as plain HTML. The header links scroll within it.
- **Keyboard:** arrow keys browse, Esc steps back, and the panel is skipped by Tab while closed.
- **Buttons:** every 3D-only action (eject, stop) also has an HTML button. The icon buttons have labels and tooltips.
- **Reduced motion:** honoured, including the day/night fade.
- **No JavaScript:** the page shows the contact links and the résumé.

## Traps

- **`rnd()` order:** see "The city". Use a local generator for anything new.
- **Aviation lights count too:** each light takes one `rnd()` for its blink phase, so adding or removing one reshuffles what's laid out after it in the same file. Move lights, don't add them.
- **One scope for all scripts:** a top-level name may only be used once across `src/`, and not at all if `index.html` puts it on `window` (it would hide that one, silently). `python3 build.py` stops at both, if Node is installed.
- **A font asked for with `<link rel=preload>` or `document.fonts.load()` before the first paint** makes Chrome hold that paint back for up to a tenth of a second. The pixel font is asked for with a plain `fetch()` instead.
- **Arabic that looks right in Chrome can be broken on an iPhone.** Chrome joins the letters even if the font doesn't list its joining rules under Arabic; Safari, and so every browser on an iPhone, then leaves them apart. Handjet is such a font: `list_arabic` in `tools/fonts.py` adds the entry. Look at a new font on an iPhone as well.
- **three.js here is a cut-down copy.** `THREE.MeshStandardMaterial` and most of the library aren't in it. Need another class? Add it to `EXPORTS` in `tools/vendor.mjs` and run `npm run vendor`.
- **The still pictures are pictures of the room.** Move something on the desk, or change a colour, and they no longer match: run `npm run stills` (after `npm run bake`, if shapes moved, and `npm run labels`, if lettering changed), or visitors see a jump when the room fades in, and the hot spots are off.
- **Layers far away flicker.** The depth buffer can't separate surfaces closer than about 10 cm at 300 m, or about 1 m at 1 km (near plane 5 cm, 24-bit depth on most GPUs). Keep layered outside parts well apart, or give the front one `polygonOffset`. The billboard's screen does both. The headless test renderer is more precise than real GPUs, so this flicker won't show in screenshots.
- **New outside objects need day values** (`dayCol` / `dayNum`, or the `day` uniform), or they stay night-coloured in daylight.
- **The panel's close animation:** the window view's small card (`.mini`) slides out to the side. Don't remove `#panel:not(.open){visibility:hidden}`, or closed cards can stay on screen.
- **Blocked autoplay:** browsers only start sound after a click. Start audio from click handlers; anything started otherwise must handle a rejected `play()`.
- **Never reproduce** the KFUPM emblem, real signatures, the verification QR or the ID line on the diplomas.
