# zya.sa · the Jeddah desk

![The desk in Jeddah at dusk: the TV, the lamp, the tapes, the city outside](assets/room/still-night-wide-en.webp)

Yousef Alzahrani's personal site: a live 3D desk in a room in Jeddah, at night or by day (it follows the visitor's light/dark setting). Every object on the desk is a piece of the CV: click it and the camera flies in and a panel opens. The four tapes tell one story in Yousef's voice, in English or Arabic, and the whole site speaks both. A text version carries the same content.

**It's built around the first visit.** A picture of the room is there within about half a second, and everything on it can be clicked already. The live room takes its place as soon as it's ready, at a sharpness the device can keep up. A device that can't run it keeps the picture.

It's plain HTML, CSS and JavaScript, with the parts of [three.js](https://threejs.org) 0.180 that the room uses, all served from the site itself. No framework: one Python script does the building.

## Quick start

You need Python 3. Node.js is for the checks, for making the scripts smaller, and for deploying from the command line.

```bash
npm install           # once: esbuild (scripts a third smaller) and the headless-browser tools
python3 dev.py        # work on it: http://localhost:8000. Edit a file in src/, save, refresh
npm run check         # build into dist/, then load the site in headless Chrome and fail on any error
npm run archive       # build, and pack zya-sa-cloudflare.zip for uploading in the Cloudflare dashboard
npm run deploy        # or build and put it on Cloudflare from here (see "Deploying")
```

`python3 build.py` alone builds the site into `dist/`, also without Node.

## Where things are

```
index.html            the page: the first script (language, day or night, what to fetch), the bar, the buttons, the containers
src/                  the code, in numbered files; files with the same first digit are joined into one script
  01-content.js       ← THE WORDS: bio, links, skills, awards, jobs, the tape story, education, every panel
  01a-arabic.js       ← the same words in Arabic
  01b-interface.js    ← the interface's words, English and Arabic side by side (buttons, hints, labels)
  0*  page.js         the page itself: panels, text version, the still picture and what can be clicked on it, starting up
  1*  base.js         the room: renderer, light and materials, walls, window and desk
  2*  desk.js         the things on the desk, the TV and the tapes, the diplomas, the coffee machine
  3*  live.js         what brings it to life: camera, sound, tape deck, mouse and touch, the frame loop
  4*  city.js         Jeddah outside the window, fetched last
  5*  cv.js           the résumé viewer, fetched when it's opened
  site.css            how the page looks (goes inside index.html); viewer.css: the résumé viewer
assets/               fetched under /a/: fonts, the phone's screens, the résumé's pages, three.js, and room/ (made by the
                      tools: the still pictures, the room's light, its lettering and surfaces, the diplomas)
audio/                the four recordings (chapter-1.mp3 … chapter-4.mp3); audio/ar/ the Arabic ones, same names
public/               served as it is, at the same path: resume.pdf, and _headers (what browsers may keep, for Cloudflare)
dist/                 the built site: this is what goes online
docs/EDITING.md       step-by-step recipes for common changes
docs/ARCHITECTURE.md  how the pieces fit together, and the traps to avoid
CHANGELOG.md          what changed, version by version
tools/                bake (the room's light), stills (the opening pictures), labels (the lettering), smoke (the check), shot
                      (screenshots) and more: each says what it does in its first lines
build.py, dev.py      build the site / serve it while you work
wrangler.jsonc        Cloudflare settings
```

All scripts share one scope: a name defined in an earlier file can be used in a later one, and `build.py` stops when two files use the same one.

## Common changes

| To change… | Go to |
| --- | --- |
| Bio, role, email, links | `src/01-content.js` → `SITE`, `LINKS` |
| Skills, awards, education | `src/01-content.js` → `SKILLS`, `AWARDS`, `EDU` |
| A job (tape panel) | `src/01-content.js` → `JOBS` |
| The tape story | `src/01-content.js` → `STORY`, plus the recordings in `audio/` |
| A project's panel (text, tags, links) | `src/01-content.js` → `ITEMS.<name>` |
| The billboard's ads (the easter egg outside) | `src/01-content.js` → `BILLBOARD` |
| Any of the above in Arabic | `src/01a-arabic.js` → `ARABIC` (same shape as the English) |
| A button, hint or label, in either language | `src/01b-interface.js` → `WORDS` |
| Colours, type, layout of the page | `src/site.css` (the colours are at the top) |
| The diplomas | `tools/diplomas.mjs` → `DIPS` |
| Sound levels | `src/32-lamp-daynight-sound.js` → `LOUD`; the voice: `narrFocus()` in `src/33-deck.js` |
| The résumé | replace `public/resume.pdf` and build |

Words need nothing else. **After changing how the room looks**, its light and its pictures have to be made again (`npm run bake`, `npm run stills`): [docs/EDITING.md](docs/EDITING.md) says when, and has recipes for bigger changes, like adding an object to the desk.

## Before you deploy

1. `npm run check`: builds and runs the smoke test (by night in English, by day in Arabic, every item, the text version, the résumé viewer). It must say `ok` twice.
2. Look at it yourself with `python3 dev.py`: a real browser, a phone if you can, both light and dark, both languages.
3. Deploy.

## Deploying

zya.sa is a Cloudflare Worker with static assets: it serves `dist/`, and there's no code to run. That's free, with unlimited requests. Either way of deploying puts the same files there:

- **In the dashboard:** `npm run archive` makes `zya-sa-cloudflare.zip`. Open the Worker behind zya.sa under Workers & Pages, choose to upload a new version, and drop the zip in.
- **From the command line:** `npx wrangler login` once, then `npm run deploy`. `wrangler.jsonc` names the Worker.

`public/_headers` lets browsers keep everything under `/a/` for good (a file that changes gets a new name), so a second visit fetches almost nothing.

To test a build on the Worker's own software first: `npx wrangler dev`, then `node tools/smoke.mjs http://localhost:8787/`.

The phone on the desk shows captured Sulala screens. Once sulala.app allows being embedded by zya.sa, set `liveSulala: true` in `SITE` and it shows the live app (see `docs/ARCHITECTURE.md`).

**The résumé** is `public/resume.pdf`, served at `zya.sa/resume.pdf`. To update it, replace the file and build: the build also redraws its two pages for the desk and the viewer (needs poppler's `pdftoppm` and `pdftotext`, and Pillow). They stay in English in every language.

## Keeping it maintainable

- **Keep the first visit quick.** `build.py` prints what is sent before the picture shows and before the room does. `docs/ARCHITECTURE.md` starts with what loads when, and why.
- **One change at a time:** run `npm run check`, then commit. Note visible changes in `CHANGELOG.md`.
- **Read the traps first.** Before touching the city, read the list at the end of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): its layout comes from a seeded random sequence, so one more random call in the wrong place rebuilds the skyline differently.
