"""Author Lumen's refined native Blender asset and portable GLB.

Run from repository root with Blender --background --factory-startup --python.
Axes: +X front, +Z up, +Y screen right. Units: tile 2 x 2, depth .10.
The refreshed raster supplies the page landmarks and rounded star proportions.
The original layered layout and materials come from the controlled model.
"""
from pathlib import Path
import json
import hashlib
import math
import re

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'v4/assets/models'
SVG = ROOT / 'v3/assets/images/lumen-symbol.svg'
REFERENCE = ROOT / 'v4/assets/icons/lumen-hero-v1.png'
GLB = OUT / 'lumen-controlled-v2.glb'
BLEND = OUT / 'lumen-controlled-v2.blend'


def linear(v):
    return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4


def rgba(value):
    return tuple(linear(int(value[i:i+2], 16)/255) for i in (1, 3, 5)) + (1,)


def mat(name, color, metal=0, rough=.3, coat=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    base_color = rgba(color) if isinstance(color, str) else (*color, 1)
    bsdf.inputs['Base Color'].default_value = base_color
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = .22
    material.diffuse_color = base_color
    return material


def mesh(name, vertices, faces, materials, face_mats=None, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for material in materials:
        data.materials.append(material)
    for i, face in enumerate(data.polygons):
        face.use_smooth = smooth
        if face_mats:
            face.material_index = face_mats[i]
    return obj


def tube(name, points, radius, material, closed=True):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 2
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    spline = curve.splines.new('POLY')
    spline.points.add(len(points)-1)
    for target, point in zip(spline.points, points):
        target.co = (*point, 1)
    spline.use_cyclic_u = closed
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def rounded_rect(half=1, radius=.29, steps=24):
    points = []
    for cy, cz, start in [(half-radius,half-radius,0),
                           (-half+radius,half-radius,90),
                           (-half+radius,-half+radius,180),
                           (half-radius,-half+radius,270)]:
        for i in range(steps):
            angle = math.radians(start + i/steps*90)
            points.append((cy + radius*math.cos(angle), cz + radius*math.sin(angle)))
    return points


def slab(name, outline, front, thickness, material, edge=None, bevel=.007):
    # Counterclockwise outline as seen from +X.
    area = sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(outline, outline[1:]+outline[:1]))
    if area < 0:
        outline = list(reversed(outline))
    n = len(outline)
    vertices = [(front,y,z) for y,z in outline] + [(front-thickness,y,z) for y,z in outline]
    faces = [tuple(range(n)), tuple(reversed(range(n,n*2)))]
    slots = [0, 0]
    for i in range(n):
        j = (i+1)%n
        faces.append((i,n+i,n+j,j)); slots.append(1 if edge else 0)
    obj = mesh(name, vertices, faces, [material,edge] if edge else [material], slots, smooth=False)
    modifier = obj.modifiers.new('Small consistent edge bevel', 'BEVEL')
    modifier.width = bevel
    modifier.segments = 4
    modifier.affect = 'EDGES'
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def path_points(d, steps=18, samples=112):
    tokens = re.findall(r'[MLQCZmlqcz]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?', d)
    index=0; command=None; current=(0.,0.); points=[]
    def pair():
        nonlocal index
        value=(float(tokens[index]),float(tokens[index+1])); index+=2
        return value
    while index < len(tokens):
        if tokens[index].isalpha():
            command=tokens[index].upper(); index+=1
        if command=='Z':
            break
        if command in ('M','L'):
            current=pair(); points.append(current)
            if command=='M': command='L'
        elif command=='Q':
            a=current; b=pair(); c=pair()
            for j in range(1,steps+1):
                t=j/steps
                points.append(((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],
                               (1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]))
            current=c
        elif command=='C':
            a=current;b=pair();c=pair();e=pair()
            for j in range(1,steps+1):
                t=j/steps
                points.append(tuple((1-t)**3*a[k]+3*t*(1-t)**2*b[k]+3*t*t*(1-t)*c[k]+t**3*e[k] for k in (0,1)))
            current=e
        else:
            raise ValueError(command)
    # Uniform spacing produces smooth curvature and reliable radial faces.
    lengths=[]; total=0
    for a,b in zip(points,points[1:]+points[:1]):
        length=math.dist(a,b);lengths.append(length);total+=length
    result=[]; segment=0; running=0
    for j in range(samples):
        target=total*j/samples
        while segment<len(points)-1 and running+lengths[segment]<target:
            running+=lengths[segment];segment+=1
        a=points[segment];b=points[(segment+1)%len(points)]
        t=(target-running)/max(lengths[segment],1e-8)
        result.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    return result


def book_leaf(name, outline, base, face_material, gold, side, thickness=.011):
    # Curve landmarks use the refreshed 1254px raster's plate bounds. Mirrored
    # paired leaves meet at the binding without a separate vertical spine slab.
    outline = [Vector((side * (x - 619) / 512, (627.5 - y) / 508.5)) for x, y in outline]
    signed_area = sum(a.cross(b) for a, b in zip(outline, outline[1:] + outline[:1]))
    if signed_area < 0:
        outline.reverse()

    def depth(y, z):
        u = min(1, abs(y) / .9)
        upper = max(0, min(1, (z + .59) / .84))
        return base + .028 * math.sin(math.pi * u) + .035 * u**3 * (.62 + .38 * upper)

    # A constrained interior grid supports the crown without fan triangles
    # crossing the concave curved edges.
    low_y = min(point.x for point in outline)
    high_y = max(point.x for point in outline)
    low_z = min(point.y for point in outline)
    high_z = max(point.y for point in outline)
    grid = [Vector((low_y + (high_y - low_y) * x / 20, low_z + (high_z - low_z) * y / 14))
            for x in range(1, 20) for y in range(1, 14)]
    coords, _, triangles, *_ = delaunay_2d_cdt(outline + grid, [], [list(range(len(outline)))], 1, 1e-6, False)
    used = sorted({index for face in triangles for index in face})
    remap = {index: position for position, index in enumerate(used)}
    coords = [coords[index] for index in used]
    top_faces = []
    boundary = {}
    for face in triangles:
        a, b, c = (remap[index] for index in face)
        if (coords[b] - coords[a]).cross(coords[c] - coords[a]) < 0:
            b, c = c, b
        top_faces.append((a, b, c))
        for edge in [(a, b), (b, c), (c, a)]:
            key = tuple(sorted(edge))
            if key in boundary:
                del boundary[key]
            else:
                boundary[key] = edge

    count = len(coords)
    vertices = [(depth(y, z) - offset, y, z) for offset in (0, thickness) for y, z in coords]
    back_faces = [tuple(index + count for index in reversed(face)) for face in top_faces]
    edge_faces = [(b, a, a + count, b + count) for a, b in boundary.values()]
    slots = [0] * len(top_faces) + [1] * (len(back_faces) + len(edge_faces))
    obj = mesh(name, vertices, top_faces + back_faces + edge_faces, [face_material, gold], slots)
    # The gold tube provides the rolled highlight. Keep the curved face normals
    # separate from the edge walls so they cannot pull that highlight inward.
    sharp_keys = set(boundary)
    sharp_keys.update((a + count, b + count) for a, b in boundary)
    sharp = obj.data.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE')
    sharp.data.foreach_set('value', [edge.key in sharp_keys for edge in obj.data.edges])
    tube(name + ' rolled gold edge', [(depth(y, z) + .0015, y, z) for y, z in outline], .0058, gold)
    return obj


def puff(name, cy,cz,rx,rz,base,depth,material,gold=None,power=2.7):
    around=96;rings=12
    def outline(t):
        # Smooth radial lobes give the four tips finite curvature.
        radius = 1 if power == 1 else .47 + .53 * ((1 + math.cos(4 * t)) * .5) ** 1.55
        return cy + rx * radius * math.cos(t), cz + rz * radius * math.sin(t)
    vertices=[];faces=[]
    for back in (False,True):
        offset=len(vertices)
        vertices.append((base-.012-.01 if back else base+.012+depth,cy,cz))
        for ring in range(1,rings+1):
            r=ring/rings
            for i in range(around):
                y,z=outline(i/around*math.tau)
                yy=cy+(y-cy)*r;zz=cz+(z-cz)*r
                ellipse_distance=((yy-cy)/rx)**2+((zz-cz)/rz)**2
                # A smooth elliptical dome avoids four pinched shading quadrants.
                height=max(0,1-ellipse_distance)
                xx=base-.012-.01*height if back else base+.012+depth*height
                vertices.append((xx,yy,zz))
        for i in range(around):
            face=(offset,offset+1+i,offset+1+(i+1)%around)
            faces.append(tuple(reversed(face)) if back else face)
        for ring in range(1,rings):
            inner=offset+1+(ring-1)*around;outer=inner+around
            for i in range(around):
                j=(i+1)%around;face=(inner+i,outer+i,outer+j,inner+j)
                faces.append(tuple(reversed(face)) if back else face)
    perface=1+rings*around
    outer=1+(rings-1)*around
    for i in range(around):
        j=(i+1)%around
        faces.append((outer+i,outer+i+perface,outer+j+perface,outer+j))
    # Recalculate a consistently closed volume, including its rounded sidewall.
    obj=mesh(name,vertices,faces,[material])
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free()
    if gold:
        points=[]
        for i in range(around):
            y,z=outline(i/around*math.tau)
            d=((y-cy)/rx)**2+((z-cz)/rz)**2
            points.append((base+.012+depth*max(0,1-d),y,z))
        tube(name+' fine gold setting',points,.0045,gold)
    return obj


def ray(name,y,z,tilt,gold):
    # A clean capsule, long axis initially +Z; rotate in the screen plane.
    n=16;length=.105;radius=.021
    points=[]
    for center, start in [(length/2-radius,0),(-length/2+radius,180)]:
        for i in range(n):
            t=math.radians(start+i/(n-1)*180)
            yy=radius*math.cos(t);zz=center+radius*math.sin(t)
            angle=math.radians(tilt)
            points.append((y+yy*math.cos(angle)-zz*math.sin(angle),z+yy*math.sin(angle)+zz*math.cos(angle)))
    return slab(name,points,.134,.035,gold)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gold=mat('Lumen / champagne gold',(.72,.50,.25),1,.25)
    berry=mat('Lumen / rich berry enamel','#79002d',.06,.3,.18)
    cyan=mat('Lumen / cyan blue metal','#0b91c8',.72,.27,.15)
    blue=mat('Lumen / royal blue metal','#064eb4',.72,.27,.15)
    amber=mat('Lumen / warm amber metal','#ed7628',.68,.28,.15)
    rose=mat('Lumen / rose metal','#d51c69',.64,.28,.18)
    ivory=mat('Lumen / pale ivory leaf','#f2eadb',.22,.32,.18)
    yellow=mat('Lumen / yellow gold leaf','#e9b934',.78,.26,.1)
    slab('Lumen / shallow berry tile 2x2', rounded_rect(), .05, .10, berry, gold, bevel=.012)
    tube('Lumen / rounded gold perimeter', [(.054, y * .991, z * .991) for y, z in rounded_rect()], .009, gold)
    # These cubic contours follow the raster's curled outer corners and arc
    # into the blue binding. Eight separate leaves keep the familiar colors.
    layers = [
        ('outer leaf', .070, cyan, rose,
         'M217 591 C303 583 447 645 538 747 C567 779 589 833 594 889 L565 921 C482 867 381 867 298 903 C268 917 248 905 239 881 L176 632 C169 605 184 591 217 591Z'),
        ('lower leaf', .091, blue, amber,
         'M270 683 C355 676 485 722 559 785 C586 809 596 845 600 878 L580 907 C518 845 413 814 304 815 C289 816 279 805 277 789 L259 711 C254 696 260 687 270 683Z'),
        ('ivory leaf', .113, ivory, ivory,
         'M265 511 C350 509 475 552 550 615 C595 654 619 734 619 858 C618 872 613 880 604 877 C568 804 495 744 410 707 C360 685 312 676 275 676 C264 672 262 659 260 642 L243 535 C240 520 251 511 265 511Z'),
        ('upper colored leaf', .142, cyan, yellow,
         'M264 617 C350 614 480 652 554 723 C583 754 603 798 612 864 L594 884 C553 811 458 759 280 718 C268 717 259 708 257 694 L243 641 C238 628 249 619 264 617Z'),
    ]
    for name, depth, left, right, path in layers:
        outline = path_points(path)
        book_leaf(f'Lumen / left {name}', outline, depth, left, gold, 1)
        book_leaf(f'Lumen / right {name}', outline, depth, right, gold, -1)
    # Raised closed oval binding, gold base followed by blue enamel inset.
    puff('Lumen / oval gold binding',0,-.552,.151,.105,.177,.021,gold,power=1)
    puff('Lumen / oval blue binding inset',0,-.552,.132,.087,.193,.018,blue,gold,power=1)
    puff('Lumen / central gold four point star',0,.495,.240,.293,.133,.056,gold)
    puff('Lumen / blue four point star',-.447,.382,.137,.149,.123,.043,cyan,gold)
    puff('Lumen / rose four point star',.447,.382,.137,.149,.123,.043,rose,gold)
    for index,(y,z,tilt) in enumerate([(-.31,.68,42),(.31,.68,-42),(-.31,.245,-42),(.31,.245,42)],1):
        ray('Lumen / gold ray %d'%index,y,z,tilt,gold)
    meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    for obj in meshes:
        obj['provenance']='Controlled Lumen v2. Native reconstruction with curves registered to the raster reference.'
        obj.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND))
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format='GLB',use_selection=True,
                              export_apply=True,export_materials='EXPORT',export_extras=True)
    summary = {
        'glb': str(GLB), 'blend': str(BLEND), 'axis': '+X front, +Z up, +Y screen right',
        'sources': {str(path): hashlib.sha256(path.read_bytes()).hexdigest()
                    for path in (SVG, REFERENCE, OUT / 'lumen-controlled-v1.glb')},
        'tile': {'width': 2, 'height': 2, 'base_depth': .10}, 'objects': len(meshes),
        'glb_sha256': hashlib.sha256(GLB.read_bytes()).hexdigest(),
        'note': 'Eight independently curled leaves, three rounded stars, four rays and shared champagne trim. Portable PBR scalars and native geometry.',
    }
    (OUT / 'lumen-controlled-v2-source.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
    print('LUMEN_CONTROLLED_ASSET',json.dumps(summary))


if __name__=='__main__':
    main()
