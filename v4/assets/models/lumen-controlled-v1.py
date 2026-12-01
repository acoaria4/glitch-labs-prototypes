"""One controlled native Blender asset trial; no paid API or website implementation.

Run from repository root with Blender --background --factory-startup --python.
Axes: +X front, +Z up, +Y screen right. Units: tile 2 x 2, depth .10.
The V3 SVG is a prototype reconstruction, not an authoritative vector master.
Its book outlines are retained; stars are scaled toward the refreshed raster.
"""
from pathlib import Path
import json
import math
import re
import xml.etree.ElementTree as ET

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'v4/assets/models'
SVG = ROOT / 'v3/assets/images/lumen-symbol.svg'
GLB = OUT / 'lumen-controlled-v1.glb'
BLEND = OUT / 'lumen-controlled-v1.blend'


def linear(v):
    return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4


def rgba(value):
    return tuple(linear(int(value[i:i+2], 16)/255) for i in (1, 3, 5)) + (1,)


def mat(name, color, metal=0, rough=.3, coat=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = rgba(color)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = .22
    material.diffuse_color = rgba(color)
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


def slab(name, outline, front, thickness, material, edge=None):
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
    modifier.width = .007
    modifier.segments = 3
    modifier.affect = 'EDGES'
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def path_points(d, steps=18):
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
    for j in range(160):
        target=total*j/160
        while segment<len(points)-1 and running+lengths[segment]<target:
            running+=lengths[segment];segment+=1
        a=points[segment];b=points[(segment+1)%len(points)]
        t=(target-running)/max(lengths[segment],1e-8)
        result.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    return result


def book_leaf(name, svg_outline, base, face_material, gold, thickness=.012):
    outline=[((x-128)*.008,(128-y)*.008) for x,y in svg_outline]
    area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(outline,outline[1:]+outline[:1]))
    if area<0: outline.reverse()
    cy=sum(p[0] for p in outline)/len(outline)
    cz=sum(p[1] for p in outline)/len(outline)
    around=len(outline); rings=12
    def depth(y,z):
        u=min(1,abs(y)/.94)
        # Real shallow arch and lifted outer corner; restrained, not a flat print.
        return base+.020*math.sin(math.pi*u)+.014*u**4 + .003*math.sin(z*5)*u
    vertices=[];faces=[];slots=[]
    for back in (False,True):
        offset=len(vertices)
        vertices.append((depth(cy,cz)-(thickness if back else 0),cy,cz))
        for ring in range(1,rings+1):
            r=ring/rings
            for y,z in outline:
                yy=cy+(y-cy)*r;zz=cz+(z-cz)*r
                vertices.append((depth(yy,zz)-(thickness if back else 0),yy,zz))
        for i in range(around):
            face=(offset,offset+1+i,offset+1+(i+1)%around)
            faces.append(tuple(reversed(face)) if back else face);slots.append(0 if not back else 1)
        for ring in range(1,rings):
            inner=offset+1+(ring-1)*around;outer=inner+around
            for i in range(around):
                j=(i+1)%around
                face=(inner+i,outer+i,outer+j,inner+j)
                faces.append(tuple(reversed(face)) if back else face);slots.append(0 if not back else 1)
    perface=1+rings*around
    outer=1+(rings-1)*around
    for i in range(around):
        j=(i+1)%around
        faces.append((outer+i,outer+i+perface,outer+j+perface,outer+j));slots.append(1)
    obj=mesh(name,vertices,faces,[face_material,gold],slots)
    tube(name+' fine continuous gold edge',[(depth(y,z)+.001,y,z) for y,z in outline],.0042,gold)
    return obj


def puff(name, cy,cz,rx,rz,base,depth,material,gold=None,power=2.7):
    around=96;rings=12
    def outline(t):
        c=math.cos(t);s=math.sin(t)
        return (cy+rx*math.copysign(abs(c)**power,c),cz+rz*math.copysign(abs(s)**power,s))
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
    gold=mat('Lumen / warm polished gold','#dfb75e',1,.25)
    berry=mat('Lumen / rich berry enamel','#79002d',.06,.3,.18)
    cyan=mat('Lumen / cyan blue metal','#0b91c8',.72,.27,.15)
    blue=mat('Lumen / royal blue metal','#064eb4',.72,.27,.15)
    amber=mat('Lumen / warm amber metal','#ed7628',.68,.28,.15)
    rose=mat('Lumen / rose metal','#d51c69',.64,.28,.18)
    ivory=mat('Lumen / pale ivory leaf','#f2eadb',.22,.32,.18)
    yellow=mat('Lumen / yellow gold leaf','#e9b934',.78,.26,.1)
    tile=slab('Lumen / shallow berry tile 2x2',rounded_rect(),.05,.10,berry,gold)
    tube('Lumen / thin gold perimeter',[(.054,y*.994,z*.994) for y,z in rounded_rect()],.009,gold)
    root=ET.parse(SVG).getroot();paths=root.findall('{http://www.w3.org/2000/svg}path')
    # Gold backing and overlapping individual leaf layers follow the V3 outlines.
    layers=[(0,.078,gold),(1,.096,cyan),(2,.116,blue),(3,.096,rose),
            (4,.116,amber),(5,.136,yellow),(6,.153,ivory),(7,.153,ivory),
            (8,.174,cyan),(9,.174,yellow)]
    for index,depth,material in layers:
        book_leaf('Lumen / curved leaf %02d'%index,path_points(paths[index].get('d')),depth,material,gold)
    # Raised closed oval binding, gold base followed by blue enamel inset.
    puff('Lumen / oval gold binding',0,-.724,.172,.104,.179,.023,gold,power=1)
    puff('Lumen / oval blue binding inset',0,-.724,.137,.076,.204,.019,blue,gold,power=1)
    puff('Lumen / central gold four point star',0,.49,.268,.306,.133,.056,gold)
    puff('Lumen / blue four point star',-.47,.39,.137,.16,.123,.043,cyan,gold)
    puff('Lumen / rose four point star',.47,.39,.137,.16,.123,.043,rose,gold)
    for index,(y,z,tilt) in enumerate([(-.31,.68,42),(.31,.68,-42),(-.31,.245,-42),(.31,.245,42)],1):
        ray('Lumen / gold ray %d'%index,y,z,tilt,gold)
    meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    for obj in meshes:
        obj['provenance']='Controlled native reconstruction from prototype SVG and raster; not an original supplied vector.'
        obj.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND))
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format='GLB',use_selection=True,
                              export_apply=True,export_materials='EXPORT',export_extras=True)
    summary={'glb':str(GLB),'blend':str(BLEND),'svg':str(SVG),'axis':'+X front, +Z up, +Y screen right',
             'tile':{'width':2,'height':2,'base_depth':.10},'objects':len(meshes),
             'note':'No source artwork modified; no paid generation. PBR scalars and native geometry; no image textures.'}
    (OUT/'lumen-controlled-v1-source.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    print('LUMEN_CONTROLLED_ASSET',json.dumps(summary))


if __name__=='__main__':
    main()
