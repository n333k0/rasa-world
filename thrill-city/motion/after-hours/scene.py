# After hours: one script rebuilds the whole shot from nothing (Blender 4.5, headless).
#   blender -b -P motion/after-hours/scene.py -- --size 720x1280 --frames 0-143 --engine eevee --samples 16 --out /path/frames
# Arguments
#   --size WxH        picture size (default 540x960)
#   --frames a-b|a,b  film frames at 24 fps, 0..143 (default 0-143). Frame f is the moment t = f / 24 s.
#   --engine          eevee | cycles (identifiers are read from Blender, not hardcoded)
#   --samples N       Eevee TAA samples or Cycles samples
#   --out DIR         where the PNG frames go (never inside the repo)
#   --cam             film | story | feed | wide   (film = the moving camera; the others are still cameras, each framed for its shape)
#   --grey            block-out: every surface grey, only the sign and the lights keep their colour
#   --haze 0|1        volume haze (default 1 in Eevee, 0 in Cycles where it costs 2 to 4x)
#   --blend PATH      also save the .blend there (scratch folder only)
#   --threads N       CPU threads (default 9 of 12, other builders share this machine)
#   --force           render frames that already exist (by default they are skipped, so a stopped run can be resumed)
#   --noglare         leave out the lens glow in the compositor     --exposure N   film exposure in stops (default 0)
#   --opt k=v,...     quality switches for tests: halo, glare, pocket, haze, cold, spec, bump, mirror, vol, tile, rt, gi, bokeh, srays, ssteps, vshadow, vss
# What was used for the finished pieces
#   film    --size 720x1280 --frames 0-143 --engine eevee --samples 16            (upscaled to 1080x1920 in ffmpeg)
#   stills  --size 1080x1920 --engine cycles --samples 112 --cam story            (feed 1080x1350 and wide 1920x1080 with 80 samples; frame 96 = 4.0 s)
# Units are metres, Z is up. The car sits at the origin with its nose toward +X. Seeds are fixed: same call, same frames.
import bpy, bmesh, sys, os, math, time, random
from mathutils import Vector, Matrix, Quaternion
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))                       # thrill-city/
LOGO = os.path.join(ROOT, 'brand', 'logo', 'thrill-city.png')       # the one logo, used as it is
PARTS = os.path.join(ROOT, 'motion', 'shared', 'logo', 'parts.png')  # R gold track, G rose script, B CITY
GLOWMAP = os.path.join(ROOT, 'motion', 'shared', 'logo', 'glow.jpg')  # the logo's own light, blurred wide

def arg(name, default=None, flag=False):
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if flag: return ('--' + name) in a
    return a[a.index('--' + name) + 1] if ('--' + name) in a else default

W, H = [int(v) for v in arg('size', '540x960').split('x')]
FR = arg('frames', '0-143')
FRAMES = list(range(int(FR.split('-')[0]), int(FR.split('-')[1]) + 1)) if '-' in FR else [int(v) for v in FR.split(',')]
ENGINE = arg('engine', 'eevee'); SAMPLES = int(arg('samples', '32')); OUT = arg('out', '/tmp/after-hours')
CAM = arg('cam', 'film'); GREY = arg('grey', flag=True); HAZE = int(arg('haze', '1' if ENGINE == 'eevee' else '0'))
THREADS = int(arg('threads', '9')); BLEND = arg('blend'); EXPOSURE = float(arg('exposure', '0')); NOGLARE = arg('noglare', flag=True)
OPT = dict(kv.split('=') for kv in arg('opt', '').split(',') if '=' in kv)      # quality switches, e.g. --opt vol=48,rt=2
opt = lambda k, d: type(d)(OPT.get(k, d))
FPS, NFRAMES = 24, 144
random.seed(7); np.random.seed(7)

# ---------------------------------------------------------------- the plan in numbers
ROSE, GOLD, CREAM = (0.752, 0.078, 0.125), (0.672, 0.301, 0.072), (0.982, 0.964, 0.823)   # #e14e63 #d6954c #fdfbea in linear light
SIGN_W = 3.6; SIGN_H = SIGN_W / (1322 / 1076)              # the logo plane, real size
SIGN_C = Vector((-4.6, 3.2, 4.715)); SIGN_N = Vector((0.914, -0.407, 0)).normalized()   # centre, facing direction
SIGN_T = Vector((-SIGN_N.y, SIGN_N.x, 0))                   # along the sign, to the viewer's right
OFF = 0.03                                                  # how visible the dead tubes are
# the strike, frame by frame at 24 fps: (script, city, track, all, overshoot). Two false starts, then steady from frame 39 (1.6 s).
STRIKE = {24: (0.45, 0, 0, 0, 1), 25: (0.22, 0, 0, 0, 1),
          29: (0.80, 0.55, 0, 0, 1), 30: (0.50, 0.70, 0.15, 0, 1), 31: (0.10, 0, 0, 0, 1),
          34: (1, 1, 0.35, 0, 1.30), 35: (1, 1, 0.80, 0, 1.18), 36: (0.82, 0.90, 1, 0, 1.0), 37: (1, 1, 1, 1, 1.08), 38: (1, 1, 1, 1, 1.03)}
def sign_state(f):
    if f < 24: return (0, 0, 0, 0, 1)
    if f >= 39: return (1, 1, 1, 1, 1)
    return STRIKE.get(f, (0, 0, 0, 0, 1))
def lit(f):
    """How much each part is on at frame f: script, city, track (0..1.3)."""
    s, c, t, a, o = sign_state(f); k = lambda v: (a + (1 - a) * v) * o
    return k(s), k(c), k(t)

CAR = Vector((0, 0, 0.75))
C0 = Vector((4.33, -2.5, 1.10))                             # film camera at frame 0
PUSH = 0.5; RISE = 0.04                                     # the one move: 0.5 m toward the car's front, 4 cm up
def cam_pos(f):
    u = min(1, max(0, f / (NFRAMES - 1))); s = 1 - (1 - u) ** 1.5       # moving from frame 0, slowing to rest at the end
    d = (Vector((0.75, -0.1, 0)) - Vector((C0.x, C0.y, 0))).normalized()
    return C0 + d * PUSH * s + Vector((0, 0, RISE * s))
def heading(az, pitch): a, p = math.radians(az), math.radians(pitch); return Vector((-math.cos(a) * math.cos(p), math.sin(a) * math.cos(p), math.sin(p)))
def on_line(dist, z=1.1): return Vector((dist * math.cos(math.radians(30)), -dist * math.sin(math.radians(30)), z))
CAMS = {   # name: (position, view direction, lens mm, f-stop). The still cameras are separate framings, not crops.
    'film':  (C0, heading(32.4, 2.6), 35, 4.5),                  # fixed heading for the whole push: no pan, only the dolly
    'story': (on_line(6.2), heading(31.3, 9.4), 35, 4.5),        # further back and tilted up: dark sky above the sign for a headline
    'feed':  (on_line(5.3), heading(31.5, 10.6), 35, 4.5),
    'wide':  (on_line(9.5), heading(20.6, 5.8), 35, 4.5),        # sign and car in the right two thirds, the left third stays calm
}
BEACON = Vector((-91.0, 98.0, 13.6))                        # far right, on the crest of the lift hill
STILL_FRAME = 96                                            # 4.0 s: the lit, settled state

# ---------------------------------------------------------------- small helpers
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; COL = sc.collection
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def link(o): COL.objects.link(o); return o

class Mesh:
    """Collects simple solids into one mesh."""
    def __init__(s): s.bm = bmesh.new(); s.smooth = []
    def _mark(s, verts, flat_caps=True):
        fs = {f for v in verts for f in v.link_faces}
        for f in fs: f.smooth = (len(f.verts) == 4) if flat_caps else True
        return fs
    def cyl(s, p0, p1, r, seg=12, r1=None):
        p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
        m = Matrix.Translation((p0 + p1) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        s._mark(bmesh.ops.create_cone(s.bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r1 is None else r1, depth=d.length, matrix=m)['verts'])
    def box(s, lo, hi, bevel=0.0, m=None):
        lo, hi = Vector(lo), Vector(hi); r = bmesh.ops.create_cube(s.bm, size=1); vs = r['verts']
        for v in vs: v.co = Vector(((lo.x + hi.x) / 2 + v.co.x * (hi.x - lo.x), (lo.y + hi.y) / 2 + v.co.y * (hi.y - lo.y), (lo.z + hi.z) / 2 + v.co.z * (hi.z - lo.z)))
        if bevel:
            es = list({e for v in vs for e in v.link_edges}); out = bmesh.ops.bevel(s.bm, geom=es, offset=bevel, segments=3, affect='EDGES', profile=0.5)
            vs = list({v for f in out['faces'] for v in f.verts} | {v for v in vs if v.is_valid}); vs = list({v for f in s._mark(vs, False) for v in f.verts})
        if m is not None: bmesh.ops.transform(s.bm, matrix=m, verts=vs)
    def beam(s, p0, p1, w, h):
        p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
        m = Matrix.Translation((p0 + p1) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        s.box((-w / 2, -h / 2, -d.length / 2), (w / 2, h / 2, d.length / 2), m=m)
    def ball(s, c, r, sx=1, sy=1, sz=1, m=None, sub=3):
        mm = Matrix.Translation(Vector(c)) @ (m or Matrix.Identity(4)) @ Matrix.Diagonal((r * sx, r * sy, r * sz, 1))
        s._mark(bmesh.ops.create_icosphere(s.bm, subdivisions=sub, radius=1, matrix=mm)['verts'], False)
    def done(s, name, mat=None):
        me = bpy.data.meshes.new(name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        o = link(bpy.data.objects.new(name, me))
        if mat: me.materials.append(mat)
        return o

def tube(name, pts, r, mat, cyclic=False, kind='POLY', res=6):
    """A round bar through the points (a curve with a bevel)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER' if kind == 'BEZIER' else 'POLY')
    if kind == 'BEZIER':
        sp.bezier_points.add(len(pts) - 1)
        for b, p in zip(sp.bezier_points, pts): b.co = Vector(p); b.handle_left_type = b.handle_right_type = 'AUTO'
        sp.resolution_u = 14
    else:
        sp.points.add(len(pts) - 1)
        for b, p in zip(sp.points, pts): b.co = (*p, 1)
    sp.use_cyclic_u = cyclic
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat); return o

class NT:
    """Short hand for building shader node trees. Nodes are looked up by type, never by name."""
    def __init__(s, name, clear=False):
        s.mat = bpy.data.materials.new(name); s.mat.use_nodes = True; s.nt = s.mat.node_tree
        if clear: s.nt.nodes.clear()
        s.out = next((n for n in s.nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) or s.nt.nodes.new('ShaderNodeOutputMaterial')
        s.bsdf = next((n for n in s.nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    def node(s, typ, ins=None, **props):
        n = s.nt.nodes.new(typ)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (ins or {}).items(): s.set(n.inputs[k], v)
        return n
    def set(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, sock)
        elif v is not None: sock.default_value = v
    def math(s, op, a, b=None, c=None, clamp=False):
        n = s.node('ShaderNodeMath', operation=op, use_clamp=clamp); s.set(n.inputs[0], a)
        if b is not None: s.set(n.inputs[1], b)
        if c is not None: s.set(n.inputs[2], c)
        return n.outputs[0]
    def mix(s, f, a, b):          # colours
        n = s.node('ShaderNodeMix', data_type='RGBA'); s.set(n.inputs[0], f); s.set(n.inputs[6], a); s.set(n.inputs[7], b); return n.outputs[2]
    def mixf(s, f, a, b):         # numbers
        n = s.node('ShaderNodeMix', data_type='FLOAT'); s.set(n.inputs[0], f); s.set(n.inputs[2], a); s.set(n.inputs[3], b); return n.outputs[0]
    def ramp(s, v, a, b, lo=0.0, hi=1.0):   # smoothstep from a to b, mapped to lo..hi
        n = s.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.set(n.inputs['Value'], v)
        n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b; n.inputs['To Min'].default_value = lo; n.inputs['To Max'].default_value = hi; return n.outputs[0]
    def noise(s, vec, scale, detail=3.0, rough=0.55, dist=0.0):
        n = s.node('ShaderNodeTexNoise'); s.set(n.inputs['Vector'], vec); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
    def pos(s): return s.node('ShaderNodeNewGeometry').outputs['Position']
    def obj(s): return s.node('ShaderNodeTexCoord').outputs['Object']
    def scaled(s, vec, sx, sy, sz):
        n = s.node('ShaderNodeVectorMath', operation='MULTIPLY'); s.set(n.inputs[0], vec); n.inputs[1].default_value = (sx, sy, sz); return n.outputs[0]
    def xyz(s, vec): n = s.node('ShaderNodeSeparateXYZ'); s.set(n.inputs[0], vec); return n.outputs
    def bump(s, h, strength=0.3, dist=0.01, normal=None):
        n = s.node('ShaderNodeBump'); s.set(n.inputs['Height'], h); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist
        if normal is not None: s.set(n.inputs['Normal'], normal)
        return n.outputs[0]
    def p(s, **kw):
        for k, v in kw.items(): s.set(s.bsdf.inputs[k.replace('_', ' ')], v)
        return s.mat

# ---------------------------------------------------------------- materials (every one has a flaw built in)
def m_grey():
    t = NT('grey'); return t.p(Base_Color=(0.22, 0.22, 0.22, 1), Roughness=0.55)

def m_concrete(name, tint=1.0, line=False, wet=0.5, puddles=0.56, spot=None):
    """Wet concrete: darker where it is soaked, mirror-smooth puddles with an uneven edge, joints, and a worn yellow edge line."""
    t = NT(name); P = t.pos(); x, y, z = t.xyz(P)
    big = t.noise(P, 0.42, 3.0, 0.5, 0.9); fine = t.noise(P, 7.0, 4.0, 0.6)
    level = t.math('ADD', big, t.math('MULTIPLY', fine, 0.07))
    pud = t.ramp(level, puddles, puddles + 0.035)
    if spot:                                                     # a puddle placed on purpose (for the sign's reflection)
        for (cx, cy, r) in spot:
            d = t.math('SQRT', t.math('ADD', t.math('POWER', t.math('SUBTRACT', x, cx), 2.0), t.math('POWER', t.math('MULTIPLY', t.math('SUBTRACT', y, cy), 1.5), 2.0)))
            d = t.math('ADD', d, t.math('MULTIPLY', t.math('SUBTRACT', t.noise(P, 2.6, 3.0, 0.6, 0.5), 0.5), 0.75))
            pud = t.math('MAXIMUM', pud, t.ramp(d, r, r - 0.07))
    damp = t.ramp(level, puddles - 0.22, puddles)                # soaked ring around each puddle
    grain = t.noise(P, 90.0, 2.0, 0.7); var = t.noise(P, 1.7, 4.0, 0.6)
    base = t.mix(var, (0.20 * tint, 0.19 * tint, 0.18 * tint, 1), (0.34 * tint, 0.32 * tint, 0.29 * tint, 1))
    base = t.mix(t.ramp(grain, 0.35, 0.75), base, (0.12 * tint, 0.115 * tint, 0.11 * tint, 1))
    joint = t.math('LESS_THAN', t.math('ABSOLUTE', t.math('SUBTRACT', t.math('FRACT', t.math('DIVIDE', t.math('ADD', x, 100.0), 2.4)), 0.5)), 0.0045)
    base = t.mix(joint, base, (0.01, 0.01, 0.01, 1))
    rough = t.mixf(damp, 0.5, 0.2) if ENGINE == 'cycles' else t.mixf(damp, 0.30, 0.09)     # Eevee needs a smoother film of water to show any mirror at all
    if line:                                                     # worn safety line along the platform edge
        on = t.math('MULTIPLY', t.math('GREATER_THAN', y, -1.14), t.math('LESS_THAN', y, -0.97))
        edge = t.math('MULTIPLY', t.ramp(y, -1.14, -1.115), t.ramp(y, -0.97, -0.995))                    # paint is thinner at its edges
        wear = t.ramp(t.noise(P, 2.3, 5.0, 0.7, 0.2), 0.55, 0.72)                                        # scuffed away where feet turn
        chip = t.ramp(t.noise(P, 46.0, 3.0, 0.6), 0.5, 0.68)
        paint = t.math('MULTIPLY', t.math('MULTIPLY', on, edge), t.math('SUBTRACT', 1.0, t.math('MAXIMUM', t.math('MULTIPLY', wear, 0.95), t.math('MULTIPLY', chip, 0.55)), clamp=True))
        base = t.mix(paint, base, (0.50, 0.30, 0.025, 1)); rough = t.mixf(paint, rough, 0.3)
    wetdark = t.mixf(damp, 1.0 - wet * 0.45, 1.0 - wet)          # wet concrete is darker
    base = t.mix(pud, t.mix(1.0, base, base), base)
    dark = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); dark.inputs[0].default_value = 1.0
    t.set(dark.inputs[6], base); g = t.node('ShaderNodeCombineColor'); t.set(g.inputs[0], wetdark); t.set(g.inputs[1], wetdark); t.set(g.inputs[2], wetdark); t.set(dark.inputs[7], g.outputs[0])
    h = t.math('ADD', t.math('MULTIPLY', grain, 0.5), t.math('ADD', t.math('MULTIPLY', fine, 0.5), t.math('MULTIPLY', joint, -3.0)))
    if ENGINE == 'eevee': h = t.math('ADD', t.math('MULTIPLY', fine, 0.5), t.math('MULTIPLY', joint, -3.0))     # Eevee turns fine bump into noise that kills the sheen
    nrm = t.bump(t.math('MULTIPLY', h, t.math('SUBTRACT', 1.0, pud)), 0.55 if ENGINE == 'cycles' else opt('bump', 0.1), 0.004)
    return t.p(Base_Color=dark.outputs[2], Roughness=t.mixf(pud, rough, 0.012), Normal=nrm, IOR=t.mixf(pud, 1.5, 1.33))

def m_paint():
    """Deep red candy paint under a wet clear coat: vertical water streaks, road grime low on the body."""
    t = NT('car paint'); P = t.obj(); x, y, z = t.xyz(P)
    streak = t.noise(t.scaled(P, 26.0, 26.0, 1.3), 1.0, 4.0, 0.6, 0.3)
    spots = t.noise(P, 55.0, 3.0, 0.6)
    grime = t.math('MULTIPLY', t.ramp(z, 0.62, 0.38), t.ramp(t.noise(P, 6.0, 4.0, 0.6), 0.3, 0.7), clamp=True)
    base = t.mix(grime, (0.205, 0.004, 0.009, 1), (0.03, 0.012, 0.01, 1))
    wetness = t.math('MAXIMUM', t.ramp(streak, 0.5, 0.62), t.ramp(spots, 0.6, 0.7))
    coat_r = t.mixf(wetness, 0.065, 0.012)
    nrm = t.bump(t.math('ADD', t.math('MULTIPLY', t.ramp(streak, 0.48, 0.64), 1.0), t.math('MULTIPLY', t.ramp(spots, 0.58, 0.72), 0.6)), 0.12, 0.002)
    return t.p(Base_Color=base, Metallic=0.35, Roughness=t.mixf(grime, 0.36, 0.6), Coat_Weight=t.mixf(grime, 1.0, 0.35), Coat_Roughness=coat_r, Coat_Normal=nrm, Coat_IOR=1.5)

def m_chrome(name='chrome', scuff=0.3):
    """Chrome that has been handled: fine scuffs raise the roughness in patches, water spots dull it in dots."""
    t = NT(name); P = t.obj()
    s1 = t.noise(t.scaled(P, 4.0, 60.0, 60.0), 3.0, 5.0, 0.7); s2 = t.noise(P, 130.0, 2.0, 0.5); patch = t.noise(P, 9.0, 3.0, 0.6)
    sc_ = t.math('MULTIPLY', t.ramp(s1, 0.5, 0.62), t.ramp(patch, 0.38, 0.62)); dots = t.ramp(s2, 0.62, 0.72)
    rough = t.math('ADD', 0.035, t.math('ADD', t.math('MULTIPLY', sc_, scuff), t.math('MULTIPLY', dots, 0.16)))
    nrm = t.bump(dots, 0.1, 0.001)
    return t.p(Base_Color=t.mix(sc_, (0.86, 0.87, 0.88, 1), (0.6, 0.6, 0.6, 1)), Metallic=1.0, Roughness=rough, Normal=nrm)

def m_steel(name, col=(0.014, 0.016, 0.02, 1), rough=0.4, metal=0.0, rust=True):
    """Painted steel that has stood outside: uneven sheen, a little rust bleeding at random."""
    t = NT(name); P = t.pos(); n = t.noise(P, 5.0, 4.0, 0.6); r = t.ramp(t.noise(P, 14.0, 5.0, 0.7), 0.62, 0.72) if rust else 0.0
    base = t.mix(r, col, (0.09, 0.03, 0.012, 1)) if rust else col
    return t.p(Base_Color=base, Metallic=metal, Roughness=t.math('ADD', rough - 0.12, t.math('MULTIPLY', n, 0.3)), Coat_Weight=0.5, Coat_Roughness=0.08)

def m_rail():
    """Track rail: dark paint, a band polished bright where the wheels run, grease and dirt where the wheels sit."""
    t = NT('rail'); P = t.pos(); x, y, z = t.xyz(P); N = t.node('ShaderNodeNewGeometry').outputs['Normal']
    top = t.ramp(t.xyz(N)[2], 0.72, 0.86)
    near = t.math('MINIMUM', t.math('ABSOLUTE', t.math('SUBTRACT', x, 0.70)), t.math('ABSOLUTE', t.math('ADD', x, 0.70)))
    grime = t.math('MULTIPLY', t.ramp(near, 0.38, 0.05), t.ramp(t.noise(P, 16.0, 4.0, 0.65), 0.25, 0.6), clamp=True)
    n = t.noise(P, 6.0, 3.0, 0.6)
    base = t.mix(top, (0.016, 0.02, 0.026, 1), (0.55, 0.56, 0.58, 1)); base = t.mix(grime, base, (0.006, 0.005, 0.004, 1))
    return t.p(Base_Color=base, Metallic=t.math('MULTIPLY', top, t.math('SUBTRACT', 1.0, grime)), Roughness=t.mixf(grime, t.mixf(top, t.math('ADD', 0.3, t.math('MULTIPLY', n, 0.25)), 0.2), 0.7), Coat_Weight=0.4, Coat_Roughness=0.06)

def m_tyre():
    """Urethane wheel: amber, dusty and dark with track grease."""
    t = NT('tyre'); P = t.pos(); g = t.ramp(t.noise(P, 30.0, 4.0, 0.7), 0.3, 0.7)
    return t.p(Base_Color=t.mix(t.math('MULTIPLY', g, 0.75), (0.42, 0.2, 0.03, 1), (0.02, 0.015, 0.01, 1)), Roughness=t.mixf(g, 0.34, 0.65))

def m_vinyl():
    t = NT('vinyl'); P = t.obj(); s = t.noise(P, 220.0, 2.0, 0.5); w = t.ramp(t.noise(P, 45.0, 3.0, 0.6), 0.55, 0.68)
    return t.p(Base_Color=(0.012, 0.012, 0.014, 1), Roughness=t.mixf(w, 0.42, 0.06), Normal=t.bump(t.math('ADD', s, w), 0.25, 0.001), Coat_Weight=0.3)

def m_water():
    t = NT('water bead')
    if ENGINE == 'cycles': return t.p(Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.33, Transmission_Weight=1.0)
    return t.p(Base_Color=(0.12, 0.003, 0.006, 1), Roughness=0.04, IOR=1.33, Metallic=0.0)      # Eevee: a clear skin over the paint colour

def m_dark(name='far', col=(0.004, 0.005, 0.007, 1)):
    t = NT(name); return t.p(Base_Color=col, Roughness=0.8)

def m_sign():
    """The sign is the logo file: its colours as light, its alpha as holes. Value nodes switch the three parts on."""
    t = NT('sign', clear=True)
    uv = t.node('ShaderNodeTexCoord').outputs['UV']
    img = bpy.data.images.load(LOGO); img.alpha_mode = 'STRAIGHT'
    tex = t.node('ShaderNodeTexImage', {'Vector': uv}, image=img, extension='CLIP', interpolation='Cubic')
    pim = bpy.data.images.load(PARTS); pim.colorspace_settings.name = 'Non-Color'
    par = t.node('ShaderNodeTexImage', {'Vector': uv}, image=pim, extension='CLIP')
    sep = t.node('ShaderNodeSeparateColor', {'Color': par.outputs['Color']})
    k = {}
    for n in ('script', 'city', 'track', 'all', 'over'):
        v = t.node('ShaderNodeValue'); v.label = n; v.outputs[0].default_value = 1.0; k[n] = v.outputs[0]
    w = t.math('ADD', t.math('ADD', t.math('MULTIPLY', sep.outputs[0], k['track']), t.math('MULTIPLY', sep.outputs[1], k['script'])), t.math('MULTIPLY', sep.outputs[2], k['city']))
    on = t.math('ADD', k['all'], t.math('MULTIPLY', t.math('SUBTRACT', 1.0, k['all']), w), clamp=True)   # all = 1: exactly the file
    strength = t.math('MULTIPLY', t.math('ADD', OFF, t.math('MULTIPLY', 1 - OFF, on)), k['over'])
    lp = t.node('ShaderNodeLightPath')                                       # mirrors and puddles see the tubes a little hotter than the lens does
    strength = t.math('MULTIPLY', strength, t.mixf(lp.outputs['Is Camera Ray'], REFLECT_BOOST, 1.0))
    em = t.node('ShaderNodeEmission', {'Color': tex.outputs['Color'], 'Strength': strength})
    tr = t.node('ShaderNodeBsdfTransparent')
    mx = t.node('ShaderNodeMixShader', {0: tex.outputs['Alpha'], 1: tr.outputs[0], 2: em.outputs[0]})
    t.nt.links.new(mx.outputs[0], t.out.inputs['Surface'])
    for a, v in (('surface_render_method', 'DITHERED'), ('use_backface_culling', False), ('use_transparent_shadow', True)):
        try: setattr(t.mat, a, v)
        except Exception as e: print('sign material:', a, e)
    return t.mat, k

def m_halo():
    """Haze lit by the tubes, faked honestly: the logo's own blurred light on a card just in front of it, added to the picture."""
    t = NT('sign halo', clear=True); uv = t.node('ShaderNodeTexCoord').outputs['UV']
    tex = t.node('ShaderNodeTexImage', {'Vector': uv}, image=bpy.data.images.load(GLOWMAP), extension='CLIP')
    logo = next((i for i in bpy.data.images if i.filepath == LOGO), None) or bpy.data.images.load(LOGO)
    hole = t.math('SUBTRACT', 1.0, t.node('ShaderNodeTexImage', {'Vector': uv}, image=logo, extension='CLIP').outputs['Alpha'], clamp=True)
    u, v, _ = t.xyz(uv)
    edge = t.math('MULTIPLY', t.math('MULTIPLY', t.ramp(u, 0.0, 0.1), t.ramp(u, 1.0, 0.9)), t.math('MULTIPLY', t.ramp(v, 0.0, 0.1), t.ramp(v, 1.0, 0.9)))
    k = t.node('ShaderNodeValue'); k.label = 'halo'; k.outputs[0].default_value = 1.0
    lp = t.node('ShaderNodeLightPath')
    em = t.node('ShaderNodeEmission', {'Color': tex.outputs['Color'], 'Strength': t.math('MULTIPLY', t.math('MULTIPLY', t.math('MULTIPLY', t.math('MULTIPLY', edge, hole), k.outputs[0]), HALO), lp.outputs['Is Camera Ray'])})
    add = t.node('ShaderNodeAddShader'); t.nt.links.new(em.outputs[0], add.inputs[0]); t.nt.links.new(t.node('ShaderNodeBsdfTransparent').outputs[0], add.inputs[1])
    t.nt.links.new(add.outputs[0], t.out.inputs['Surface'])
    for a, v_ in (('surface_render_method', 'BLENDED'), ('use_backface_culling', False), ('use_transparent_shadow', True)):
        try: setattr(t.mat, a, v_)
        except Exception as e: print('halo material:', a, e)
    return t.mat, k.outputs[0]

def m_glow():
    """The far cold glow: a huge card beyond the park, brightest low and to the left."""
    t = NT('far glow', clear=True); P = t.pos(); x, y, z = t.xyz(P)
    fy = t.math('POWER', 2.718, t.math('MULTIPLY', -1.0, t.math('POWER', t.math('DIVIDE', t.math('SUBTRACT', y, 34.0), 95.0), 2.0)))
    fz = t.math('POWER', 2.718, t.math('DIVIDE', t.math('MULTIPLY', -1.0, t.math('MAXIMUM', z, 0.0)), 15.0))
    cloud = t.mixf(t.noise(t.scaled(P, 1.0, 0.25, 1.0), 0.02, 4.0, 0.55), 0.55, 1.25)
    em = t.node('ShaderNodeEmission', {'Color': (0.10, 0.27, 0.55, 1), 'Strength': t.math('MULTIPLY', t.math('MULTIPLY', fy, fz), t.math('MULTIPLY', cloud, GLOW))})
    t.nt.links.new(em.outputs[0], t.out.inputs['Surface']); return t.mat

def m_emit(name, col, strength):
    t = NT(name, clear=True); em = t.node('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': strength}); t.nt.links.new(em.outputs[0], t.out.inputs['Surface']); return t.mat, em

def m_haze():
    t = NT('haze', clear=True); P = t.pos()
    dist = t.node('ShaderNodeVectorMath', operation='DISTANCE'); t.set(dist.inputs[0], P); dist.inputs[1].default_value = SIGN_C + SIGN_N * 1.5
    pocket = t.math('MULTIPLY', t.ramp(dist.outputs['Value'], 7.5, 1.0), HAZE_SIGN)
    d = t.math('MULTIPLY', t.mixf(t.noise(P, 0.16, 3.0, 0.5), 0.55, 1.5), t.math('ADD', HAZE_D, pocket))
    v = t.node('ShaderNodeVolumeScatter', {'Color': (0.9, 0.95, 1.0, 1), 'Density': d, 'Anisotropy': 0.35}); t.nt.links.new(v.outputs[0], t.out.inputs['Volume']); return t.mat

REFLECT_BOOST = 2.6 if ENGINE == 'cycles' else 1.0   # Cycles only: how much hotter reflections see the tubes
GLOW = 0.75; HAZE_D = opt('haze', 0.012) if ENGINE == 'eevee' else 0.0; HAZE_SIGN = opt('pocket', 0.0 if ENGINE == 'eevee' else 0.05); HALO = opt('halo', 0.45)

if GREY:
    g = m_grey(); M = dict.fromkeys(('plat', 'chan', 'ground', 'paint', 'chrome', 'chrome2', 'steel', 'galv', 'rail', 'tyre', 'vinyl', 'water', 'far', 'rubber', 'hub'), g)
else:
    M = dict(plat=m_concrete('platform', 0.62, line=True, wet=0.72, puddles=0.545, spot=[(2.15, -1.3, 0.62), (0.3, -2.2, 0.8), (-2.2, 2.2, 1.1), (2.6, 2.0, 0.9)]), chan=m_concrete('channel', 0.4, puddles=0.5),
             ground=m_concrete('ground', 0.45, wet=0.6, puddles=0.5), paint=m_paint(), chrome=m_chrome('chrome', 0.22), chrome2=m_chrome('lap bar chrome', 0.5),
             steel=m_steel('truss steel'), galv=m_steel('galvanised', (0.42, 0.43, 0.45, 1), 0.34, 1.0, rust=False), rail=m_rail(), tyre=m_tyre(), vinyl=m_vinyl(),
             water=m_water(), far=m_dark(), rubber=m_dark('rubber', (0.01, 0.01, 0.01, 1)), hub=m_steel('hub', (0.2, 0.2, 0.21, 1), 0.4, 1.0, rust=False))

# ---------------------------------------------------------------- station: platforms, channel, track
def ground():
    g = Mesh()
    g.box((-70, -40, -0.6), (40, -0.85, 0.0)); o = g.done('near platform', M['plat'])
    g = Mesh(); g.box((-70, 0.85, -0.6), (40, 40, 0.0)); g.done('far platform', M['plat'])
    g = Mesh(); g.box((-70, -0.86, -0.7), (40, 0.86, -0.45)); g.done('channel', M['chan'])
    g = Mesh(); g.box((-260, -260, -0.72), (120, 260, -0.02)); g.done('ground', M['ground'])
    r = Mesh()
    for y in (-0.45, 0.45): r.cyl((-70, y, 0.10), (40, y, 0.10), 0.05, 20)
    r.done('rails', M['rail'])
    s = Mesh(); s.cyl((-70, 0, -0.22), (40, 0, -0.22), 0.11, 20)
    x = -69.6
    while x < 40:
        for y in (-0.45, 0.45): s.cyl((x, 0, -0.14), (x, y * 0.97, 0.062), 0.026, 10); s.box((x - 0.05, y - 0.045, 0.045), (x + 0.05, y + 0.045, 0.06))
        if int(round(x / 0.75)) % 4 == 0: s.cyl((x, 0, -0.45), (x, 0, -0.3), 0.075, 12)
        x += 0.75
    s.done('spine and ties', M['steel'])
ground()

# ---------------------------------------------------------------- the car (own design: low, rounded, two seats side by side)
ZB, ZS, ZF, HC = 0.38, 0.96, 0.47, 0.085
def car_ring(x):
    """Cross-section of the body at station x: a closed ring of points, right side then left."""
    c = smooth(-0.80, -0.66, x) * (1 - smooth(0.16, 0.42, x))                       # 1 = open cockpit, 0 = closed deck
    zs = ZS - 0.21 * smooth(0.1, 1.15, x) + 0.05 * smooth(-0.6, -1.05, x)           # the sill drops toward the nose: a wedge
    zb = ZB + 0.11 * smooth(0.35, 1.15, x) + 0.05 * smooth(-0.7, -1.05, x)          # the belly sweeps up at both ends
    hc = HC * (1 + 0.5 * smooth(0.2, 0.7, x))
    outer = [(0, zb), (0.30, zb), (0.50, zb + 0.02), (0.60, zb + 0.09), (0.615, zb + 0.24), (0.585, zs - 0.09), (0.552, zs - 0.008), (0.48, zs + 0.012)]
    deck = [(0.40, zs + hc * 0.45), (0.29, zs + hc * 0.75), (0.18, zs + hc * 0.93), (0.08, zs + hc), (0, zs + hc)]
    tub = [(0.44, zs - 0.03), (0.425, zs - 0.22), (0.41, ZF + 0.04), (0.28, ZF), (0, ZF)]
    half = outer + [(d[0] + (t[0] - d[0]) * c, d[1] + (t[1] - d[1]) * c) for d, t in zip(deck, tub)]
    u = min(1, max(0, (x - 0.05) / 1.10)); v = min(1, max(0, (-0.80 - x) / 0.25))
    k = max(0.03, (1 - u ** 2.3) ** 0.52 * (1 - v ** 3) ** 0.33); za = 0.66 - 0.07 * u
    half = [(y * k, za + (z - za) * k ** 0.85) for y, z in half]
    return [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in half[-2:0:-1]]

def car():
    xs = [-1.05 + 2.2 * (0.5 - 0.5 * math.cos(math.pi * i / 43)) for i in range(44)]
    rings = [car_ring(x) for x in xs]; bm = bmesh.new(); n = len(rings[0])
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    for a, b in zip(vs, vs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(vs[0]); bm.faces.new(vs[-1][::-1]); bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('body cage'); bm.to_mesh(me); bm.free()
    body = link(bpy.data.objects.new('car body', me)); body.modifiers.new('sub', 'SUBSURF').levels = 2; body.modifiers['sub'].render_levels = 2
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    real = bpy.data.meshes.new_from_object(body.evaluated_get(dg)); body.modifiers.clear(); body.data = real; real.materials.append(M['paint'])
    # chrome belt line round the body
    belt = [car_ring(x)[5] for x in xs[1:-1]]; belt = [(x, y * 1.01, z + 0.03) for x, y, z in belt]
    tube('belt line', belt + [(x, -y, z) for x, y, z in belt[::-1]], 0.013, M['chrome'], cyclic=True, kind='BEZIER')
    for sgn in (-1, 1):                                             # side spear: a second, thinner chrome line low on each flank
        sp = [car_ring(x)[4] for x in xs if -0.9 < x < 0.62]
        tube('side spear', [(x, sgn * (y * 1.004), z - 0.03) for x, y, z in sp], 0.008, M['chrome'], kind='BEZIER')
    # blank chrome badge on the nose, bumper, seats, headrests
    c = Mesh()
    top = lambda x: max(z for _, _, z in car_ring(x))
    slope = math.atan2(top(1.0) - top(0.8), 0.2)
    c.ball((0.9, 0, (top(1.0) + top(0.8)) / 2 - 0.006), 1, 0.17, 0.12, 0.016, m=Matrix.Rotation(-slope, 4, 'Y'))        # the badge plate, left blank
    c.done('badge and nose bar', M['chrome'])
    bc = Vector((0.9, 0, (top(1.0) + top(0.8)) / 2 + 0.004)); rm = Matrix.Rotation(-slope, 4, 'Y')
    tube('badge rim', [tuple(bc + rm @ Vector((0.175 * math.cos(a_), 0.125 * math.sin(a_), 0))) for a_ in [2 * math.pi * i / 28 for i in range(28)]], 0.009, M['chrome'], cyclic=True, kind='BEZIER')
    for o in bpy.data.objects:
        if o.name == 'badge and nose bar':
            for p in o.data.polygons: p.use_smooth = True
    b = Mesh(); b.cyl((1.165, -0.2, 0.555), (1.165, 0.2, 0.555), 0.026, 16); b.ball((1.165, -0.2, 0.555), 0.026, sub=2); b.ball((1.165, 0.2, 0.555), 0.026, sub=2)
    for y in (-0.1, 0.1): b.cyl((1.02, y, 0.555), (1.165, y, 0.555), 0.014, 10)
    b.done('nudge bar', M['chrome'])
    fr = Mesh()                                                     # seat-back fairing: one hump behind each seat, in body colour
    for y in (-0.235, 0.235): fr.box((-1.03, y - 0.215, 0.84), (-0.73, y + 0.215, 1.3), 0.085)
    fo = fr.done('seat fairing', M['paint'])
    s = Mesh(); lean = Matrix.Rotation(math.radians(-12), 4, 'Y')
    for y in (-0.225, 0.225):
        s.box((-0.62, y - 0.19, ZF + 0.01), (-0.12, y + 0.19, ZF + 0.13), 0.04)
        s.box((-0.07, -0.19, -0.02), (0.07, 0.19, 0.6), 0.045, m=Matrix.Translation((-0.64, y, ZF + 0.12)) @ lean)
        s.box((-0.05, -0.13, 0), (0.05, 0.13, 0.25), 0.045, m=Matrix.Translation((-0.735, y, 1.19)) @ lean)
    s.done('seats', M['vinyl'])
    # lap bars: chrome hoops, left raised after the last ride. Hinged at the dash.
    pv = Vector((0.26, 0, 0.56)); up = math.radians(46)
    def arm(y):
        side = [(0.0, 0.0), (-0.03, 0.2), (-0.1, 0.36), (-0.27, 0.44), (-0.45, 0.4), (-0.52, 0.33)]          # hinge to lap, side view, bar down
        out = []
        for dx, dz in side:
            a = math.atan2(dz, dx) - up; r = math.hypot(dx, dz); out.append((pv.x + r * math.cos(a), y, pv.z + r * math.sin(a)))
        return out
    for i, y in enumerate((-0.225, 0.225)):
        a, b = arm(y - 0.13), arm(y + 0.13)
        tube('lap bar %d' % i, a + b[::-1], 0.017, M['chrome2'], kind='BEZIER')
        p = Mesh(); p.cyl(Vector(a[-1]) + Vector((0, 0.035, 0)), Vector(b[-1]) - Vector((0, 0.035, 0)), 0.042, 16); p.done('lap pad %d' % i, M['vinyl'])
    h = Mesh(); h.cyl((pv.x, -0.42, pv.z), (pv.x, 0.42, pv.z), 0.022, 12); h.done('lap bar hinge', M['chrome2'])
    # chassis, axles, wheel sets: running wheel on the rail, side wheel against it, up-stop wheel under it
    ch = Mesh()
    for y in (-0.21, 0.21): ch.cyl((-0.93, y, 0.31), (0.97, y, 0.31), 0.034, 14)                     # two chassis tubes under the tub
    for x in (-0.93, -0.35, 0.3, 0.97): ch.cyl((x, -0.21, 0.31), (x, 0.21, 0.31), 0.026, 12)
    for x in (-0.5, 0.0, 0.5): ch.box((x - 0.04, -0.3, 0.33), (x + 0.04, 0.3, 0.385), 0.006)          # body mounts
    ty = Mesh(); hub = Mesh()
    for xw in (-0.70, 0.70):
        ch.cyl((xw, -0.6, 0.25), (xw, 0.6, 0.25), 0.032, 14)                                         # axle
        for y in (-0.21, 0.21): ch.cyl((xw, y, 0.31), (xw, y, 0.25), 0.03, 10)
        for sgn in (-1, 1):
            y = 0.45 * sgn; yo = 0.625 * sgn
            ch.box((xw - 0.045, min(yo - 0.02, yo + 0.02), 0.045), (xw + 0.045, max(yo - 0.02, yo + 0.02), 0.3), 0.012)     # yoke arm outside the rail
            ch.box((xw - 0.03, min(yo, sgn * 0.42), -0.012), (xw + 0.03, max(yo, sgn * 0.42), 0.022), 0.006)                 # foot under the rail for the up-stop wheel
            ch.cyl((xw, yo, 0.045), (xw, yo, -0.012), 0.022, 8)
            ch.cyl((xw, sgn * 0.565, 0.055), (xw, sgn * 0.565, 0.145), 0.012, 8)                                             # side wheel pin
            ch.box((xw - 0.02, min(sgn * 0.565, yo), 0.135), (xw + 0.02, max(sgn * 0.565, yo), 0.155)); ch.box((xw - 0.02, min(sgn * 0.565, yo), 0.045), (xw + 0.02, max(sgn * 0.565, yo), 0.065))
            ty.cyl((xw, y - 0.037, 0.25), (xw, y + 0.037, 0.25), 0.10, 32); hub.cyl((xw, y - 0.043, 0.25), (xw, y + 0.043, 0.25), 0.058, 20)
            for a_ in range(5):                                                                                              # hub bolts
                ang = 2 * math.pi * a_ / 5; hub.cyl((xw + 0.036 * math.cos(ang), y + sgn * 0.04, 0.25 + 0.036 * math.sin(ang)), (xw + 0.036 * math.cos(ang), y + sgn * 0.05, 0.25 + 0.036 * math.sin(ang)), 0.007, 6)
            hub.cyl((xw, y + sgn * 0.04, 0.25), (xw, yo + sgn * 0.03, 0.25), 0.02, 10)
            ty.cyl((xw, sgn * 0.565, 0.075), (xw, sgn * 0.565, 0.125), 0.062, 24); hub.cyl((xw, sgn * 0.565, 0.07), (xw, sgn * 0.565, 0.13), 0.03, 12)
            ty.cyl((xw, y - 0.03, 0.005), (xw, y + 0.03, 0.005), 0.045, 20); hub.cyl((xw, y - 0.034, 0.005), (xw, y + 0.034, 0.005), 0.022, 12)
    ch.done('chassis', M['steel']); ty.done('wheels', M['tyre']); hub.done('hubs', M['hub'])
    return body
BODY = car()

def beads(body, count=1500):
    """Rain beads on the paint: thousands of small flattened drops, more on the top faces, a few long ones running down the sides."""
    me = body.data; me.calc_loop_triangles()
    tri = np.array([[me.vertices[i].co[:] for i in t.vertices] for t in me.loop_triangles]); nrm = np.array([t.normal[:] for t in me.loop_triangles])
    area = np.array([t.area for t in me.loop_triangles])
    wt = area * np.where(nrm[:, 2] > 0.45, 1.0, np.where(nrm[:, 2] > -0.25, 0.42, 0.0)) * (tri[:, :, 2].mean(1) > 0.5)
    cen = tri.mean(1); patch = 0.5 + 0.5 * np.sin(cen[:, 0] * 9.0 + 1.3) * np.sin(cen[:, 1] * 11.0 + 0.4) * np.sin(cen[:, 2] * 14.0)   # rain does not land evenly
    wt = wt * np.clip(patch * 2.2 - 0.45, 0.02, 1.0)
    rs = np.random.RandomState(11); pick = rs.choice(len(tri), count, p=wt / wt.sum())
    bm = bmesh.new(); tmp = bmesh.new(); bmesh.ops.create_icosphere(tmp, subdivisions=1, radius=1)
    base = np.array([v.co[:] for v in tmp.verts]); faces = [[v.index for v in f.verts] for f in tmp.faces]; tmp.free()
    for i in pick:
        a, b = rs.rand(2)
        if a + b > 1: a, b = 1 - a, 1 - b
        p = tri[i, 0] + a * (tri[i, 1] - tri[i, 0]) + b * (tri[i, 2] - tri[i, 0]); n = nrm[i]
        r = 0.0015 + 0.0042 * rs.rand() ** 3.0
        t1 = np.cross(n, [0, 0, 1.0]); t1 = t1 / np.linalg.norm(t1) if np.linalg.norm(t1) > 1e-4 else np.array([1.0, 0, 0]); t2 = np.cross(n, t1)
        run = 1.0 + (2.2 * rs.rand() if n[2] < 0.45 else 0.25 * rs.rand())                    # drops on the sides sag downward
        co = p + (base[:, 0:1] * t1 * r * (0.85 + 0.3 * rs.rand()) + base[:, 1:2] * t2 * r * run + base[:, 2:3] * n * r * 0.55) + n * r * 0.1
        vs = [bm.verts.new(c) for c in co]
        for f in faces: bm.faces.new([vs[j] for j in f]).smooth = True
    m = bpy.data.meshes.new('beads'); bm.to_mesh(m); bm.free(); m.materials.append(M['water']); o = link(bpy.data.objects.new('beads', m))
    o.visible_shadow = False; return o
if not GREY: beads(BODY)

# ---------------------------------------------------------------- the sign: the logo file on a steel truss frame
def truss(m, p0, p1, a=0.32, bay=0.58, rc=0.021, rl=0.010):
    """Box truss from p0 to p1: four chords, rungs and diagonals on every face."""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length; z = d.normalized()
    x = z.cross(Vector((0, 0, 1))) if abs(z.z) < 0.9 else z.cross(Vector((1, 0, 0))); x.normalize(); y = z.cross(x)
    cor = [(x * sx + y * sy) * a / 2 for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for c in cor: m.cyl(p0 + c, p1 + c, rc, 8)
    n = max(1, round(L / bay)); st = L / n
    for i in range(n + 1):
        for j in range(4):
            a0, a1 = cor[j], cor[(j + 1) % 4]
            m.cyl(p0 + z * st * i + a0, p0 + z * st * i + a1, rl, 6)
            if i < n:
                if (i + j) % 2: m.cyl(p0 + z * st * i + a0, p0 + z * st * (i + 1) + a1, rl, 6)
                else: m.cyl(p0 + z * st * i + a1, p0 + z * st * (i + 1) + a0, rl, 6)

def sign():
    back = SIGN_C - SIGN_N * 0.28                              # the frame stands behind the tubes
    half = SIGN_W / 2 + 0.38; zt, zb = SIGN_C.z + SIGN_H / 2 + 0.3, SIGN_C.z - SIGN_H / 2 - 0.32
    L, R = back - SIGN_T * half, back + SIGN_T * half
    f = Mesh()
    for p in (L, R):
        truss(f, (p.x, p.y, 0), (p.x, p.y, zt + 0.25)); f.box((p.x - 0.3, p.y - 0.3, 0), (p.x + 0.3, p.y + 0.3, 0.035))
    truss(f, (L.x, L.y, zt), (R.x, R.y, zt))
    grid = SIGN_C - SIGN_N * 0.07                               # raceway the tubes are tied to
    for i in range(4):
        z = SIGN_C.z - SIGN_H / 2 + 0.2 + i * (SIGN_H - 0.4) / 3
        f.cyl(grid - SIGN_T * (SIGN_W / 2 + 0.05) + Vector((0, 0, z - grid.z)), grid + SIGN_T * (SIGN_W / 2 + 0.05) + Vector((0, 0, z - grid.z)), 0.008, 6)
    for i in range(4):
        p = grid + SIGN_T * (-SIGN_W / 2 + 0.3 + i * (SIGN_W - 0.6) / 3)
        f.cyl((p.x, p.y, zb + 0.3), (p.x, p.y, zt - 0.17), 0.012, 6)
        q = p - SIGN_N * 0.2; f.cyl((p.x, p.y, zt - 0.2), (q.x, q.y, zt - 0.17), 0.01, 6)
    tb = R + Vector((0, 0, 1.2)); f.box((tb.x - 0.2, tb.y - 0.14, 0.9), (tb.x + 0.2, tb.y + 0.14, 1.5), 0.01)      # transformer box on the leg
    f.done('sign frame', M['steel'])
    # cables: one sagging away to the right, one down the leg
    a = R + Vector((0, 0, zt + 0.2)); b = a + Vector((1.5, 14, -1.4))
    tube('cable', [a.lerp(b, i / 24) - Vector((0, 0, 1.3 * math.sin(math.pi * i / 24))) for i in range(25)], 0.012, M['rubber'])
    tube('cable 2', [(tb.x + 0.12, tb.y, 1.5), (tb.x + 0.16, tb.y, 2.6), (tb.x + 0.13, tb.y, zb), (tb.x + 0.1, tb.y, zt - 0.3)], 0.01, M['rubber'], kind='BEZIER')
    # the logo plane
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); pts = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    vs = [bm.verts.new(SIGN_C + SIGN_T * sx * SIGN_W / 2 + Vector((0, 0, sy * SIGN_H / 2))) for sx, sy in pts]
    fc = bm.faces.new(vs)
    for lp, (sx, sy) in zip(fc.loops, pts): lp[uvl].uv = ((sx + 1) / 2, (sy + 1) / 2)
    me = bpy.data.meshes.new('logo'); bm.to_mesh(me); bm.free(); mat, k = m_sign(); me.materials.append(mat)
    o = link(bpy.data.objects.new('logo', me)); o.visible_shadow = False
    hm, hk = m_halo(); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); sc_ = 1.25                     # the halo card, a quarter larger than the logo
    vs = [bm.verts.new(SIGN_C + SIGN_N * 0.04 + SIGN_T * sx * sc_ * SIGN_W / 2 + Vector((0, 0, sy * sc_ * SIGN_H / 2))) for sx, sy in pts]
    fc = bm.faces.new(vs)
    for lp, (sx, sy) in zip(fc.loops, pts): lp[uvl].uv = (0.5 + sx * sc_ / 2, 0.5 + sy * sc_ / 2)
    me2 = bpy.data.meshes.new('halo'); bm.to_mesh(me2); bm.free(); me2.materials.append(hm); ho = link(bpy.data.objects.new('halo', me2)); ho.visible_shadow = False
    k['halo'] = hk
    # light the sign throws: three soft lights in its own colours, placed on it. Not seen by the lens or in mirrors, the tubes are.
    rot = Vector((0, 0, -1)).rotation_difference(SIGN_N)
    def area(name, col, sx, sy, dz, watts):
        l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.color = col; l.energy = watts
        for a, v in (('specular_factor', opt('spec', 1.0)), ('volume_factor', 1.0), ('use_shadow', name == 'sign rose' or ENGINE == 'cycles'), ('spread', math.radians(170))):
            try: setattr(l, a, v)
            except Exception as e: print('light:', a, e)
        ob = link(bpy.data.objects.new(name, l)); ob.location = SIGN_C + SIGN_N * 0.12 + Vector((0, 0, dz)); ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = rot @ Quaternion((0, 0, 1), math.pi / 2)
        ob.visible_camera = False; ob.visible_glossy = False; return l
    lights = {'script': area('sign rose', ROSE, 1.5, 3.2, -0.35, 1.0), 'track': area('sign gold', GOLD, 1.2, 3.2, 0.75, 1.0), 'city': area('sign cream', CREAM, 0.25, 1.1, -1.28, 1.0)}
    return k, lights
SIGN_K, SIGN_L = sign()
SIGN_WATTS = {'script': 5200.0, 'track': 1500.0, 'city': 520.0}

# ---------------------------------------------------------------- station dressing and the far park (silhouettes only)
def dressing():
    r = Mesh()
    for y, x0, x1 in ((2.5, -2.4, 9.0), (4.3, -1.2, 9.0)):
        x = x0
        while x <= x1 + 0.01: r.cyl((x, y, 0), (x, y, 1.06), 0.024, 10); x += 1.65
        for z in (1.05, 0.56): r.cyl((x0, y, z), (x1, y, z), 0.019, 10)
    for x in (-1.6, 2.2): r.cyl((x, 1.0, 0), (x, 1.0, 1.0), 0.03, 10); r.box((x - 0.5, 0.97, 0.9), (x + 0.5, 1.03, 0.96))      # air gates, closed
    r.done('queue rails', M['galv'])
    f = Mesh(); rs = random.Random(5)
    # a lift hill to the right, a loop and a drop tower to the left, all far away
    def hill(x0, y0, x1, y1, h, n=26):
        pts = [Vector((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1.5 + h * math.sin(math.pi * min(1, i / n * 1.25) / 2) ** 1.6 if i / n < 0.8 else 1.5 + h * (1 - ((i / n - 0.8) / 0.2) ** 2 * 0.9))) for i in range(n + 1)]
        for a, b in zip(pts, pts[1:]): f.cyl(a, b, 0.42, 6)
        for i, p in enumerate(pts):
            if i % 2 == 0: f.cyl((p.x, p.y, -0.1), p, 0.2, 6)
            if i % 4 == 0 and i + 2 < len(pts): f.cyl((p.x, p.y, 0.5), pts[i + 2], 0.12, 6)
    hill(-64, 62, -130, 140, 26); hill(-150, 20, -95, -70, 11)
    tw = Vector((-124, 30, 0)); f.cyl(tw, tw + Vector((0, 0, 30)), 0.9, 8, r1=0.6); f.box((tw.x - 2.2, tw.y - 2.2, 12), (tw.x + 2.2, tw.y + 2.2, 13.6))
    f.cyl(BEACON - Vector((0, 0, 14)), BEACON, 0.3, 6, r1=0.12)
    # palms against the glow
    for (x, y, hgt) in ((-96, 22, 14), (-104, 29, 17), (-84, 31, 12), (-128, 62, 16), (-76, 86, 13), (-140, -6, 15), (-110, -22, 13)):
        top = Vector((x + rs.uniform(-1, 1), y + rs.uniform(-1, 1), hgt)); f.cyl((x, y, 0), top, 0.22, 6, r1=0.14)
        for j in range(15):
            az = rs.uniform(0, 2 * math.pi); out = Vector((math.cos(az), math.sin(az), 0)); rise = rs.uniform(-0.1, 0.9); L = rs.uniform(2.6, 3.8); prev = top
            for sgm in range(1, 6):
                u = sgm / 5; p = top + out * L * u + Vector((0, 0, L * (rise * u - 1.05 * u * u))); f.cyl(prev, p, 0.11 * (1.15 - u), 4, r1=0.11 * (1.15 - u - 0.2)); prev = p
    f.done('far park', M['far'])
    # floodlight mast far left: the cold light comes from somewhere
dressing()

def lights_and_air():
    w = bpy.data.worlds.new('night'); sc.world = w; w.use_nodes = True
    next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.0016, 0.0026, 0.0052, 1)
    g = Mesh(); g.box((-200.5, -230, -1), (-200, 300, 90)); o = g.done('far glow', m_glow()); o.visible_shadow = False
    # cold key before the strike: a floodlight far behind left, it rims the car and skims the wet ground
    l = bpy.data.lights.new('cold far light', 'AREA'); l.shape = 'DISK'; l.size = 1.6; l.color = (0.50, 0.72, 1.0); l.energy = opt('cold', 26000.0 if CAM == 'film' else 15000.0)      # the stills see more wet ground on the lamp's side: less of it
    LAMP = {'wide': Vector((-27.0, -14.0, 10.8)), 'feed': Vector((-26.4, -8.0, 10.8))}.get(CAM, Vector((-26.4, 1.5, 10.8)))   # wide and feed see more of the near platform: the lamp stands further to the side so its glint on the wet deck falls outside the frame
    ob = link(bpy.data.objects.new('cold far light', l)); ob.location = LAMP; ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, -1)).rotation_difference((Vector((0.2, 0.2, 0.7)) - Vector(ob.location)).normalized())
    lamp, _ = m_emit('floodlight', (0.6, 0.8, 1.0), 14.0); d = Mesh(); d.ball(LAMP + Vector((-0.15, 0, 0.15)), 0.2, sub=2); d.done('floodlight lamp', lamp).visible_shadow = False
    k = Mesh(); k.cyl((LAMP.x - 0.6, LAMP.y, 0), (LAMP.x - 0.6, LAMP.y, 11), 0.16, 8); k.box((LAMP.x - 1.0, LAMP.y - 0.6, 10.7), (LAMP.x - 0.2, LAMP.y + 0.6, 11.3)); k.done('mast', M['far'])
    # faint red beacon on the far tower
    bm_, em = m_emit('beacon', (1.0, 0.04, 0.02), 30.0); b = Mesh(); b.ball(BEACON, 0.5, sub=2); bo = b.done('beacon', bm_); bo.visible_shadow = False
    bl = bpy.data.lights.new('beacon light', 'POINT'); bl.color = (1.0, 0.05, 0.03); bl.energy = 0; bl.shadow_soft_size = 0.6
    link(bpy.data.objects.new('beacon light', bl)).location = BEACON + Vector((1.2, -0.8, 0))
    hz = None
    if HAZE:
        h = Mesh()
        if ENGINE == 'eevee': h.box((-60, -30, -0.4), (22, 46, 16))
        else: h.box((-12, -4, 0.02), (3, 10, 9.5))                 # Cycles: only the pocket round the sign, the rest of the air would cost 4x
        hz = h.done('haze', m_haze()); hz.visible_shadow = False
    return em, bl
BEACON_EM, BEACON_L = lights_and_air()

# ---------------------------------------------------------------- camera
def camera():
    pos, aim, lens, fstop = CAMS[CAM]; cd = bpy.data.cameras.new('cam'); cd.lens = lens; cd.sensor_width = 36; cd.sensor_fit = 'AUTO'; cd.clip_start = 0.1; cd.clip_end = 600
    cam = link(bpy.data.objects.new('cam', cd)); sc.camera = cam; cam.rotation_mode = 'QUATERNION'
    d = aim
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y'); cam.location = pos
    foc = link(bpy.data.objects.new('focus', None)); foc.location = (0.95, -0.2, 0.8)       # the car's front
    cd.dof.use_dof = True; cd.dof.focus_object = foc; cd.dof.aperture_fstop = fstop; cd.dof.aperture_blades = 7
    return cam
CAMERA = camera()

# ---------------------------------------------------------------- animation: every frame is set from t, nothing is simulated
def animate():
    for f in range(0, NFRAMES):
        s, c, t, a, o = sign_state(f)
        ls, lc, lt = lit(f)
        for name, v in (('script', s), ('city', c), ('track', t), ('all', a), ('over', o), ('halo', 0.62 * ls + 0.3 * lt + 0.08 * lc)):
            SIGN_K[name].default_value = v; SIGN_K[name].keyframe_insert('default_value', frame=f)
        ls, lc, lt = lit(f)
        for name, v in (('script', ls), ('city', lc), ('track', lt)):
            SIGN_L[name].energy = SIGN_WATTS[name] * v; SIGN_L[name].keyframe_insert('energy', frame=f)
        pulse = 0.62 + 0.38 * (0.5 - 0.5 * math.cos(2 * math.pi * f / 48)) ** 3       # the beacon breathes every 2 s
        BEACON_EM.inputs['Strength'].default_value = 30.0 * pulse; BEACON_EM.inputs['Strength'].keyframe_insert('default_value', frame=f)
        BEACON_L.energy = 0; BEACON_L.keyframe_insert('energy', frame=f)
        if CAM == 'film': CAMERA.location = cam_pos(f); CAMERA.keyframe_insert('location', frame=f)
    for idb in list(bpy.data.materials) + list(bpy.data.lights) + [CAMERA]:
        ad = idb.node_tree.animation_data if getattr(idb, 'node_tree', None) and idb.node_tree.animation_data else None
        for anim in (ad, idb.animation_data):
            if anim and anim.action:
                try:
                    for fc in anim.action.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
                except Exception as e: pass
animate()

# ---------------------------------------------------------------- render settings
def set_enum(owner, prop, want):
    """Set an enum by trying the wanted identifiers; the valid ones are read from Blender's own error text."""
    for w in want:
        try: setattr(owner, prop, w); return w
        except TypeError as e: msg = str(e)
    print('enum', prop, 'none of', want, 'accepted:', msg); return None

def settings():
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.fps = FPS
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 20
    r.threads_mode = 'FIXED'; r.threads = THREADS; r.use_persistent_data = True; r.film_transparent = False
    set_enum(sc.view_settings, 'view_transform', ('Standard',)); set_enum(sc.view_settings, 'look', ('None',)); sc.view_settings.exposure = EXPOSURE; sc.view_settings.gamma = 1.0
    try: sc.render.engine = '?'
    except TypeError as e: engines = str(e)
    if ENGINE == 'cycles':
        sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SAMPLES; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02
        c.use_denoising = True; set_enum(c, 'denoiser', ('OPENIMAGEDENOISE',)); c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 4; c.transmission_bounces = 4
        c.volume_bounces = 0; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6.0; c.sample_clamp_direct = 0.0; c.seed = 7
        c.volume_step_rate = 4.0
    else:
        sc.render.engine = next(e for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE') if e in engines); e = sc.eevee
        e.taa_render_samples = SAMPLES; e.use_raytracing = True; set_enum(e, 'ray_tracing_method', ('SCREEN',))
        o = e.ray_tracing_options; set_enum(o, 'resolution_scale', (str(opt('rt', 1)),)); o.trace_max_roughness = 0.6; o.use_denoise = True; o.screen_trace_quality = 1.0; o.screen_trace_thickness = 0.3
        e.use_shadows = True; e.shadow_ray_count = opt('srays', 1); e.shadow_step_count = opt('ssteps', 4); e.use_volumetric_shadows = bool(opt('vshadow', 1)); e.volumetric_samples = opt('vol', 64); set_enum(e, 'volumetric_tile_size', (str(opt('tile', 4)),))
        e.use_volume_custom_range = True; e.volumetric_start = 0.3; e.volumetric_end = 120.0; e.volumetric_shadow_samples = opt('vss', 8); e.volumetric_light_clamp = 0.0
        e.use_fast_gi = bool(opt('gi', 1)); e.use_bokeh_jittered = bool(opt('bokeh', 1)); e.bokeh_max_size = 60; e.use_overscan = True; e.overscan_size = 8
        lp = bpy.data.lightprobes.new('station probe', 'SPHERE'); lp.influence_distance = 14; lp.clip_start = 0.3; lp.clip_end = 300
        link(bpy.data.objects.new('station probe', lp)).location = (1.2, -1.2, 1.0)
        if opt('mirror', 0):                                         # the platforms are one flat wet plane: give it a true mirror
            pp = bpy.data.lightprobes.new('platform mirror', 'PLANE'); pp.influence_distance = 0.08; pp.clip_start = 0.02
            po = link(bpy.data.objects.new('platform mirror', pp)); po.location = (-6, 0, 0.0); po.scale = (22, 16, 1)
    # a little glow round the brightest light, done on the linear picture (wide and weak: it must not change the letters)
    if not NOGLARE:
        sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
        rl = nt.nodes.new('CompositorNodeRLayers'); gl = nt.nodes.new('CompositorNodeGlare'); co = nt.nodes.new('CompositorNodeComposite')
        set_enum(gl, 'glare_type', ('BLOOM', 'FOG_GLOW'))
        for name, v in (('Threshold', 0.9), ('Smoothness', 0.3), ('Strength', opt('glare', 0.1)), ('Size', 0.42), ('Saturation', 1.0)):
            if name in gl.inputs: gl.inputs[name].default_value = v
        nt.links.new(rl.outputs['Image'], gl.inputs['Image']); nt.links.new(gl.outputs['Image'], co.inputs['Image'])
settings()

if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND)
os.makedirs(OUT, exist_ok=True)
T0 = time.time(); times = []
frames = FRAMES if CAM == 'film' else [STILL_FRAME]
for f in frames:
    path = os.path.join(OUT, ('f_%05d.png' % f) if CAM == 'film' else ('%s.png' % CAM))
    if os.path.exists(path) and not arg('force', flag=True): continue          # a stopped render continues
    sc.frame_set(f); sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); times.append(time.time() - t)
    print('RENDERED frame %d (t=%.3f s) in %.1f s' % (f, f / FPS, times[-1])); sys.stdout.flush()
if times:
    line = '%s  %s %dx%d cam=%s samples=%d haze=%d frames=%d  total %.1f s  first %.1f s  mean of rest %.2f s' % (time.strftime('%H:%M:%S'), ENGINE, W, H, CAM, SAMPLES, HAZE, len(times), sum(times), times[0], (sum(times[1:]) / max(1, len(times) - 1)))
    print('TIMING', line)
    with open(os.path.join(os.path.dirname(OUT.rstrip('/')), 'timings.log'), 'a') as fh: fh.write(line + '\n')
