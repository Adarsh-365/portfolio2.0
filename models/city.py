import bpy,bmesh,math,random,sys,os
from math import sin,cos,pi,radians,atan2
from mathutils import Vector
from functools import lru_cache
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.samples=int(os.getenv('SAMPLES','16'))
S.cycles.use_denoising=False
S.cycles.max_bounces=3
S.cycles.diffuse_bounces=2
S.cycles.glossy_bounces=1
S.render.film_transparent=True
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'
S.view_settings.view_transform='Standard'
S.view_settings.exposure=-0.45
S.world=bpy.data.worlds.new('skylight')
S.world.use_nodes=True
sky=S.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value=(.74,.833,1,1)
sky.inputs[1].default_value=1.02
D=bpy.data.lights.new('Sun','SUN');D.energy=3.0;D.angle=.18;D.color=(1,.925,.81)
sun=bpy.data.objects.new('Sun',D)
S.collection.objects.link(sun)
sun.rotation_euler=Vector((5,2,-8)).to_track_quat('-Z','Y').to_euler()
C=bpy.data.cameras.new('Ortho'); C.type='ORTHO'
cam=bpy.data.objects.new('Camera',C);S.collection.objects.link(cam);S.camera=cam
a=radians(33);e=radians(36)
def camera(k=0,z=2.5,width=18,res=960):
 v=Vector((sin(a+k)*cos(e),-cos(a+k)*cos(e),sin(e)))
 cam.location=v*70+Vector((0,0,z));cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
 C.ortho_scale=width; S.render.resolution_x=S.render.resolution_y=res
def shoot(name):
 S.render.filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'renders',name+'.png')
 bpy.ops.render.render(write_still=True)
def rgb(c):
 return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
@lru_cache(None)
def mat(c):
 m=bpy.data.materials.new(c);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=rgb(c)
 p.inputs['Roughness'].default_value=.46
 p.inputs['Specular IOR Level'].default_value=.25
 return m
@lru_cache(None)
def mesh(typ,w,h,d,b,c):
 bm=bmesh.new()
 if typ=='cube':
  bmesh.ops.create_cube(bm,size=1)
  for v in bm.verts:v.co.x*=w;v.co.y*=h;v.co.z*=d
  if b:
   bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,min(w,h,d)*.49),segments=3,affect='EDGES',profile=.5)
 elif typ=='ball':
  bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)
  for v in bm.verts:v.co.x*=w;v.co.y*=h;v.co.z*=d
  for f in bm.faces:f.smooth=True
 elif typ=='tile':
  points=[]
  for i in range(4):
   for j in range(9):
    t=(i+j/8)*pi/2
    points.append(bm.verts.new(((w/2-b)*(1 if i in(0,3) else -1)+b*cos(t),(h/2-b)*(1 if i<2 else -1)+b*sin(t),-d/2)))
  f=bm.faces.new(points)
  out=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,vec=Vector((0,0,d)),verts=[v for v in out['geom'] if isinstance(v,bmesh.types.BMVert)])
  bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(.04,d*.35),segments=3,affect='EDGES',profile=.5)
 else:
  bmesh.ops.create_cone(bm,cap_ends=True,segments=int(typ),radius1=w,radius2=h,depth=d)
  if b:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,d*.4),segments=3,affect='EDGES',profile=.5)
 m=bpy.data.meshes.new(typ)
 bm.to_mesh(m);bm.free();m.materials.append(mat(c))
 return m
objs=[]
def add(data,x,y,z,r=(0,0,0)):
 o=bpy.data.objects.new('part',data);S.collection.objects.link(o)
 o.location=(x,y,z);o.rotation_euler=r;objs.append(o);return o
def box(x,y,z,w,h,d,c,b=.045,r=(0,0,0)):
 return add(mesh('cube',w,h,d,b,c),x,y,z,r)
def tile(x,y,z,w,h,d,b,c):
 return add(mesh('tile',w,h,d,b,c),x,y,z)
def ball(x,y,z,s,c,sy=None,sz=None):
 return add(mesh('ball',s,sy or s,sz or s,0,c),x,y,z)
def cyl(x,y,z,rad,d,c,top=None,n=32,b=.023,r=(0,0,0)):
 return add(mesh(str(n),rad,rad if top==None else top,d,b,c),x,y,z,r)
def rod(p,q,w,c):
 t=Vector(q)-Vector(p)
 return cyl(*((Vector(p)+Vector(q))*.5),w,t.length,c,n=12,r=t.to_track_quat('Z','Y').to_euler())
def text(x,y,z,st,size,c,side=False):
 m=bpy.data.curves.new('sign','FONT');m.font=font;m.body=st;m.align_x='CENTER';m.align_y='CENTER'
 m.size=size;m.extrude=.016;m.bevel_depth=.008;m.materials.append(mat(c))
 return add(m,x,y,z,(pi/2,0,pi/2 if side else 0))
font=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'Poppins_700Bold.ttf'))
white='fffaf0';ice='ecf8ff';blue='2571e8';ink='243556';glass='429ccc';skyblue='82e1fa';teal='0ac7ad';red='f2383a';orange='ff782b';yellow='ffc334';gold='ffae17';wood='a4502a';purple='8153dc';pink='ff5e91';green='4ecd44'; dark='183555'
front=(pi/2,0,0);side=(0,pi/2,0)
R=random.choice
def bush(x,y,s,c=None,z=.45):
 ball(x,y,z+.36*s,s,c or R(['61ce24','35b442','9bdb2a','31be59']),s*.9,s*.83)
def tree(x,y,s=1,c=None,style=0):
 c=c or R(['65cb29','92d620','34b846','1ec36b','6bd11f','18b868'])
 cyl(x,y,.44+.83*s,.17*s,1.7*s,wood,.115*s)
 if style==1:
  for i in range(3):cyl(x,y,.44+s*(1.25+i*.52),s*(.81-i*.11),s*1.25,c,.045*s,n=12,b=.065)
 elif style==2:ball(x,y,.44+1.88*s,s*.69,c,s*.69,s*1.4)
 else:
  ball(x,y,.44+2*s,s*.98,c,s*.92,s*1.15)
  for u,v,h in [(.55,0,1.8),(-.32,-.46,1.74),(-.49,.1,1.71)]:ball(x+s*u,y+s*v,.44+s*h,s*.63,c)
def hedges(x,y,dx,dy,num):
 for i in range(num):bush(x+i*dx,y+i*dy,random.uniform(.34,.52))
def flowers(x,y,n=6):
 for i in range(n):
  X=x+random.uniform(-.62,.62);Y=y+random.uniform(-.28,.28)
  ball(X,Y,.55,.124,'3aaa30',.095,.15)
  ball(X,Y,.7,.114,R([white,yellow,red,pink]),.114,.102)
def lamp(x,y):
 cyl(x,y,.51,.17,.32,ink);cyl(x,y,1.43,.072,2.12,ink);cyl(x,y,2.34,.19,.12,ink)
 ball(x,y,2.59,.237,'fff6c4',.237,.31);cyl(x,y,2.88,.295,.22,ink,.095);ball(x,y,3.02,.064,yellow)
def bench(x,y):
 for u in [-.63,.63]:
  box(x+u,y,.64,.11,.48,.48,ink);box(x+u,y+.22,.99,.1,.09,.82,ink)
 for v in [-.21,0,.21]:box(x,y+v,.901,1.74,.18,.1,'ec8c34')
 for z in [1.13,1.37]:box(x,y+.23,z,1.74,.11,.2,'f09737')
def fence(x,y,n):
 for i in range(n):box(x+i*.38,y,.84,.255,.135,.89,white,.06)
 for z in [.65,1.05]:box(x+(n-1)*.19,y+.06,z,.38*n,.1,.125,white)
def base(k):
 tile(0,0,.137,10.8,10.8,.274,1.17,'cad0df')
 tile(0,0,.284,10.77,10.77,.116,1.16,'fff1d9')
 for u in range(-4,5):
  for v in [-1,1]:
   box(u,4.91*v,.343,.021,.95,.004,'bcbac1',0)
   box(4.91*v,u,.343,.95,.021,.004,'bcbac1',0)
 tile(0,0,.39,9.17,9.17,.14,.59,'93df40')
 for _ in range(62):
  x=random.uniform(-4.3,4.3);y=random.uniform(-4.3,4.3)
  if max(abs(x),abs(y))>3:ball(x,y,.456,.09,R(['69cc2e','ceee5d']),.045,.014)
 if k=='park':return
 for i in range(4):box(0,-4.27+i*.6,.468,2.16,.56,.06,'ffe5bd')
 tree(-3.74,3.45,.82 if k=='hub' else 1.3);tree(3.72,3.55,.84 if k=='hub' else 1.08,style=2); tree(-3.89,-1.73,.95);tree(3.74,1.49,.89,style=1)
 hedges(-4,2,.08,-.6,6);hedges(3.91,.17,0,-.57,5)
 lamp(-4.71,-3.52);lamp(4.74,3.6)
 for i in [-1,1]:
  flowers(i*2.73,-3.85,10); bush(i*1.47,-3.41,.46)
 if k in ('school','college','nit','awards'):
  fence(-4.01,-4.35,8);fence(1.37,-4.35,8)
 else:
  bench(2.9,-3.14);hedges(-3.68,-3.24,.48,0,5)
def windows(x,y,z,w=1,h=1,sd=False,c=glass):
 def rect(t,l,a,b,d,col):
  if sd:box(x+l,y,z+t,d,a,b,col,.024)
  else:box(x,y-l,z+t,a,d,b,col,.024)
 rect(0,0,w+.2,h+.21,.16,white);rect(0,.085,w,h,.08,ink);rect(-.025,.134,w-.085,h-.09,.035,c)
 rect(.2*h,.154,w-.09,.18*h,.014,skyblue);rect(0,.17,.06,h,.04,white);rect(-h*.55,.12,w+.32,.1,.28,white)
def door(y,c,width=1.62):
 for i in range(3):box(0,y-.54+i*.2,.5+i*.104,width+.96-i*.19,.74,.147,white)
 box(0,y,1.56,width+.24,.25,1.92,c)
 for sign in [-1,1]:
  box(sign*width*.24,y-.127,1.55,width*.45,.15,1.74,ink)
  box(sign*width*.24,y-.21,1.68,width*.385,.045,1.31,glass)
  box(sign*.111,y-.26,1.43,.062,.08,.32,yellow)
def roof(x,y,z,w,d,h,c,axis=0):
 angle=math.atan2(h,d/2)
 for v in [-1,1]:
  if axis:box(x+v*d/4,y,z+h/2,math.hypot(d/2,h)+.16,w,.24,c,.06,(0,v*angle,0))
  else:box(x,y+v*d/4,z+h/2,w,math.hypot(d/2,h)+.16,.24,c,.065,(-v*angle,0,0))
 box(x,y,z+h,.26 if axis else w,.26 if not axis else w,.26,c,.095)
def gable(y,z,w,h,depth,c):
 m=bpy.data.meshes.new('gable');m.from_pydata([(x,t,b) for t in [y,y+depth] for x,b in [(-w/2,z),(w/2,z),(0,z+h)]],[],[(0,1,2),(5,4,3),(3,4,1,0),(4,5,2,1),(5,3,0,2)]);m.materials.append(mat(c));add(m,0,0,0)
def clock(y,z):
 cyl(0,y,z,.61,.18,ink,r=front);cyl(0,y-.096,z,.525,.062,white,r=front)
 for i in range(12):ball(.437*sin(i*pi/6),y-.132,z+.437*cos(i*pi/6),.026,ink)
 for x,h in [(-.265,.134),(.183,.325)]:rod((0,y-.17,z),(x,y-.17,z+h),.038,ink)
 ball(0,y-.19,z,.072,red)
def school():
 box(0,.24,2.43,6.72,3.95,4,yellow,.13)
 for z in [.65,2.48,4.34]:box(0,.24,z,6.93,4.1,.22,white)
 roof(0,.24,4.46,7.32,4.61,1.06,red)
 for x in [-2.67,-1.7,1.7,2.67]:
  for z in [1.6,3.42]:windows(x,-1.75,z,.68,1.07)
 for y in [-.84,.37,1.54]:
  for z in [1.6,3.42]:windows(3.36,y,z,.79,1.07,True)
 box(0,-1.18,2.83,2.53,2.38,4.75,'ff942f')
 gable(-2.38,5.12,2.56,1.04,2.6,'ff942f')
 for x in [-1.17,1.17]:box(x,-2.4,2.85,.21,.23,4.75,white)
 roof(0,-1.04,5.02,3.3,3.17,1.33,red,1)
 box(0,-2.52,3.19,3.14,.24,.93,red,.11);text(0,-2.669,3.2,'SCHOOL',.78,white)
 door(-2.4,red);clock(-2.45,4.62)
 cyl(0,-.67,7,.049,1.77,ink);ball(0,-.67,7.94,.09,gold)
 box(.51,-.68,7.46,1.02,.074,.55,red)
 bench(2.78,-2.86)
def college(nit=False):
 color='df6944' if not nit else 'e08a33';top='3550a2' if not nit else '086e84'
 box(0,.52,2.32,6.7,3.81,3.78,color,.09)
 for z in [.73,2.44,4.14]:box(0,.52,z,6.91,3.98,.21,white)
 for y in [-.51,.58,1.68]:
  for z in [1.6,3.32]:windows(3.35,y,z,.69,.98,True)
 for x in [-2.7,-1.69,1.69,2.7]:
  for z in [1.6,3.32]:windows(x,-1.42,z,.59,.94)
 roof(0,.52,4.29,7.2,4.25,.93,top)
 for x in [-1.76,-.74,.74,1.76]:
  cyl(x,-2.42,2.58,.183,3.28,white)
  for z in [1,4.04]:box(x,-2.42,z,.53,.31,.25,white)
 for i in range(4):box(0,-2.54+i*.19,.49+i*.125,4.53-.16*i,1.84,.17,white)
 door(-1.46,top)
 box(0,-2.04,4.2,4.61,1.79,.35,white)
 gable(-2.91,4.31,4.45,1.32,2.25,'ffcf7e')
 roof(0,-1.83,4.26,2.55,4.99,1.5,top,1)
 text(0,-2.959,4.8,'NITW' if nit else 'AEC',.85,top)
def intel():
 for x in [-1.68,1.68]:
  h=7.18 if x<0 else 5.68
  tile(x,.51,.5+h/2,3.32,4.37,h,.32,'2467bb')
  for i in range(5 if x<0 else 4):
   z=1.22+i*1.46
   tile(x,.51,z,3.4,4.48,1.3,.32,['2a8ad9','2f9bdf','45b6ec','56c6f6','66d9fa'][i])
   for j in [-1,0,1]:box(x+j*.91,-1.74,z,.067,.072,1.34,'1a6bb3')
   if x>0:
    for j in range(4):box(3.385,-.83+j*.9,z,.067,.072,1.31,'1c71b8')
   tile(x,.51,z+.69,3.54,4.61,.166,.39,ice)
  tile(x,.51,h+.66,3.6,4.68,.25,.35,ice)
  tile(x,.51,h+.792,3.18,4.2,.085,.29,'95bad8')
  for j in [-.86,.86]:
   box(x+.29,.52+j,h+1.04,1.21,1.07,.55,ice,.09);cyl(x+.29,.52+j,h+1.34,.34,.069,ink)
 for x in [-3.16,-.2,3.12]:box(x,-1.74,3.24,.21,.21,5.55,ice)
 box(-.46,-1.89,5.82,4.93,.39,2.11,'065cca',.19)
 text(-.46,-2.11,5.85,'intel',2.07,white)
 box(0,-1.68,1.54,2.99,1.35,2.26,white,.13);door(-2.4,blue,2.33)
 box(0,-2.35,2.65,3.4,1.27,.27,blue,.1)
def clear():
 for o in objs:bpy.data.objects.remove(o,do_unlink=True)
 objs.clear()
def render(k):
 clear()
 random.seed(len(k)*14);camera();base(k)
 if k=='nit':college(True)
 else:globals()[k]()
 shoot(k)
def park():
 for i in range(3):
  cyl(0,0,.59+.163*i,2.57-i*.16,.26,['d7bb8d',white,'40cdff'][i],n=48)
 for radius,z in [(1,1.57),(.55,2.26)]:
  cyl(0,0,z-.32,.27,.84,white,.17);cyl(0,0,z,radius,.2,white);cyl(0,0,z+.117,radius*.88,.09,'43dafa')
 ball(0,0,2.65,.239,'3bd4fc',.239,.44)
 for i in range(9):
  t=i*pi*2/9
  for j in range(9):
   x=1+.079*j
   ball(x*cos(t),x*sin(t),1.59-.009*j*j,.063,'79e7ff',.063,.104)
 for i in [-1,1]:
  for j in [-1,1]:
   tree(i*3.33,j*3.16,1.13,style=R([0,1,2]))
   flowers(i*2.35,j*3.94,9)
  bench(i*1.06,-3.58);lamp(i*4.74,i*2.52)
  hedges(i*3.91,-1.4,0,.57,6)
def lab(k):
 c,acc,title={'hub':(purple,'b58bff','PROJECTS'),'flow':('168389','2bdec7','WORKFLOW'),'iris':('5b3acc','948afa','IRIS LAB'),'chat':('187cce','60ccff','CHAT LAB'),'photo':('d83265','ff7999','PIXEL LAB'),'skills':('2259c5','40c5ff','SKILLS'),'awards':('ec6a21',yellow,'AWARDS')}[k]
 tile(0,.16,1.98,6.44,4.53,3.16,.52,c)
 tile(0,.16,2.04,6.48,4.61,2.5,.53,acc)
 for y in [-1.09,.3,1.54]:windows(3.26,y,2.04,.76,1.37,True)
 tile(0,.16,3.36,6.94,4.82,.42,.55,white)
 tile(0,.16,3.68,6.7,4.61,.29,.51,c)
 tile(0,.16,3.84,5.98,3.91,.09,.45,acc)
 for x in [-2.1,2.1]:windows(x,-2.15,1.62,1.19,1.37)
 door(-2.24,c);box(0,-2.35,2.97,4.55,.36,.95,c,.12);text(0,-2.55,2.97,title,.805,white)
 if k=='hub':
  cyl(0,0,4.08,1.29,.44,ink)
  box(0,0,5.07,3.14,1.97,2.02,white,.58)
  box(0,-.853,5.09,2.74,.58,1.48,'152148',.28)
  for x in [-.61,.61]:
   ball(x,-1.14,5.14,.151,'37f6ff',.073,.29);cyl(x*2.61,0,5.06,.41,.31,yellow,r=side)
  for i in range(7):ball((i-3)*.071,-1.15,4.79+.011*(i-3)**2,.048,'30faff')
  cyl(0,0,6.28,.059,.52,ink);ball(0,0,6.66,.236,yellow)
 elif k in ('photo','iris'):
  if k=='photo':
   box(0,.27,4.99,3.56,1.63,2.15,ink,.26);box(-.44,.26,6.02,1.41,1.18,.47,ink,.13);cyl(1.15,.31,6.11,.21,.19,red)
   box(1.12,-.56,5.56,.53,.18,.29,white)
  for i,(col,rad) in enumerate([(ice,1.22),(ink,1.06),('117cab',.84),('212959',.63)]):
   cyl(0,-.57-i*.18,5.17,rad,.35,col,r=front)
  ball(.24,-1.33,5.39,.23,ice)
 elif k=='chat':
  box(0,0,5.14,3.67,.9,2.12,white,.44)
  box(-.75,0,4.26,.92,.6,.92,white,.1,(0,pi/4,0))
  for x in [-.84,0,.84]:ball(x,-.46,5.16,.235,c)
 elif k=='flow':
  for x,y,z,col in [(-1.67,-.59,4.71,yellow),(1.58,-.52,5.23,red),(.33,.75,6.04,purple)]:
   rod((0,0,4.77),(x,y,z),.13,white);box(x,y,z,1.14,1.14,1.14,col,.25)
  ball(0,0,4.77,.35,white)
 elif k=='skills':
  box(0,.3,5.14,4.19,.78,2.51,ink,.26)
  box(0,-.12,5.14,3.73,.12,2.11,dark);text(0,-.22,5.18,'</>',1.96,'55ffda')
 elif k=='awards':
  cyl(0,0,4.04,.9,.36,ink);cyl(0,0,4.46,.49,.76,gold,.25);ball(0,0,5.3,.91,gold)
  cyl(0,0,5.61,.86,1.21,gold,1.17);cyl(0,0,6.23,1.22,.13,yellow)
  for x in [-.98,.98]:
   for i in range(13):
    t=pi*i/12;ball(x*(1+.57*sin(t)),0,5.48+.51*cos(t),.102,gold)
def factory(hydro=False):
 c=teal if hydro else orange
 box(0,.22,2.19,6.48,4.3,3.54,'ffe5a6',.16)
 box(0,.22,4.02,6.82,4.6,.35,c,.12)
 for x in [-2.21,2.21]:windows(x,-1.96,1.85,1.25,1.65)
 for y in [-1.03,.28,1.57]:windows(3.26,y,2.08,.82,1.72,True)
 door(-2,c);box(0,-2.18,3.26,4.51,.35,1.02,c,.09);text(0,-2.39,3.26,'HYDRO' if hydro else 'TRIANGLE',.82,white)
 for x in [-2.07,-.67]:
  for i in range(5):cyl(x,.89,4.39+i*.51,.47-i*.03,.53,c if i%2==0 else white,.44-i*.03)
 for i in range(3):
  box(1.58,.94-i*.93,4.59,2,.91,.8,ink,.19)
  box(1.58,.94-i*.93,4.98,1.84,.79,.11,skyblue)
def render2(k):
 if k in ('college','nit','school','intel','park'):render(k);return
 clear();random.seed(77+len(k));camera();base(k)
 if k in ('hydro','triangle'):factory(k=='hydro')
 else:lab(k)
 shoot(k)
if '--' in sys.argv:
 for k in sys.argv[sys.argv.index('--')+1:]:render2(k)
def car():
 paint='fc1421';wine='bc1020';black='131833';tint='24436a'
 box(0,0,.48,1.87,3.29,.48,black,.19)
 box(0,0,.74,2,3.44,.84,paint,.3)
 box(0,-.18,1.25,1.78,1.98,1.24,paint,.37)
 box(0,-.16,1.396,1.806,2.02,.81,tint,.29)
 box(0,-.198,1.818,1.702,1.94,.228,paint,.109)
 for x in [-.21,.21]:
  box(x,-.19,1.937,.21,1.76,.019,white)
  box(x,1.116,1.164,.21,.68,.017,white)
  box(x,-1.423,1.158,.21,.25,.023,white)
 for i in [-1,1]:
  for j in [-1,1]:
   x=i*.952;y=j*1.036
   cyl(x,y,.432,.45,.29,black,b=.065,r=side)
   cyl(i*1.106,y,.432,.272,.055,ice,r=side);cyl(i*1.145,y,.432,.162,.035,ink,r=side);cyl(i*1.171,y,.432,.077,.03,yellow,r=side)
  box(i*.901,-.359,1.43,.044,.102,.74,paint)
  box(i*.983,.564,1.297,.28,.18,.19,paint,.078)
  box(i*1.003,.096,.973,.047,.215,.066,white)
  ball(i*.645,1.658,.816,.203,white,.104,.183)
  box(i*.646,-1.674,.803,.43,.152,.27,wine,.075);box(i*.646,-1.756,.83,.317,.038,.137,orange)
 box(0,1.699,.55,.917,.101,.217,black,.073);box(0,-1.728,.621,.698,.04,.257,yellow)
 box(0,-1.281,1.237,1.76,.24,.137,wine,.051)
def portrait():
 skin='d58856';hair='251b27'
 ball(0,0,0,1.17,blue,.81,.88)
 cyl(0,0,.81,.43,.8,skin)
 ball(0,-.03,1.57,1.043,skin,.92,1.094)
 for i in [-1,1]:
  ball(i*.996,-.014,1.42,.223,skin,.18,.289)
  ball(i*.39,-.889,1.53,.098,hair,.061,.149);ball(i*.39-.023,-.95,1.58,.031,white)
  for j in range(36):
   t=pi*2*j/36;ball(i*.42+.365*cos(t),-.932,1.52+.314*sin(t),.045,ink)
  rod((i*.774,-.93,1.52),(i*1.016,-.027,1.64),.042,ink)
  rod((i*.25,-.876,1.944),(i*.54,-.823,1.996),.055,hair)
  ball(i*.944,.06,1.974,.208,hair,.43,.53)
 rod((-.071,-.952,1.53),(.071,-.952,1.53),.043,ink)
 for i in range(-7,8):
  ball(i*.043,-.832-abs(i)*.003,1.007+.0024*i*i,.033,hair)
 ball(0,0,2.367,1.126,hair,1,.735)
 for i in range(-2,3):
  ball(i*.406,-.63,2.578+i*.068,.49,hair,.4,.47)
 cam.location=(1.2,-15,3.17);cam.rotation_euler=(Vector((0,0,1.33))-cam.location).to_track_quat('-Z','Y').to_euler()
 C.ortho_scale=3.66;S.render.resolution_x=S.render.resolution_y=240
 shoot('avatar')
if os.getenv('CAR'):
 clear();portrait();clear();car()
 for i in range(32):
  k=-pi*2*i/32;camera(k,.91,4.65,212);sun.rotation_euler.z+=0 if i==0 else -pi*2/32
  shoot('car%02d'%i)
