'use strict';
// src/00-setup.js · Where the site's files are (asset), small settings kept in the browser (store), and day or night.
// Files are joined by their first digit into one script each (build.py): 0x is the page itself, and works alone; 1x to 5x are
// the 3D room, the city outside it and the résumé viewer, which follow once the page is up. They're plain scripts, so top-level
// names are shared across all of them.
/* ───────────────────────── files ───────────────────────── */
// asset('room/walnut.webp') is the address of assets/room/walnut.webp (index.html's first script defines it, with the names' hashes).
// store(key) reads a setting, store(key, value) keeps it for next time, store(key, null) forgets it
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
/* ───────────────────────── day or night ───────────────────────── */
// It follows the system's light/dark setting (light = a Jeddah afternoon, dark = the blue hour) unless the visitor picks one with
// the sun/moon button, which holds for the rest of the visit. index.html's first script has already put it on <html>, before
// anything drew. t = target (0 night, 1 day), v = where the room's fade between them is now.
const lightQ = matchMedia('(prefers-color-scheme: light)'), DAY = { t: +document.documentElement.classList.contains('day'), v: 0, pick: null };
try { DAY.pick = sessionStorage.getItem('zya-day'); } catch (e) { }
DAY.v = DAY.t;
