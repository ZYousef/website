// src/00-setup.js · Starts loading three.js (served from vendor/three on this site, via the import map in index.html), and the day/night choice, made before anything draws.
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
// three.js and the addons the room uses load in the background while the words, the text version and the résumé viewer get
// going (01, 02), so a slow network or GPU never leaves a visitor stuck on the loading screen (BOOT, 02). 03 waits for them.
const THREE_LOAD = Promise.all([
  import('three'), import('three/addons/geometries/RoundedBoxGeometry.js'), import('three/addons/environments/RoomEnvironment.js'),
  import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
  import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutlinePass.js'),
  import('three/addons/postprocessing/ShaderPass.js'), import('three/addons/postprocessing/OutputPass.js'),
  import('three/addons/utils/BufferGeometryUtils.js'), import('three/addons/renderers/CSS3DRenderer.js'), import('three/addons/shaders/FXAAShader.js'),
]);
THREE_LOAD.catch(() => {}); // (a failure is handled where it's awaited, in 03)
window.__roomUp = true; // the boot watchdog in index.html stands down once this module runs
// Day or night: follows the system's light/dark setting (light = a Jeddah afternoon, dark = the night scene) unless the visitor
// picks one with the ☀/☾ button, which holds for the rest of the visit. t = target (0 night, 1 day), v = where the fade is now.
const lightQ = matchMedia('(prefers-color-scheme: light)');
const DAY = { t: 0, v: 0, pick: null };
try { DAY.pick = sessionStorage.getItem('zya-day'); } catch (e) {}
DAY.t = DAY.v = DAY.pick ? +(DAY.pick === 'day') : +lightQ.matches;
DAY.set = d => { DAY.t = +d; document.body.classList.toggle('day', !!d); }; // the text-only page; the 3D room replaces this with setDay
document.body.classList.toggle('day', !!DAY.t);
lightQ.addEventListener?.('change', e => { if (!DAY.pick) DAY.set(e.matches); });

