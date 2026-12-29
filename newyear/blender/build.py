# 새해 광장 모델. 실행: python build.py  (pip install bpy 필요)
# 재질 색 + Cycles로 구운 그늘(AO)을 꼭짓점 색에 넣어 models.bin / models.json 으로 내보낸다.
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix
random.seed(7); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.device = 'CPU'
S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = 2.2
parts = []
def lin(h): return [((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3295 for i in (1, 3, 5)]
def add(bm, col, loc=(0,0,0), rot=(0,0,0), scale=(1,1,1), smooth=False):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    M = Matrix.LocRotScale(Vector(loc), __import__('mathutils').Euler(rot), Vector(scale)); me.transform(M)
    if M.determinant() < 0: me.flip_normals()
    a = me.color_attributes.new('base', 'FLOAT_COLOR', 'CORNER')
    if callable(col):
        for p in me.polygons:
            c = lin(col(p.center, p.normal))
            for l in p.loop_indices: a.data[l].color = (*c, 1)
    else: a.data.foreach_set('color', np.tile([*lin(col), 1], len(me.loops)).astype('f'))
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new('o', me); S.collection.objects.link(o); parts.append(o); return o
def box(w, d, h, col, loc, rot=(0,0,0), bev=.05, cut=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if cut: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cut, use_grid_fill=True)
    elif bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, w/3, d/3, h/3), segments=2, affect='EDGES', profile=.5)
    return add(bm, col, loc, rot)
def cyl(r1, r2, h, col, loc, rot=(0,0,0), n=20, cuts=0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
    if cuts: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z) > h/2], cuts=cuts)
    o = add(bm, col, loc, rot); 
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def ball(r, col, loc, scale=(1,1,1), n=2, rot=(0,0,0)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=r); return add(bm, col, loc, rot, scale, True)
def lathe(prof, col, n=48, loc=(0,0,0)):
    bm = bmesh.new(); R = [[bm.verts.new((r*math.cos(a), r*math.sin(a), z)) for a in [i*2*math.pi/n for i in range(n)]] for r, z in prof]
    for A, B in zip(R, R[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[(i+1) % n], B[i]))
    return add(bm, col, loc, smooth=True)
def tube(pts, r, col, n=8):
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); d = b - a
        cyl(r, r, d.length * 1.06, col, (a+b)/2, d.to_track_quat('Z', 'Y').to_euler(), n)
assets = {}
def finish(name, ao=.75):
    global parts
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; me = o.data
    m = bpy.data.materials.new('x'); me.materials.clear(); me.materials.append(m)
    a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a
    S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    n = len(me.loops); base = np.empty(n*4, 'f'); sh = np.empty(n*4, 'f')
    me.color_attributes['base'].data.foreach_get('color', base); me.color_attributes['ao'].data.foreach_get('color', sh)
    vi = np.empty(n, 'i'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
    nor = np.array([c.vector[:] for c in me.corner_normals], 'f')
    s = sh.reshape(-1, 4)[:, 0]; tot = np.bincount(vi, s, len(me.vertices)) / np.maximum(1, np.bincount(vi, minlength=len(me.vertices))); s = tot[vi]
    c = np.clip(base.reshape(-1, 4)[:, :3] * (1 - ao + ao * np.clip(s, 0, 1))[:, None], 0, 1) ** (1/2.2)
    P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); N = np.stack([nor[:, 0], nor[:, 2], -nor[:, 1]], 1)
    rec = np.concatenate([np.round(P*1000), np.round(N*127), np.round(c*255)], 1).astype('i')
    U, inv = np.unique(rec, axis=0, return_inverse=True); inv = inv.reshape(-1); me.calc_loop_triangles()
    tri = np.array([t.loops[:] for t in me.loop_triangles], 'i').reshape(-1)
    assets[name] = (U[:, :3].astype('f')/1000, U[:, 3:6].astype('i1'), U[:, 6:9].astype('u1'), inv[tri].astype('u4'))
    print(name, len(U), 'verts', len(tri)//3, 'tris', 'ao', round(float(s.mean()), 2)); o.hide_render = True; o.hide_set(True); parts = []

# ---------- 종각 ----------
RED, GRN, BLU, STN, SNOW = '#b3382c', '#2f8a6d', '#2c5fa8', '#b9b4ac', '#f4f8ff'
box(12.4, 10.4, .5, STN, (0, 0, .25), cut=9); box(11, 9, .5, '#cbc6bd', (0, 0, .75), cut=9)
for i in range(3): box(4, .5, .25 * (3 - i), '#d6d1c8', (0, -5.45 - i * .5, .125 * (3 - i)), bev=.03)
COLS = [(x, y) for x in (-4.4, 4.4) for y in (-3.4, 3.4)] + [(x, y) for x in (-2, 2) for y in (-3.4, 3.4)] + [(-4.4, 0), (4.4, 0)]
for x, y in COLS: cyl(.42, .36, .22, '#ddd8cf', (x, y, 1.1)); cyl(.25, .23, 4.3, RED, (x, y, 3.3), cuts=6); cyl(.27, .27, .16, GRN, (x, y, 5.2)); cyl(.26, .26, .1, '#f0c14b', (x, y, 5.05))
for y in (-3.4, 3.4):
    box(9.6, .3, .42, GRN, (0, y, 5.35), cut=5); box(9.8, .24, .2, BLU, (0, y, 5.68), bev=.02); box(9.9, .34, .12, '#e4694a', (0, y, 5.86), bev=.02)
    for i in range(13): x = -4.5 + i * .75; ball(.12, ['#f0c14b', '#f4efe2', '#e4694a'][i % 3], (x, y - .16 if y < 0 else y + .16, 5.35), (1, .4, 1), 1)
    for i in range(9): box(.3, .7, .26, [GRN, BLU][i % 2], (-4.4 + i * 1.1, y * 1.05, 6.03), bev=.04); ball(.09, '#f0c14b', (-4.4 + i * 1.1, y * 1.05 + math.copysign(.36, y), 6.03), n=1)
for x in (-4.4, 4.4):
    box(.3, 7.2, .42, GRN, (x, 0, 5.35), cut=5); box(.24, 7.3, .2, BLU, (x, 0, 5.68), bev=.02); box(.34, 7.4, .12, '#e4694a', (x, 0, 5.86), bev=.02)
    for i in range(7): box(.7, .3, .26, [GRN, BLU][i % 2], (x * 1.04, -3.3 + i * 1.1, 6.03), bev=.04)
box(.4, 7, .4, '#8c5a3a', (0, 0, 5.75), bev=.05)
W, D, RR = 7.4, 6.2, 3.1
def roof(x, y):
    dx = max(0, abs(x) - RR) / (W - RR); dy = abs(y) / D; d = max(dx, dy); ax, ay = abs(x) / W, abs(y) / D
    return 5.95 + 3.1 * max(0, 1 - d) ** 1.45 + 1.15 * (ax * ay) ** 3.2, dy >= dx, d
def shell(nx, ny, off, col, rib):
    bm = bmesh.new(); G = []
    for i in range(nx + 1):
        r = []
        for j in range(ny + 1):
            x, y = -W + 2 * W * i / nx, -D + 2 * D * j / ny; z, s, d = roof(x, y)
            if rib: q = x if s else y; z += .075 * abs(math.sin(q * math.pi / .5))
            r.append(bm.verts.new((x, y, z + off)))
        G.append(r)
    for i in range(nx):
        for j in range(ny):
            f = (G[i][j], G[i+1][j], G[i+1][j+1], G[i][j+1]); bm.faces.new(f if rib else f[::-1])
    return add(bm, col, smooth=True)
def tilecol(c, n):
    z, s, d = roof(c.x, c.y); k = abs(math.sin((c.x if s else c.y) * math.pi / .5))
    sn = math.sin(c.x * 1.3 + 1) + math.sin(c.y * 1.7 + c.x * .6)
    return SNOW if d < .34 + .1 * sn else ('#4d5a6b' if k > .6 else '#343e4e')
shell(116, 92, .14, tilecol, True); shell(40, 34, 0, lambda c, n: '#2f7a62' if int((c.x + 20) * 2) % 2 else '#256350', False)
E = [(-W + 2*W*i/30, s*D) for s in (-1, 1) for i in range(31)]
for s in (-1, 1): tube([(-W + 2*W*i/24, s*D, roof(-W + 2*W*i/24, D)[0] + .08) for i in range(25)], .11, '#e9e4d6', 6); tube([(s*W, -D + 2*D*i/20, roof(W, -D + 2*D*i/20)[0] + .08) for i in range(21)], .11, '#e9e4d6', 6)
tube([(-RR - .2, 0, 9.35), (-1.5, 0, 9.18), (1.5, 0, 9.18), (RR + .2, 0, 9.35)], .24, '#e9e4d6', 10)
for sx in (-1, 1):
    ball(.36, '#3a4454', (sx * (RR + .2), 0, 9.55), (.8, .7, 1.4))
    for sy in (-1, 1): tube([(sx * (RR + (W - RR) * t), sy * D * t, roof(RR + (W - RR) * t, D * t)[0] + .26) for t in [i / 10 for i in range(11)]], .16, '#e9e4d6', 8)
finish('hall')
# ---------- 종 (원점 = 매단 곳) ----------
BZ = '#5d8f7c'; GD = '#c79b4b'
def bz(c, n): return GD if any(abs(-c.z - h) < .07 for h in (.62, 1.28, 2.78)) else ('#6fa08b' if (int(math.degrees(math.atan2(c.y, c.x)) + 360) // 15) % 2 else BZ)
lathe([(0,-.35),(.35,-.36),(.72,-.44),(.86,-.55),(.9,-.56),(.92,-.7),(.95,-.72),(1.02,-1.2),(1.06,-1.22),(1.06,-1.35),(1.05,-1.37),(1.13,-1.8),(1.18,-2.3),(1.17,-2.68),(1.21,-2.7),(1.2,-2.88),(1.16,-2.95),(1.05,-2.95),(1.02,-2.4),(.9,-1.2),(.6,-.6),(0,-.55)], bz, 48)
for k in range(4):
    a0 = k * math.pi / 2 + math.pi / 4
    for i in range(3):
        for j in range(3): a = a0 + (i - 1) * .2; ball(.05, GD, (.99 * math.cos(a), .99 * math.sin(a), -.82 - j * .15), n=1)
for a in (-math.pi/2, math.pi/2, 0, math.pi):
    c = Vector((1.17 * math.cos(a), 1.17 * math.sin(a), -2.15)); ball(.13, GD, c, n=1)
    for i in range(8): t = i * math.pi / 4; ball(.085, GD, c + Vector((-math.sin(a) * .2 * math.cos(t), math.cos(a) * .2 * math.cos(t), .2 * math.sin(t))), n=1)
tube([(.42 * math.cos(t), 0, -.38 + .42 * math.sin(t)) for t in [i * math.pi / 10 for i in range(11)]], .1, GD, 8); cyl(.14, .16, .6, GD, (0, .25, -.15))
finish('bell')
# ---------- 당목 (길이 방향 x, 원점 = 가운데) ----------
cyl(.24, .24, 3.2, '#a8703f', (0, 0, 0), (0, math.pi/2, 0), cuts=6); cyl(.27, .27, .16, '#e6c07a', (1.4, 0, 0), (0, math.pi/2, 0)); cyl(.27, .27, .16, '#e6c07a', (-1.4, 0, 0), (0, math.pi/2, 0))
for x in (-.9, .9): cyl(.28, .28, .14, '#d93a2b', (x, 0, 0), (0, math.pi/2, 0)); cyl(.035, .035, 2.6, '#efe3c2', (x, 0, 1.3), n=8)
finish('log')
# ---------- 붉은 양 (앞 = -y) ----------
WL, FC = '#e4553f', '#ffe3cf'
ball(1.5, WL, (0, .2, 2), (1, 1.2, .92), 3)
for i in range(64):
    z = 1 - 2 * (i + .5) / 64; a = i * 2.39996; r = math.sqrt(1 - z*z); p = Vector((1.5 * r * math.cos(a), .2 + 1.8 * r * math.sin(a), 2 + 1.38 * z))
    if p.z > .9: ball(random.uniform(.38, .5), ['#e4553f', '#ea6650', '#d94a37'][i % 3], p, n=2)
for x in (-.7, .7):
    for y in (-.8, 1.2): cyl(.27, .24, 1.1, FC, (x, y, .6)); cyl(.29, .3, .3, '#5b2b25', (x, y, .15))
ball(.95, FC, (0, -1.85, 3.1), (.88, .86, 1), 3)
for i in range(16): a = i * math.pi / 8; ball(.33, '#ee705a', (.68 * math.cos(a), -1.6 + .2 * math.sin(a), 3.85 + .32 * math.sin(a)), n=2)
ball(.5, '#ea6650', (0, -1.7, 4.0), n=2)
for s in (-1, 1):
    ball(.36, FC, (s * 1.08, -1.6, 3.2), (1.3, .5, .6), 2, (0, s * .5, 0)); ball(.115, '#251614', (s * .33, -2.62, 3.22), (1, .5, 1.25)); ball(.035, '#ffffff', (s * .33 + .035, -2.69, 3.28), n=1); ball(.15, '#ff9a86', (s * .52, -2.5, 2.95), (1, .35, .65))
    tube([(s * (.72 + .42 * math.sin(t)), -1.45 + .1 * t, 3.72 - .42 * (1 - math.cos(t)) + .25) for t in [i * .5 for i in range(9)]], .17, '#f3c65f', 10)
ball(.09, '#7c342c', (0, -2.69, 3.0), (1.5, .6, .8), 2); tube([(-.14, -2.62, 2.78), (0, -2.66, 2.72), (.14, -2.62, 2.78)], .025, '#7c342c', 6)
lathe([(.62, -.14), (.8, -.16), (.88, 0), (.8, .16), (.62, .14)], '#ffd45c', 28, (0, -1.35, 2.35)); ball(.26, '#ffe88f', (0, -2.2, 2.2), n=2)
cyl(2.5, 2.3, .4, '#e9eef8', (0, 0, -.2), n=40); finish('sheep')
# ---------- 청사초롱 등대 ----------
cyl(.09, .07, 4.2, '#5a3a2c', (0, 0, 2.1), cuts=3); cyl(.3, .22, .3, STN, (0, 0, .15)); tube([(0, 0, 4.05), (.45, 0, 4.2), (.9, 0, 4.1)], .05, '#5a3a2c'); finish('pole')
lathe([(0,.52),(.2,.52),(.24,.46),(.34,.36),(.4,.1),(.4,0)], '#e8412f', 20); lathe([(.4,0),(.4,-.1),(.34,-.36),(.24,-.46),(.2,-.52),(0,-.52)], '#2c62c4', 20); cyl(.42, .42, .07, '#ffd45c', (0,0,0)); cyl(.05, .02, .4, '#ffd45c', (0,0,-.7), n=8); finish('lamp', .3)
# ---------- 눈 소나무 ----------
cyl(.24, .18, 1.2, '#6b4a38', (0, 0, .6))
for i, (r, z) in enumerate([(1.7, 1.5), (1.35, 2.5), (.95, 3.4)]):
    lathe([(0, z + 1.35), (r * .45, z + .7), (r, z), (r * .8, z - .08), (0, z + .1)], '#2c7565', 14)
    lathe([(0, z + 1.42), (r * .3, z + .98), (r * .62, z + .56), (r * .5, z + .6)], SNOW, 14)
finish('pine', .35)
# ---------- 떡국 가마솥 ----------
for i in range(10): a = i * math.pi / 5; ball(.34, ['#a9a39a', '#8f8a83'][i % 2], (1.0 * math.cos(a), 1.0 * math.sin(a), .25), (1, 1, .9), 2)
ball(.5, '#ff8a2a', (0, 0, .2), (1, 1, .5)); lathe([(0, .35), (.6, .45), (.95, .8), (1.02, 1.1), (1.15, 1.16), (1.15, 1.24), (.95, 1.24), (.9, 1.05)], '#2d3038', 32); cyl(.92, .92, .06, '#fff1cf', (0, 0, 1.1), n=32)
for i in range(22): a = i * 2.4; r = .82 * math.sqrt(i / 22); cyl(.13, .13, .06, '#ffffff', (r * math.cos(a), r * math.sin(a), 1.15), (random.uniform(-.3, .3), random.uniform(-.3, .3), 0), n=12)
for i in range(7): a = i * 1.9 + .4; box(.22, .07, .04, ['#3aa35a', '#ffc93c', '#2b2b2b'][i % 3], (.5 * math.cos(a), .5 * math.sin(a), 1.2), (0, 0, a), bev=.01)
finish('pot')

blob = b''; man = {}
for k, arrs in assets.items():
    e = {'v': len(arrs[0]), 'i': len(arrs[3])}
    for t, a in zip('pnct', arrs):
        blob += b'\0' * (-len(blob) % 4); e[t] = len(blob); blob += a.tobytes()
    man[k] = e
open(os.path.join(OUT, 'models.bin'), 'wb').write(blob); json.dump(man, open(os.path.join(OUT, 'models.json'), 'w')); print(len(blob))
