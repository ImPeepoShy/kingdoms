"""Poor stage-I civilian tent, rendered on the standard 4 x 4 building plot."""
import sys
from pathlib import Path
from math import cos, sin, pi
from random import choice, seed, uniform

import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"art"))
from model import aim, camera, box, faces, finish, floor, material, scene, sun, surfaces, vertices
from citadel import painted_material as paint

seed(515)
canvas=paint("Unbleached canvas","4b4236","8b7b62","b8a78b",(1.1,1.1,1.2))
dark_canvas=paint("Damp canvas","463c32","786b56","a5957a",(1,1,1.1))
flap_canvas=paint("Worn doorway flap","615441","a29072","c6b392",(1,1,1.7))
patches=[paint("Reused cloth patch","44382d",c,"aa9276",(1,1,1.4))
         for c in ("8c674d","a28b64","6f6658")]
twine=paint("Spun hemp","5e4d35","aa9370","c8b692",(2,2,.4))
wood=paint("Rough sapling","443529","80624b","a88a6b",(3,3,.18))
endgrain=material("Pole end grain","9f8161")
straw=paint("Dry bedding straw","5d472d","9c814d","c1a36b",(2,2,.6))
straw_dark=paint("Flattened straw","483a28","79603c","a88956",(2,2,.6))
pot_clay=paint("Unglazed clay","44392f","776250","9b8067",(2.3,2.3,1.7))
soil=material("Tamped earth","5b4b37")
parts=[]

# Fine woven bump sits below the larger discoloration and fold shapes.
for mat in [canvas,dark_canvas,flap_canvas,*patches]:
    tree=mat.node_tree
    coordinate=tree.nodes.get("Texture Coordinate")
    ramp=tree.nodes.get("Color Ramp").color_ramp
    middle=Vector(ramp.evaluate(.51)[:3])
    for stop in ramp.elements:
        original=Vector(stop.color[:3])
        stop.color=(*original.lerp(middle,.38),1)
    weave=tree.nodes.new("ShaderNodeTexNoise")
    weave.inputs["Scale"].default_value=113
    weave.inputs["Detail"].default_value=1
    tree.links.new(coordinate.outputs["Object"],weave.inputs["Vector"])
    bump=tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=.215
    bump.inputs["Distance"].default_value=.004
    tree.links.new(weave.outputs["Fac"],bump.inputs["Height"])
    tree.links.new(tree.nodes.get("Bump").outputs["Normal"],bump.inputs["Normal"])
    tree.links.new(bump.outputs["Normal"],tree.nodes.get("Principled BSDF").inputs["Normal"])

def face(indices,mat):
    faces.append(tuple(indices))
    surfaces.append(mat)

def part(name,bevel=0):
    parts.append(finish(name,0,0,bevel))

def rod(a,b,r,mat,end=None,r2=None,sides=8):
    a,b=Vector(a),Vector(b)
    v=b-a
    if v.length_squared<1e-8:
        return
    q=v.to_track_quat("Z","Y")
    start=len(vertices)
    for p,radius in ((a,r),(b,r if r2 is None else r2)):
        for i in range(sides):
            u=i*2*pi/sides
            vertices.append(p+q@Vector((radius*cos(u),radius*sin(u),0)))
    face(range(start+sides-1,start-1,-1),end or mat)
    face(range(start+sides,start+2*sides),end or mat)
    for i in range(sides):
        j=(i+1)%sides
        face((start+i,start+j,start+j+sides,start+i+sides),mat)

def cord(pts,r=.012,mat=twine):
    for a,b in zip(pts,pts[1:]):
        rod(a,b,r,mat,sides=6)

def surface(rows,cols,point,mat,reverse=False):
    first=len(vertices)
    vertices.extend(point(i/rows,j/cols) for i in range(rows+1) for j in range(cols+1))
    for i in range(rows):
        for j in range(cols):
            k=first+i*(cols+1)+j
            quad=(k,k+1,k+cols+2,k+cols+1)
            face(quad[::-1] if reverse else quad,mat)

front,back=-.81,1.03
peak=1.583
half_width=.946
def ridge(v):
    return peak-.092*sin(pi*v)+.023*sin(2*pi*v)
def drape(side,t,v,height=0):
    fold=.034*sin(19*v+side*.6)+.012*sin(47*v)
    edge=.034+.026*sin(v*86)**2+.049*max(0,sin(v*139))**4
    x=side*(half_width*t+.074*sin(pi*t)+t*fold)
    y=front+v*(back-front)+.024*t*sin(pi*v)
    z=(1-t)*ridge(v)+t*edge-.067*sin(pi*t)*sin(pi*v)+height
    return (x,y,z)

for s in (-1,1):
    surface(25,54,lambda t,v:drape(s,t,v),canvas if s>0 else dark_canvas,s<0)
    # Frayed threads follow the existing hem and end just above ground.
    for i in range(57):
        v=(i+.5)/57
        x,y,z=drape(s,1,v)
        rod((x,y,z+.024),(x+s*uniform(.004,.036),y+uniform(-.011,.010),
             max(.012,z-uniform(.011,.049))),uniform(.0027,.006),dark_canvas,r2=.0012,sides=4)
# Rear curtain closes the underside without a rigid wall.
def rear(t,u):
    left=Vector(drape(-1,t,1))
    right=Vector(drape(1,t,1))
    p=left.lerp(right,u)
    p.y+=.038*t*sin(pi*u)
    return p
surface(18,18,rear,dark_canvas)
part("01 | Sagging patched-canvas tent")

for idx,(t0,t1,v0,v1) in enumerate(((.30,.565,.455,.657),(.63,.878,.155,.325),
                                     (.642,.86,.735,.944))):
    def patch(t,v):
        td=t0+(t1-t0)*t+.009*sin(2*pi*v+idx)
        vd=v0+(v1-v0)*v+.01*sin(pi*t+idx)
        x,y,z=drape(1,td,vd,.008)
        return x+.012,y,z
    surface(9,9,patch,patches[idx])
    for s in (0,1):
        for j in range(1,7):
            u=j/7
            t0_stitch=s-.039 if s else .049
            t1_stitch=s+.057 if s else -.055
            a=Vector(patch(t0_stitch,u-.014))+Vector((.008,0,.005))
            c=Vector(patch(t1_stitch,u+.017))+Vector((.006,0,.003))
            b=(a+c)*.5+Vector((.014,0,.008))
            cord([a,b,c],.0058)
        for j in range(1,6):
            t=j/6
            a=Vector(patch(t-.014,s-.044 if s else .052))+Vector((.007,0,.008))
            c=Vector(patch(t+.016,s+.059 if s else -.061))+Vector((.006,0,.003))
            b=(a+c)*.5+Vector((.013,0,.006))
            cord([a,b,c],.0058)
part("02 | Hand-stitched repair patches")

# The lower part of the opening flap narrows into a tied bundle.
def entrance_flap(t,u):
    x,y,z=drape(-1,t,0)
    fold=.015*sin(u*8*pi+t*6)
    spread=(.489*sin(t*pi/1.26)**1.1 if t<.69 else .161+.13*(t-.69))
    spread*=1-.78*exp_safe((t-.623)/.087)
    return (x+u*spread,y-.035-.055*sin(pi*u)*sin(pi*t)+fold,
            max(.013,z-.063*sin(pi*u)*t+.028*sin(u*11)*t))

def exp_safe(t):
    return 2.718281828**(-t*t)

surface(26,17,entrance_flap,flap_canvas,True)
for i in range(17):
    p=Vector(entrance_flap(1,i/17))
    end=p+Vector((uniform(-.008,.009),-.003,-uniform(.014,.036)))
    end.z=max(end.z,.012)
    rod(p,end,.004,flap_canvas,r2=.0015,sides=4)
tie=Vector(entrance_flap(.633,.37))
for band in (-.017,.008,.031):
    pts=[tie+Vector((.066*cos(i*pi/8),.049*sin(i*pi/8),band+.011*cos(i*pi/8)))
         for i in range(17)]
    cord(pts,.012)
part("03 | Tied opening flap")

# Forked sapling supports cross just above the canvas ridge.
for y,v in ((front-.025,0),(back+.042,1)):
    for s in (-1,1):
        a=(s*.904,y+.024*s,.022)
        b=(s*.39,y+.014*s,1.072)
        c=(-s*.132,y+.009*s,ridge(v)+.21)
        rod(a,b,.038,wood,endgrain,.031,sides=8)
        rod(b,c,.031,wood,endgrain,.023,sides=8)
    for band in (-.052,-.026,0,.026):
        pts=[(.083*cos(i*pi/9),y+.061*sin(i*pi/9),ridge(v)+band+.014*cos(i*pi/9))
             for i in range(19)]
        cord(pts,.012)
cord([(0,front-.033,ridge(0)+.036),(-.019,-.38,ridge(.23)+.037),
      (.013,.069,ridge(.48)+.043),(-.013,.61,ridge(.78)+.038),(0,back+.05,ridge(1)+.035)],
     .039,wood)

for s,v in ((-1,0),(1,.054),(1,.968),(-1,.969)):
    y=front+v*(back-front)
    peg_x=s*(1.284 if v<.4 else 1.335)
    peg_y=y+(-.314 if v<.4 else .293)
    rod((peg_x,peg_y,.012),(peg_x+s*.044,peg_y,.205),.033,wood,endgrain,.024,sides=8)
    local=list(drape(s,.61 if v<.4 else .64,v))
    local[0]+=.009*s
    local[1]+=-.02 if v<.4 else .018
    a=Vector(local)
    b=Vector((peg_x+s*.026,peg_y,.135))
    mid=(a+b)*.5
    mid.z-=.026
    cord([a,mid,b],.011)
    for offset in (-.012,.013):
        cord([(peg_x+s*.021+.039*cos(j*pi/8),peg_y+.030*sin(j*pi/8),.129+offset)
              for j in range(17)],.009)
part("04 | Forked poles, pegs and guy ropes")

# A little straw bedding lies directly on the ground inside the opening.
for i in range(167):
    x=uniform(-.386,.344)
    y=uniform(-.595,.259)
    if abs(x-.016)/.45+abs(y+.16)/.56>1.49:
        continue
    a=(x,y,.019+uniform(0,.039))
    b=(x+uniform(-.115,.11),y+uniform(.093,.278),.017+uniform(0,.043))
    rod(a,b,uniform(.0038,.007),choice([straw,straw_dark]),r2=.0012,sides=4)

# A hollow clay pot with a chipped rim.
px,py=-.482,-1.153
rings=[(.016,.09),(.038,.142),(.111,.16),(.177,.133),(.211,.108),
       (.223,.109),(.221,.076),(.174,.081),(.074,.119),(.04,.081)]
n=24
start=len(vertices)
for k,(z,r) in enumerate(rings):
    for i in range(n):
        a=i*2*pi/n
        dip=.026 if i in (0,1,2) and k in (4,5,6) else 0
        vertices.append((px+r*cos(a),py+r*sin(a),z-dip))
face(range(start+n-1,start-1,-1),pot_clay)
for row in range(len(rings)-1):
    for i in range(n):
        j=(i+1)%n
        a=start+row*n
        face((a+i,a+j,a+n+j,a+n+i),pot_clay)
face(range(start+(len(rings)-1)*n,start+len(rings)*n),soil)
part("05 | Straw bed and chipped clay pot")

bpy.context.view_layer.update()
depsgraph=bpy.context.evaluated_depsgraph_get()
extent=max(abs((obj.matrix_world@v.co)[axis]) for obj in parts
           for v in obj.evaluated_get(depsgraph).data.vertices for axis in (0,1))
assert extent<=2,extent
print(f"Maximum extent from plot center: {extent:.3f} cells (limit 2)")

# Match the woodcutter's camera, illumination and sprite export scale.
sun.rotation_euler=Vector((-.20,.84,-1.28)).to_track_quat("-Z","Y").to_euler()
sun.data.energy=4
scene.world.color=(.64,.69,.8)
floor.is_shadow_catcher=False
floor.data.materials.append(material("Preview meadow","77734f"))
grid=material("Guide lines","99936b")
border=material("Plot boundary","c0b182")
for i in range(-4,5):
    m=border if abs(i)==2 else grid
    run=4 if abs(i)==2 else 8
    box(m,i,0,.003,.012,run,.004)
    box(m,0,i,.006,run,.012,.003)
guide=finish("4 x 4 plot guide",0,0,0)
aim(0,0,6.85)
camera.location.z+=.384
scene.render.film_transparent=False
scene.render.resolution_x=scene.render.resolution_y=1080
scene.cycles.samples=12
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_perspective="CAMERA"
bpy.context.preferences.filepaths.save_version=0
scene.render.filepath=str(root/"art/house-I-4x4-grid.png")
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/house-I-4x4.blend"))
bpy.ops.render.render(write_still=True)

guide.hide_render=True
floor.is_shadow_catcher=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=512
aim(0,0,9)
camera.location.z+=.7
scene.render.filepath=str(root/"assets/castle/house-I-4x4.png")
bpy.ops.render.render(write_still=True)
