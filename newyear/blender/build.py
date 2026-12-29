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

# ========== 목욕 마당 ==========
WOOD, WOOD2, ROCK = '#c98f5a', '#a86d3f', '#8d8a96'
# 열린 사우나 오두막: 앞(-y)이 트여 있다. 안쪽 9 x 6
box(9.6, 6.6, .3, '#b98252', (0, 0, .15), cut=5)
for i in range(11): box(9.4, .22, .4, [WOOD, WOOD2][i % 2], (0, 3.1, .5 + i * .4), bev=.06)
for sx in (-1, 1):
    for i in range(11): box(.22, 6.2, .4, [WOOD, WOOD2][i % 2], (sx * 4.7, 0, .5 + i * .4), bev=.06)
    box(.34, .34, 4.5, '#8a5631', (sx * 4.7, -3.1, 2.5))
box(6.4, 1.1, .34, '#dba56c', (-1.3, 1.0, .47), cut=3); box(6.4, 1.1, .68, '#e6b57e', (-1.3, 2.3, .64), cut=3)
for i in range(4): box(6.4, .04, .02, '#8a5631', (-1.3, .6 + i * .27, .65), bev=0); box(6.4, .04, .02, '#8a5631', (-1.3, 1.9 + i * .27, .99), bev=0)
cyl(.8, .8, 1.1, '#34343f', (3.4, 1.9, .85), n=16); cyl(.62, .62, .1, '#ff7a30', (3.4, 1.9, 1.4), n=16)
for i in range(20): a = i * 2.4; r = .7 * math.sqrt(i / 20); ball(.2, ['#6a6670', '#7d7884', '#55525c'][i % 3], (3.4 + r * math.cos(a), 1.9 + r * math.sin(a), 1.5), (1, .9, .7), 1)
cyl(.16, .16, 4.4, '#34343f', (3.4, 2.5, 3.4), n=12)
for x in (-3.4, .6): box(.7, .06, .5, '#fff3d6', (x, 2.97, 3.1)); 
cyl(.3, .24, .42, WOOD, (2.1, .5, .5), n=16); cyl(.27, .27, .04, '#7fd0ee', (2.1, .5, .66), n=16)
for sy in (-1, 1):
    a = .5 * sy; box(10.8, 4.2, .2, '#8a5631', (0, sy * 1.75, 5.45), (-a, 0, 0), cut=4); box(10.9, 4.0, .28, SNOW, (0, sy * 1.7, 5.66), (-a, 0, 0), bev=.13)
finish('hut', .6)
# 노천탕 돌 (가로 반지름 8, 세로 5)
for i in range(42):
    a = i / 42 * 2 * math.pi; k = random.uniform(.55, .85); r = 1 + (i % 2) * .05
    ball(k, [ROCK, '#7b7886', '#a3a0ab'][i % 3], (8.3 * r * math.cos(a), 5.3 * r * math.sin(a), .12), (1.1, .9, .62), 2, (0, 0, a))
    if i % 3 == 0: ball(k * .8, SNOW, (8.4 * r * math.cos(a), 5.4 * r * math.sin(a), .34), (1.1, .9, .4), 2)
for x, y, k in ((-6.5, 5.6, 1.5), (-4.6, 6.3, 1.1), (6.7, 5.4, 1.7)): ball(k, '#7b7886', (x, y, .5), (1.1, .8, 1), 2); ball(k * .8, SNOW, (x, y, .5 + k * .5), (1.1, .8, .55), 2)
finish('rocks', .5)
# 카피바라: 유자를 머리에 얹고 탕에 앉는다. 앞 = -y
CB = '#a8744a'; ball(.95, CB, (0, .35, .45), (.92, 1.25, .8), 3); ball(.62, '#b38055', (0, -.72, 1.0), (.82, 1.05, .8), 3); ball(.4, '#8d5c3a', (0, -1.22, .92), (.95, .6, .85), 3)
for s in (-1, 1): ball(.15, '#7d5033', (s * .36, -.42, 1.45), (.8, .6, 1)); ball(.065, '#221511', (s * .36, -1.08, 1.17), (1, .8, 1)); ball(.045, '#3a2218', (s * .11, -1.44, 1.03), n=1); ball(.1, '#f0957a', (s * .42, -1.06, .97), (1, .6, .7))
tube([(-.13, -1.43, .8), (0, -1.46, .76), (.13, -1.43, .8)], .022, '#3a2218', 6)
ball(.24, '#ffb52e', (0, -.6, 1.62)); cyl(.03, .03, .08, '#4a7a35', (0, -.6, 1.87), n=6); ball(.09, '#5d9a45', (.09, -.6, 1.88), (1.3, .6, .3), 1); finish('capy', .4)
ball(.2, '#ffc23c', (0, 0, 0), (1, 1, .92)); cyl(.03, .02, .05, '#4a7a35', (0, 0, .19), n=6); finish('yuzu', .3)
# 냉탕: 안쪽 6 x 4.4
for i in range(12):
    for y in (-2.45, 2.45): box(.5, .5, .36, ['#ffffff', '#5fb4e8'][i % 2], (-2.95 + i * .536, y, .18), bev=.03)
for i in range(8):
    for x in (-3.25, 3.25): box(.5, .5, .36, ['#5fb4e8', '#ffffff'][i % 2], (x, -1.9 + i * .543, .18), bev=.03)
box(6.2, 4.6, .06, '#2f7fc4', (0, 0, .03), bev=0)
for x in (-1.6, 1.6): cyl(.1, .1, 1.5, '#dfe5ea', (x, 2.6, .9), n=10)
box(5, .5, .24, '#dfe5ea', (0, 2.6, 1.7)); 
for i in range(9): ball(.32, SNOW, (-2.2 + i * .55, 2.6, 1.86), (1, .9, .5)); 
finish('cold', .5)
# 외기욕 의자, 앞 = -y
for i in range(5): box(.2, 1.5, .07, WOOD, (-.48 + i * .24, 0, .36), (.12, 0, 0), .02); box(.2, 1.5, .07, WOOD, (-.48 + i * .24, 1.05, .82), (.95, 0, 0), .02)
for s in (-1, 1): box(.12, 1.5, .08, WOOD2, (s * .68, .1, .78)); box(.1, .1, .8, WOOD2, (s * .68, -.55, .4)); box(.1, .1, .8, WOOD2, (s * .68, .75, .4))
finish('chair', .5)
# 목욕탕 굴뚝과 들어가는 문
cyl(1.15, .8, 13, '#c8644e', (0, 0, 6.5), n=24, cuts=9); 
for z in (9.8, 11.2, 12.7): r = 1.15 - .35 * z / 13; cyl(r + .07, r + .05, .5, '#fff6ea', (0, 0, z), n=24)
cyl(.68, .68, .1, '#2a2326', (0, 0, 13.0), n=24); cyl(1.6, 1.4, .5, STN, (0, 0, .25), n=24); finish('chimney', .4)
for s in (-1, 1): cyl(.27, .25, 3.9, '#8a5631', (s * 3.1, 0, 1.95), cuts=4); cyl(.42, .36, .4, STN, (s * 3.1, 0, .2)); box(.5, 1.5, .24, GRN, (s * 3.1, 0, 3.95)); box(.36, 1.1, .2, BLU, (s * 3.1, 0, 4.15))
box(7.2, .4, .4, GRN, (0, 0, 3.75), cut=3); box(7.4, .3, .16, '#e4694a', (0, 0, 4.05), bev=.03)
for i in range(9): ball(.11, ['#f0c14b', '#f4efe2'][i % 2], (-2.4 + i * .6, -.21, 3.75), (1, .4, 1), 1); ball(.11, ['#f0c14b', '#f4efe2'][i % 2], (-2.4 + i * .6, .21, 3.75), (1, .4, 1), 1)
def gz(x, y): return 4.35 + 1.15 * (1 - abs(y) / 1.7) ** 1.35 + .5 * (abs(x) / 4.6) ** 3
bm = bmesh.new(); GV = [[bm.verts.new((-4.6 + 9.2 * i / 72, -1.7 + 3.4 * j / 16, gz(-4.6 + 9.2 * i / 72, -1.7 + 3.4 * j / 16) + .1 * abs(math.sin((i / 72 * 9.2) * math.pi / .5)))) for j in range(17)] for i in range(73)]
for i in range(72):
    for j in range(16): bm.faces.new((GV[i][j], GV[i+1][j], GV[i+1][j+1], GV[i][j+1]))
add(bm, lambda c, n: SNOW if abs(c.y) < .62 + .22 * math.sin(c.x * 2.1) else '#414c5e', smooth=True)
bm = bmesh.new(); GV = [[bm.verts.new((-4.6 + 9.2 * i / 24, -1.7 + 3.4 * j / 8, gz(-4.6 + 9.2 * i / 24, -1.7 + 3.4 * j / 8) - .1)) for j in range(9)] for i in range(25)]
for i in range(24):
    for j in range(8): bm.faces.new((GV[i][j], GV[i][j+1], GV[i+1][j+1], GV[i+1][j]))
add(bm, '#2f7a62', smooth=True)
tube([(-4.7 + 9.4 * i / 16, 0, gz(-4.7 + 9.4 * i / 16 if abs(-4.7 + 9.4 * i / 16) < 4.6 else 4.6, 0) + .14) for i in range(17)], .16, '#e9e4d6', 8)
finish('gate', .5)
# 윷, 말, 줄다리기 줄. 윷은 길이 방향 x, 납작한 면이 +z
def stick(mark):
    bm = bmesh.new(); n = 10; A = [[bm.verts.new((x, .19 * math.cos(math.pi + math.pi * i / n) * k, .19 * math.sin(math.pi + math.pi * i / n) * k)) for i in range(n + 1)] for x, k in ((-.85, .7), (-.7, 1), (.7, 1), (.85, .7))]
    for a, b in zip(A, A[1:]):
        for i in range(n + 1): j = (i + 1) % (n + 1); bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(A[0]); bm.faces.new(A[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    add(bm, lambda c, nn: '#f7dfb2' if nn.z > .8 else '#7d4a2a')
    if mark: box(.3, .06, .02, '#dd3b2a', (0, 0, .005), (0, 0, .78), 0); box(.3, .06, .02, '#dd3b2a', (0, 0, .005), (0, 0, -.78), 0)
    else:
        for x in (-.4, 0, .4): box(.05, .22, .02, '#7d4a2a', (x, 0, .003), (0, 0, .5), 0)
stick(False); finish('yut', .2); stick(True); finish('yutx', .2)
ball(.27, '#ffffff', (0, .02, .25), (1, 1.15, .85), 2); ball(.19, '#ffffff', (0, -.13, .56), n=2); ball(.07, '#ffae3c', (0, -.33, .53), (1.2, 1, .5), 1)
for s in (-1, 1): ball(.028, '#20140f', (s * .08, -.29, .61), n=1)
finish('mal', .3)
for i in range(60): ball(.17, ['#e8d3a4', '#d5ba85'][i % 2], (-8.85 + i * .3, 0, 0), (1.15, .8, .8), 1, (0, .5, 0))
box(.1, .06, .9, '#dd3b2a', (0, -.1, -.35), bev=.02); ball(.26, '#dd3b2a', (0, 0, 0)); finish('rope', .3)

# ========== 마을과 놀거리 ==========
def tiled(W, D, Z, H, lift, rib=.5, nx=64, ny=18, snow=.4):
    f = lambda x, y: Z + H * max(0, 1 - abs(y) / D) ** 1.3 + lift * (abs(x) / W) ** 3 * (.4 + .6 * abs(y) / D)
    for top in (True, False):
        bm = bmesh.new(); a, b = (nx, ny) if top else (16, 8); g = [[bm.verts.new((x, y, f(x, y) + (.09 * abs(math.sin(x * math.pi / rib)) if top else -.12))) for y in [-D + 2 * D * j / b for j in range(b + 1)]] for x in [-W + 2 * W * i / a for i in range(a + 1)]]
        for i in range(a):
            for j in range(b): q = (g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]); bm.faces.new(q if top else q[::-1])
        add(bm, (lambda c, n: SNOW if abs(c.y) < D * (snow + .13 * math.sin(c.x * 1.9 + c.y)) else '#44506a') if top else '#6b4a38', smooth=True)
    tube([(x, 0, f(x, 0) + .14) for x in [-W + 2 * W * i / 12 for i in range(13)]], .17, '#e9e4d6', 7)
# 한옥, 앞 = -y
box(8, 5, .6, STN, (0, 0, .3), cut=3); box(6.8, 3.8, 2.7, '#f6ead2', (0, 0, 1.95), cut=3)
for x in (-3.4, -1.15, 1.15, 3.4):
    for y in (-1.95, 1.95): box(.26, .26, 2.8, '#7a4a2e', (x, y, 2))
for y in (-1.98, 1.98): box(7.1, .2, .24, '#7a4a2e', (0, y, 3.25)); box(7.1, .2, .2, '#7a4a2e', (0, y, .75))
box(7, 1.0, .16, '#a8703f', (0, -2.4, .72)); tiled(5, 3.5, 3.3, 1.7, .7); finish('house', .5)
for x in (-2.28, 0, 2.28):
    box(1.7, .08, 1.9, '#ffd27a', (x, -1.98, 2), bev=0)
    for i in range(4): box(.05, .03, 1.9, '#8a5631', (x - .6 + i * .4, -2.03, 2), bev=0)
    for i in range(4): box(1.7, .03, .05, '#8a5631', (x, -2.03, 1.3 + i * .45), bev=0)
finish('housel', 0)
# 포장마차 셋: 붕어빵, 어묵, 호떡. 앞 = -y
def stall(c, k):
    box(3.6, 1.5, 1.05, '#c98f5a', (0, 0, .52), cut=2); box(3.8, 1.7, .1, '#f3dfb8', (0, 0, 1.1)); box(3.62, .06, .5, c, (0, -.78, .6), bev=0)
    for x in (-1.75, 1.75):
        for y in (-.7, .7): cyl(.06, .06, 3, '#8a5631', (x, y, 1.5), n=8)
    for i in range(8):
        x = -1.75 + i * .5; col = c if i % 2 else '#fff6ea'
        box(.5, 2.6, .07, col, (x, -.15, 3.05), (.16, 0, 0), 0); cyl(.25, .25, .06, col, (x, -1.42, 2.8), (math.pi/2, 0, 0), 12)
    ball(1.3, SNOW, (0, .3, 3.05), (1.3, .75, .16), 2)
    if k == 0:
        box(1.3, .9, .2, '#34343f', (-.7, 0, 1.25))
        for i in range(6): ball(.17, '#d98c3f', (-1.05 + (i % 3) * .36, -.2 + (i // 3) * .4, 1.42), (1.25, .7, .5)); 
    if k == 1:
        box(1.7, 1, .4, '#c9ced6', (-.5, 0, 1.3)); box(1.55, .85, .05, '#e9c98a', (-.5, 0, 1.49), bev=0)
        for i in range(8): cyl(.02, .02, .7, '#c98f5a', (-1.1 + i * .17, -.2 + (i % 2) * .35, 1.75), (.15, .1, 0), 6); ball(.1, '#f0d3a0', (-1.1 + i * .17, -.2 + (i % 2) * .35, 1.55), (1, 1, 1.4), 1)
    if k == 2:
        cyl(.62, .62, .14, '#34343f', (-.6, 0, 1.22), n=24)
        for i in range(5): cyl(.17, .17, .07, '#e0a04a', (-.6 + .34 * math.cos(i * 1.257), .34 * math.sin(i * 1.257), 1.33), n=14)
    for i in range(3): cyl(.16, .13, .3, ['#fffaf0', '#ffd6cc', '#d9ecff'][i], (.8 + i * .36, .1, 1.3), n=12)
stall('#e5392c', 0); finish('stall0', .5); stall('#2f8a6d', 1); finish('stall1', .5); stall('#ff9a2e', 2); finish('stall2', .5)
# 손에 드는 간식
ball(.17, '#d98c3f', (0, 0, 0), (1.25, .5, .8)); ball(.12, '#c47a30', (.2, 0, 0), (.7, .35, 1.1)); ball(.02, '#3a2218', (-.12, -.08, .04), n=1); finish('bung', .2)
cyl(.014, .014, .7, '#c98f5a', (0, 0, 0), n=6)
for i in range(3): ball(.1, ['#f0d3a0', '#e6bf82'][i % 2], (0, 0, .05 + i * .14), (1.2, .7, .8))
finish('odeng', .2); cyl(.19, .19, .06, '#e0a04a', (0, 0, 0), (math.pi/2, 0, 0), 18); ball(.05, '#8a4a1e', (0, -.03, 0), (1.4, .5, 1.4), 1); finish('hotteok', .2)
# 달집
for i in range(18):
    a = i / 18 * 2 * math.pi; b = Vector((2.1 * math.cos(a), 2.1 * math.sin(a), 0)); t = Vector((.25 * math.cos(a), .25 * math.sin(a), 5.2)); tube([b, t], .13, ['#8a5a36', '#74482a', '#9c6b42'][i % 3], 7)
for i in range(26): a = i * 2.4; z = .4 + (i / 26) * 3.6; r = 2 - z * .38; ball(.42, ['#2c6b52', '#37805f'][i % 2], (r * math.cos(a), r * math.sin(a), z), (1, 1, .6), 1)
for i in range(14): a = i / 14 * 2 * math.pi; ball(.42, ['#a9a39a', '#8f8a83'][i % 2], (2.9 * math.cos(a), 2.9 * math.sin(a), .15), (1, 1, .8), 2)
finish('dal', .5)
# 눈오리 눈사람, 복주머니, 썰매, 방패연, 동백 덤불, 결승문
ball(.8, SNOW, (0, 0, .65), (1, 1.05, .9), 3); ball(.55, SNOW, (0, -.08, 1.65), n=3); ball(.18, '#ff9a2e', (0, -.62, 1.6), (1.2, 1.1, .45), 2)
for s in (-1, 1): ball(.06, '#221a24', (s * .2, -.55, 1.8), n=1); ball(.09, '#ffb0a0', (s * .33, -.5, 1.62), (1, .5, .7), 1)
lathe([(.4, -.1), (.52, -.08), (.54, .06), (.4, .1)], '#dd3b2a', 20, (0, -.03, 1.28)); box(.2, .1, .6, '#dd3b2a', (.3, -.5, 1.0), (.1, 0, .2)); finish('snowduck', .35)
ball(.36, '#e5392c', (0, 0, .36), (1, .75, .95), 3); lathe([(.12, 0), (.2, .08), (.27, .2), (.2, .2), (.08, .1)], '#ff6a50', 16, (0, 0, .62)); cyl(.15, .15, .06, '#ffd45c', (0, 0, .68), n=14); ball(.15, '#ffd45c', (0, -.24, .36), (1, .3, 1), 2)
for s in (-1, 1): ball(.06, '#ffd45c', (s * .2, -.1, .62), n=1); cyl(.015, .015, .25, '#ffd45c', (s * .2, -.1, .5), n=6)
finish('pouch', .2)
box(1.1, 1.7, .1, '#d9704a', (0, 0, .3)); box(1.1, .3, .1, '#d9704a', (0, -.92, .4), (-.7, 0, 0))
for s in (-1, 1): box(.1, 1.9, .1, '#8a5631', (s * .42, 0, .08)); box(.08, .08, .2, '#8a5631', (s * .42, .5, .18)); box(.08, .08, .2, '#8a5631', (s * .42, -.5, .18))
finish('sled', .4)
box(1.5, .05, 1.9, '#fffaf0', (0, 0, 0), bev=0); box(1.5, .06, .45, '#e5392c', (0, 0, .72), bev=0); box(.7, .06, .5, '#3577e0', (-.4, 0, -.7), bev=0); box(.7, .06, .5, '#ffd23c', (.4, 0, -.7), bev=0); cyl(.32, .32, .08, '#c9b8e0', (0, 0, 0), (math.pi/2, 0, 0), 24)
for i in range(6): box(.12, .03, .5, ['#e5392c', '#ffd23c'][i % 2], (0, 0, -1.25 - i * .5), (0, .3 * (-1) ** i, 0), 0)
finish('kite', 0)
for i in range(9): a = i * 2.4; r = .5 * math.sqrt(i / 9); ball(.4, ['#2c6b52', '#235a44'][i % 2], (r * 1.4 * math.cos(a), r * 1.4 * math.sin(a), .35 + .25 * (1 - r)), (1, 1, .85), 2)
for i in range(9): a = i * 2.4 + .7; r = .75 * math.sqrt((i + 1) / 10); ball(.13, ['#ef3f4e', '#ff6f7d'][i % 2], (r * math.cos(a), r * math.sin(a) - .1, .85 - r * .35), (1, 1, .7), 1); ball(.045, '#ffd45c', (r * math.cos(a), r * math.sin(a) - .16, .92 - r * .35), n=1)
for i in range(3): ball(.28, SNOW, (-.3 + i * .32, .12, .82), (1.1, .9, .4), 2)
finish('bush', .4)
for s in (-1, 1): cyl(.24, .2, 5, '#fffaf0', (s * 6.6, 0, 2.5), cuts=3); [cyl(.27, .27, .4, '#e5392c', (s * 6.6, 0, .6 + i * 1.1), n=16) for i in range(4)]; ball(.45, '#ffd45c', (s * 6.6, 0, 5.2))
box(13.2, .3, 1.2, '#e5392c', (0, 0, 4.5), cut=2)
for i in range(12): box(.55, .34, .3, '#fffaf0', (-6 + i * 1.09, 0, 4.05), bev=0); 
finish('arch', .3)

blob = b''; man = {}
for k, arrs in assets.items():
    e = {'v': len(arrs[0]), 'i': len(arrs[3])}
    for t, a in zip('pnct', arrs):
        blob += b'\0' * (-len(blob) % 4); e[t] = len(blob); blob += a.tobytes()
    man[k] = e
open(os.path.join(OUT, 'models.bin'), 'wb').write(blob); json.dump(man, open(os.path.join(OUT, 'models.json'), 'w')); print(len(blob))
