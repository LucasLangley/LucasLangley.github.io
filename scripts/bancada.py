"""A bancada do site: modela os objetos no Blender e grava neles a luz do Cycles.

  blender -b -P scripts/bancada.py -- --previa casamy,retrato   (imagens pequenas em rascunhos/bancada)
  blender -b -P scripts/bancada.py -- --gravar                  (public/cena/: bancada.glb e as camadas de luz)
  opções: --lado 1024 (textura menor, para teste), --amostras 64, --fios 10, --gpu

Medidas em metros. X corre ao longo da bancada, Y vai para a parede, Z sobe.
A luz sai em seis camadas em tons de cinza (LAYERS). O site soma as camadas e dá a cor de cada uma,
então a hora do dia muda com a rolagem sem recalcular nada.
"""
import sys
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default=None):
    return argv[argv.index('--' + name) + 1] if '--' + name in argv else default


ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/cena'
DRAFT = ROOT / 'rascunhos/bancada'
SIDE = int(opt('lado', '2048'))
LAYERS = ['ceu', 'manha', 'tarde', 'quadro', 'mesa', 'telas']
# Onde cada cena fica na bancada. Mantenha igual a STATIONS em src/stage.ts.
CASAMY, CARIDLE, RETRATO, CONTY, RPG, CONTATO = 0.0, 1.55, 3.15, 4.7, 6.15, 7.6
LEFT, RIGHT, WALL, EDGE, TOP = -2.2, 9.8, .42, -.46, 2.1

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(opt('amostras', '64'))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .03
scene.render.threads_mode = 'FIXED'
scene.render.threads = int(opt('fios', '10'))
if '--gpu' in argv:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    scene.cycles.device = 'GPU'
scene.view_settings.view_transform = 'AgX'
scene.world = bpy.data.worlds.new('Mundo')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0

# ------------------------------------------------------------------ materiais


def rgb(h):
    return [((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)] + [1]


mats = {}


def mat(name, color='ffffff', rough=.6, metal=0., glow=0.):
    if name not in mats:
        m = mats[name] = bpy.data.materials.new(name)
        m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF'].inputs
        p['Base Color'].default_value, p['Roughness'].default_value, p['Metallic'].default_value = rgb(color), rough, metal
        if glow:
            p['Emission Color'].default_value, p['Emission Strength'].default_value = rgb(color), glow
    return mats[name]


BLACK = mat('preto', '1b1c1e', .42)
RUBBER = mat('borracha', '232427', .8)
ALU = mat('aluminio', 'b4b6b8', .34, .9)
BRASS = mat('latao', 'a88a52', .3, 1)
PAPER = mat('papel', 'eae7df', .92)
KRAFT = mat('kraft', 'b2946a', .92)
CERAMIC = mat('ceramica', '3a4a45', .3)
WALLM = mat('parede', 'cfcdc6', .95)
WOOD = mat('madeira', '6a4a34', .46)
NAVY, SLATE, TAUPE = mat('pasta-a', '2c3a43', .8), mat('pasta-b', '46545a', .8), mat('pasta-c', '6b5d4c', .8)
SHADE = mat('cupula', '22302c', .35)



def grain(m):
    """Veio de nogueira: ruído esticado no comprimento, com faixas largas e poros finos."""
    n, l = m.node_tree.nodes, m.node_tree.links
    uv = n.new('ShaderNodeUVMap')
    uv.uv_map = 'UVMap'

    def noise(sx, sy, detail, warp=0.):
        k, t = n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')
        k.inputs['Scale'].default_value = (sx, sy, 1)
        l.new(uv.outputs[0], k.inputs[0])
        l.new(k.outputs[0], t.inputs['Vector'])
        t.inputs['Detail'].default_value, t.inputs['Distortion'].default_value, t.inputs['Roughness'].default_value = detail, warp, .62
        return t.outputs['Fac']

    def mix(a, b, f):
        k = n.new('ShaderNodeMix')
        k.inputs['Factor'].default_value = f
        l.new(a, k.inputs['A'])
        l.new(b, k.inputs['B'])
        return k.outputs['Result']
    broad, fine, pore = noise(1.5, 9, 6, 1.4), noise(5, 90, 8, .5), noise(26, 420, 3)
    ramp = n.new('ShaderNodeValToRGB')
    l.new(mix(mix(broad, fine, .42), pore, .22), ramp.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = .36, rgb('38261a'), .66, rgb('9a7352')
    k = e.new(.5)
    k.color = rgb('6b4a33')
    l.new(ramp.outputs[0], n['Principled BSDF'].inputs['Base Color'])


grain(WOOD)

# --------------------------------------------------------------------- peças

things = []  # tudo o que recebe a luz gravada


def link(o, parent=None):
    if o.name not in scene.collection.objects:
        scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def empty(name, x=0, y=0, z=0, turn=0, tilt=0, parent=None):
    o = link(bpy.data.objects.new(name, None), parent)
    o.location, o.rotation_euler = (x, y, z), (radians(tilt), 0, radians(turn))
    return o


def finish(bm, name, material, parent, pos=(0, 0, 0), rot=(0, 0, 0), smooth=35, bake=True):
    d = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(d)
    bm.free()
    d.materials.append(material)
    o = link(bpy.data.objects.new(name, d), parent)
    o.location, o.rotation_euler = pos, [radians(a) for a in rot]
    d.shade_smooth()
    d.set_sharp_from_angle(angle=radians(smooth))
    if bake:
        things.append(o)
    return o


def slab(name, w, h, d, material, parent=None, pos=(0, 0, 0), r=.004, edge=.0015, rot=(0, 0, 0), corner=5, bake=True):
    """Chapa de cantos redondos: w em X, h em Z, d em Y. `r` é o canto, `edge` o friso."""
    bm = bmesh.new()
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    pts = [(sx * (w / 2 - r) + r * cos(a), sz * (h / 2 - r) + r * sin(a))
           for sx, sz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi))
           for a in [a0 + pi / 2 * k / corner for k in range(corner + 1)]]
    e = min(edge, d / 2 - 1e-5)
    rings = []
    steps = ((-d / 2, e), (-d / 2 + e * .3, e * .3), (-d / 2 + e, 0), (d / 2 - e, 0), (d / 2 - e * .3, e * .3), (d / 2, e))
    for y, inset in steps if corner > 2 else (steps[0], steps[2], steps[3], steps[5]):
        fx, fz = (w / 2 - inset) / (w / 2), (h / 2 - inset) / (h / 2)
        rings.append([bm.verts.new((x * fx, y, z * fz)) for x, z in pts])
    n = len(pts)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1][::-1])
    return finish(bm, name, material, parent, pos, rot, bake=bake)


def flat(name, w, d, h, material, parent=None, pos=(0, 0, 0), r=.004, edge=.0015, turn=0, corner=5, bake=True):
    """A mesma chapa, deitada: w em X, d em Y, h em Z."""
    o = slab(name, w, d, h, material, parent, pos, r, edge, corner=corner, bake=bake)
    o.data.transform(Matrix.Rotation(-pi / 2, 4, 'X'))
    o.rotation_euler = (0, 0, radians(turn))
    return o


def lathe(name, profile, material, parent=None, pos=(0, 0, 0), rot=(0, 0, 0), seg=40, smooth=40, bake=True):
    bm = bmesh.new()
    rings = [[bm.verts.new((r * cos(2 * pi * i / seg), r * sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return finish(bm, name, material, parent, pos, rot, smooth, bake)


def tube(name, points, radius, material, parent=None, seg=12, bake=True):
    """Cano de ponta a ponta, com juntas esféricas suaves."""
    bm = bmesh.new()
    pts = [Vector(p) for p in points]
    rings = []
    for i, p in enumerate(pts):
        t = ((pts[min(i + 1, len(pts) - 1)] - p).normalized() + (p - pts[max(i - 1, 0)]).normalized()).normalized()
        u = t.orthogonal().normalized() if not rings else (rings[-1][1] - t * rings[-1][1].dot(t)).normalized()
        v = t.cross(u)
        rings.append(([bm.verts.new(p + radius * (cos(2 * pi * k / seg) * u + sin(2 * pi * k / seg) * v)) for k in range(seg)], u))
    for (a, _), (b, _) in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rings[0][0])
    bm.faces.new(rings[-1][0][::-1])
    return finish(bm, name, material, parent, smooth=50, bake=bake)


def face(name, w, h, parent, pos, material=None, rot=(0, 0, 0), bake=False):
    """Plano virado para a frente (-Y), com UV de 0 a 1: telas, fotos e etiquetas."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new((x * w / 2, 0, z * h / 2)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    d = bpy.data.meshes.new(name)
    bm.to_mesh(d)
    bm.free()
    d.materials.append(material or mat(name, '000000', .3))
    o = link(bpy.data.objects.new(name, d), parent)
    o.location, o.rotation_euler = pos, [radians(a) for a in rot]
    if bake:
        things.append(o)
    return o


def arc(points, steps=8):
    """Curva suave (Catmull-Rom) por uma lista de pontos."""
    p = [Vector(points[0])] + [Vector(q) for q in points] + [Vector(points[-1])]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(steps):
            t = k / steps
            a, b, c, d = p[i - 1:i + 3]
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


# ------------------------------------------------------------ parede e tampo

rng = Random(4)


def bench():
    """Parede, tampo e saia num objeto só. A UV da luz é montada à mão: parede em cima, tampo embaixo."""
    bm = bmesh.new()
    light, tex = bm.loops.layers.uv.new('UVMap'), bm.loops.layers.uv.new('luz')
    L = RIGHT - LEFT

    def quad(corners, uvs, tuvs, index):
        f = bm.faces.new([bm.verts.new(c) for c in corners])
        f.material_index = index
        for l, a, b in zip(f.loops, uvs, tuvs):
            l[tex].uv, l[light].uv = a, b
    m = .002
    quad([(LEFT, WALL, 0), (RIGHT, WALL, 0), (RIGHT, WALL, TOP), (LEFT, WALL, TOP)],
         [(m, .36), (1 - m, .36), (1 - m, .995), (m, .995)], [(0, 0), (L, 0), (L, TOP), (0, TOP)], 0)
    quad([(LEFT, EDGE, 0), (RIGHT, EDGE, 0), (RIGHT, WALL, 0), (LEFT, WALL, 0)],
         [(m, .06), (1 - m, .06), (1 - m, .35), (m, .35)], [(0, 0), (L / 2.4, 0), (L / 2.4, 1), (0, 1)], 1)
    quad([(LEFT, EDGE, -.045), (RIGHT, EDGE, -.045), (RIGHT, EDGE, 0), (LEFT, EDGE, 0)],
         [(m, .02), (1 - m, .02), (1 - m, .05), (m, .05)], [(0, .0), (L / 2.4, .0), (L / 2.4, .05), (0, .05)], 1)
    d = bpy.data.meshes.new('bancada')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(d)
    bm.free()
    d.materials.append(WALLM)
    d.materials.append(WOOD)
    # normais para fora: parede olha para -Y, tampo para cima
    for p in d.polygons:
        want = Vector((0, -1, 0)) if p.index in (0, 2) else Vector((0, 0, 1))
        if p.normal.dot(want) < 0:
            p.flip()
    return link(bpy.data.objects.new('bancada', d))


BENCH = bench()

# ------------------------------------------------------------------- objetos


def keyboard(x, y, turn):
    g = empty('teclado', x, y, 0, turn)
    flat('teclado-base', .36, .125, .012, ALU, g, (0, 0, .007), .012, .002)
    for r in range(5):
        k = 0
        while k < 14:
            wide = 6 if r == 0 and k == 4 else 1
            flat('tecla', .0247 * wide - .004, .0185, .005, RUBBER, g, (-.1605 + (k + (wide - 1) / 2) * .0247, -.046 + r * .0232, .0145), .003, .0012, corner=2)
            k += wide


def mug(x, y):
    g = empty('caneca', x, y, 0, 25)
    lathe('caneca-corpo', [(0, .002), (.034, .002), (.0385, .006), (.0405, .014), (.0415, .09), (.041, .0945), (.039, .0945), (.0382, .09), (.0372, .014), (.033, .009), (0, .008)], CERAMIC, g)
    lathe('cafe', [(0, .078), (.0379, .078)], mat('cafe', '2a1710', .12), g)
    tube('caneca-alca', arc([(-.039, 0, .076), (-.058, 0, .077), (-.069, 0, .058), (-.066, 0, .034), (-.040, 0, .022)], 7), .0052, CERAMIC, g)


def book(w, d, h, color, parent, z, turn, dx=0):
    g = empty('livro', dx, 0, z, turn, parent=parent)
    m = mat('livro-' + color, color, .7)
    flat('livro-miolo', w - .006, d - .006, h - .005, PAPER, g, (.002, 0, h / 2), .001, .0005, corner=2)
    flat('livro-capa', w, d, .0025, m, g, (0, 0, h - .00125), .002, .0008, corner=2)
    flat('livro-capa', w, d, .0025, m, g, (0, 0, .00125), .002, .0008, corner=2)
    slab('livro-lombada', w, h, .003, m, g, (0, -d / 2 + .0015, h / 2), .0015, .0008, corner=2)


def pencil(x, y, turn, color='c08a2e'):
    g = empty('lapis', x, y, .0042, turn)
    o = lathe('lapis-corpo', [(0, -.085), (.0036, -.085), (.0036, .062), (.0008, .083), (0, .085)], mat('lapis', color, .45), g, seg=6, smooth=20)
    o.rotation_euler = (0, pi / 2, 0)


def casamy(x):
    g = empty('monitor', x + .36, .17, 0, -5)
    slab('monitor-corpo', .63, .372, .014, BLACK, g, (0, 0, .335), .013, .003, corner=8)
    slab('monitor-costas', .30, .2, .03, BLACK, g, (0, .02, .32), .02, .008)
    slab('monitor-haste', .052, .30, .012, ALU, g, (0, .046, .155), .006, .003)
    flat('monitor-pe', .23, .17, .007, ALU, g, (0, .03, .0036), .022, .002, corner=8)
    face('tela-monitor', .612, .3445, g, (0, -.0074, .3385))
    keyboard(x + .32, -.17, -3)
    o = lathe('mouse', [(0, 0), (.029, 0), (.0315, .004), (.030, .014), (.022, .025), (.010, .0305), (0, .0315)], BLACK, None, (x + .60, -.18, 0), (0, 0, -8), 36)
    o.scale = (1, 1.75, 1)
    mug(x + .79, .02)
    p = empty('livros-a', x - .02, .22, 0, 4)
    book(.21, .15, .022, '7d4634', p, 0, 0)
    book(.19, .14, .016, 'c4bba9', p, .022, -7)
    # suporte do celular; o celular é solto e se mexe
    d = empty('dock', x - .0, -.02, 0, 9)
    flat('dock-base', .075, .075, .009, ALU, d, (0, 0, .0045), .02, .002, corner=8)
    slab('dock-encosto', .05, .085, .005, ALU, d, (0, .02, .048), .01, .002, (-14, 0, 0))


def phone():
    """O celular fica na origem, em pé, com o centro no meio da tela."""
    g = empty('celular')
    slab('celular-corpo', .0728, .1525, .0082, mat('titanio', '3a3b3d', .3, .85), g, (0, 0, 0), .0118, .0022, corner=12, bake=False)
    slab('celular-vidro', .0706, .1503, .0006, mat('vidro', '08090a', .08), g, (0, -.0042, 0), .0108, .0002, corner=12, bake=False)
    face('tela-celular', .0676, .1463, g, (0, -.00465, 0))
    slab('celular-camera', .030, .030, .002, mat('titanio'), g, (.0165, .0048, .054), .008, .0008, corner=8, bake=False)
    for dx, dz in ((-.007, .007), (.007, .007), (-.007, -.007)):
        lathe('lente', [(0, .0015), (.0045, .0015), (.0052, 0)], mat('vidro'), g, (.0165 + dx, .0062, .054 + dz), (-90, 0, 0), 24, bake=False)
    return g


def caridle(x):
    g = empty('notebook', x + .38, .02, 0, -9)
    flat('notebook-base', .335, .235, .0125, ALU, g, (0, 0, .0085), .013, .003, corner=8)
    flat('notebook-fundo', .29, .008, .012, RUBBER, g, (0, .108, .0105), .003, .001)
    face('notebook-teclas', .292, .108, g, (0, .036, .01495), mat('notebook-teclas', '2a2b2d', .7), (-90, 0, 0), bake=True)
    flat('notebook-toque', .125, .078, .0006, mat('toque', 'a4a6a8', .3, .8), g, (0, -.067, .0149), .005, .0002)
    lid = empty('notebook-tampa', 0, .1145, .0148, 0, -16, parent=g)
    slab('tampa-costas', .335, .222, .0055, ALU, lid, (0, .001, .111), .013, .002, corner=8)
    slab('tampa-moldura', .329, .216, .001, BLACK, lid, (0, -.0022, .111), .011, .0004, corner=8)
    face('tela-notebook', .3175, .1985, lid, (0, -.0030, .1135))
    p = empty('livros-b', x + .80, .19, 0, -12)
    book(.23, .165, .026, '2f4450', p, 0, 0)
    book(.215, .155, .018, 'a9793f', p, .026, 6)
    book(.20, .14, .014, 'd3ccbd', p, .044, -4)
    pencil(x + .72, -.2, 28)


def frame(name, x, z, w, h, mount, bar=.013, depth=.024, wood=BLACK):
    g = empty(name, x, WALL, z)
    ow, oh = w + 2 * mount, h + 2 * mount
    for s in (-1, 1):
        slab('moldura', ow + 2 * bar, bar, depth, wood, g, (0, -depth / 2, s * (oh / 2 + bar / 2)), .001, .0008, corner=1)
        slab('moldura', bar, oh, depth, wood, g, (s * (ow / 2 + bar / 2), -depth / 2, 0), .001, .0008, corner=1)
    slab('passe-partout', ow, oh, .004, PAPER, g, (0, -.006, 0), .0005, .0004, corner=1)
    face(name + '-imagem', w, h, g, (0, -.0084, 0), mat(name + '-imagem', '3a3936', .7), bake=True)
    return g


def retrato(x):
    g = frame('quadro', x + .36, .62, .56, .315, .05)
    # luz de quadro, de latão, presa na parede
    a = empty('luz-de-quadro', 0, 0, .315 / 2 + .05 + .013, parent=g)
    lathe('rosca', [(0, .008), (.018, .008), (.02, 0)], BRASS, a, (0, 0, .055), (90, 0, 0), 28)
    tube('braco', arc([(0, -.004, .055), (0, -.06, .085), (0, -.125, .085), (0, -.15, .066)], 8), .0045, BRASS, a)
    lathe('cano-de-luz', [(0, -.13), (.0125, -.13), (.0135, -.127), (.0135, .127), (.0125, .13), (0, .13)], BRASS, a, (0, -.155, .056), (0, 90, 0), 24)
    # pasta do inquérito, aberta na mesa: é dela que a folha sobe
    p = empty('inquerito', x + .36, -.12, 0, -7)
    flat('inquerito-capa', .34, .24, .003, KRAFT, p, (0, 0, .0016), .004, .0008)
    flat('inquerito-papel', .30, .212, .004, PAPER, p, (.004, .002, .0052), .001, .0006, 2)
    flat('inquerito-papel', .30, .212, .002, PAPER, p, (-.002, -.003, .0082), .001, .0006, -1)
    pencil(x + .62, -.14, 74, '8c2f26')
    mug(x + .80, .08)


def lamp(x, y, turn, target):
    g = empty('luminaria', x, y, 0, turn)
    lathe('luminaria-base', [(0, .016), (.018, .016), (.022, .013), (.078, .009), (.084, .004), (.084, 0), (0, 0)], SHADE, g)
    a, b, c = Vector((0, 0, .015)), Vector((.13, 0, .30)), Vector((-.13, 0, .52))
    for s in (-1, 1):
        o = Vector((0, .008 * s, 0))
        tube('haste', [a + o, b + o], .0034, BRASS, g)
        tube('haste', [b + o, c + o], .0034, BRASS, g)
    for p in (a, b, c):
        lathe('junta', [(0, -.015), (.0115, -.015), (.0125, -.013), (.0125, .013), (.0115, .015), (0, .015)], SHADE, g, p, (90, 0, 0), 24)
    h = empty('cabeca', *c, parent=g)
    bpy.context.view_layer.update()
    at = g.matrix_world @ c
    h.rotation_euler = (g.matrix_world.to_3x3().inverted() @ (Vector(target) - at).to_track_quat('-Z', 'Y').to_matrix()).to_euler()
    lathe('cupula', [(0, .052), (.018, .052), (.022, .046), (.026, .02), (.036, .004), (.066, -.045), (.071, -.062), (.0695, -.062), (.0645, -.045), (.034, .002), (.022, .016), (0, .018)], SHADE, h, seg=48)
    lathe('lampada', [(0, -.045), (.012, -.042), (.019, -.030), (.018, -.016), (.010, .004), (0, .006)], mat('lampada', 'fff1d8', .3), h, seg=24, bake=False)
    return h


def conty(x):
    row = empty('pastas', x + .20, .15, 0, 0)
    for i in range(7):
        b = empty(f'pasta-{i}', i * .0525, 0, 0, parent=row)
        m = (NAVY, SLATE, NAVY, TAUPE, NAVY, SLATE, TAUPE)[i]
        slab('pasta-corpo', .05, .315, .27, m, b, (0, 0, .1578), .004, .002, corner=3)
        lathe('ilhos', [(.0078, -.0008), (.0112, .0006), (.0112, .0016), (.0078, .0022)], ALU, b, (0, -.1352, .042), (90, 0, 0), 24)
        lathe('furo', [(0, .0002), (.0088, .0002)], BLACK, b, (0, -.1354, .042), (90, 0, 0), 20)
        face(f'etiqueta-{i}', .036, .150, b, (0, -.13535, .205), mat('etiqueta', 'eae7df', .9), bake=True)
        for l in bpy.data.objects[f'etiqueta-{i}'].data.uv_layers[0].data:
            l.uv.x = (l.uv.x + i) / 7
    lamp(x + .76, -.06, 40, (x + .36, .02, .12))


def rpg(x):
    s = empty('suporte', x + .36, .06, 0, -6)
    flat('suporte-base', .15, .11, .008, ALU, s, (0, .02, .004), .014, .002)
    slab('suporte-encosto', .11, .10, .006, ALU, s, (0, .052, .055), .012, .002, (-20, 0, 0))
    t = empty('tablet', 0, .004, .0095, 0, -17, parent=s)
    slab('tablet-corpo', .275, .191, .0066, mat('titanio', '3a3b3d', .3, .85), t, (0, 0, .0955), .013, .002, corner=8)
    slab('tablet-moldura', .271, .187, .0008, BLACK, t, (0, -.0034, .0955), .011, .0003, corner=8)
    face('tela-tablet', .257, .173, t, (0, -.0042, .0955))
    p = empty('livros-c', x + .72, .2, 0, 9)
    book(.22, .16, .02, '6d2f2a', p, 0, 0)
    book(.205, .15, .024, '39454a', p, .02, -8)
    mug(x + .72, .0)


def contato(x):
    g = empty('envelope', x + .37, -.1, 0, 8)
    flat('envelope-corpo', .225, .115, .0035, KRAFT, g, (0, 0, .0019), .001, .0006)
    # aba: gira na borda de trás
    f = empty('envelope-aba', 0, .0568, .0040, parent=g)
    bm = bmesh.new()
    low, high = [[bm.verts.new((a, b, z)) for a, b in ((-.112, 0), (-.012, -.066), (.012, -.066), (.112, 0))] for z in (0, .0007)]
    bm.faces.new(high)
    bm.faces.new(low[::-1])
    for i in range(4):
        bm.faces.new((low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]))
    finish(bm, 'aba', KRAFT, f)
    pencil(x + .58, -.12, 62, '20272b')
    frame('curriculo', x + .30, .56, .21, .297, .022, wood=mat('nogueira', '3c2a1e', .5))
    p = empty('livros-d', x + .78, .2, 0, -5)
    book(.22, .16, .024, '46545a', p, 0, 0)
    book(.20, .145, .018, 'b2946a', p, .024, 9)


def loose():
    """Papéis que se mexem: não recebem luz gravada."""
    g = empty('folha')
    slab('folha-verso', .56, .315, .0008, PAPER, g, (0, .0006, 0), .001, .0002, corner=1, bake=False)
    face('folha-imagem', .56, .315, g, (0, 0, 0))
    c = empty('carta')
    slab('carta-verso', .205, .105, .0006, PAPER, c, (0, .0005, 0), .001, .0002, corner=1, bake=False)
    face('carta-imagem', .205, .105, c, (0, 0, 0))
    return [g, c]


casamy(CASAMY)
caridle(CARIDLE)
retrato(RETRATO)
conty(CONTY)
rpg(RPG)
contato(CONTATO)
PHONE = phone()
LOOSE = loose()

# --------------------------------------------------------------------- luzes

lights = {k: [] for k in LAYERS}


def area(layer, pos, target, w, h, power, spread=180):
    d = bpy.data.lights.new(layer, 'AREA')
    d.shape, d.size, d.size_y, d.energy, d.spread = 'RECTANGLE', w, h, power, radians(spread)
    o = link(bpy.data.objects.new(layer, d))
    o.location = pos
    o.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    lights[layer].append(o)
    return o


def sun(layer, direction, strength, angle):
    d = bpy.data.lights.new(layer, 'SUN')
    d.energy, d.angle = strength, radians(angle)
    o = link(bpy.data.objects.new(layer, d))
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    lights[layer].append(o)


MID = (LEFT + RIGHT) / 2
area('ceu', (MID - 1, -2.6, 2.3), (MID, .1, .2), 13, 1.6, 400)
area('ceu', (MID, -.6, 3.6), (MID, .1, 0), 13, 1.6, 95)
sun('manha', (.62, 1, -.50), 11, 1.0)
sun('tarde', (-1.05, 1, -.34), 9, .9)

gobos = {}


def window(layer, shift_x, z0, z1):
    """A janela que recorta o sol: caixilhos em frente ao vão. Só aparece como sombra."""
    m = mat('caixilho', '222222', 1)
    y = -1.9
    parts = []

    def bar(x, z, w, h):
        o = slab('caixilho', w, h, .04, m, None, (x, y, z), .001, .0005, corner=1, bake=False)
        o.visible_camera = o.visible_diffuse = o.visible_glossy = False
        parts.append(o)
    bar(MID, z1 + 3, 40, 6)
    bar(MID, z0 - 3, 40, 6)
    bar(MID, (z0 + z1) / 2, 40, .035)
    step = 1.55
    for i in range(-9, 16):
        cx = shift_x + i * step
        bar(cx, (z0 + z1) / 2, .50, z1 - z0)
        for q in (1, 2):
            bar(cx + .25 + q * (step - .5) / 3, (z0 + z1) / 2, .03, z1 - z0)
    # um galho do lado de fora, para o sol chegar com sombra de folha
    r = Random(8)
    for i in range(-9, 16):
        for _ in range(34):
            cx, cz = shift_x + i * step + r.gauss(.42, .20), z1 + .06 - abs(r.gauss(0, .30))
            lf = slab('folha-sombra', .17, .06, .002, m, None, (cx, y - .5, cz), .029, .0005, (r.uniform(-30, 30), r.uniform(-70, 70), r.uniform(-40, 40)), corner=3, bake=False)
            lf.visible_camera = lf.visible_diffuse = lf.visible_glossy = False
            parts.append(lf)
    gobos[layer] = parts


window('manha', -1.55, .95, 2.05)
window('tarde', 2.0, .52, 1.42)
bpy.context.view_layer.update()

# luz do quadro
area('quadro', (RETRATO + .36, WALL - .155, .62 + .2205 + .040), (RETRATO + .36, WALL - .02, .55), .24, .012, 2.6, 150)
# luminária de mesa
head = bpy.data.objects['cabeca']
s = bpy.data.lights.new('lampada-luz', 'SPOT')
s.energy, s.spot_size, s.spot_blend, s.shadow_soft_size = 11, radians(112), .4, .025
so = link(bpy.data.objects.new('lampada-luz', s))
so.matrix_world = head.matrix_world @ Matrix.Translation((0, 0, -.045))
lights['mesa'].append(so)
# brilho das telas
for name, w, h, power in (('tela-monitor', .60, .33, 2.2), ('tela-notebook', .31, .19, 1.0), ('tela-tablet', .25, .17, .9)):
    t = bpy.data.objects[name]
    n = t.matrix_world.to_3x3() @ Vector((0, -1, 0))
    c = t.matrix_world.translation + n * .004
    area('telas', c, c + n, w, h, power)

# -------------------------------------------------------------------- prévia

VIEWS = {  # posição da câmera e alvo
    'abertura': ((.10, -2.9, .78), (.02, .2, .40), 34),
    'casamy': ((.16, -2.0, .52), (.12, .1, .30), 36),
    'caridle': ((CARIDLE + .05, -1.55, .46), (CARIDLE + .10, .0, .17), 36),
    'retrato': ((RETRATO + .10, -1.9, .62), (RETRATO + .08, .4, .50), 36),
    'conty': ((CONTY - .02, -1.75, .46), (CONTY + .16, .1, .24), 36),
    'rpg': ((RPG + .05, -1.45, .42), (RPG + .10, .0, .16), 36),
    'contato': ((CONTATO + .05, -1.75, .85), (CONTATO + .10, .1, .28), 36),
}
MOODS = {  # força de cada camada, só para a prévia
    'abertura': dict(ceu=1, manha=1), 'casamy': dict(ceu=1, manha=1), 'caridle': dict(ceu=.35, tarde=1, telas=1),
    'retrato': dict(ceu=.03, quadro=1), 'conty': dict(ceu=.06, mesa=1), 'rpg': dict(ceu=.03, telas=1), 'contato': dict(ceu=1, manha=1),
}


def layer_only(mood):
    for k, group in lights.items():
        for o in group:
            o.hide_render = not mood.get(k)
            o.data.energy = o.data.get('cheia', o.data.energy) * (mood.get(k) or 1)
    for k, parts in gobos.items():
        for o in parts:
            o.hide_render = not mood.get(k)


for group in lights.values():
    for o in group:
        o.data['cheia'] = o.data.energy

if opt('previa'):
    DRAFT.mkdir(parents=True, exist_ok=True)
    for o in LOOSE:
        for c in o.children:
            c.hide_render = True
    PHONE.location, PHONE.rotation_euler = (CASAMY - .001, -.03, .088), (radians(-14), 0, radians(9))
    cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
    scene.camera = cam
    cam.data.sensor_width = 36
    scene.render.resolution_x, scene.render.resolution_y = 960, 600
    for name in opt('previa').split(','):
        pos, target, lens = VIEWS[name]
        cam.location = pos
        cam.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = 50
        layer_only(MOODS[name])
        scene.render.filepath = str(DRAFT / f'{name}.png')
        bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------- gravação


def activate(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def collapse(objects, name, pivot=None):
    """Junta as peças numa malha só, com a origem no pivô (dobradiça, base da pasta)."""
    m = pivot.matrix_world.copy() if pivot else Matrix.Identity(4)
    worlds = [o.matrix_world.copy() for o in objects]
    for o, w in zip(objects, worlds):
        o.data = o.data.copy()
        o.data.transform(m.inverted() @ w)
        if (m.inverted() @ w).determinant() < 0:
            o.data.flip_normals()
        o.parent = None
        o.matrix_world = m
        if 'UVMap' not in o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
    if len(objects) > 1:
        activate(objects)
        bpy.ops.object.join()
    objects[0].name = objects[0].data.name = name
    return objects[0]


def under(o, name):
    while o:
        if o.name == name:
            return True
        o = o.parent
    return False


def bake_target(image):
    for m in bpy.data.materials:
        n = m.node_tree.nodes
        k = n.get('alvo') or n.new('ShaderNodeTexImage')
        k.name, k.image = 'alvo', image
        n.active = k


def denoise(pixels, w, h):
    """O redutor de ruído do Blender (OpenImageDenoise), chamado pelo compositor."""
    src = bpy.data.images.new('ruido', w, h, float_buffer=True)
    src.colorspace_settings.name = 'Non-Color'
    src.pixels.foreach_set(pixels)
    src.update()
    scene.use_nodes = True
    t = scene.node_tree
    t.nodes.clear()
    a, d, c = t.nodes.new('CompositorNodeImage'), t.nodes.new('CompositorNodeDenoise'), t.nodes.new('CompositorNodeComposite')
    a.image = src
    t.links.new(a.outputs[0], d.inputs[0])
    t.links.new(d.outputs[0], c.inputs[0])
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.image_settings.file_format, r.image_settings.color_depth = 'OPEN_EXR', '32'
    r.filepath = str(DRAFT / 'limpo.exr')
    bpy.ops.render.render(write_still=True)
    out = bpy.data.images.load(r.filepath, check_existing=False)
    out.colorspace_settings.name = 'Non-Color'
    px = np.empty(w * h * 4, 'f4')
    out.pixels.foreach_get(px)
    bpy.data.images.remove(src)
    bpy.data.images.remove(out)
    scene.use_nodes = False
    return px


def save_webp(values, w, h, path, quality):
    """values: (h, w) em cinza ou (h, w, 3), de 0 a 1."""
    im = bpy.data.images.new('saida', w, h, alpha=False)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), 'f4')
    px[..., :3] = values if values.ndim == 3 else values[..., None]
    im.pixels.foreach_set(px.ravel())
    im.file_format = 'WEBP'
    im.save(filepath=str(path), quality=quality)
    bpy.data.images.remove(im)


if '--gravar' in argv:
    import json
    import time
    OUT.mkdir(parents=True, exist_ok=True)
    DRAFT.mkdir(parents=True, exist_ok=True)
    start = time.time()
    if not scene.camera:
        scene.camera = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
    # malhas: o que se mexe fica separado, com o pivô certo
    bpy.context.view_layer.update()
    movable = ['notebook-tampa', *(f'pasta-{i}' for i in range(7)), 'envelope-aba']
    groups = {n: [o for o in things if under(o, n)] for n in movable}
    taken = {o.name for g in groups.values() for o in g}
    static = [o for o in things if o.name not in taken] + [bpy.data.objects['lampada']]
    pivots = {n: bpy.data.objects[n] for n in movable}
    baked = []
    for n, g in groups.items():
        pivots[n].name = 'pivo-' + n
        baked.append(collapse(g, n, pivots[n]))
    screens = [bpy.data.objects['tela-monitor'], bpy.data.objects['tela-tablet']]
    lid_screen = collapse([bpy.data.objects['tela-notebook']], 'tela-notebook', pivots['notebook-tampa'])
    baked.insert(0, collapse(static, 'coisas'))
    screens = [collapse([o], o.name) for o in screens]
    solo = [collapse(list(g.children), g.name + '-malha', g) for g in (PHONE, *LOOSE)]

    for o in baked:
        o.data.uv_layers.new(name='luz')
        o.data.uv_layers.active = o.data.uv_layers['luz']
    activate(baked)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(60), margin_method='FRACTION', island_margin=.0022, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    BENCH.data.uv_layers.active = BENCH.data.uv_layers['luz']
    for o in solo + screens + [lid_screen]:
        o.hide_render = True

    # malha
    activate([BENCH, *baked, *screens, lid_screen, *solo])
    for m in bpy.data.materials:
        for n in [k for k in m.node_tree.nodes if k.type == 'TEX_IMAGE']:
            m.node_tree.nodes.remove(n)
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'bancada.glb'), use_selection=True, export_apply=True, export_animations=False,
                              export_materials='EXPORT', export_tangents=False, export_cameras=False, export_lights=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=18, export_draco_normal_quantization=10, export_draco_texcoord_quantization=14)
    print('MALHA', sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in baked), 'faces', (OUT / 'bancada.glb').stat().st_size // 1024, 'KB')
    if '--so-malha' in argv:
        sys.exit()

    # veio da madeira, que se repete espelhado
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    f = bm.faces.new([bm.verts.new((x, y, 50)) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))])
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    d = bpy.data.meshes.new('ladrilho')
    bm.to_mesh(d)
    d.materials.append(WOOD)
    tile = link(bpy.data.objects.new('ladrilho', d))
    w, h = SIDE, SIDE // 2
    im = bpy.data.images.new('madeira', w, h, float_buffer=True)
    bake_target(im)
    activate([tile])
    scene.cycles.samples = 16
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=0)
    px = np.empty(w * h * 4, 'f4')
    im.pixels.foreach_get(px)
    save_webp(np.clip(px.reshape(h, w, 4)[..., :3], 0, 1) ** (1 / 2.2), w, h, OUT / 'madeira.webp', 82)
    bpy.data.objects.remove(tile)

    scene.cycles.samples = int(opt('amostras', '64'))
    # O bake não usa o redutor do render: a limpeza vem depois, em denoise().
    scene.cycles.use_denoising = False
    info = {}
    for layer in opt('camadas', ','.join(LAYERS)).split(','):
        layer_only({layer: 1})
        for name, objects, (w, h) in (('bancada', [BENCH], (SIDE * 2, SIDE // 2)), ('coisas', baked, (SIDE, SIDE))):
            im = bpy.data.images.new(f'{name}-{layer}', w, h, float_buffer=True)
            im.colorspace_settings.name = 'Non-Color'
            bake_target(im)
            activate(objects)
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, uv_layer='luz', use_clear=True)
            px = np.empty(w * h * 4, 'f4')
            im.pixels.foreach_get(px)
            bpy.data.images.remove(im)
            px = denoise(px, w, h).reshape(h, w, 4)[..., :3] @ np.array([.2126, .7152, .0722], 'f4')
            top = float(np.percentile(px, 99.8)) or 1
            info[f'{name}-{layer}'] = round(top, 4)
            # Raiz cúbica: guarda mais degraus no escuro, onde o olho vê faixa.
            save_webp(np.clip(px / top, 0, 1) ** (1 / 3), w, h, OUT / f'{name}-{layer}.webp', 90)
            print('CAMADA', name, layer, f'{time.time() - start:.0f}s')
    old = json.loads((OUT / 'luz.json').read_text()) if (OUT / 'luz.json').exists() else {}
    (OUT / 'luz.json').write_text(json.dumps({**old, **info}))
