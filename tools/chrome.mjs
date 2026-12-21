// A Chrome for the tools that draw or check the site (stills, diplomas, bake, smoke, shot, review): openChrome({ gl: true }) gives one
// that can also draw the 3D room without a graphics card. CHROME can name the program; otherwise the usual places are tried.
import fs from 'fs'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright')); }
const PLACES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
export async function openChrome({ gl = false, args = [] } = {}) {
  const executablePath = PLACES.find(p => p && fs.existsSync(p)); if (!executablePath) throw new Error('No Chrome found: set CHROME to its path');
  return chromium.launch({ executablePath, args: [...(gl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : []), ...args] });
}
