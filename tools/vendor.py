#!/usr/bin/env python3
"""Copy the three.js files the room uses from node_modules/three into public/vendor/three, keeping their paths, so the site
serves them itself (the import map in index.html points there). Run it after `npm install three@<version>` to update three.js,
then check the room (npm run check). The list is the addons imported in src/00-setup.js plus the files those import in turn;
if you import another addon there, add it (and anything it imports with a relative path) below.
"""
import pathlib, shutil
FILES = ['LICENSE', 'build/three.module.min.js', 'build/three.core.min.js'] + ['examples/jsm/' + f for f in [
    'environments/RoomEnvironment.js', 'geometries/RoundedBoxGeometry.js', 'utils/BufferGeometryUtils.js', 'renderers/CSS3DRenderer.js',
    'postprocessing/EffectComposer.js', 'postprocessing/MaskPass.js', 'postprocessing/OutlinePass.js', 'postprocessing/OutputPass.js',
    'postprocessing/Pass.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js',
    'shaders/CopyShader.js', 'shaders/FXAAShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js']]
root = pathlib.Path(__file__).resolve().parent.parent
src, dst = root / 'node_modules' / 'three', root / 'public' / 'vendor' / 'three'
for f in FILES:
    (dst / f).parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src / f, dst / f)
import json; print('three.js', json.loads((src / 'package.json').read_text())['version'], '→ public/vendor/three,', len(FILES), 'files')
