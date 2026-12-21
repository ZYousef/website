"""The light in the room, followed around by Blender's Cycles. tools/bake.mjs runs this inside Blender and hands it the shapes:
    python tools/bake.py <folder with room.json, points.f32, tris.u32> <assets/room> full|quick

Four lights, each by itself, so that the page can still switch and fade them (LIGHT in src/11-materials.js puts them together):
  0 the desk lamp: a small bulb inside the lamp's shade, with everything it bounces off
  1 the window: the sky's light coming in through the opening, bounces included
  2 the sun: only what stands in its way; the lattice it comes through is drawn by the shader
  3 how open a place is (ambient occlusion, up to 30 cm away)
They're worked out for every corner of every shape (light.bin), and finely for the three big flat surfaces, the wall, the sill and
the desk top (light.png, then .avif and .webp: a grey picture per light, side by side).
"""
import gzip, json, math, pathlib, sys, time
import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out, mode = pathlib.Path(argv[0]), pathlib.Path(argv[1]), (argv[2:] or ['full'])[0]
Q = 1 / 8 if mode == 'quick' else 1
meta = json.loads((src / 'room.json').read_text())
pts = np.fromfile(src / 'points.f32', np.float32).reshape(-1, 9)
tris = np.fromfile(src / 'tris.u32', np.uint32).reshape(-1, 3)
W, D = meta['win'], meta['desk']
SUN = (-.7204, .5003, .4803)  # towards the sun: the same as in lattice(), src/11-materials.js

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 5; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
sc.cycles.sample_clamp_indirect = 3; sc.cycles.use_adaptive_sampling = False
sc.world = bpy.data.worlds.new('dark'); sc.world.use_nodes = True
next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = 0
sc.world.light_settings.distance = .3


def material(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    build(t, t.nodes.new, lambda a, b: t.links.new(a, b)); return m


def plain(t, new, link, through=0):
    o, d, a = new('ShaderNodeOutputMaterial'), new('ShaderNodeBsdfDiffuse'), new('ShaderNodeAttribute')
    a.attribute_name = 'alb'; link(a.outputs['Color'], d.inputs['Color'])
    if not through: return link(d.outputs[0], o.inputs[0])
    mix, tr = new('ShaderNodeMixShader'), new('ShaderNodeBsdfTransparent')
    mix.inputs[0].default_value = through; link(d.outputs[0], mix.inputs[1]); link(tr.outputs[0], mix.inputs[2]); link(mix.outputs[0], o.inputs[0])


def shape(name, co, no, tri, mats, which=None, alb=None):
    me = bpy.data.meshes.new(name); n, m = len(co), len(tri)
    me.vertices.add(n); me.vertices.foreach_set('co', co.astype(np.float32).ravel())
    me.loops.add(m * 3); me.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel())
    me.polygons.add(m); me.polygons.foreach_set('loop_start', np.arange(0, m * 3, 3, dtype=np.int32))
    for x in mats: me.materials.append(x)
    if which is not None: me.polygons.foreach_set('material_index', which.astype(np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(m, bool))
    if no is not None: me.normals_split_custom_set_from_vertices(no.astype(float).tolist())
    if alb is not None:
        a = me.attributes.new('alb', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[alb, np.ones(n)].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o


# The room, every point a hair off its surface, so that the two sides of a thin sheet don't sit in each other. The outer walls,
# the floor and the ceiling are an object of their own: the sun comes through a window in one of them that isn't there.
pos, nor, alb = pts[:, :3], pts[:, 3:6], np.clip(pts[:, 6:9], .02, .85)
co = pos + nor * .0003
# and pulled up to 2 mm towards the middle of its own triangles: where one thing stands on another, its lowest points would
# otherwise lie in the surface they touch, some lit and some not
mid = pos[tris].mean(1); pull, cnt = np.zeros_like(pos), np.zeros(len(pos)); np.add.at(pull, tris.ravel(), np.repeat(mid, 3, 0)); np.add.at(cnt, tris.ravel(), 1)
pull = pull / np.maximum(cnt, 1)[:, None] - pos; pull -= nor * (pull * nor).sum(1, keepdims=True); far = np.linalg.norm(pull, axis=1); spot = co + pull * (np.minimum(.002, far * .25) / np.maximum(far, 1e-6))[:, None]
thin = np.zeros(len(tris)); at = 0; spans = []
for m in meta['meshes']:
    a = int(m['tris'])
    spans.append((at, at + a))
    if m['lattice'] and m['flat']: thin[at:at + a] = 1
    at += a
shell = ((np.abs(pos[tris][:, :, 0]) > 2.19).all(1)) | ((pos[tris][:, :, 1] > 2.99).all(1)) | ((pos[tris][:, :, 1] < .01).all(1))
room = shape('room', spot, nor, tris[~shell], [material('plain', plain), material('lattice', lambda *a: plain(*a, through=.5))], thin[~shell], alb)
walls = shape('walls', spot, nor, tris[shell], [room.data.materials[0]], None, alb)
back = shape('back', np.array([[-2.2, 0, 3.4], [2.2, 0, 3.4], [2.2, 3, 3.4], [-2.2, 3, 3.4]]), None, np.array([[0, 2, 1], [0, 3, 2]]), [room.data.materials[0]], None, np.full((4, 3), .3))

# the lights
bulb = bpy.data.lights.new('bulb', 'POINT'); bulb.energy = .16 * 4 * math.pi ** 2; bulb.shadow_soft_size = .013  # (as bright as the page's guess: .16 / distance²)
lamp = bpy.data.objects.new('lamp', bulb); lamp.location = meta['lamp'][0]; sc.collection.objects.link(lamp)
vent = bpy.data.lights.new('vent', 'POINT'); vent.energy = .05 * 4 * math.pi ** 2; vent.shadow_soft_size = .03  # what gets out through the top of the shade, up the wall
top = bpy.data.objects.new('top', vent); top.location = np.array(meta['lamp'][0]) - np.array(meta['lamp'][1]) * .115 + np.array([0, .02, -.02]); sc.collection.objects.link(top)
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = math.pi; sun.angle = math.radians(1.6)
sunO = bpy.data.objects.new('sun', sun); sc.collection.objects.link(sunO)
from mathutils import Vector
sunO.rotation_mode = 'QUATERNION'; sunO.rotation_quaternion = Vector(SUN).to_track_quat('Z', 'Y')


def skyM(t, new, link):  # the light through the window: full from the sky, less from the city below the horizon
    o, e, g, s, r = (new(k) for k in ('ShaderNodeOutputMaterial', 'ShaderNodeEmission', 'ShaderNodeNewGeometry', 'ShaderNodeSeparateXYZ', 'ShaderNodeMapRange'))
    link(g.outputs['Incoming'], s.inputs[0]); link(s.outputs[1], r.inputs[0]); link(r.outputs[0], e.inputs[1]); link(e.outputs[0], o.inputs[0])
    for i, v in zip((1, 2, 3, 4), (.15, -.1, .35, 1)): r.inputs[i].default_value = v


z = W['WZ'] - W['WTH'] - .004
sky = shape('sky', np.array([[-W['WX'], W['WB'], z], [W['WX'], W['WB'], z], [W['WX'], W['WT'], z], [-W['WX'], W['WT'], z]]), None, np.array([[0, 1, 2], [0, 2, 3]]), [material('sky', skyM)])

# the three flat surfaces, as sheets just above the real ones that nothing else can see: u to the right, v up (the wall) or towards you
sheets = {}
for name, (x, y, w, h) in meta['flats']:
    up = {'wall': W['WZ'], 'sill': W['WB'] + .0125, 'desk': D}[name] + .0006
    c = np.array([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], float)
    co4 = np.c_[c, np.full(4, up)] if name == 'wall' else np.c_[c[:, 0], np.full(4, up), c[:, 1]]
    img = bpy.data.images.new(name, 8, 8, float_buffer=True, is_data=True)

    def build(t, new, link, img=img):
        o, d, i = new('ShaderNodeOutputMaterial'), new('ShaderNodeBsdfDiffuse'), new('ShaderNodeTexImage'); i.image = img; link(d.outputs[0], o.inputs[0]); t.nodes.active = i; i.select = True
    s = shape(name, co4, None, np.array([[0, 1, 2], [0, 2, 3]] if name == 'wall' else [[0, 2, 1], [0, 3, 2]]), [material(name, build)])
    uv = s.data.uv_layers.new(name='uv'); q = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32)
    uv.uv.foreach_set('vector', q[np.array([l.vertex_index for l in s.data.loops])].ravel())
    for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(s, 'visible_' + k, False)
    sheets[name] = (s, img)


def bake(o, kind, samples):
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; sc.cycles.samples = max(8, int(samples * Q))
    if kind == 'AO': bpy.ops.object.bake(type='AO')
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'} if kind == 'ALL' else {kind})


def picture(name, kind, w, h, samples):  # one light on one of the sheets, row 0 at the bottom
    o, img = sheets[name]; img.scale(w, h); bake(o, kind, samples); v = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(v); return grey(v.reshape(h, w, 4))


def blur(a, s):
    r = int(3 * s + .5); k = np.exp(-(np.arange(-r, r + 1) / s) ** 2 / 2); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), ax, a)
    return a


def resize(a, w, h):  # smooth, for making a small picture bigger
    y = np.clip((np.arange(h) + .5) * a.shape[0] / h - .5, 0, a.shape[0] - 1); x = np.clip((np.arange(w) + .5) * a.shape[1] / w - .5, 0, a.shape[1] - 1)
    y0, x0 = np.minimum(y.astype(int), a.shape[0] - 2), np.minimum(x.astype(int), a.shape[1] - 2); fy, fx = (y - y0)[:, None], (x - x0)[None]
    return (a[y0][:, x0] * (1 - fx) + a[y0][:, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1][:, x0] * (1 - fx) + a[y0 + 1][:, x0 + 1] * fx) * fy


def light(c):  # leave only light c on
    lamp.hide_render = top.hide_render = c != 0; sky.hide_render = c != 1; sunO.hide_render = c != 2; walls.hide_render = back.hide_render = c == 2


KIND = ['ALL', 'ALL', 'DIRECT', 'AO']
grey = lambda a: a[..., 0] * .5 + a[..., 1] * .38 + a[..., 2] * .12
TILES = [('desk', 0, 1024, 406), ('desk', 2, 768, 304), ('desk', 1, 512, 203), ('desk', 3, 512, 203), ('wall', 0, 768, 398), ('wall', 1, 256, 132), ('wall', 2, 384, 199), ('wall', 3, 384, 199),
         ('sill', 0, 1024, 108), ('sill', 1, 512, 54), ('sill', 2, 512, 54), ('sill', 3, 512, 54)]
t0 = time.time(); val = np.zeros((len(pts), 4), np.float32); tiles = {}
for c in range(4):
    light(c); sc.render.bake.target = 'VERTEX_COLORS'
    for o, f in ((room, ~shell), (walls, shell)):
        if c == 2 and o is walls: continue
        a = o.data.color_attributes.get('out') or o.data.color_attributes.new('out', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a
        bake(o, KIND[c], [500, 400, 48, 200][c]); v = np.empty(len(pts) * 4, np.float32); o.data.color_attributes['out'].data.foreach_get('color', v)
        used = np.unique(tris[f]); val[used, c] = grey(v.reshape(-1, 4))[used]
    print(f'light {c}: corners {time.time() - t0:.0f} s', flush=True)
    sc.render.bake.target = 'IMAGE_TEXTURES'; sc.render.bake.margin = 0
    for name, ch, w, h in TILES:
        if ch != c: continue
        if c == 2: a = picture(name, 'DIRECT', w, h, 40)
        elif c == 3: a = blur(picture(name, 'AO', w, h, 160), .7)
        else:  # straight from the light finely, by way of other things coarsely: that part is soft, and needs many more rays
            k = 4 if c == 0 else 2; lw, lh = max(48, w // k), max(24, h // k)
            a = blur(picture(name, 'DIRECT', w, h, 40 if c == 0 else 64), .6) + resize(blur(picture(name, 'INDIRECT', lw, lh, 700), 1), w, h)
        tiles[name, c] = a
    print(f'light {c}: surfaces {time.time() - t0:.0f} s', flush=True)
# A corner that sits inside another object (a plate's edge in its frame, a post in the desk) saw only darkness, and would draw a dark
# wedge up to the next one: it takes after its neighbours instead, half as bright.
hid = val[:, 3] < .05; e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]).astype(np.int64); e = np.concatenate([e, e[:, ::-1]])
known = ~hid; fill = np.where(hid[:, None], 0, val)
for _ in range(12):
    k = known[e[:, 1]] & ~known[e[:, 0]]
    if not k.any(): break
    s, m = np.zeros_like(fill), np.zeros(len(pts)); np.add.at(s, e[k, 0], fill[e[k, 1]]); np.add.at(m, e[k, 0], 1); new = m > 0; fill[new] = s[new] / m[new, None]; known |= new
val = np.where(hid[:, None], fill * [.5, .5, .5, .6], val)
if (out.parent.parent / 'rev').is_dir(): np.savez(out.parent.parent / 'rev' / 'bake.npz', # (everything as it came out, for looking into)
          val=val, **{f'{n}_{c}': t for (n, c), t in tiles.items()})

# ── what the page gets ──
# The numbers go from 0 to 1 as square roots (dark places need the finer steps) of K, the brightest value kept of each light.
SCALE = np.array([1, 3, 1, 1.])  # (the window's light as bright as the page's own guess of it)
K = np.array([2.2, 1.6, 1, 1.])
enc = lambda a, c: np.sqrt(np.clip(a * SCALE[c] / K[c], 0, 1))
atlas_w, pad = 1024, 4


def solid(name, c, a):  # nothing dark from inside the window's hole or from under an object bleeds out: fill those from around them
    h, w = a.shape; x0, y0, sw, sh = dict((n, r) for n, r in meta['flats'])[name]
    if name != 'wall': return a
    xs, ys = x0 + (np.arange(w) + .5) / w * sw, y0 + (np.arange(h) + .5) / h * sh; hole = (np.abs(xs)[None] < W['WX'] + sw / w) & (ys[:, None] > W['WB'] - sh / h) & (ys[:, None] < W['WT'] + sh / h); a = np.where(hole, 0, a); k = (~hole).astype(float)
    s, n = blur(a, 5), blur(k, 5); far = (a.sum() / k.sum()); return np.where(hole, np.where(n > 1e-3, s / np.maximum(n, 1e-3), far), a)


boxes = [(n, c, w, h) for n, c, w, h in TILES]; place = {}; free = [[0, 0, atlas_w]]  # shelves: rows of tiles, each as high as its first
for n, c, w, h in sorted(boxes, key=lambda b: -b[3]):
    for sh in free:
        if sh[3:] and sh[2] >= w + pad and sh[3] >= h: place[n, c] = (atlas_w - sh[2], sh[1]); sh[2] -= w + pad; break
    else:
        top_y = max([sh[1] + sh[3] + pad for sh in free if sh[3:]] or [0]); free.append([0, top_y, atlas_w - w - pad, h]); place[n, c] = (0, top_y)
H = max(place[n, c][1] + h for n, c, w, h in boxes); H += -H % 4; img = np.zeros((H, atlas_w), np.float32); t = []
for n, c, w, h in boxes:
    x, y = place[n, c]; a = enc(solid(n, c, tiles[n, c]), c); q = np.pad(a, pad // 2, 'edge'); yy, xx = max(0, y - pad // 2), max(0, x - pad // 2); q = q[yy - (y - pad // 2):, xx - (x - pad // 2):]; q = q[:H - yy, :atlas_w - xx]
    img[yy:yy + q.shape[0], xx:xx + q.shape[1]] = q; img[y:y + h, x:x + w] = a
    t.append([['wall', 'sill', 'desk'].index(n), c, *(round(float(v), 6) for v in (x / atlas_w, y / H, w / atlas_w, h / H))])
im = bpy.data.images.new('light', atlas_w, H, is_data=True); im.pixels.foreach_set(np.dstack([img, img, img, np.ones_like(img)]).ravel())
im.file_format = 'PNG'; im.save(filepath=str(src / 'light.png'))  # (tools/encode.py makes light.avif and light.webp of it)

# (each light in no more steps than the eye can tell apart between two corners: it packs to half the size)
n = len(pts); STEPS = [127, 63, 31, 63]; u = np.stack([np.round(np.round(enc(val[:, c], c) * s)) for c, s in enumerate(STEPS)]).astype(np.uint8); at = 0; g = {}
for m in meta['meshes']: g[m['key']] = [at, m['n'], m['sum']]; at += m['n']
head = json.dumps({'n': n, 'k': K.tolist(), 's': STEPS, 'g': g, 't': t}, separators=(',', ':')).encode()
steps = np.diff(np.c_[np.zeros((4, 1), np.uint8), u].astype(int), axis=1).astype(np.uint8).tobytes()
(out / 'light.bin').write_bytes(gzip.compress(head + b'\n' + steps, 9, mtime=0))
print(f'light.bin {(out / "light.bin").stat().st_size / 1024:.0f} KB, light.png {atlas_w} x {H}, {time.time() - t0:.0f} s')
