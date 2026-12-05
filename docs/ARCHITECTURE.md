# How the site works

A map of the code for whoever edits it next. Recipes for common edits are in [EDITING.md](EDITING.md).

## The page and the build

- **`index.html`** is the shell: the font links, the import map, all the CSS, the header and nav, the detail panel (`#panel`), the bottom-right buttons (`#controls`), the boot screen with its 15-second watchdog (for when the module can't run at all), and the text-version container (`#lofi`). It loads `assets/sulala.js`, `assets/diploma.js` and `app.js`.
- **`src/*.js`** is the code. `app.js` is not a file: the numbered files in `src/` are joined in name order into one ES module.
  - `dev.py` does the joining on every request, for editing.
  - `build.py` does it once and inlines everything into `dist/index.html` (and runs `node --check` on the result).
  - The files share one scope, so a name defined in `03-renderer.js` is usable in `20-crt-tapes.js`. Order matters: something must be defined before code that runs at load time uses it. Functions called later, from events or the frame loop, can sit anywhere.
- **three.js 0.180** is served from the site itself, `public/vendor/three` (copied from `node_modules/three` by `tools/vendor.py`), through the import map in `index.html`; the fonts come from Google Fonts. `public/vendor/pdf-lib.min.js` is loaded only when someone downloads the résumé with their notes.

## Boot

The module has no static imports, so it starts the moment the page has loaded; three.js arrives while the text-only parts get going.

1. **`00-setup.js`:** starts loading three.js and its addons (`THREE_LOAD`, a promise of their modules), then decides day or night (system setting, or the visitor's choice kept in `sessionStorage`).
2. **`01-content.js`:** all the data, in English. **`01a-arabic.js`:** the same content in Arabic (`ARABIC`). **`01b-interface.js`:** the interface's words in both languages (`WORDS`, read with `tr()`) and the content in the site's language (`siteL()`, `itemL()`, `jobL()`, `eduL()`, `awardsL()`, `skillsL()`, `linksL()`: the English with the Arabic laid over it). **`02-ui.js`:** builds the text version and runs the loading screen (`BOOT`): after 3.5 s it offers "Read the text version", after 10 s it switches there by itself (`bootToText('slow')`) while the room keeps loading behind. It also starts loading the fonts (`FONTS_LOAD`). **`02-viewer.js`:** the résumé viewer. Everything up to here works without three.js or WebGL.
3. **`03-renderer.js`:** with no WebGL2, or if three.js fails to load, the text version becomes the whole site (`textOnly()`, `data-room="failed"` on `<html>`) and the module stops. Otherwise it waits for `THREE_LOAD` and `FONTS_LOAD` (at most 1.5 s for the fonts) and binds `THREE` and the addon classes as top-level names for the files after it.
4. **`03-renderer.js` to `24-brew.js`:** create the renderer, the room, the city and the desk objects. Everything is built procedurally: no models are downloaded.
5. **`35-loop-boot.js`:** applies day or night, compiles the shaders, starts the frame loop, then calls `roomReady(enter)` (02): normally it hides the boot screen and `enter()` opens `#hash` if the URL has one; if the visitor is in the text version after a slow start, it lights up the "3D room" button and keeps `enter` for when they press it (`setLofi(false)`). `<html data-room>` goes `loading` → `ready`.

## The résumé viewer (02-viewer.js)

`#cv` in the address, or any `[data-cv]` button (the Home, About, Contact and Resume panels, the text version), opens it; Esc or × closes it and puts the address back. It's built on first open: a toolbar (Highlight, Note, Undo, Clear, zoom, Download), both page pictures (`resume-1/2.webp`) and, per page, a canvas for highlights and a layer of note cards; it also fetches `resume-words.json` (each page's lines of text, top to bottom, with their words' extents). Marks are stored per page in page widths (`CV.marks`, saved to `localStorage['zya-cv']`), so they're independent of the zoom. A press with the highlighter on a line of text (`cvTextAt`) anchors a selection; dragging extends it to the word nearest the pointer on the nearest line (`cvTextNear`), and `cvTextRange` turns the words in between into one rectangle per line (split at wide gaps) plus their text: `{ t: 'hl', c, r, text }`. A press beside the text makes a free marker stroke instead (`{ t: 'hl', c, w, p }`, straightened along a line). `cvInk()` draws both on a canvas blended with `mix-blend-mode: multiply`. A tap on a highlight (`cvHit`) opens its menu (`cvSelect`, `.cvpop`: colour, note, remove). Undo is a stack of snapshots. Pointer events on the pages highlight or pin notes (one finger), and two fingers pan and pinch whatever the tool. While it's open the frame loop draws nothing (`CV.open`) and its key handler, registered first in the capture phase, keeps keys from the room. The orange Download (`cvDownload`, or the D key) saves `resume.pdf` as it is straight away (`cvPlain`) while there are no marks; once there are, it asks "Include your highlights and notes?" (`.cvmenu`): "No, the résumé as it is" saves the plain PDF, and "Yes, include them" (`cvMarked`) loads pdf-lib, draws the strokes (multiply) and the note cards as two PNG layers three times the page size onto a copy of `resume.pdf`, and downloads that; the résumé's own text stays vector.

## Registries and shared state

| Name | Defined in | What it is |
| --- | --- | --- |
| `ITEMS`, `ORDER`, `PROJECTS` | 01 | Every focusable thing and its panel content; arrow-key order; project order. |
| `OBJ` | 03 | Every named 3D group, by name (`group('name')` adds to it). |
| `PICK`, `ACTION` | 03 | Meshes the mouse can hit, and what clicking each named object does: an `ITEMS` id, or a function (lamp, TV power, deck slot). `pickable(name, action)` fills both. |
| `dayU`, `DAYFX` | 03 | Day/night: `dayU.value` goes 0 (night) to 1 (day) and is a uniform in every outside shader. `DAYFX` holds the JS-side changes registered with `dayCol()` / `dayNum()`. |
| `fogU`, `timeU`, `ptScaleU` | 03, 10 | Uniforms shared by the outside shaders: fog, time, point-size scale. |
| `ANIMS`, `runAnim()` | 20 | Keyframe moves (the tapes going in and out). |
| `screenState`, `drawScreen()` | 20 | What the CRT shows: `boot`, `play` (an item's channel) or `tape` (a chapter). |
| `current` | 31 | The open item's id, or `null` at home. |
| `TAPE`, `TV`, `NARR` | 20, 33 | The deck: which tape is in, whether the TV is on, and the narration's state. |
| `DAY` | 00 | Day/night target `t` and fade position `v`; `setDay()` (32) changes it. |

## A click, from start to finish

1. `pointerup` (34) calls `pickAt()`, which raycasts against `PICK` to get an object name.
2. `ACTION[name]` is either a function (lamp, TV power, deck slot), or an item id passed to `select(id)` (31). The CRT is special: `crtClick()` checks for the ⏻ on the tape screen first.
3. `select()` does the rest:
   - fills the panel (`panelHTML()`, 02);
   - switches the TV on;
   - puts a tape in (`loadTape()`, 33) for a job, or otherwise changes the channel (`channel()`, 31);
   - sets the voice's volume for that view (`narrFocus()`);
   - flies the camera (`flyTo(focusView(obj))`, 30);
   - updates the nav and the URL hash.
4. `back()` (Esc, or a click on empty space) closes the panel and flies home. A playing tape keeps playing.

In the window view only the billboard can be picked (`pickBillboard()`, 15). Any other click steps back inside.

## Camera (30)

Close-ups are fitted, not hand-placed:
- **`VIEWS`** gives each object a direction (`dir`, turned with the object if `local`) and how much of the screen it should fill (`fill`).
- **`fitView()`** projects the object's bounding-box corners and moves the camera until they sit centred in the area not covered by the header and panel. That's beside the panel on wide screens and above the sheet's peek on phones (`freeArea()`, `sheetPeekH()`).
- **Zoomable close-ups** (`ZM`, items with `zoom`: the diplomas, and the résumé page with `zoom: { text: 10 / 612 }` so a tap lands the 10 pt text at about 19 px): the fitted view is the base; zooming narrows the field of view about the tapped point and dragging slides camera and target together. `dipFit()` keeps the object covering the free area once it's bigger than it. Pointer input is in 34 (pinch, drag, wheel; a tap on the object toggles the zoom).
- **Pinching out of a close-up** (34, touch): two fingers coming together to `PINCH_OUT` (0.62) of their spread call `back()`, like Esc: any close-up steps back to the room, one diploma to both. On a zoomable close-up the pinch zooms out first; the step back counts from the spread at which the zoom reached the framed view. While two fingers are down (`multi`), lifting them is never a tap.
- **`homeView()`** is the start view (on portrait phones it pans sideways); **`windowView()`** is the fixed look outside.
- **`frame()`** adds the gentle mouse parallax, which is off with reduced motion.

## The city (10–14)

- **One seeded sequence (`rnd()`, seed 1337) lays out the whole city.** Adding or removing an `rnd()` call before or inside the city code reshuffles the skyline. New random things should use their own generator, like the fountain's `pr` or the diplomas' `mul`.
- **Building facades** are computed in one shader (`bldM`, 11): windows, floors, shopfronts, lit rooms at night, sunlit plaster and glass by day. Each building's seed is a `flat varying`; leave it flat, or the facades sparkle.
- **Land and sea** share the coastline (`COAST`, `CXAT`). The sea isn't drawn under the land, which avoids far-away depth fighting. Distant ground detail (roads, pavements, surf) is averaged rather than sampled, so it doesn't shimmer.
- **The billboard** (15) is an easter egg: a canvas LED screen that wipes between ads (`stepBillboard()` in the frame loop).
- **The fountain** (14) is a jet, droplets and big noise-shaped puffs. All three use one premultiplied blend (`water()`), which adds glow at night and lays white over the sky by day.

## Day and night

- `DAY.t` is the target, from the system setting or the ☾/☀ button. `frame()` fades `DAY.v` toward it over about 2.5 s and calls `applyDay()`, which sets `dayU` and runs every `DAYFX` entry. With reduced motion the change is instant.
- **Outside:** every shader has an `if(day>0.)` branch.
- **Room:** the lights blend (moonlight becomes a soft north skylight), the lamp switches off, the weather station swaps its reading, and the interface gets `body.day`. The window's condensation all but clears by day (`frame()`), because daylight turned it into a white fog.

## The phone sheet (31)

On screens up to 760 px wide the panel is a bottom sheet. `select()` opens it as a peek: `fitPeek()` ends it just past a whole block (title, a heading, a row of links) between 140 and 200 px or so, and `freeArea()` frames the object above that. The sheet is a `.grab` handle plus a scrolling `.pc` body; `body.peek` hides the rest behind a fade. Taps and swipes are handled in 31 (`touchstart`/`touchend`, so scrolling inside still works), and a tap on the room tucks an open sheet away before it picks anything.

## The tape deck (33)

**The TV's tape menu:** `screenState.mode === 'menu'` (drawn in `drawScreen()`, 20). `channel()` shows it for `home` when the TV is in focus and for `work`; `tvMenu()` opens it over a playing tape (keeping that screen in `screenState.back`). Rows are `menuRow()`/`menuHit()` in canvas pixels; `crtPx()` turns a page point into those pixels through the same barrel curve as the screen shader, for clicks (`crtClick()`, `menuPick()`) and the hover highlight (34). Keys 1-4 pick too.

**PLAY only on the tapes:** the panel header and the TV's title screen say `▶ PLAY` only for the tapes (Work, the chapters); every other section is a teletext-style page, `TELETEXT` with `pageCode(id)` (02): `P` + 99 + its `ch`, so home is P100, and the two diplomas are P114 1/2 and 2/2.

**Reading sharpness (35):** `readCheck()` turns `READ.on` (03) on once the camera has settled on any item but the window (`cam.t` 1, no pointer down or pinch, 350 ms since the last zoom or pan, which `dipFit()` stamps in `READ.move`). `dpr()` then gives `READ_DPR()`: at least the screen's own ratio, up to 2×, never below the adaptive one. While the pointer rests (`READ.ptr`), `frame()` draws at most `READ_FPS` frames (12 in lite mode, 24 otherwise). `adaptRes()` ignores reading frames, so they don't drag down what the device settled on for moving around.

**The site's language:** `UILANG` ('en' | 'ar', 01). The first script in `index.html`, before anything draws, settles it from `?lang=` (saved as `localStorage['zya-lang']`), else the saved choice, else the browser's first language (`ar…` → Arabic), else English, and sets `<html lang dir>`; 01 reads it back from there. Everything that writes words asks `tr()` or the `…L()` accessors (01b), so a missing Arabic line falls back to the English. `headerUI()` (02) puts the words that live in `index.html` (header, hint, loading screen, labels) in the right language; the header's switch, `#bLang`, calls `setUILang()` (02), which sets `<html lang dir>`, rebuilds the header, the text version and (on its next opening) the résumé viewer (`cvRelang`), and once the room is up refills the open panel, re-frames its object (the panel has changed sides) and switches the tapes with it. In Arabic the CSS (`[dir=rtl]` at the end of the style sheet) puts the panel on the left and the round buttons and the hint on the right on wide screens, and `freeArea()` (30) frames objects in the space on the right; phones keep the bottom sheet. The TV's pages (`drawScreen()`, 20) are drawn right to left in Plex Sans Arabic with the English name under the title; its teletext line, the deck's labels and the tape menu's chrome stay as they are. The arrow keys turn around in Arabic (left is forward).

**The tapes' language:** `LANG` ('en' | 'ar', 01) follows `UILANG` unless the visitor picks the other one for the tapes alone (TV menu or tape panel; saved as `'zya-tapes'`, cleared when the site's language changes). It picks each chapter's words (`tapeWords(ch)`: the chapter itself, or its `ar`) and the recording (`tapeSrc()`: `audio/` or `audio/ar/`). `narrAvail()` and `DUR` are keyed by language and tape ('ar3'). `langOn()` (33) says whether to offer the switch: once `arProbe()` finds `audio/ar/chapter-1.mp3`, or when the address has `?lang=` or Arabic is already chosen. The switch is `LANG_AT` on the menu screen (`langSwitch()` draws it; `crtClick()` and the hover in 34 hit-test it, hover = -2) and the `[data-lang]` pill on the tape panels; both call `setLang()`, which redraws the screen, refills the panel and carries the voice across (below).

**Switching language mid-tape (33):** the chain has one `<audio>` per language (`NARR.chain.els.en` and `.ar`), each through its own gain (`g.en`, `g.ar`) into the same tape colour; `chain.el` is the one being heard. While a tape plays, `lineUpOther()` gives the other element the same tape (only its header loads). On a tape that has started, `setLang()` calls `voiceTo(l)`: the other element starts silent (playing too, if the tape is, since the click is what lets it), seeks to `sameSpot()`, and on `seeked` the two gains crossfade (τ 40 ms) and the old element pauses 300 ms later. `sameSpot()` is `phraseAt(tapeAt(t))`: `tapeAt()` maps a time in one recording to the other, piecewise linear through the chapter's `marks` (01c: the story's start, each paragraph's start, the last word; without them, the two `sync` ends), and `phraseAt()` moves that back to the start of its phrase (`phrases`, 01c; at most 4.5 s back, and not after the last word). `chain.back`, set when a switch lands, keeps where the voice you left stopped: going straight back with nothing played returns there exactly, and going back after a little carries on from there instead of repeating. `chain.swap` is a token that every switch, stop and language change at play bumps, so the `loadedmetadata` and `seeked` of a superseded switch do nothing. A tape that hasn't started yet starts again in the other language (`tapeAfresh()`), and so does a switch whose recording won't load. Only the heard element ends the chapter (`ended` checks `chain.el`). `src/01c-tape-marks.js` is written by `tools/tape_marks.py` from the recordings (EDITING §4).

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
room ambience (waves wide in stereo, hum, CRT whine, cars passing side to side) → master (ROOM, dipped under the voice) → speakers
```

The listener rides on the camera (`hearFrom()`), so with headphones the voice comes from the TV's direction. The bed and the room keep the far ear hearing it, as in a real room: with the TV well off to one side it's about 3–5 dB louder on that side, never one-sided. `NARR.tok` makes sure a stale `play()` failure can't override a newer action.

## Rendering and performance

| Mechanism | Where | What it does |
| --- | --- | --- |
| Lite mode | `LITE` (03) | Phones, tablets and machines with ≤4 GB memory or ≤4 cores (core count ignored in Safari, which under-reports it): FXAA instead of MSAA, no outline or grain, no moon shadows, fewer particles, simpler noise, ~30 fps cap. It does not lower the resolution. |
| Auto resolution | `adaptRes()` (35), `RES`, `MAX_DPR`, `MIN_DPR` (03) | Starts at 2x (or the screen's own ratio if lower), or where the device settled last visit (`localStorage` `zya-dpr`). Follows the median frame time: climbs in 0.25 steps to the screen's full ratio (1.5x past it on desktops), steps down when frames run slow, remembers a ceiling. HD pins the maximum and is remembered (`zya-hd`). If the GPU loses its context, the page reloads a step lower. |
| Shadows on demand | `shadowFrames` | Shadow maps re-render only while something on the desk moves. |
| Pauses | `frame()` | Nothing renders in a background tab or in the text version. |
| Post-processing | 30 | Render → sanitize → outline (hover) → bloom → output (tone mapping) → grain → FXAA (lite). |

Test heavy additions with `const LITE = true` and on a real mid-range phone.

## Phone, xBloom and the live app

- **The phone** draws captured sulala.app screens (`SULALA_IMG`, `drawPhone()`, state in `PH`). You can scroll it and tap through it.
- **The live app:** with `SITE.liveSulala: true`, the phone on zya.sa becomes a live iframe of sulala.app (`CAN_FRAME`). It's off by default because sulala.app has to allow it first: remove `X-Frame-Options: DENY`, and add `frame-ancestors 'self' https://zya.sa https://www.zya.sa` to its CSP. Until then the frame would show the browser's "refused to connect" page.
- **xBloom:** `startBrew()` (24) runs the brew demo; the timings are in `PHASES`.

## Accessibility

- **Text version:** the same content as plain HTML. The header links scroll within it.
- **Keyboard:** arrow keys browse, Esc steps back, and the panel is skipped by Tab while closed.
- **Buttons:** every 3D-only action (eject, stop) also has an HTML button. The icon buttons have labels and tooltips.
- **Reduced motion:** honoured, including the day/night fade.
- **Watchdog:** if the room hasn't started after 15 seconds, the boot screen shows contact links and a retry button.

## Traps

- **`rnd()` order:** see "The city". Use a local generator for anything new.
- **Aviation lights count too:** each light takes one `rnd()` for its blink phase, so adding or removing one reshuffles everything laid out after it (Al-Balad, the Corniche). Move lights, don't add them.
- **`</script` inside any JS string** would end the inline script in `dist/index.html`. `build.py` refuses to build if it finds one.
- **Canvas textures and fonts:** labels drawn before a web font arrives use a fallback. Wait for the font (see the list in 02), or redraw when it arrives, as the diplomas do in `upgrade()`.
- **Layers far away flicker.** The depth buffer can't separate surfaces closer than about 10 cm at 300 m, or about 1 m at 1 km (near plane 5 cm, 24-bit depth on most GPUs). Keep layered outside parts well apart, or give the front one `polygonOffset`. The billboard's screen does both. The headless test renderer is more precise than real GPUs, so this flicker won't show in screenshots.
- **New outside objects need day values** (`dayCol` / `dayNum`, or a `day` uniform), or they stay night-coloured in daylight.
- **The panel's close animation:** the window view's small card (`.mini`) slides out to the left. Don't remove `#panel:not(.open){visibility:hidden}`, or closed cards can stay on screen.
- **Blocked autoplay:** browsers only start sound after a click. Start audio from click handlers; anything started otherwise must handle a rejected `play()`.
- **Never reproduce** the KFUPM emblem, real signatures, the verification QR or the ID line on the diplomas.
