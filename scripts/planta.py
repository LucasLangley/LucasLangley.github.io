"""A folhagem desfocada que passa na frente da lente entre duas cenas (public/cena/folhagem.webp).

  blender -b -P scripts/planta.py
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random

import bmesh
import bpy
from mathutils import Euler, Vector

OUT = Path(__file__).resolve().parent.parent / 'public/cena/folhagem.webp'
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples, s.cycles.use_denoising = 96, True
s.render.threads_mode, s.render.threads = 'FIXED', 4
s.render.film_transparent = True
s.render.resolution_x, s.render.resolution_y = 1100, 1100
s.view_settings.view_transform = 'Standard'
r = Random(5)
m = bpy.data.materials.new('folha')
m.use_nodes = True
p = m.node_tree.nodes['Principled BSDF'].inputs
p['Base Color'].default_value, p['Roughness'].default_value = (.045, .095, .050, 1), .38


def leaf(pos, rot, length):
    bm = bmesh.new()
    rows = []
    for i in range(13):
        t = i / 12
        w = .30 * sin(pi * min(1, t ** .72)) ** .85 * (1 - .25 * t)
        z = -.34 * t * t
        rows.append([bm.verts.new((x * w * length, t * length, (z + .22 * abs(x) * w) * length)) for x in (-1, -.5, 0, .5, 1)])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    d = bpy.data.meshes.new('folha')
    bm.to_mesh(d)
    d.materials.append(m)
    d.shade_smooth()
    o = bpy.data.objects.new('folha', d)
    s.collection.objects.link(o)
    o.location, o.rotation_euler = pos, rot


for branch in range(7):
    base, lean = Vector((r.uniform(-.5, .5), r.uniform(-.3, .3), -2.2)), Vector((r.uniform(-.22, .22), r.uniform(-.2, .2), 1)).normalized()
    for i in range(10):
        t = i / 9
        at = base + lean * (.2 + 3.7 * t) + Vector((.12 * sin(4 * t + branch), 0, 0))
        a = i * 2.4 + branch
        leaf(at, Euler((radians(r.uniform(5, 45)), r.uniform(-.3, .3), a)), r.uniform(.8, 1.15) * (1 - .3 * t))
for loc, power, size, tint in (((3, -2, 2.5), 260, 2, (1, .93, .82)), ((-3, 1, 1), 60, 3, (.7, .82, 1))):
    l = bpy.data.objects.new('luz', bpy.data.lights.new('luz', 'AREA'))
    s.collection.objects.link(l)
    l.data.energy, l.data.size, l.data.color, l.location = power, size, tint, loc
    l.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
s.collection.objects.link(c)
s.camera = c
c.location, c.rotation_euler = (0, -4.2, 0), (pi / 2, 0, 0)
c.data.lens = 50
c.data.dof.use_dof, c.data.dof.focus_distance, c.data.dof.aperture_fstop = True, 14, .62
s.render.image_settings.file_format, s.render.image_settings.color_mode, s.render.image_settings.quality = 'WEBP', 'RGBA', 80
s.render.filepath = str(OUT)
bpy.ops.render.render(write_still=True)
