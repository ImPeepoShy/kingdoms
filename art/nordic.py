"""First-tier northern citadel. Run from Blender with -b -P art/nordic.py."""
import sys
from pathlib import Path
from math import pi, sin, cos, sqrt, atan
from random import choice, uniform
from mathutils import Vector
import bpy
sys.path.insert(0,str(Path(__file__).parent))
from model import (vertices, faces, surfaces, box, finish, sun, scene, camera,
                   aim, floor, material)
from citadel import painted_material as paint, facing, stone_block, stone, plinth, export_keep

# Append -- --level-2 to export the fortified variant separately.
fortified = "--level-2" in sys.argv

oak=[paint("Split oak","492617",c,"dd9c65",(1.85,1.85,.13))
     for c in ["92512b","a96236","8d4b28","ac6939"]]
rim=paint("Carved oak","62321b","b56b38","eeb679",(1.8,1.8,.26))
wood=paint("Smoked oak","341e17","66391f","ac6538",(1.8,1.8,.22))
dark=material("Deep recess","241918")
raven=paint("Blackened carving","221819","392829","74503b",(2,2,.75))
iron=paint("Hammered iron","24212a","46434b","75727a",(1,1,1))
stud=material("Iron studs","aaa49a")
teal=paint("Pine green linen","092930","10505a","307779",(2,2,.36))
flax=material("Linen braid","efe3c4")
shakes=[paint("Weathered shakes","32252a",c,"ae8870",(1,1,.21))
        for c in ["5a4944","755543","65504a","564847","81604b"]]
sun.rotation_euler=Vector((-.20,.84,-1.28)).to_track_quat("-Z","Y").to_euler()
if fortified:
    shakes=[paint("Tarred shakes","1a161e",c,"766b68",(1,1,.28))
            for c in ["383337","40383c","443c40","363136","4c4344"]]
sun.data.energy=4.2
scene.world.color=(.68,.7,.88)
scene.view_settings.look="AgX - Medium High Contrast"
for mat in oak+[rim,wood]+shakes:
    tree=mat.node_tree
    for stop in tree.nodes.get("Color Ramp").color_ramp.elements:
        col=Vector(stop.color[:3])
        stop.color=(*col.lerp(Vector((sum(col)/3,)*3),.146),1)
    if mat in shakes:
        tree.nodes.get("Noise Texture").inputs["Scale"].default_value=2.3
parts=[]
grain_uvs={}
def part(name,b=.014):
    obj=finish(name,0,0,b)
    if grain_uvs:
        uv=obj.data.uv_layers.new(name="Wood grain")
        for index,coords in grain_uvs.items():
            polygon=obj.data.polygons[index]
            for corner,coord in zip(polygon.loop_indices,coords):
                uv.data[corner].uv=coord
        grain_uvs.clear()
    parts.append(obj)

beam_grain={mat:mat.copy() for mat in [rim,wood,*oak]}
for mat in shakes+list(beam_grain.values()):
    tree=mat.node_tree
    scale=next(n for n in tree.nodes if n.type=="VECT_MATH")
    tree.links.new(tree.nodes.get("Texture Coordinate").outputs["UV"],scale.inputs[0])
    scale.inputs[1].default_value=(12,1.25,1)
    tree.nodes.get("Bump").inputs["Strength"].default_value=.074

def poly(mat,points):
    start=len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(start,len(vertices))))
    surfaces.append(mat)

def slab(mat,pts,delta):
    other=[tuple(a+b for a,b in zip(pt,delta)) for pt in pts]
    normal=(Vector(pts[1])-Vector(pts[0])).cross(Vector(pts[2])-Vector(pts[0]))
    if normal.dot(Vector(delta))>0:
        pts=pts[::-1]
        other=other[::-1]
    start=len(vertices)
    count=len(pts)
    vertices.extend(pts+other)
    faces.append(tuple(range(start,start+count)))
    faces.append(tuple(reversed(range(start+count,start+2*count))))
    for i in range(len(pts)):
        previous=(i-1)%count
        faces.append((start+previous,start+count+previous,start+count+i,start+i))
    surfaces.extend([mat]*(count+2))

def bar(mat,a,b,w,d=None):
    v=Vector(b)-Vector(a)
    orientation=v.to_track_quat("Z","Y")
    start=len(faces)
    box(beam_grain.get(mat,mat),*((Vector(a)+Vector(b))*.5),w,d or w,v.length+.012,
        orientation.to_euler())
    if mat in beam_grain:
        to_local=orientation.inverted()
        for index in range(start,len(faces)):
            coords=[to_local@(Vector(vertices[i])-Vector(a)) for i in faces[index]]
            column=max(range(2),key=lambda axis:max(p[axis] for p in coords)-min(p[axis] for p in coords))
            grain_uvs[index]=[(p[column]+column*.123,p.z) for p in coords]

def line(mat,pts,w):
    for a,b in zip(pts,pts[1:]):
        bar(mat,a,b,w)

def cutout(mat,points,thick,y=0):
    slab(mat,[(x,y-thick/2,z) for x,z in points],(0,thick,0))

def disk(mat,x,y,z,r,d):
    cutout(mat,[(x+r*cos(t*pi/16),z+r*sin(t*pi/16)) for t in range(32)],d,y)

def finial(x,y,z,angle,size):
    # Carved raven neck, brow, hooked bill and overlapping feathers.
    start=len(vertices)
    cutout(raven,[(-.42,-.19),(-.32,.3),(-.23,.57),(-.06,.72),(.17,.74),
        (.35,.62),(.4,.49),(.23,.35),(.11,.29),(.26,-.04),(.09,-.22)],.33)
    cutout(wood,[(.18,.54),(.36,.61),(.58,.52),(.7,.37),(.68,.21),
                 (.59,.32),(.39,.36),(.24,.35)],.275)
    for s in (-1,1):
        for j in range(3):
            u=.04-j*.12
            cutout(wood,[(u,.38),(u+.05,.19),(u-.16,-.16),(u-.11,.14)],.04,s*.166)
        disk(dark,.144,.171*s,.532,.078,.054)
        disk(stud,.154,.207*s,.546,.034,.021)
        bar(wood,(-.08,s*.17,.65),(.27,s*.17,.592),.057)
    for i in range(start,len(vertices)):
        a,b,c=vertices[i]
        vertices[i]=(x+size*(a*cos(angle)-b*sin(angle)),y+size*(a*sin(angle)+b*cos(angle)),z+size*c)

def roof_slope(z,rise,u,t,curve,sweep,hip):
    lift=min(sweep,rise*.34)
    return z+rise*((1-curve)*t+curve*t**3)+lift*abs(u)**3*(1-t if hip else .65+.35*t)

def roof_surface(x,y,z,w,d,rise,curve=.58,sweep=.42):
    def height(a,b):
        u=abs(2*(a-x)/w)
        t=1-abs(2*(b-y)/d)
        if u>1 or t<0:
            return -100.
        return roof_slope(z,rise,u,t,curve,sweep,False)
    return height

def clip_above(points,height):
    """Seat the end of each shingle in the adjoining roof valley."""
    clipped=[]
    for a,b in zip(points[-1:]+points[:-1],points):
        va=a[2]-height(*a[:2])
        vb=b[2]-height(*b[:2])
        if (va>=0)!=(vb>=0):
            low,high=0.,1.
            for _ in range(13):
                t=(low+high)/2
                p=tuple(c+(d-c)*t for c,d in zip(a,b))
                if (p[2]>=height(*p[:2]))==(va>=0):
                    low=t
                else:
                    high=t
            clipped.append(p)
        if vb>=0:
            clipped.append(b)
    return clipped

def roof(x,y,z,w,d,rise,turn=False,hip=False,birds=False,under=None,close_ends=True,
         curve=.58,sweep=.42):
    """Individual bent courses on two sweeping slopes, or a four-sided cap."""
    first=len(vertices)
    rows=round(d/.43)
    lift=min(sweep,rise*.34)
    def pt(u,t):
        return (u*w/2*(1-t if hip else 1),d/2*(1-t),
                roof_slope(z,rise,u,t,curve,sweep,hip))
    for k in range(4 if hip else 2):
        a=k*pi/(2 if hip else 1)
        def p(u,t,dz=0):
            i,j,h=pt(u,t)
            return (x+i*cos(a)-j*sin(a),y+i*sin(a)+j*cos(a),h+dz)
        def underside(px,py):
            return under(x+y-py,y+px-x) if turn else under(px,py)
        def trim(mat,points,width):
            for q,r in zip(points,points[1:]):
                seg=clip_above([q,r],underside) if under else [q,r]
                if len(seg)>=2:
                    end=max(seg[1:],key=lambda pt:(Vector(pt)-Vector(seg[0])).length_squared)
                    if (Vector(end)-Vector(seg[0])).length>.001:
                        bar(mat,seg[0],end,width)
        for row in range(rows):
            t=row/rows
            n=max(2,round(w*(1-t if hip else 1)/.265))
            cuts=[-1]+[2*(i+(.26 if row%2 else -.15)+uniform(-.045,.045))/n-1 for i in range(1,n)]+[1]
            for col,(l,r) in enumerate(zip(cuts,cuts[1:])):
                t0=max(0,t-uniform(.007,.019))
                t1=min(1,(row+1)/rows+.01)
                gap=min(.009,(r-l)*.07)
                l+=gap if col else 0
                r-=gap if col<n-1 else 0
                pts=[p(l,t0,.056),p(l,t1,.013),p(r,t1,.013),p(r,t0,.056)]
                if hip and row==rows-1: pts.pop(2)
                if under:
                    pts=clip_above(pts,underside)
                if len(pts)<3:
                    continue
                start=len(faces)
                shade=choice([1,2,2,2,2,3,4,0])
                slab(shakes[shade],pts,(0,0,-.079))
                for index in range(start,len(faces)):
                    coords=[]
                    for vertex in faces[index]:
                        px,py,pz=vertices[vertex]
                        dx,dy=px-x,py-y
                        u=dx*cos(a)+dy*sin(a)
                        v=-dx*sin(a)+dy*cos(a)
                        coords.append((u+col*.109+row*.173,v+.71*pz+row*.219))
                    grain_uvs[index]=coords
        for j in range(20):
            l=j/10-1
            r=l+.1
            trim(wood,[p(l,0,-.062),p(r,0,-.062)],.132)
            trim(rim,[p(l,0,.002),p(r,0,.002)],.055)
        for s in ([1] if hip else [-1,1]):
            e=[p(s,i/16,.058) for i in range(17)]
            trim(rim,e,.14)
            if not hip and close_ends:
                # Close the triangular space below the rake with fitted boards.
                for i in range(11):
                    e0,e1=p(s,i/11,-.041),p(s,(i+1)/11,-.041)
                    height=z-.18
                    fill=[e0,e1,(*e1[:2],height),(*e0[:2],height)]
                    if under:
                        fill=clip_above(fill,underside)
                    if len(fill)>=3:
                        slab(oak[i%len(oak)],fill,(-.135*s*cos(a),-.135*s*sin(a),0))
    if hip:
        finial(x,y,z+rise,pi,.89)
    else:
        trim(rim,[(x+pt(j/12,1)[0],y,pt(j/12,1)[2]+.07) for j in range(-12,13)],.148)
        if birds:
            for s in [-1,1]:
                finial(x+s*(w/2-.16),y,z+rise+lift+.055,pi if s<0 else 0,1.12)
    if turn:
        for i in range(first,len(vertices)):
            a,b,c=vertices[i]
            vertices[i]=(x+y-b,y+a-x,c)

def banner(z,w,h):
    def p(u,t,offset=0):
        return (u*w,-.295+.045*sin(u*8+t*4)-offset,z-h*t)
    for i in range(16):
        for j in range(18):
            def q(a,b):
                u=a/16-.5
                return p(u,b/18*(1-.154*(1-2*abs(u))))
            poly(teal,[q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j)])
    for s in (-1,1):
        line(flax,[p(s*.263*sin(3*pi*t),.102+.655*t,.038+.01*s*cos(3*pi*t)) for t in [i/60 for i in range(61)]],.045)
    for t in (.212,.648):
        line(flax,[p(.155*sin(i*pi/2),t+.105*cos(i*pi/2),.043) for i in range(5)],.035)
    box(wood,0,-.28,z,w+.14,.12,.084)

def shield(z=1.52):
    disk(iron,0,-.148,z,.434,.113)
    for j in range(8):
        pts=[(0,z)]+[(.39*cos(a*pi/16),z+.39*sin(a*pi/16)) for a in range(4*j,4*j+5)]
        cutout(teal if j%2 else oak[1],pts,.06,-.212)
    disk(iron,0,-.269,z,.167,.089)
    disk(stud,0,-.32,z,.106,.064)

def boards(span,base,top,taper,bands,slits):
    n=round(span/.26)
    for i in range(n):
        a,b=[span*(k/n-.5) for k in (i,i+1)]
        def foot(u): return (u*(1+2*taper/span),-taper,base)
        slab(choice(oak),[foot(a),foot(b),(b,0,top),(a,0,top)],(0,.122,0))
        for _ in range(2):
            u=uniform(a+.024,b-.024)
            t=uniform(0,.88)
            def pt(t):
                return (u*(1+2*taper/span*(1-t)),-taper*(1-t)-.004,base+(top-base)*t)
            bar(wood,pt(t),pt(t+uniform(.04,.12)),.009)
    for s in (-1,1):
        bar(wood,(s*(span/2+taper-.08),-taper,base),(s*(span/2-.08),0,top),.21)
    for z in bands:
        delta=taper*(top-z)/(top-base)
        box(iron,0,-delta-.073,z,span+2*delta+.21,.15,.167)
        count=round(span/.45)
        for i in range(count+1):
            box(stud,span*(i/count-.5),-delta-.161,z,.053,.04,.055)
    for u,z in slits:
        delta=taper*(top-z)/(top-base)
        box(dark,u,-delta-.021,z,.123,.052,.545,(-atan(taper/(top-base)),0,0))
        box(dark,u,-delta-.021,z+.232,.159,.059,.095)
        box(rim,u,-delta-.047,z-.275,.191,.11,.053)

def building(x,y,w,d,h,taper=.13,bands=(),front=(),left=(),raised_plinth=True):
    if fortified and raised_plinth:
        base=min(2.07,h*.27+.16)
        if h==2.55:
            base=.93
        rows=round(base/.327)
        course=(base-.125)/rows
        for i in range(rows):
            extra=2*taper+.31+.34*(1-i/rows)
            stone_block(x,y,i*course,w+extra,d+extra,1,course,stone)
        box(stone[3],x,y,base-.063,w+2*taper+.47,d+2*taper+.47,.13)
        for sx in (-1,1):
            for sy in (-1,1):
                for i in range(rows):
                    offset=taper+.09+.16*(1-i/rows)
                    box(stone[(i+2)%4],x+sx*(w/2+offset),y+sy*(d/2+offset),
                        course*(i+.5),.484,.484,course-.007)
        if h>5:
            for u in (-.87,.87) if h>7 else (0,):
                a,b=(x+u,y-d/2-taper-.28) if h>7 else (x-w/2-taper-.28,y+u)
                box(dark,a,b,base*.49,.141,.141,.58)
                box(dark,a,b,base*.49+.263,.175,.175,.175,(0,pi/4,0))
    stone_block(x,y,0,w+2*taper+.18,d+2*taper+.18,2,.232,plinth)
    box(wood,x,y,(h+.45)/2,w-.085,d-.085,h-.45)
    facing(x,y-d/2,False,boards,w,.45,h,taper,bands,front)
    facing(x-w/2,y,True,boards,d,.45,h,taper,bands,left)
    first=len(vertices)
    facing(x,y-d/2,False,boards,w,.45,h,taper,bands,[])
    facing(x-w/2,y,True,boards,d,.45,h,taper,bands,[])
    for i in range(first,len(vertices)):
        a,b,c=vertices[i]
        vertices[i]=(2*x-a,2*y-b,c)
    for s in (-1,1):
        for t in (-1,1):
            stone_block(x+s*(w/2+taper-.07),y+t*(d/2+taper-.07),.01,.54,.54,3,.214,stone)

def gallery(x,y,w,z):
    W=w+.68
    box(wood,x,y,z,W,W,.255)
    for s in [-1,1]:
        for side in [False,True]:
            def point(u,v,h):
                return (x+s*v,y+u,z+h) if side else (x+u,y+s*v,z+h)
            n=round(W/.81)
            if fortified:
                bar(iron,point(-W/2,W/2,.32),point(W/2,W/2,.32),.157)
                for j in range(2*n+1):
                    u=(W-.21)*(j/(2*n)-.5)
                    box(stud,*point(u,W/2+.102,.32),.055,.055,.055)
                for j in range(n+1):
                    u=(W-.21)*(j/n-.5)
                    box(iron,*point(u,W/2+.024,.314),.167,.167,.42)
                    if j in (0,1,n-1,n):
                        line(wood,[point(u,w/2+.04+.31*(k/6)**2,-.89+.78*k/6)
                                   for k in range(7)],.215)
            for i in range(n+1):
                u=(W-.21)*(i/n-.5)
                box(rim,*point(u,W/2-.097,.655),.155,.155,1.34)
                box(wood,*point(u,W/2-.097,1.227),.276,.276,.174)
                box(iron,*point(u,W/2-.097,.363),.177,.177,.081)
                if i<n:
                    bar(wood,point(u+.24,w/2,-.63),point(u+.24,W/2,-.063),.179)
                    box(stud,*point(u,W/2+.011,.185),.05,.05,.05)
            for h in (.18,.333,.49,1.346):
                bar(rim if h==.49 else choice(oak),point(-W/2,W/2-.111,h),
                    point(W/2,W/2-.111,h),.145)

# The fighting gallery sits under one continuous two-slope crown.
building(3.12,.46,3.8,3.8,7.53,.245,(3.18,6.37),
         [(-1.04,4.76),(1.04,4.76),(-.39,1.62)], [(-1.14,5.61),(1.26,5.61)])
gallery(3.12,.46,3.8,7.49)
part("01 | Main tower and fighting gallery")
roof(3.12,.46,8.94,5.02,4.99,1.68,birds=True)
for s in (-1,1):
    line(rim,[(.556,.46+s*u,9.15+v) for u,v in
        [(0,0),(.35,.47),(.75,.52),(.91,.34),(.68,.21),(.55,.32)]],.075)
    line(rim,[(.557,.46+s*u,9.16+v) for u,v in
        [(0,.12),(.22,.74),(0,1.11)]],.083)
part("02 | Main roof and carved ravens",.009)

building(-2.87,3.78,2.39,2.39,5.42,.16,(2.25,4.89),left=[(-.74,2.95),(.76,2.95)])
gallery(-2.87,3.78,2.39,5.44)
roof(-2.87,3.78,6.89,3.65,3.65,1.34,hip=True)
part("03 | Watchtower",.009)

# Stop the hall at the main tower. The rear left course is scribed against
# the watchtower rather than carrying shingles through the wall.
building(-1.28,1.44,4.96,4.12,4.22,.13,(3.91,))
def watchtower_wall(x,y):
    return 100 if x < -1.65 and y > 2.555 else -100
roof(-1.40,1.44,4.28,5.16,4.53,1.19,under=watchtower_wall)
hall_height=roof_surface(-1.40,1.44,4.28,5.16,4.53,1.19)
line(wood,[(1.156,y,hall_height(1.156,y)+.091)
           for y in [-.805+j*.138 for j in range(24)]],.122)
# The long guard wing covers both the stair and the side of the hall.
building(-3.85,-.54,2.49,4.04,2.51,.09,(),
         left=[(-1.28,1.48),(.10,1.48),(1.39,1.48)])
def hall_wall(x,y):
    return 100 if x>=-3.85 and y>=-.69 else -100
guard_x,guard_y=-3.85,-.54
guard_roof=(guard_x,guard_y,2.58,4.37,2.82,.86)
guard_profile={"curve":.58,"sweep":.20}
roof(*guard_roof,turn=True,under=hall_wall,**guard_profile)
guard_height=roof_surface(*guard_roof,**guard_profile)
guard_run=[-.676+j*.096 for j in range(25)]
line(wood,[(-3.879,y,guard_height(guard_x+(y-guard_y),guard_y+.029)+.062)
            for y in guard_run],.127)
part("04 | Hall and guardroom",.011)

# Iron lattice in a recessed arch with a layered oak surround.
x,y=-.54,-2.98
building(x,-1.779,2.42,2.28,3.24,.04,raised_plinth=False)
roof(x,-1.813,3.295,2.65,2.63,.64,True)
facing(-3.02,-2.57,False,shield)
facing(2.17,-1.564,False,shield,2.67 if fortified else 1.65)
cutout(dark,[(x-.887,.04),(x+.887,.04)]+[(x+.887*cos(i*pi/20),1.843+.887*sin(i*pi/20)) for i in range(21)],.143,y)
if not fortified:
    for r,m in [(.927,wood),(1.062,rim)]:
        line(m,[(x+r*cos(i*pi/20),y-.098,1.843+r*sin(i*pi/20)) for i in range(21)],.142)
for s in [-1,1]:
    if not fortified:
        box(rim,x+s*.997,y-.069,1.085,.25,.287,1.744)
        stone_block(x+s*.997,y-.069,0,.423,.466,2,.213)
    line(rim,[(x+s*.699*sin(pi*i/18),y-.15,2.975+.166*sin(pi*i/9)) for i in range(19)],.066)
for i in range(-4,5):
    u=i*.192
    hi=1.84+sqrt(.88**2-u*u)
    box(iron,x+u,y-.11,hi/2,.068,.072,hi)
for i in range(8):
    z=.315+.283*i
    w=sqrt(.877**2-max(0,z-1.84)**2)
    box(iron,x,y-.146,z,2*w,.08,.063)
    for j in range(-4,5):
        if abs(j*.192)<w:
            box(stud,x+j*.192,y-.194,z,.039,.036,.039)
if fortified:
    for sign in (-1,1):
        for i in range(6):
            box(stone[(i+2)%4],x+sign*1.042,y-.15,.154+i*.307,.371,.48,.299)
    for i in range(13):
        a,b=pi*(i+.019)/13,pi*(i+.981)/13
        outer=1.285 if i==6 else 1.203
        cutout(stone[3] if i==6 else stone[i%3],
               [(x+r*cos(t),1.843+r*sin(t)) for r,t in
                [(.867,a),(outer,a),(outer,b),(.867,b)]],.48,y-(.19 if i==6 else .15))
part("05 | Carved portal, grille and shields",.009)

door_y=-2.86 if fortified else -2.574
box(dark,-3.89,door_y,1.36,.91,.112,1.57)
for i in range(6):
    box(wood,-3.89+(i-2.5)*.136,door_y-.069,1.34,.126,.055,1.415)
for z in (.86,1.81):
    box(iron,-3.89,door_y-.111,z,.78,.062,.079)
for i in range(6):
    box(choice(oak),-3.89,-4.12+i*.26,.053*(i+1),1.11,.26,.106*(i+1))
for s in (-1,1):
    for j in range(3):
        box(wood,-3.89+s*.55,-4.18+j*.72,.285+j*.157,.123,.12,.554+j*.307)
    bar(rim,(-3.89+s*.55,-4.26,.53),(-3.89+s*.55,-2.61,1.19),.14)
part("06 | Exterior stair")
facing(3.12,-1.462,False,banner,7.34,1.01,3.11)
inner_top,inner_length=7.39,1.81
banner_start=len(vertices)
facing(1.173,-.045,True,banner,inner_top,.82,inner_length)
banner_clearance=min(v[2]-hall_height(*v[:2]) for v in vertices[banner_start:])
assert banner_clearance>.15,banner_clearance
print(f"Inner banner clearance above roof: {banner_clearance:.3f} cells",flush=True)
facing(-4.083,3.78,True,banner,5.29,.784,2.16)
part("07 | Linen and interlace",0)

for i in range(6):
    if fortified:
        for j in range(6):
            box(stone[(j+i)%4],x+(j-2.5)*.51,-3.49-i*.402,.043,.496,.389,.087)
        continue
    for j in range(4):
        box(choice(stone),x+(j-1.5)*.51+uniform(-.043,.043),-3.34-i*.421,.034,
            uniform(.365,.484),uniform(.305,.4),uniform(.051,.092),(0,0,uniform(-.1,.1)))
for i in range(48):
    box(choice(plinth),uniform(.69,4.93),uniform(-5.27,-1.98),.009,
        uniform(.046,.18),uniform(.064,.12),uniform(.018,.051),(0,0,uniform(-1,1)))
part("08 | Approach",.014)

# Include the overhanging raven beak in the 12-cell envelope.
for obj in parts:
    for v in obj.data.vertices:
        v.co.x-=.31
if "--draft" in sys.argv:
    for obj in parts: obj.rotation_euler.z=pi/2
    floor.data.materials.append(material("Ground","908365"))
    floor.is_shadow_catcher=False
    scene.render.film_transparent=False
    scene.cycles.samples=4
    aim(0,0,18.75)
    camera.location.z+=2.99
    scene.render.filepath=str(Path(__file__).parents[1]/".tools/nordic-proof.png")
    bpy.ops.render.render(write_still=True)
else:
    export_keep(parts,"nordic-II" if fortified else "nordic-I",12 if fortified else 14)
