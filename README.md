# zya.sa · the Jeddah desk

Yousef Alzahrani's personal site: a live 3D desk in a room in Jeddah, at night or by day (it follows the visitor's light/dark setting), in the spirit of felixrieseberg.com. Every object on the desk is a piece of the CV: click it and the camera flies in and a panel opens. The four tapes tell one story in Yousef's voice. A text version carries the same content for anyone who wants it, whose browser has no WebGL, or whose room is slow to load (it takes over after 10 seconds while the room keeps loading). The résumé opens in a viewer where you can highlight it (the highlighter follows the lines of text) and add notes, and it downloads from there in one click.

It's plain HTML, CSS and JavaScript with [three.js](https://threejs.org) 0.180, served from the site itself (`public/vendor/three`). No framework, no bundler: two small Python scripts do the building.

## Quick start

You need Python 3. Node.js is only for the checks and for deploying.

```bash
python3 dev.py        # work on it: http://localhost:8000 — edit a file in src/, save, refresh
python3 build.py      # build the site into dist/ (index.html + audio/)
npm run archive       # build dist/ and create zya-sa-cloudflare.zip for Direct Upload (gitignored)
npm install           # once: the headless-browser tools
npm run check         # build, then load the site in headless Chrome and fail on any error
npm run deploy        # build and publish to Cloudflare (see "Deploying")
```

## Where things are

```
index.html            the page shell: fonts, all the CSS, header, panel, buttons, boot screen, text-version container
src/                  the JavaScript, in numbered files joined in name order into one module
  01-content.js       ← THE WORDS: bio, links, skills, awards, jobs, the tape story, education, every panel
  01a-arabic.js       ← the same words in Arabic (the site follows the visitor's language; a switch in the header)
  01b-interface.js    ← the interface's words, English and Arabic side by side (buttons, hints, labels, the viewer's tools)
  01c-tape-marks.js   ← where the English and Arabic recordings of each tape line up (written by tools/tape_marks.py)
  02-ui.js            panel HTML, the text version, button icons, the loading screen and its fallback to the text version
  02-viewer.js        the résumé viewer (#cv): highlights that follow the lines, notes, downloads; no three.js, so it works in the text version
  03-renderer.js      renderer, auto resolution, the day/night registry, texture helpers
  04-room.js          walls, window, desk, lights
  10–15-*.js          outside: sky, sea, land, buildings, real towers, Al-Balad, Corniche, the fountain, the billboard
  20–24-*.js          desk objects, the CRT and tapes, the diplomas, the xBloom brew
  30–35-*.js          camera, navigation, sound, the tape deck, mouse and touch, the frame loop
assets/sulala.js      captured sulala.app screens for the phone
assets/diploma.js     the university's name in Thuluth, lifted from the photo of the real diploma
audio/                the four chapter recordings (chapter-1.mp3 … chapter-4.mp3); audio/ar/ the Arabic ones, same names
public/               files served as they are, at the same path: resume.pdf (→ zya.sa/resume.pdf), its pages as pictures (the desk, the viewer)
                      and where its words sit (resume-words.json, for the highlighter), both made by build.py from the PDF,
                      and vendor/: three.js (refresh with tools/vendor.py) and pdf-lib (for the viewer's copy with highlights and notes)
dist/                 the built site — this is what you deploy
docs/EDITING.md       step-by-step recipes for common changes
docs/ARCHITECTURE.md  how the pieces fit together, and the traps to avoid
CHANGELOG.md          what changed, version by version
tools/                headless screenshots, the smoke test, archive.py (builds the Cloudflare Direct Upload zip),
                      the diploma-heading extractor, vendor.py (copies three.js in), master_audio.py
                      (masters a tape recording and measures its sync), tape_marks.py (lines the
                      English and Arabic recordings up, for switching language mid-tape)
build.py, dev.py      build the site / serve it while you work
wrangler.jsonc        Cloudflare settings (serves dist/)
```

Each file in `src/` starts with a line saying what it holds. The files share one scope: a name defined in an earlier file can be used in a later one, so keep the numbering order when you add files.

## Common changes

| To change… | Go to |
| --- | --- |
| Bio, role, email, links | `src/01-content.js` → `SITE`, `LINKS` |
| Skills, awards, education | `src/01-content.js` → `SKILLS`, `AWARDS`, `EDU` |
| A job (tape panel) | `src/01-content.js` → `JOBS` |
| The tape story | `src/01-content.js` → `STORY`, plus the recordings in `audio/` |
| A project's panel (text, tags, links) | `src/01-content.js` → `ITEMS.<name>` |
| The diplomas | `src/23-diplomas.js` → `DIPS` |
| Sound levels | `src/32-lamp-daynight-sound.js` → `ROOM`; the voice: `narrFocus()` in `src/33-deck.js` |
| The billboard's ads (the easter egg outside) | `src/01-content.js` → `BILLBOARD` |
| Any of the above in Arabic | `src/01a-arabic.js` → `ARABIC` (same shape as the English) |
| A button, hint or label, in either language | `src/01b-interface.js` → `WORDS` |

Recipes for these and bigger changes, like adding a new object to the desk, are in [docs/EDITING.md](docs/EDITING.md).

## Before you deploy

1. `npm run check`: builds and runs the smoke test (night and day, every item, the text version). It must say `ok` twice.
2. Look at it yourself with `python3 dev.py`: a real browser, a phone if you can, and both light and dark mode (or the ☾/☀ button).
3. Deploy.

## Deploying

The site is static: deploy the `dist/` folder anywhere.

**Cloudflare (free):** requests to static assets are free and unlimited, and the free plan allows 20,000 files of up to 25 MiB each; this site is five files.
- **Command line:** run `npx wrangler login` once, then `npm run deploy`. It uses `wrangler.jsonc`, which serves `dist/`, and gives you a `*.workers.dev` address.
- **No tools:** run `npm run archive` (or `python3 tools/archive.py`) to build `zya-sa-cloudflare.zip` from source, then in the Cloudflare dashboard create a Pages project with Direct Upload and drop the zip (or `dist/`) in.
- **zya.sa:** add it as a custom domain on the project. That's easiest with the domain's DNS on Cloudflare (the free plan is enough).

The phone shows captured Sulala screens. Once sulala.app allows being embedded by zya.sa, set `liveSulala: true` in `SITE` and the phone on zya.sa shows the live app (see `docs/ARCHITECTURE.md`).

**The résumé** is `public/resume.pdf`. The build copies it into `dist/`, so it's served at `zya.sa/resume.pdf`, the same address as before. To update it, replace the file and rebuild: the build also redraws its two pages for the desk folder (`resume-1.webp`, `resume-2.webp`; needs poppler's `pdftoppm` and Pillow). They stay in English in every language.

## Keeping it maintainable

- **Use Git.** `git init`, commit, and push to a private GitHub repo, so every change can be seen and undone. `.gitignore` already skips `node_modules/` and screenshots.
- **One change at a time:** run `npm run check`, then commit.
- **Note visible changes** in `CHANGELOG.md`.
- **Read the traps first.** Before touching the city, read the list at the end of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The city's layout comes from a seeded random sequence, so adding a random call in the wrong place rebuilds the skyline differently.
