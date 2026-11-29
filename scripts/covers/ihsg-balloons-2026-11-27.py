"""Longhand monthly cover, November 2026: 'Asia's Chip Markets Fell Hard. Five Jakarta Stocks Carried the Month.'

Jakarta's exchange district in clear morning sun, seen from above a park. Five striped hot-air balloons
are tied by ropes to the roofs of five bank towers around the twin exchange towers, as if holding them
up, while the rest of the city stands still. Across the bay on the right, a row of chip factories sits
under a storm with curtains of rain. No people, no lettering.
Flat toon shading with Freestyle ink lines, like the 13 and 20 November covers. Helpers follow
ihsg-vista-2026-11-20.py.
Run inside Blender 5.x. Builds everything in a new scene called LonghandCover.
"""
import bpy, math, random
from mathutils import Vector

random.seed(1127)
SCENE_NAME = "LonghandCover"

if SCENE_NAME in bpy.data.scenes:
    old = bpy.data.scenes[SCENE_NAME]
    for o in list(old.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.scenes.remove(old)
scene = bpy.data.scenes.new(SCENE_NAME)
if bpy.context.window:
    bpy.context.window.scene = scene
root = scene.collection

def coll(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or root).children.link(c)
    return c

C_INK = coll("InkMain")
C_LAND, C_CITY, C_STORY = coll("Land", C_INK), coll("City", C_INK), coll("Story", C_INK)
C_CLOUD = coll("Clouds")
C_SOFT = coll("NoInk")

CAM = Vector((300.0, -1000.0, 270.0))
HAZE = (0.890, 0.925, 0.945)        # cool morning haze, mix target in sRGB space

def hex_srgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def lin(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)

def hazed(col, dist):
    f = min(0.6, max(0.0, (dist - 1500.0) / 4200.0))
    f = round(f * 10) / 10
    c = hex_srgb(col)
    return tuple(c[i] * (1 - f) + HAZE[i] * f for i in range(3)), f

_mats = {}
def _toon_nodes(m, shade, shade_rgb, edge):
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = 'CONSTANT'
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (shade_rgb or (shade, shade, shade)) + (1,)
    ramp.color_ramp.elements[1].position = edge
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1.0
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(diff.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[6])
    nt.links.new(mix.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    return nt, mix

def toon(name, col_srgb, shade=0.74, shade_rgb=None, edge=0.2, bands=None):
    key = (name, tuple(round(v, 3) for v in col_srgb), shade, shade_rgb, edge, bands)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    nt, mix = _toon_nodes(m, shade, shade_rgb, edge)
    base = lin(col_srgb)
    if bands:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'Z'
        wave.inputs['Scale'].default_value = bands
        r2 = nt.nodes.new("ShaderNodeValToRGB")
        r2.color_ramp.interpolation = 'CONSTANT'
        r2.color_ramp.elements[0].color = base
        r2.color_ramp.elements[1].position = 0.62
        r2.color_ramp.elements[1].color = tuple(c * 0.8 for c in base[:3]) + (1,)
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
        nt.links.new(wave.outputs['Fac'], r2.inputs[0])
        nt.links.new(r2.outputs[0], mix.inputs[7])
    else:
        mix.inputs[7].default_value = base
    _mats[key] = m
    return m

def striped(name, col_a, col_b, gores=12, shade=0.72):
    """Vertical gores around the object's Z axis, alternating two colours."""
    key = ("striped", name, col_a, col_b, gores)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    nt, mix = _toon_nodes(m, shade, None, 0.2)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ang = nt.nodes.new("ShaderNodeMath"); ang.operation = 'ARCTAN2'
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = gores / (2 * math.pi)
    frac = nt.nodes.new("ShaderNodeMath"); frac.operation = 'FRACT'
    r2 = nt.nodes.new("ShaderNodeValToRGB")
    r2.color_ramp.interpolation = 'CONSTANT'
    r2.color_ramp.elements[0].color = lin(hex_srgb(col_a))
    r2.color_ramp.elements[1].position = 0.5
    r2.color_ramp.elements[1].color = lin(hex_srgb(col_b))
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    nt.links.new(sep.outputs['Y'], ang.inputs[0])
    nt.links.new(sep.outputs['X'], ang.inputs[1])
    nt.links.new(ang.outputs[0], mul.inputs[0])
    nt.links.new(mul.outputs[0], frac.inputs[0])
    nt.links.new(frac.outputs[0], r2.inputs[0])
    nt.links.new(r2.outputs[0], mix.inputs[7])
    _mats[key] = m
    return m

def put(o, c, mat=None, smooth=False):
    for uc in o.users_collection:
        uc.objects.unlink(o)
    c.objects.link(o)
    if mat:
        o.data.materials.clear()
        o.data.materials.append(mat)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
    return o

def dist_to_cam(loc):
    return (Vector(loc) - CAM).length

def box(name, c, loc, size, col, rot=(0, 0, 0), bands=None, haze=True, shade=0.74):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    c_s, f = hazed(col, dist_to_cam(loc)) if haze else (hex_srgb(col), 0)
    return put(o, c, toon(name.split('_')[0], c_s, shade=shade + (1 - shade) * f * 0.6, bands=bands))

def ball(name, c, loc, r, col, scale=(1, 1, 1), sub=2, shade=0.74, shade_rgb=None, edge=0.2, haze=True):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    c_s, f = hazed(col, dist_to_cam(loc)) if haze else (hex_srgb(col), 0)
    return put(o, c, toon(name.split('_')[0], c_s, shade=shade, shade_rgb=shade_rgb, edge=edge), smooth=True)

def cyl(name, c, a, b, r, col, verts=10, haze=True):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    c_s, f = hazed(col, dist_to_cam((a + b) / 2)) if haze else (hex_srgb(col), 0)
    return put(o, c, toon(name.split('_')[0], c_s))

def balloon(name, centre, R, col_a, col_b, gores=12, per_gore=3):
    """A hot-air balloon envelope as one mesh: a teardrop profile turned round the Z axis, cut into
    gores that alternate between two colours, closing at the bottom into a narrow skirt."""
    prof = []
    for j in range(15):
        phi = math.pi * 0.86 * j / 14
        prof.append((R * math.sin(phi), R * 1.12 * math.cos(phi)))
    rb, zb = prof[-1]
    for t in (0.35, 0.7, 1.0):
        prof.append((rb + (R * 0.22 - rb) * t, zb - R * 0.62 * t))
    nseg = gores * per_gore
    verts = [(centre.x, centre.y, centre.z + R * 1.12)]
    for (rr, zz) in prof[1:]:
        for i in range(nseg):
            a = 2 * math.pi * i / nseg
            verts.append((centre.x + rr * math.cos(a), centre.y + rr * math.sin(a), centre.z + zz))
    faces, mats = [], []
    for i in range(nseg):
        faces.append((0, 1 + i, 1 + (i + 1) % nseg)); mats.append((i // per_gore) % 2)
    rings = len(prof) - 1
    for j in range(rings - 1):
        a0, a1 = 1 + j * nseg, 1 + (j + 1) * nseg
        for i in range(nseg):
            faces.append((a0 + i, a1 + i, a1 + (i + 1) % nseg, a0 + (i + 1) % nseg)); mats.append((i // per_gore) % 2)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [tuple(reversed(f)) for f in faces])
    me.update()
    o = bpy.data.objects.new(name, me)
    C_STORY.objects.link(o)
    o.data.materials.append(toon(name + "A", hex_srgb(col_a), shade=0.72))
    o.data.materials.append(toon(name + "B", hex_srgb(col_b), shade=0.72))
    for p, m in zip(me.polygons, mats):
        p.material_index = m
        p.use_smooth = True
    return o

def mesh_obj(name, c, verts, faces, col, haze_at=None, shade=0.74):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    c_s = hazed(col, dist_to_cam(haze_at))[0] if haze_at else hex_srgb(col)
    o.data.materials.append(toon(name.split('_')[0], c_s, shade=shade))
    return o

# ---------- ground, a park in the foreground, the bay ----------
COAST_Y = 2200.0
FAR_Y = 5600.0
mesh_obj("Land_ground", C_LAND, [(-9000, -9000, 0), (9000, -9000, 0), (9000, COAST_Y, 0), (-9000, COAST_Y, 0)], [(0, 1, 2, 3)], "#d9d6c4")
# A wide boulevard below the viewer, with a planted median, and a strip of lawn either side
box("Blvd_road", C_SOFT, (300, -640, 0.12), (4000, 60, 0.12), "#9c9a92", haze=False)
box("Blvd_median", C_SOFT, (300, -640, 0.3), (4000, 12, 0.4), "#a9cf86", haze=False)
box("Blvd_verge_n", C_SOFT, (300, -598, 0.2), (4000, 22, 0.2), "#a9cf86", haze=False)
box("Blvd_verge_s", C_SOFT, (300, -682, 0.2), (4000, 22, 0.2), "#a9cf86", haze=False)
x = -900.0
while x < 1500:
    x += random.uniform(26, 34)
    ball(f"Median_{int(x)}", C_STORY, (x, -640, 10), random.uniform(6.5, 8.5), random.choice(["#5f9d58", "#78b465", "#4f8a4d"]), scale=(1, 1, 0.85), sub=2, haze=False)
    cyl(f"MedianTrunk_{int(x)}", C_STORY, (x, -640, 0), (x, -640, 6), 1.0, "#8a6a48", verts=6, haze=False)
for t in range(40):
    x = random.uniform(-900, 1500)
    ball(f"VergeN_{t}", C_STORY, (x, -598, 7), random.uniform(5, 7), random.choice(["#5f9d58", "#78b465"]), scale=(1, 1, 0.8), sub=2, haze=False)
mesh_obj("Sea_main", C_LAND, [(-30000, COAST_Y, 2.0), (30000, COAST_Y, 2.0), (30000, 60000, 2.0), (-30000, 60000, 2.0)], [(0, 1, 2, 3)], "#6fa5c2")
mesh_obj("Sea_glint", C_SOFT, [(-30000, 6500, 2.4), (500, 6500, 2.4), (500, 10000, 2.4), (-30000, 10000, 2.4)], [(0, 1, 2, 3)], "#b9d6e0")
mesh_obj("Sea_shadow", C_SOFT, [(900, COAST_Y + 200, 2.6), (30000, COAST_Y + 200, 2.6), (30000, FAR_Y, 2.6), (1300, FAR_Y, 2.6)], [(0, 1, 2, 3)], "#56758f")
mesh_obj("Shore_far", C_LAND, [(760, FAR_Y, 2.8), (9000, FAR_Y, 2.8), (9000, FAR_Y + 1400, 2.8), (760, FAR_Y + 1400, 2.8)], [(0, 1, 2, 3)], "#b9c2b0")
mesh_obj("Hill_far", C_SOFT, [(-6000, 9500, 2.5), (-500, 9500, 2.5), (-1200, 9800, 140), (-4500, 9700, 190)], [(0, 1, 2, 3)], "#a9c2b4")

# ---------- city ----------
ROADS_X = [x for x in range(-1700, 2300, 170)]
ROADS_Y = [y for y in range(-580, 2200, 150)]
for x in ROADS_X:
    box(f"Road_v{x}", C_SOFT, (x, (ROADS_Y[0] + COAST_Y) / 2, 0.08), (16, COAST_Y - ROADS_Y[0], 0.12), "#a7a59d")
for y in ROADS_Y:
    box(f"Road_h{y}", C_SOFT, (300, y, 0.1), (4000, 16, 0.12), "#a7a59d")

TOWERS = Vector((300.0, 200.0))
BANKS = [Vector((-60.0, 400.0)), Vector((110.0, 20.0)), Vector((490.0, 20.0)), Vector((680.0, 400.0)), Vector((960.0, 780.0))]
GLASS = ["#5f97cf", "#6fb3c8", "#87a9d6", "#4f86b8", "#9cc4e8"]
STONE = ["#f2e6cc", "#e4a079", "#d9d4cb", "#c9876a", "#efd59c", "#b9c7cf", "#f4d7b0"]
nb = 0

def building(x, y, w, d, h, col, kind):
    global nb
    nb += 1
    n = f"Bldg_{nb}"
    TB = 0.05
    if kind == "round":
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=w / 2, depth=h, location=(x, y, h / 2))
        o = bpy.context.active_object
        o.name = n
        c_s, f = hazed(col, dist_to_cam((x, y, h / 2)))
        put(o, C_CITY, toon("Bldg", c_s, bands=TB))
        return
    tiers = [(1.0, 0.64), (0.8, 0.88), (0.6, 1.0)] if kind == "step" else [(1.0, 1.0)]
    z0 = 0.0
    for k, (f, top) in enumerate(tiers):
        zt = h * top
        box(f"{n}_t{k}", C_CITY, (x, y, (z0 + zt) / 2), (w * f, d * f, zt - z0), col, bands=TB if h > 40 else None)
        z0 = zt

xs = ROADS_X
ys = ROADS_Y + [COAST_Y]
for i in range(len(xs) - 1):
    for j in range(len(ys) - 1):
        x0, x1, y0, y1 = xs[i] + 10, xs[i + 1] - 10, ys[j] + 10, ys[j + 1] - 10
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if abs(cx - TOWERS.x) < 120 and abs(cy - TOWERS.y) < 90:
            continue
        if any(abs(cx - b.x) < 95 and abs(cy - b.y) < 85 for b in BANKS):
            continue
        dcbd = math.hypot(cx - TOWERS.x, cy - (TOWERS.y + 250))
        r = random.random()
        if r < 0.13:
            box(f"Park_{i}_{j}", C_SOFT, (cx, cy, 0.15), (x1 - x0, y1 - y0, 0.12), "#a9cf86")
            for t in range(7):
                ball(f"Tree_{i}_{j}_{t}", C_SOFT, (random.uniform(x0 + 8, x1 - 8), random.uniform(y0 + 8, y1 - 8), 7), random.uniform(6, 9), random.choice(["#5f9d58", "#78b465", "#4f8a4d"]), scale=(1, 1, 0.8), sub=1)
            continue
        n_b = random.choice([1, 2, 2, 3])
        for k in range(n_b):
            w = random.uniform(30, 60) if n_b == 1 else random.uniform(24, 40)
            dd = random.uniform(30, 60) if n_b == 1 else random.uniform(24, 40)
            bx = cx + (random.uniform(-25, 25) if n_b == 1 else (k - (n_b - 1) / 2) * 46)
            by = cy + random.uniform(-20, 20)
            # The city stays low and still around the banks: nothing near them rises above 120.
            if dcbd < 650:
                h = min(120.0, random.uniform(40, 160) * (1.0 - dcbd / 1100))
            elif cy > 1500:
                h = random.uniform(14, 70)
            else:
                h = random.uniform(10, 46)
            kind = random.choice(["box", "step", "round"]) if h > 80 else "box"
            col = random.choice(GLASS) if (h > 70 and random.random() < 0.6) else random.choice(STONE)
            building(bx, by, w, dd, h, col, kind)

for k, x in enumerate(range(-600, 700, 260)):
    box(f"Crane_leg{k}", C_CITY, (x, COAST_Y - 30, 22), (6, 6, 44), "#d8534b")
    box(f"Crane_boom{k}", C_CITY, (x, COAST_Y + 10, 46), (6, 80, 5), "#d8534b")
for k in range(5):
    sx = random.uniform(-1200, 600); sy = random.uniform(COAST_Y + 500, COAST_Y + 2600)
    box(f"Ship_hull{k}", C_CITY, (sx, sy, 6), (90, 22, 10), random.choice(["#2f4a6b", "#8e3b36", "#3d6b5a"]))
    box(f"Ship_deck{k}", C_CITY, (sx + 30, sy, 16), (18, 18, 10), "#f2efe8")

# ---------- the twin exchange towers, the five banks and their balloons ----------
for sx in (-48, 48):
    tx, ty = TOWERS.x + sx, TOWERS.y
    box(f"Twin_shaft{sx}", C_STORY, (tx, ty, 170), (60, 60, 340), "#5b95d0", bands=0.05, haze=False)
    box(f"Twin_crownA{sx}", C_STORY, (tx, ty, 349), (50, 50, 18), "#7fb0de", haze=False)
    box(f"Twin_crownB{sx}", C_STORY, (tx, ty, 366), (37, 37, 16), "#9cc4e8", haze=False)
    box(f"Twin_crownC{sx}", C_STORY, (tx, ty, 380), (24, 24, 12), "#bcd8ef", haze=False)
    box(f"Twin_mast{sx}", C_STORY, (tx, ty, 402), (3.4, 3.4, 32), "#eef3f7", haze=False)
box("Twin_podium", C_STORY, (TOWERS.x, TOWERS.y - 10, 14), (170, 90, 28), "#e9eef3", haze=False)
box("Twin_plaza", C_SOFT, (TOWERS.x, TOWERS.y - 85, 0.3), (190, 60, 0.3), "#f4ead4", haze=False)

BANK_STYLE = [("#efd59c", "#c9876a", 250), ("#d9d4cb", "#4f86b8", 205), ("#f2e6cc", "#2f6d8a", 225), ("#e4a079", "#f2e6cc", 260), ("#b9c7cf", "#4f86b8", 300)]
BALLOON_COLS = [("#2f9a86", "#f4ead4"), ("#c96736", "#f4ead4"), ("#d8a63a", "#f4ead4"), ("#2266a4", "#f4ead4"), ("#2f9a86", "#d8a63a")]
for k, (b, (stone, trim, h)) in enumerate(zip(BANKS, BANK_STYLE)):
    w = 64
    box(f"Bank_base{k}", C_STORY, (b.x, b.y, 12), (w + 16, w + 16, 24), "#e9eef3", haze=False)
    box(f"Bank_shaft{k}", C_STORY, (b.x, b.y, h / 2), (w, w, h), stone, bands=0.06, haze=False)
    box(f"Bank_cornice{k}", C_STORY, (b.x, b.y, h + 4), (w + 8, w + 8, 8), trim, haze=False)
    box(f"Bank_roof{k}", C_STORY, (b.x, b.y, h + 14), (w - 18, w - 18, 12), "#eef0f2", haze=False)
    # Balloon: a striped envelope, a narrowing skirt, a wicker basket on four cords,
    # and four taut ropes from the basket down to the corners of the roof.
    bc = Vector((b.x, b.y, h + 185))
    balloon(f"Balloon{k}", bc, 56, *BALLOON_COLS[k])
    basket = bc + Vector((0, 0, -112))
    box(f"Basket{k}", C_STORY, basket, (15, 15, 11), "#a8763e", haze=False)
    box(f"BasketRim{k}", C_STORY, basket + Vector((0, 0, 6.5)), (17, 17, 2), "#7d5530", haze=False)
    for sx_, sy_ in ((-6, -6), (6, -6), (-6, 6), (6, 6)):
        cyl(f"Cord{k}", C_STORY, basket + Vector((sx_, sy_, 7)), bc + Vector((sx_ * 1.9, sy_ * 1.9, -86)), 0.45, "#3b3f47", verts=5, haze=False)
    for cx_, cy_ in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        corner = Vector((b.x + cx_ * (w / 2 - 3), b.y + cy_ * (w / 2 - 3), h + 8))
        cyl(f"Rope{k}", C_STORY, corner, basket + Vector((cx_ * 7, cy_ * 7, -5)), 0.7, "#5b4a3a", verts=5, haze=False)

for y in ROADS_Y[:7]:
    for side in (-14, 14):
        x = -700.0
        while x < 1300:
            x += random.uniform(34, 46)
            if any(abs(x - b.x) < 60 and abs(y + side - b.y) < 60 for b in BANKS) or (abs(x - TOWERS.x) < 110 and abs(y - TOWERS.y) < 70):
                continue
            if any(abs(x - rx) < 14 for rx in ROADS_X):
                continue
            ball(f"StreetTree_{int(x)}_{y}_{side}", C_STORY if y < 0 else C_SOFT, (x, y + side, 9), random.uniform(6, 8), random.choice(["#5f9d58", "#78b465", "#4f8a4d"]), scale=(1, 1, 0.85), sub=2)
car_cols = ["#e9473f", "#f4c542", "#2f6db5", "#ffffff", "#3d9b6d", "#f08a2b"]
for i in range(90):
    if random.random() < 0.55:
        y = random.choice(ROADS_Y[1:6]) + random.choice((-4, 4)); x = random.uniform(-500, 1100); size = (6.0, 2.8, 2.4)
    else:
        x = random.choice(ROADS_X[6:18]) + random.choice((-4, 4)); y = random.uniform(-300, 900); size = (2.8, 6.0, 2.4)
    box(f"Car_{i}", C_SOFT, (x, y, 1.4), size, random.choice(car_cols))

# ---------- chip factories on the far shore, under the storm ----------
for k in range(7):
    fx = 950 + k * 210 + random.uniform(-30, 30)
    fw, fd = random.uniform(150, 190), random.uniform(90, 130)
    box(f"Fab_hall{k}", C_CITY, (fx, FAR_Y + 300, 22), (fw, fd, 44), "#e7ebee")
    box(f"Fab_band{k}", C_CITY, (fx, FAR_Y + 300 - fd / 2 - 0.5, 30), (fw * 0.92, 2, 6), "#5f97cf")
    for s in range(3):
        box(f"Fab_unit{k}_{s}", C_CITY, (fx - fw / 3 + s * fw / 3, FAR_Y + 300, 50), (24, 24, 12), "#c9ced6")
    cyl(f"Fab_stack{k}", C_CITY, (fx + fw / 2 - 14, FAR_Y + 330, 0), (fx + fw / 2 - 14, FAR_Y + 330, 92), 6, "#d9d4cb", verts=12)

# ---------- the storm over the far shore on the right, with rain ----------
nc = 0
def storm_top(x):
    u = (x - 700) / 1700.0
    return 520 + 170 * math.sin(math.pi * min(1.0, max(0.0, u)))
for i in range(80):
    x = random.uniform(760, 2500); y = random.uniform(5100, 5800)
    ball(f"CloudBase_{i}", C_CLOUD, (x, y, random.uniform(330, 370)), random.uniform(80, 120), "#566278", scale=(1.6, 1, 0.38), sub=2, shade_rgb=(0.72, 0.74, 0.82), edge=0.45, haze=False)
for i in range(190):
    x = random.uniform(780, 2450); y = random.uniform(5100, 5750)
    z = random.uniform(390, storm_top(x) - 50)
    ball(f"Cloud_{nc}", C_CLOUD, (x, y, z), random.uniform(60, 100), "#7b879c", scale=(1.15, 1, 0.8), sub=3, shade_rgb=(0.62, 0.66, 0.76), edge=0.45, haze=False)
    nc += 1
for i in range(70):
    x = random.uniform(820, 2400); y = random.uniform(5100, 5400)
    z = storm_top(x) - random.uniform(10, 60)
    ball(f"CloudTop_{i}", C_CLOUD, (x, y, z), random.uniform(50, 85), "#c9ced9", scale=(1.1, 1, 0.85), sub=3, shade_rgb=(0.66, 0.70, 0.80), edge=0.4, haze=False)
for i in range(110):
    x = random.uniform(780, 2450); y = random.uniform(5100, 5700)
    cyl(f"Rain_{i}", C_SOFT, (x, y, 340), (x - 70, y - 30, 3.0), random.uniform(3.0, 4.5), random.choice(["#93a0b4", "#a3aec0", "#8592a8"]), verts=6, haze=False)
for i in range(24):
    x = random.uniform(-2600, -200); y = random.uniform(6500, 8500)
    ball(f"Fair_{i}", C_CLOUD, (x, y, random.uniform(300, 460)), random.uniform(80, 150), "#fbf6ec", scale=(1.6, 1, 0.55), sub=2, shade_rgb=(0.86, 0.86, 0.9), edge=0.4, haze=False)

# ---------- light, world, camera ----------
sun_d = Vector((0.55, 0.45, -0.70)).normalized()       # morning sun from the east, behind the viewer's left
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", 'SUN'))
sun.data.energy = 4.0
sun.data.angle = math.radians(0.8)
sun.rotation_mode = 'QUATERNION'
sun.rotation_quaternion = (-sun_d).to_track_quat('Z', 'Y')
root.objects.link(sun)

world = bpy.data.worlds.new("CoverSky")
world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
bg = wn["Background"]
tc = wn.new("ShaderNodeTexCoord")
sep = wn.new("ShaderNodeSeparateXYZ")
rampw = wn.new("ShaderNodeValToRGB")
rampw.color_ramp.elements[0].position = 0.52
rampw.color_ramp.elements[0].color = lin(hex_srgb("#e8f1f5"))
rampw.color_ramp.elements[1].position = 1.0
rampw.color_ramp.elements[1].color = lin(hex_srgb("#8fbfe6"))
mid = rampw.color_ramp.elements.new(0.7)
mid.color = lin(hex_srgb("#c4def0"))
wl.new(tc.outputs["Window"], sep.inputs[0])
wl.new(sep.outputs["Y"], rampw.inputs[0])
wl.new(rampw.outputs[0], bg.inputs[0])
bg.inputs[1].default_value = 1.0
lp = wn.new("ShaderNodeLightPath")
black = wn.new("ShaderNodeBackground"); black.inputs[1].default_value = 0.0
mixw = wn.new("ShaderNodeMixShader")
wl.new(lp.outputs["Is Camera Ray"], mixw.inputs[0])
wl.new(black.outputs[0], mixw.inputs[1])
wl.new(bg.outputs[0], mixw.inputs[2])
wl.new(mixw.outputs[0], wn["World Output"].inputs[0])
scene.world = world

cam = bpy.data.objects.new("CoverCam", bpy.data.cameras.new("CoverCam"))
cam.location = CAM
cam.rotation_euler = (math.radians(83.0), 0, 0)
cam.data.lens = 28
cam.data.shift_y = 0.09                 # lift the frame so the balloons sit below the cover title
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 36
cam.data.clip_start = 3.0
cam.data.clip_end = 70000
root.objects.link(cam)
scene.camera = cam

r = scene.render
r.engine = 'BLENDER_EEVEE'
r.resolution_x, r.resolution_y, r.resolution_percentage = 2048, 3072, 100
r.film_transparent = False
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
ee = scene.eevee
for attr, val in (("taa_render_samples", 32), ("use_shadows", True), ("shadow_resolution_scale", 1.0)):
    if hasattr(ee, attr):
        setattr(ee, attr, val)

r.use_freestyle = True
r.line_thickness_mode = 'ABSOLUTE'
r.line_thickness = 2.4
INK = (0.11, 0.15, 0.20)
vl = scene.view_layers[0]
fs = vl.freestyle_settings
fs.crease_angle = math.radians(128)
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("Ink")
ls.select_by_visibility = True
ls.visibility = 'VISIBLE'
ls.select_by_edge_types = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
ls.select_by_collection = True
ls.collection = C_INK
ls.collection_negation = 'INCLUSIVE'
ls.linestyle.color = INK
ls.linestyle.thickness = 2.4
tm = ls.linestyle.thickness_modifiers.new("Far", 'DISTANCE_FROM_CAMERA')
tm.range_min, tm.range_max = 500.0, 4200.0
tm.value_min, tm.value_max = 1.0, 0.35
tm.blend = 'MULTIPLY'
ls.linestyle.use_length_min = True
ls.linestyle.length_min = 14.0
lc = fs.linesets.new("CloudInk")
lc.select_by_visibility = True
lc.visibility = 'VISIBLE'
lc.select_by_edge_types = True
lc.select_silhouette = True
lc.select_border = True
lc.select_crease = False
lc.select_by_collection = True
lc.collection = C_CLOUD
lc.collection_negation = 'INCLUSIVE'
lc.linestyle = bpy.data.linestyles.new("CloudLine")
lc.linestyle.color = (0.24, 0.27, 0.34)
lc.linestyle.thickness = 1.6
lc.linestyle.use_length_min = True
lc.linestyle.length_min = 24.0

result = {"clouds": nc, "buildings": nb, "objects": len(scene.objects)}
