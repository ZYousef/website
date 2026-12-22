#!/usr/bin/env node
// Bundle three.js for the room: node tools/vendor.mjs  (npm run vendor), after `npm install three@<version>`; then npm run check.
//
// Out of the box three.js is 690 KB of code in two files, and the addons came in twenty more. The room only needs a small part of
// it, so this packs that part into one file, assets/vendor/three-room.min.js, which is committed: building the site needs no Node.
//   · Only what EXPORTS lists is kept. Need another class in src/? Add its name here and run this again.
//   · Every material in the room is a ShaderMaterial (src/11-materials.js), so three's own materials, lights,
//     shadow maps, environment maps, WebXR, clipping and morph targets are swapped for empty stand-ins (STUBS). Don't use
//     THREE.MeshStandardMaterial and friends in src/: they aren't in the file.
// three-css3d.min.js (the CSS 3D renderer) is only fetched if the live sulala.app frame is ever switched on (src/34-picking.js).
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), three = path.join(root, 'node_modules/three'), out = path.join(root, 'assets/vendor');
const version = JSON.parse(fs.readFileSync(path.join(three, 'package.json'), 'utf8')).version;

const EXPORTS = {
  'renderers/WebGLRenderer.js': ['WebGLRenderer'], 'renderers/WebGLRenderTarget.js': ['WebGLRenderTarget'],
  'scenes/Scene.js': ['Scene'], 'cameras/Camera.js': ['Camera'], 'cameras/PerspectiveCamera.js': ['PerspectiveCamera'],
  'core/Object3D.js': ['Object3D'], 'objects/Group.js': ['Group'], 'objects/Mesh.js': ['Mesh'], 'objects/InstancedMesh.js': ['InstancedMesh'], 'objects/Points.js': ['Points'],
  'core/BufferGeometry.js': ['BufferGeometry'], 'core/BufferAttribute.js': ['BufferAttribute', 'Float32BufferAttribute'], 'core/InstancedBufferAttribute.js': ['InstancedBufferAttribute'],
  'geometries/BoxGeometry.js': ['BoxGeometry'], 'geometries/PlaneGeometry.js': ['PlaneGeometry'], 'geometries/CylinderGeometry.js': ['CylinderGeometry'], 'geometries/ConeGeometry.js': ['ConeGeometry'],
  'geometries/SphereGeometry.js': ['SphereGeometry'], 'geometries/CircleGeometry.js': ['CircleGeometry'], 'geometries/TorusGeometry.js': ['TorusGeometry'], 'geometries/LatheGeometry.js': ['LatheGeometry'],
  'geometries/TubeGeometry.js': ['TubeGeometry'], 'geometries/ExtrudeGeometry.js': ['ExtrudeGeometry'], 'geometries/ShapeGeometry.js': ['ShapeGeometry'],
  'extras/core/Shape.js': ['Shape'], 'extras/core/Path.js': ['Path'], 'extras/curves/CatmullRomCurve3.js': ['CatmullRomCurve3'], 'extras/curves/QuadraticBezierCurve3.js': ['QuadraticBezierCurve3'],
  'materials/ShaderMaterial.js': ['ShaderMaterial'], 'textures/Texture.js': ['Texture'], 'textures/CanvasTexture.js': ['CanvasTexture'], 'textures/DataTexture.js': ['DataTexture'],
  'math/Vector2.js': ['Vector2'], 'math/Vector3.js': ['Vector3'], 'math/Vector4.js': ['Vector4'], 'math/Matrix4.js': ['Matrix4'], 'math/Quaternion.js': ['Quaternion'], 'math/Euler.js': ['Euler'],
  'math/Color.js': ['Color'], 'math/Box3.js': ['Box3'], 'math/MathUtils.js': ['MathUtils'], 'core/Raycaster.js': ['Raycaster'],
  'constants.js': ['BackSide', 'FrontSide', 'DoubleSide', 'AdditiveBlending', 'CustomBlending', 'NormalBlending', 'NoBlending', 'AddEquation', 'OneFactor', 'ZeroFactor', 'OneMinusSrcAlphaFactor', 'OneMinusSrcColorFactor', 'SrcAlphaFactor', 'HalfFloatType', 'UnsignedByteType', 'RGBAFormat', 'RedFormat',
    'RepeatWrapping', 'ClampToEdgeWrapping', 'LinearFilter', 'NearestFilter', 'LinearMipmapLinearFilter', 'SRGBColorSpace', 'LinearSRGBColorSpace', 'NoColorSpace', 'CustomToneMapping', 'NoToneMapping', 'LessEqualDepth', 'EqualDepth'],
};
const STUBS = {
  'webxr/WebXRManager.js': `export class WebXRManager { constructor() { this.enabled = this.isPresenting = this.cameraAutoUpdate = false; } addEventListener() {} removeEventListener() {} setAnimationLoop() {} dispose() {} updateCamera() {} getCamera() {} hasDepthSensing() { return false; } getDepthSensingMesh() { return null; } getEnvironmentBlendMode() {} getFoveation() {} setFoveation() {} }`,
  'webgl/WebGLShadowMap.js': `export function WebGLShadowMap() { this.enabled = false; this.autoUpdate = true; this.needsUpdate = false; this.type = 1; this.render = () => {}; }`,
  'webgl/WebGLCubeUVMaps.js': `export function WebGLCubeUVMaps() { return { get: t => t, dispose() {} }; }`,
  'webgl/WebGLCubeMaps.js': `export function WebGLCubeMaps() { return { get: t => t, dispose() {} }; }`,
  'webgl/WebGLMorphtargets.js': `export function WebGLMorphtargets() { return { update() {} }; }`,
  'webgl/WebGLClipping.js': `export function WebGLClipping() { this.uniform = { value: null, needsUpdate: false }; this.numPlanes = this.numIntersection = 0; this.init = () => false; this.beginShadows = this.endShadows = this.setGlobalState = this.setState = () => {}; }`,
  'webgl/WebGLLights.js': `export function WebGLLights() { const a = []; return { setup() {}, setupView() {}, state: { version: 0, directional: a, point: a, spot: a, spotLightMap: a, rectArea: a, hemi: a, directionalShadowMap: a, pointShadowMap: a, spotShadowMap: a, numSpotLightShadowsWithMaps: 0, numLightProbes: 0 } }; }`,
  'webgl/WebGLMaterials.js': `export function WebGLMaterials() { return { refreshFogUniforms() {}, refreshMaterialUniforms(u, m) { m.uniformsNeedUpdate = false; } }; }`,
  'webgl/WebGLUniformsGroups.js': `export function WebGLUniformsGroups() { return { update() {}, bind() {}, dispose() {} }; }`,
  'webgl/WebGLBackground.js': `import { Color } from '../../math/Color.js'; import { getUnlitUniformColorSpace } from '../shaders/UniformsUtils.js'; const rgb = { r: 0, g: 0, b: 0 };
    export function WebGLBackground(renderer, cubemaps, cubeuvmaps, state, objects, alpha, premultipliedAlpha) { const c = new Color(0x000000); let a = alpha === true ? 0 : 1; const set = () => { c.getRGB(rgb, getUnlitUniformColorSpace(renderer)); state.buffers.color.setClear(rgb.r, rgb.g, rgb.b, a, premultipliedAlpha); };
      return { getClearColor: () => c, setClearColor(v, al = 1) { c.set(v); a = al; set(); }, getClearAlpha: () => a, setClearAlpha(v) { a = v; set(); }, addToRenderList() {}, dispose() {},
        render() { set(); if (renderer.autoClear) { state.buffers.depth.setTest(true); state.buffers.depth.setMask(true); state.buffers.color.setMask(true); renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil); } } }; }`,
  'shaders/ShaderLib.js': `export const ShaderLib = {};`,
  'shaders/UniformsLib.js': `export const UniformsLib = {};`,
};
// Small changes to three's own code: [file, what it says, what it should say]. three.js makes a new shader program for a material
// that's see-through or seen from both sides, although only its own materials care; the room's few shaders do the same either way,
// and every program less is time the graphics chip doesn't need before the room can show.
const PATCHES = [
  ['webgl/WebGLPrograms.js', 'opaque: material.transparent === false && material.blending === NormalBlending && material.alphaToCoverage === false,', 'opaque: false,'],
  ['webgl/WebGLPrograms.js', 'doubleSided: material.side === DoubleSide,', 'doubleSided: false,'],
  ['webgl/WebGLPrograms.js', 'flipSided: material.side === BackSide,', 'flipSided: false,'],
];
const CHUNKS = ['common', 'tonemapping_pars_fragment', 'tonemapping_fragment', 'colorspace_pars_fragment', 'colorspace_fragment']; // the shader snippets still used by name
const glsl = s => s.replace(/\/\* glsl \*\/\s*`(.*?)`/sg, (_, p) => JSON.stringify(p.trim().replace(/\r/g, '').replace(/[ \t]*\/\/.*\n/g, '\n').replace(/[ \t]*\/\*[\s\S]*?\*\//g, '').replace(/\n{2,}/g, '\n')));
const slim = {
  name: 'slim-three', setup(b) {
    b.onResolve({ filter: /^@three\// }, a => ({ path: path.join(three, 'src', a.path.slice(7)) }));
    b.onLoad({ filter: /node_modules\/three\/src\/.*\.js$/ }, a => {
      const rel = a.path.split('three/src/renderers/')[1] || ''; const at = path.dirname(a.path);
      if (STUBS[rel]) return { contents: STUBS[rel], loader: 'js', resolveDir: at };
      if (rel === 'shaders/ShaderChunk.js') return { contents: CHUNKS.map(c => `import ${c} from './ShaderChunk/${c}.glsl.js';`).join('\n') + `\nexport const ShaderChunk = { ${CHUNKS.join(', ')} };`, loader: 'js', resolveDir: at };
      let js = fs.readFileSync(a.path, 'utf8'); for (const [f, from, to] of PATCHES) if (f === rel) { if (!js.includes(from)) throw new Error(`three.js changed ${f}, check PATCHES: ${from}`); js = js.replace(from, to); }
      return { contents: a.path.endsWith('.glsl.js') ? glsl(js) : js, loader: 'js', resolveDir: at };
    });
  },
};
const banner = { js: `/* three.js r${version.split('.')[1]} (MIT, threejs.org/license), trimmed for zya.sa by tools/vendor.mjs */` };
const size = f => { const b = fs.readFileSync(f); return `${(b.length / 1024).toFixed(0)} KB, ${(zlib.brotliCompressSync(b).length / 1024).toFixed(0)} KB compressed`; };
const missing = Object.keys(STUBS).filter(f => !fs.existsSync(path.join(three, 'src/renderers', f))); if (missing.length) throw new Error('three.js moved these files, check STUBS: ' + missing.join(', '));
// Both files are plain scripts: three-room.min.js makes the global THREE that src/ uses, three-css3d.min.js borrows from it.
const borrow = { name: 'borrow-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'borrow' })); b.onLoad({ filter: /.*/, namespace: 'borrow' }, () => ({ contents: 'export const { Matrix4, Object3D, Quaternion, Vector3 } = globalThis.THREE;', loader: 'js' })); } };
const opts = { bundle: true, minify: true, format: 'iife', target: 'es2021', legalComments: 'none', banner, logLevel: 'warning' };
await build({ ...opts, globalName: 'THREE', stdin: { contents: Object.entries(EXPORTS).map(([f, n]) => `export { ${n.join(', ')} } from '@three/${f}';`).join('\n'), resolveDir: root }, plugins: [slim], define: { __THREE_DEVTOOLS__: 'undefined' }, outfile: path.join(out, 'three-room.min.js') });
await build({ ...opts, globalName: 'THREE_CSS3D', stdin: { contents: `export { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';`, resolveDir: root }, plugins: [borrow], outfile: path.join(out, 'three-css3d.min.js') });
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(out, 'three-LICENSE'));
console.log(`three.js ${version} → assets/vendor/three-room.min.js (${size(path.join(out, 'three-room.min.js'))}), three-css3d.min.js (${size(path.join(out, 'three-css3d.min.js'))})`);
