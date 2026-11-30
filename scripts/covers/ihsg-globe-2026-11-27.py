"""Longhand monthly cover, November 2026: 'Asia's Chip Markets Fell Hard. Five Jakarta Stocks Carried the Month.'

A globe in the night sky, turned to Southeast and East Asia. Five striped hot-air balloons rise from
Jakarta on ropes that meet at the city, while a storm with rain sits over Taiwan, South Korea and Japan.
No people, no lettering. The map is the site's own NASA land and water data, drawn flat with an ink
coast by globe-texture-2026-11-27.py. Toon shading with Freestyle ink lines, like the other covers.
Run inside Blender 5.x with the map path in LONGHAND_GLOBE_MAP. Builds a scene called LonghandCover.
"""
import bpy, math, os, random
from mathutils import Vector, Matrix

random.seed(1130)
SCENE_NAME = "LonghandCover"
MAP = os.environ.get("LONGHAND_GLOBE_MAP", "earth-toon.png")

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
C_GLOBE, C_STORY = coll("Globe", C_INK), coll("Story", C_INK)
C_CLOUD = coll("Clouds")
C_SOFT = coll("NoInk")

R = 1000.0
VIEW_LAT, VIEW_LON = 10.0, 115.0          # the point of the globe that faces the camera

def hex_srgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def lin(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)

_mats = {}
def toon(name, col, shade=0.72, edge=0.2, emit_only=False):
    key = (name, col, shade, edge, emit_only)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    if emit_only:
        em.inputs[0].default_value = lin(hex_srgb(col))
    else:
        diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
        s2r = nt.nodes.new("ShaderNodeShaderToRGB")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = 'CONSTANT'
        ramp.color_ramp.elements[0].color = (shade, shade, shade, 1)
        ramp.color_ramp.elements[1].position = edge
        ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1.0
        mix.inputs[7].default_value = lin(hex_srgb(col))
        nt.links.new(diff.outputs[0], s2r.inputs[0])
        nt.links.new(s2r.outputs[0], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], mix.inputs[6])
        nt.links.new(mix.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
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

def ball(name, c, loc, r, col, scale=(1, 1, 1), sub=2, shade=0.72, edge=0.2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return put(o, c, toon(name.split('_')[0], col, shade=shade, edge=edge), smooth=True)

def cyl(name, c, a, b, r, col, verts=8, emit_only=False):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return put(o, c, toon(name.split('_')[0], col, emit_only=emit_only))

def box(name, c, loc, size, col):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return put(o, c, toon(name.split('_')[0], col))

# ---------- the globe ----------
# Turn the globe so VIEW_LAT, VIEW_LON faces the camera (on -Y): spin about Z, then tilt about X.
SPIN = math.radians(-90.0 - VIEW_LON)
TILT = math.radians(VIEW_LAT)
ROT = Matrix.Rotation(TILT, 4, 'X') @ Matrix.Rotation(SPIN, 4, 'Z')

def surface(lat, lon, h=0.0):
    la, lo = math.radians(lat), math.radians(lon)
    v = Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)))
    return (ROT @ v.to_4d()).to_3d() * (R + h)

bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=R, location=(0, 0, 0))
globe = bpy.context.active_object
globe.name = "Globe"
globe.matrix_world = ROT
put(globe, C_GLOBE, smooth=True)
m = bpy.data.materials.new("GlobeMap")
m.use_nodes = True
nt = m.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
out = nt.nodes.new("ShaderNodeOutputMaterial")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nrm = nt.nodes.new("ShaderNodeVectorMath"); nrm.operation = 'NORMALIZE'
lon = nt.nodes.new("ShaderNodeMath"); lon.operation = 'ARCTAN2'
u_mul = nt.nodes.new("ShaderNodeMath"); u_mul.operation = 'MULTIPLY_ADD'; u_mul.inputs[1].default_value = 1 / (2 * math.pi); u_mul.inputs[2].default_value = 0.5
lat = nt.nodes.new("ShaderNodeMath"); lat.operation = 'ARCSINE'
v_mul = nt.nodes.new("ShaderNodeMath"); v_mul.operation = 'MULTIPLY_ADD'; v_mul.inputs[1].default_value = 1 / math.pi; v_mul.inputs[2].default_value = 0.5
uv = nt.nodes.new("ShaderNodeCombineXYZ")
img = nt.nodes.new("ShaderNodeTexImage")
img.image = bpy.data.images.load(MAP)
img.interpolation = 'Cubic'
img.extension = 'REPEAT'
nt.links.new(tc.outputs['Object'], nrm.inputs[0])
nt.links.new(nrm.outputs[0], sep.inputs[0])
nt.links.new(sep.outputs['Y'], lon.inputs[0])
nt.links.new(sep.outputs['X'], lon.inputs[1])
nt.links.new(lon.outputs[0], u_mul.inputs[0])
nt.links.new(sep.outputs['Z'], lat.inputs[0])
nt.links.new(lat.outputs[0], v_mul.inputs[0])
nt.links.new(u_mul.outputs[0], uv.inputs['X'])
nt.links.new(v_mul.outputs[0], uv.inputs['Y'])
nt.links.new(uv.outputs[0], img.inputs[0])
diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
s2r = nt.nodes.new("ShaderNodeShaderToRGB")
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = 'CONSTANT'
ramp.color_ramp.elements[0].color = (0.56, 0.6, 0.72, 1)        # the night side, cooler and darker
ramp.color_ramp.elements[1].position = 0.12
ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1.0
nt.links.new(diff.outputs[0], s2r.inputs[0])
nt.links.new(s2r.outputs[0], ramp.inputs[0])
nt.links.new(ramp.outputs[0], mix.inputs[6])
nt.links.new(img.outputs['Color'], mix.inputs[7])
# a thin pale rim of atmosphere where the surface turns away from the camera
lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs['Blend'].default_value = 0.5
rim = nt.nodes.new("ShaderNodeValToRGB")
rim.color_ramp.interpolation = 'CONSTANT'
rim.color_ramp.elements[0].color = (0, 0, 0, 1)
rim.color_ramp.elements[1].position = 0.93
rim.color_ramp.elements[1].color = (1, 1, 1, 1)
mix2 = nt.nodes.new("ShaderNodeMix"); mix2.data_type = 'RGBA'; mix2.blend_type = 'MIX'
mix2.inputs[7].default_value = lin(hex_srgb("#d4ecf2"))
nt.links.new(lw.outputs['Facing'], rim.inputs[0])
nt.links.new(rim.outputs[0], mix2.inputs[0])
nt.links.new(mix.outputs[2], mix2.inputs[6])
em = nt.nodes.new("ShaderNodeEmission")
nt.links.new(mix2.outputs[2], em.inputs[0])
nt.links.new(em.outputs[0], out.inputs[0])
globe.data.materials.append(m)

# A soft halo behind the globe, two rings, flat and without ink
for k, (rr, col) in enumerate(((R * 1.075, "#24474f"), (R * 1.035, "#356670"))):
    bpy.ops.mesh.primitive_circle_add(vertices=180, radius=rr, fill_type='NGON', location=(0, 300 + k * 10, 0), rotation=(math.pi / 2, 0, 0))
    put(bpy.context.active_object, C_SOFT, toon(f"Halo{k}", col, emit_only=True))

# ---------- Jakarta and the five balloons ----------
JKT = surface(-6.2, 106.8, 2.0)
normal = JKT.normalized()
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=24, depth=4, location=JKT)
pin = bpy.context.active_object
pin.name = "Jakarta_ring"
pin.rotation_mode = 'QUATERNION'
pin.rotation_quaternion = normal.to_track_quat('Z', 'Y')
put(pin, C_STORY, toon("JakartaRing", "#f2b134", shade=0.9))
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=10, depth=6, location=JKT + normal * 1.5)
dot = bpy.context.active_object
dot.rotation_mode = 'QUATERNION'
dot.rotation_quaternion = normal.to_track_quat('Z', 'Y')
put(dot, C_STORY, toon("JakartaDot", "#c96736", shade=0.9))

def balloon(name, centre, rb, col_a, col_b, gores=12, per_gore=3):
    prof = []
    for j in range(15):
        phi = math.pi * 0.86 * j / 14
        prof.append((rb * math.sin(phi), rb * 1.12 * math.cos(phi)))
    r0, z0 = prof[-1]
    for t in (0.35, 0.7, 1.0):
        prof.append((r0 + (rb * 0.22 - r0) * t, z0 - rb * 0.62 * t))
    nseg = gores * per_gore
    verts = [(centre.x, centre.y, centre.z + rb * 1.12)]
    for (rr, zz) in prof[1:]:
        for i in range(nseg):
            a = 2 * math.pi * i / nseg
            verts.append((centre.x + rr * math.cos(a), centre.y + rr * math.sin(a), centre.z + zz))
    faces, mats = [], []
    for i in range(nseg):
        faces.append((0, 1 + i, 1 + (i + 1) % nseg)); mats.append((i // per_gore) % 2)
    for j in range(len(prof) - 2):
        a0, a1 = 1 + j * nseg, 1 + (j + 1) * nseg
        for i in range(nseg):
            faces.append((a0 + i, a1 + i, a1 + (i + 1) % nseg, a0 + (i + 1) % nseg)); mats.append((i // per_gore) % 2)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [tuple(reversed(f)) for f in faces])
    me.update()
    o = bpy.data.objects.new(name, me)
    C_STORY.objects.link(o)
    o.data.materials.append(toon(name + "A", col_a, shade=0.72))
    o.data.materials.append(toon(name + "B", col_b, shade=0.72))
    for p, mi in zip(me.polygons, mats):
        p.material_index = mi
        p.use_smooth = True
    return o

# Five balloons rise up and out from Jakarta, in front of the globe, fanned to the left of the storm.
BALLOONS = [  # offset from Jakarta in world x and z, distance toward the camera, size, colours
    (-430, 760, 980, 88, "#2f9a86", "#f4ead4"),
    (-190, 1010, 1120, 96, "#c96736", "#f4ead4"),
    (60, 860, 1060, 90, "#d8a63a", "#f4ead4"),
    (-470, 1150, 1180, 82, "#2266a4", "#f4ead4"),
    (230, 1120, 1000, 80, "#2f9a86", "#d8a63a"),
]
for k, (dx, dz, toward, rb, ca, cb) in enumerate(BALLOONS):
    c = Vector((JKT.x + dx, JKT.y - toward, JKT.z + dz))
    balloon(f"Balloon{k}", c, rb, ca, cb)
    basket = c + Vector((0, 0, -rb * 2.0))
    box(f"Basket_{k}", C_STORY, basket, (rb * 0.27, rb * 0.27, rb * 0.2), "#a8763e")
    box(f"BasketRim_{k}", C_STORY, basket + Vector((0, 0, rb * 0.12)), (rb * 0.31, rb * 0.31, rb * 0.04), "#7d5530")
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        q = rb * 0.11
        cyl(f"Cord_{k}", C_STORY, basket + Vector((sx * q, sy * q, rb * 0.12)), c + Vector((sx * q * 1.9, sy * q * 1.9, -rb * 1.54)), rb * 0.009, "#3b3f47", verts=5)
    cyl(f"Rope_{k}", C_STORY, basket + Vector((0, 0, -rb * 0.1)), JKT + normal * 4, 1.6, "#5b4a3a", verts=6)

# ---------- the storm over Taiwan, South Korea and Japan ----------
STORM = [(23.7, 121.0, 1.0), (36.4, 127.9, 1.0), (35.8, 138.5, 1.1), (29.5, 125.5, 0.8), (33.0, 132.5, 0.8), (26.0, 124.0, 0.6)]
nc = 0
for la, lo, wgt in STORM:
    for i in range(int(16 * wgt)):
        p = surface(la + random.uniform(-2.4, 2.4), lo + random.uniform(-2.8, 2.8), random.uniform(50, 90))
        ball(f"Cloud_{nc}", C_CLOUD, p, random.uniform(18, 32), random.choice(["#7b879c", "#8a95a8", "#6d7a90"]), sub=3, shade=0.7, edge=0.45)
        nc += 1
    for i in range(int(10 * wgt)):
        p = surface(la + random.uniform(-2.5, 2.5), lo + random.uniform(-3.0, 3.0), random.uniform(85, 110))
        ball(f"CloudTop_{nc}", C_CLOUD, p, random.uniform(18, 30), "#c9ced9", sub=3, shade=0.75, edge=0.4)
        nc += 1
    for i in range(int(18 * wgt)):
        # rain slants south and west of each cloud, so the streaks show below the cloud from the camera
        la2, lo2 = la + random.uniform(-2.0, 1.0), lo + random.uniform(-2.4, 2.4)
        cyl(f"Rain_{nc}_{i}", C_SOFT, surface(la2 - 1.0, lo2, 48), surface(la2 - 4.2, lo2 - 1.2, 3), random.uniform(2.4, 3.2), random.choice(["#a9b6c8", "#bcc6d4"]), verts=5, emit_only=True)

# ---------- stars ----------
for i in range(260):
    x = random.uniform(-1400, 1400); z = random.uniform(-900, 2600)
    if x * x + z * z < (R * 1.12) ** 2:
        continue
    s = random.choice([1.6, 2.0, 2.6, 3.4]) if random.random() > 0.08 else 5.5
    ball(f"Star_{i}", C_SOFT, (x, 900, z), s, random.choice(["#f4ead4", "#fbf6ec", "#e9d8a6"]), sub=1, shade=1.0)

# ---------- a crescent moon in the upper right, balancing the title on the left ----------
MOON = Vector((880.0, 1200.0, 2050.0))
ball("Moon_disc", C_STORY, MOON, 120, "#f4ead4", sub=4, shade=0.95)
ball("Moon_shade", C_SOFT, MOON + Vector((-55, -40, 25)), 118, "#14262b", sub=4, shade=1.0)
for k, (dx, dz, rr) in enumerate(((50, -30, 16), (78, 32, 11), (30, 58, 8))):
    ball(f"Crater_{k}", C_SOFT, MOON + Vector((dx, -118, dz)), rr, "#e2d4b0", scale=(1, 0.2, 1), sub=2, shade=1.0)

# ---------- light, world, camera ----------
sun_d = Vector((0.55, 0.75, -0.38)).normalized()       # from the upper left, in front of the globe
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", 'SUN'))
sun.data.energy = 4.0
sun.data.use_shadow = False            # no cast shadows: balloons would leave grey smudges on the map
sun.rotation_mode = 'QUATERNION'
sun.rotation_quaternion = (-sun_d).to_track_quat('Z', 'Y')
root.objects.link(sun)

world = bpy.data.worlds.new("CoverSky")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = lin(hex_srgb("#14262b"))
bg.inputs[1].default_value = 1.0
scene.world = world

cam = bpy.data.objects.new("CoverCam", bpy.data.cameras.new("CoverCam"))
cam.location = (0.0, -6200.0, 640.0)
cam.rotation_euler = (math.radians(90.0), 0, 0)
cam.data.lens = 62
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 36
cam.data.clip_start = 10.0
cam.data.clip_end = 30000
root.objects.link(cam)
scene.camera = cam

r = scene.render
r.engine = 'BLENDER_EEVEE'
r.resolution_x, r.resolution_y, r.resolution_percentage = 2048, 3072, 100
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
ee = scene.eevee
if hasattr(ee, "taa_render_samples"):
    ee.taa_render_samples = 32

r.use_freestyle = True
r.line_thickness_mode = 'ABSOLUTE'
r.line_thickness = 2.4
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
ls.linestyle.color = (0.11, 0.15, 0.20)
ls.linestyle.thickness = 3.0
ls.linestyle.use_length_min = True
ls.linestyle.length_min = 10.0
lc = fs.linesets.new("CloudInk")
lc.select_by_visibility = True
lc.visibility = 'VISIBLE'
lc.select_by_edge_types = True
lc.select_silhouette = True
lc.select_border = True
lc.select_by_collection = True
lc.collection = C_CLOUD
lc.collection_negation = 'INCLUSIVE'
lc.linestyle = bpy.data.linestyles.new("CloudLine")
lc.linestyle.color = (0.20, 0.23, 0.30)
lc.linestyle.thickness = 1.8

result = {"clouds": nc, "objects": len(scene.objects), "jakarta": tuple(round(v) for v in JKT)}
