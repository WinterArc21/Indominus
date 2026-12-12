import numpy as np,cv2,moderngl as gl,sys,time,os
from math import *
cv2.setNumThreads(1)
V=lambda *a:np.array(a,dtype='f')
def smooth(a,b,x):
 x=np.clip((x-a)/(b-a),0,1)
 return x*x*(3-2*x)
def rot(x,y,t):
 c,s=np.cos(t),np.sin(t)
 return x*c-y*s,y*c+x*s
def rotate(p,t):
 return V(*rot(*p,t))
def spin(x,y,p,t,w=1):
 u,v=rot(x-p[0],y-p[1],t)
 return x+(u+p[0]-x)*w,y+(v+p[1]-y)*w
def angle(p):
 return atan2(p[1],p[0])
def length(p):return hypot(*p)
def tex(name):
 a=cv2.imread(name+'.png',-1)
 if a.shape[2]==4:
  a[:,:,3]=np.clip((a[:,:,3].astype('f')-15)*1.1,0,255)
  return cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA)
 return cv2.cvtColor(a,cv2.COLOR_BGR2RGB)
W=int(os.getenv('W','1440'));H=W*9//16
ctx=gl.create_standalone_context(backend='egl')
def texture(a,mip=True):
 t=ctx.texture(a.shape[1::-1],a.shape[2],a.tobytes())
 t.repeat_x=t.repeat_y=False
 if mip:t.build_mipmaps()
 return t
def fbo():
 t=ctx.texture((W,H),4);t.repeat_x=t.repeat_y=False
 return ctx.framebuffer([t])
creature=fbo();out=fbo()
program=ctx.program(vertex_shader="""#version 330
in vec3 pos; in vec3 coord;
out vec3 v;out vec3 loc;
uniform vec4 cam;
void main(){
 vec2 p=pos.xy-cam.xy;
 float z=1.-pos.z/9000.;
 p+=pos.z*vec2(cam.w,.074);
 gl_Position=vec4(p*cam.z*vec2(2.,3.555556),0.,z);
 v=coord;loc=pos;
}
""",fragment_shader="""#version 330
in vec3 v;in vec3 loc;
uniform sampler2D surface;
uniform float light,tick,blink;
uniform vec2 eye;
out vec4 result;
void main(){
 vec4 color=texture(surface,v.xy);
 float alpha=color.a*v.z;
 if(alpha<.004)discard;
 vec2 d=(v.xy-eye)*vec2(1536.,1024.);
 float eyelid=1.-smoothstep(.68,1.,length(d/vec2(25.,15.)));
 vec3 c=color.rgb;
 c*=1.+eyelid*(.52-blink*1.48);
 vec3 n=normalize(cross(dFdx(loc),dFdy(loc)));
 float sun=sin(loc.x*.006+loc.y*.004+1.4*sin(loc.y*.0015))+sin(loc.x*.013-loc.y*.007)*.48;
 float shade=.87+.22*smoothstep(.2,1.32,sun)+.09*max(0.,dot(n,normalize(vec3(-.3,-1.,.35))));
 vec3 lit=c*shade*light;
 lit+=c*c*light*(.19+.22*sin(.017*loc.y+tick*3.5+.004*loc.x+.6*n.y));
 lit*=vec3(.89,1.01,1.03);
 lit+=vec3(.009,.022,.026);
 result=vec4(lit,alpha);
}
""")
class Mesh:
 def __init__(s,a,step,fade=None):
  h,w=a.shape[:2]
  s.tex=texture(a)
  # rounded relief surface from silhouette distance
  d=cv2.distanceTransform((a[:,:,3]>100).astype('uint8'),cv2.DIST_L2,5)
  d=cv2.GaussianBlur(d,(0,0),9)
  y,x=np.mgrid[0:h:step,0:w:step]
  ind=np.arange(x.size,dtype='i').reshape(x.shape)[:-1,:-1].ravel()
  k=x.shape[1]
  idx=(ind[:,None]+np.array([0,1,k,k,1,k+1],dtype='i')).ravel()
  s.x=x.ravel().astype('f');s.y=y.ravel().astype('f')
  s.z=(np.sqrt(d[y,x].ravel()+1)-1)*14
  s.arr=np.empty((x.size,6),'f')
  s.arr[:,3:]=np.stack([(s.x+.5)/w,(s.y+.5)/h,fade(s.x,s.y) if fade else np.ones_like(s.x)],1)
  s.buf=ctx.buffer(reserve=s.arr.nbytes,dynamic=True)
  s.vao=ctx.vertex_array(program,[(s.buf,'3f 3f','pos','coord')],ctx.buffer(idx))
 def draw(s,x,y,z,light=1,eye=(-1,-1),blink=0):
  s.arr[:,0]=x;s.arr[:,1]=y;s.arr[:,2]=z
  s.buf.write(s.arr)
  program['light']=light;program['eye']=eye;program['blink']=blink
  s.tex.use(0);s.vao.render()
class Dino:
 def __init__(s,r):
  s.r=r
  a=tex('bodies')
  s.body=Mesh(a[380:] if r else a[:383],10)
  a=tex('rap' if r else 'rex')
  # split at jaw hinge, with elastic throat connecting the mandible
  y,x=np.mgrid[:1024,:1536]
  boundary=np.interp(x,[0,778,857,1000,1080,1140,1190,1270,1310,1536],[580,464,388,403,432,480,491,557,610,620] if r else [580,468,372,398,427,458,472,530,620,625])
  lo=a.copy();up=a.copy()
  lo[:,:,3]=(a[:,:,3]*smooth(-20,3,y-boundary)*smooth(680,870,x)).astype('uint8')
  up[:,:,3]=(a[:,:,3]*(1-smooth(0,35,y-boundary)*smooth(760,902,x))).astype('uint8')
  s.head=Mesh(up,7,lambda x,y:smooth(1,247,x))
  m=s.head
  s.web=smooth(323,382,m.y)*smooth(932,1027,m.x)*smooth(1180,1115,m.x)
  s.mask=m.arr[:,5].copy()
  s.jaw=Mesh(lo,6)
  a=tex('limbs')
  s.leg=Mesh(a[:,900:1380] if r else a[:,:475],8,lambda x,y:.06+.94*smooth(5,172,y))
  s.arm=Mesh(a[:,1380:] if r else a[:,490:890],8,lambda x,y:smooth(10,180,y))
 def walk(s,t,ox,oy,size,yaw,roar,slow=1,run=False):
  r=s.r; phase=t*2*pi
  bob=18*cos(phase*2-.5)+7*sin(phase)
  base=-608 if r else -675
  hip=V(ox,oy+size*(base+bob-34*roar))
  tilt=(.052 if r else .002)+.025*sin(phase*2-.7)-.095*roar
  pitch=.13*sin(phase-.6)
  def bodyxy(x,y):return spin(x,y,(0,0),tilt)
  def draw(m,x,y,z,light=1,**kw):
   m.draw(hip[0]+size*x,hip[1]+size*y,z*size,light,**kw)
  feet=[]
  stride=1100 if run else (862 if r else 772)
  for side in [-1,1]:
   near=side==1
   tt=(t+(0 if near else .5))%1
   bias=side*60*sin(phase+.8)
   # digitigrade leg: plant, roll, heel lift and swing
   contact=.50 if run else .59
   f=max(0,(tt-contact)/(1-contact))
   step=smooth(0,1,f)
   sx=(contact/2-tt+step)*stride-50
   lift=sin(pi*f)**1.45*(165 if r else 138)
   sy=-base-bob+34*roar-65-lift
   footangle=.34*sin(pi*f*2)*sin(pi*f)**.45 if f>0 else 0
   ankle=V(sx,sy)+V(56*(1-cos(footangle)), -90*sin(footangle))
   localhip=V(bias*.34,0)
   S=.97 if r else 1.01
   if r:p=[V(205,148),V(332,317),V(92,562),V(182,797)]
   else:p=[V(224,149),V(344,320),V(94,559),V(161,785)]
   hock=ankle-rotate((p[3]-p[2])*S,-.14+.255*sin(phase+(0 if near else pi)-1.1)-.45*sin(pi*f))
   ab=hock-localhip;d=length(ab)
   l1=length(p[1]-p[0])*S;l2=length(p[2]-p[1])*S
   a=(l1*l1-l2*l2+d*d)/(2*d)
   knee=localhip+rotate(V(a,-sqrt(max(0,l1*l1-a*a))),angle(ab))
   m=s.leg
   x,y=m.x,m.y
   joints=[localhip,knee,hock,ankle]
   A=[angle(joints[i+1]-joints[i])-angle(p[i+1]-p[i]) for i in range(3)]+[footangle]
   # skin weighting follows oblique knee folds
   def rigid(j):
    u,v=rot((x-p[j][0])*S,(y-p[j][1])*S,A[j])
    return joints[j][0]+u,joints[j][1]+v
   X,Y=rigid(0)
   for j,w in enumerate([smooth(250,394,y+.21*(x-335)),smooth(478,629,y+.16*(x-90)),smooth(679,800,y+.38*(x-165))],1):
    u,v=rigid(j)
    X+=(u-X)*w;Y+=(v-Y)*w
   z=side*(205+32*cos(phase))+m.z*.78
   draw(m,X,Y,z,1.02 if near else .48)
   feet.append((ox+(ankle[0]+116)*size,oy+side*size*15,lift*size))
   # shoulder, elbow, wrist swing
   m=s.arm
   x,y=m.x,m.y
   armScale=.645 if r else .55
   q=[V(174,120),V(89,318),V(222,570)] if r else [V(183,123),V(110,320),V(224,561)]
   a=side*.32*cos(phase-.26)
   u,v=spin(x,y,q[2],-.23+.20*sin(phase-1)*side-.44*roar,smooth(488,620,y))
   u,v=spin(u,v,q[1],-.32-.32*roar+.13*sin(phase)*side,smooth(229,394,y))
   u,v=rot(u-q[0][0],v-q[0][1],a+.12-.16*roar)
   ax,ay=bodyxy(598+side*61*cos(phase),60 if r else 80)
   draw(m,ax+u*armScale,ay+v*armScale,side*146+m.z*.6,.96 if near else .48)
   if near:break
   m=s.body
   x=(m.x-1600)*1.38;y=(m.y-(179 if r else 179))*(1.34 if r else 1.54)
   tail=smooth(-135,-2090,x)
   y+=tail*(120*np.sin(phase-.002*x)+86*np.sin(phase*.47+x*.002))
   y+=smooth(-60,480,x)*12*sin(phase*2-.4)-smooth(510,815,x)*smooth(-22,206,y)*102
   X,Y=bodyxy(x,y)
   Z=m.z*1.12+tail*(280*np.sin(phase-.003*x))
   draw(m,X,Y,Z,.96)
   # neck, skull, and mandible
   headscale=.55 if r else .65
   neck=.08*sin(phase*2-1.4)+(.142 if r else .095)-.305*roar
   nod=.057*cos(phase*2-1.2)+.04*sin(phase*.44)-.055*roar+.022*roar*sin(phase*9)
   gape=-.74+.048*sin(phase*2-.4)+roar*(.75+.03*sin(phase*8))
   for low,m in [(True,s.jaw),(False,s.head)]:
    x,y=m.x,m.y
    if not low:
     m.arr[:,5]=s.mask*(1-s.web*smooth(-.13,-.64,gape))
     web=smooth(331,429,y)*smooth(1170,1030,x)*smooth(796,952,x)
     x,y=spin(x,y,(845,379),gape,web*.43)
    if low:
     w=smooth(730,1030,x)*smooth(366,508,y)
     # rotate together with the teeth
     x,y=spin(x,y,(845,379),gape,np.maximum(w,smooth(855,1120,x)))
    x,y=spin(x,y,(849,370),nod,smooth(460,890,x))
    u=(x-35)*headscale;v=(y-(503 if r else 513))*headscale
    u,v=spin(u,v,(44,0),neck,smooth(8,475,u))
    X,Y=bodyxy(529+u,v-33+12*sin(phase*2-.4))
    Z=m.z*.77+smooth(490,1450,x)*(yaw*145+43*sin(phase-.42))+(0 if low else 15)
    if not low:
     k=np.argmin((m.x-1130)**2+(m.y-341)**2);s.center=hip+size*V(X[k],Y[k]+(45+105*roar))
    draw(m,X,Y,Z,1.06 if not r else 1.15,eye=(1154/1536,213/1024) if r else (1144/1536,232/1024),blink=exp(-(((t+.61)%2.8-1.4)/.044)**2))
  return feet
rap=Dino(True);rex=Dino(False)
def test():
 ctx.enable(gl.BLEND)
 ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA
 creature.use()
 for i in range(6):
  creature.clear(.20,.31,.27,1)
  r=i<3;d=rap if r else rex
  program['cam']=(1200,-700,1/1120,.015)
  program['tick']=float(i)
  d.walk(.12+.3*(i%3),0,0,1,0,[0,.3,1][i%3])
  frame=np.frombuffer(creature.read(),np.uint8).reshape(H,W,3)
  cv2.imwrite('test%d.jpg'%i,frame[:,:,::-1])
if __name__=='__main__' and 'test' in sys.argv:test();quit()
quad="""#version 330
out vec2 uv;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(2.*p-1.,0.,1.);uv=p;}
"""
def screen(frag):
 p=ctx.program(vertex_shader=quad,fragment_shader='#version 330\nin vec2 uv;out vec4 frag;\n'+frag)
 return p,ctx.vertex_array(p,[])
scene,svao=screen("""
uniform sampler2D env,dino,noiseT;
uniform vec4 bg;
uniform float tick,level,zoom,blur,exposure,ground;
uniform vec3 steps[5];
uniform vec3 feet[2];
float sq(float a){return a*a;}
vec3 jungle(vec2 q,float level){
 float xx=mod(q.x,.775);
 q.y=min(q.y,.994);
 return mix(textureLod(env,vec2(xx+.775,q.y),level).rgb,textureLod(env,vec2(xx,q.y),level).rgb,smoothstep(.003,.222,xx));
}
void main(){
 vec2 p=uv*vec2(1.,.5625);
 float dy=p.y-level;
 vec2 coord=uv*bg.xy+bg.zw;
 
 if(coord.y>.866)coord.y=.866+.126*(1.-exp(-7.1*(coord.y-.866)));
 float mist=texture(noiseT,uv*.46+vec2(.026*tick,.011*tick)).r;
 vec3 c=jungle(coord,blur);
 if(coord.y>.64){
    coord.x+=ground;
    c=mix(c,jungle(coord,blur),smoothstep(.64,.704,coord.y));
   }
 c*=vec3(.79,.89,.89);
 c+=vec3(.05,.095,.104)*(.25+mist*1.1)*smoothstep(.91,.47,coord.y);
 float shadow=0.;
 if(coord.y>.705){
   vec2 u=vec2(p.x,dy)/zoom;
   float wav=0.;
   for(int j=0;j<5;j++){
    vec3 a=steps[j];
    float age=a.z;
    float d=length((p-a.xy)*vec2(1.,6.))/zoom;
    float edge=d-.138-age*.38;
    wav+=sin(edge*194.-age*7.)*exp(-abs(edge)*25.-age*1.45)*smoothstep(-.01,.045,age);
   }
   float n=texture(noiseT,vec2(coord.x*1.8,dy*28./zoom+.24*tick)).g-.5;
   float m=texture(noiseT,vec2(coord.x*.55,dy*9./zoom-.15*tick)).b-.5;
   float wet=smoothstep(.765,.801,coord.y+m*.008);
   vec2 jitter=vec2(n*.008+wav*.009,(n*.013+m*.021+wav*.032))*zoom;
   c=mix(c,jungle(coord+jitter*vec2(.22,.37),.8)*vec3(.83,.94,1.04),wet);
   vec2 ref=vec2(uv.x,(level-dy*.98)*1.777778)+jitter;
   vec4 mirror=texture(dino,ref);
   float sh=0.;
   for(int i=0;i<2;i++){
    vec3 a=feet[i];
    vec2 d=(p-a.xy)/zoom;
    sh+=exp(-sq(d.x/.2)-sq(d.y/.081))*.56;
    shadow+=exp(-sq(d.x/.15)-sq(d.y/.013)-a.z*.022)*.77;
   }
   c*=1.-min(.7,sh)*wet;
   c=mix(c,c*(1.-mirror.a)+mirror.rgb*.68,wet*smoothstep(-.018,.023,dy/zoom)*.82);
   c*=1.-min(.93,shadow);
   c+=wet*vec3(.68,.88,1.)*(max(0.,wav*.27+n*.065)+sq(max(0.,wav))*.24);
 }
 vec4 a=texture(dino,uv);
 c=c*(1.-a.a)+a.rgb;
 c*=exposure;
 frag=vec4(c,1.);
}
""")
scene['env']=0;scene['dino']=1;scene['noiseT']=2
background=texture(tex('forest'))
leaves=texture(tex('plants'))
rng=np.random.default_rng(43)
nt=texture(np.stack([cv2.resize(rng.integers(255,size=(n,n),dtype='uint8'),(512,512),interpolation=cv2.INTER_CUBIC) for n in (8,240,60)],2))
nt.repeat_x=nt.repeat_y=True
finish,fvao=screen("""
uniform sampler2D source,leaf;
uniform vec4 tree;
uniform vec3 tint;
uniform float tick,fade;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))+tick*13.91));}
void main(){
 vec3 c=texture(source,uv).rgb;
 vec2 t=vec2((uv.x-tree.x)/tree.y,(uv.y-tree.z)/tree.w);
 if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){
  vec4 plant=textureLod(leaf,t,3.7);
  c=mix(c,plant.rgb*vec3(.56,.66,.65),plant.a);
 }
 float edge=dot(uv-.5,uv-.5);
 c*=1.07-.84*edge;
 c=clamp((c-.14)*1.085+.14,0.,1.);
 c=c*tint+vec3(.013,.019,.026);
 c+=.016*(hash(gl_FragCoord.xy)-.5);
 frag=vec4(c*fade,1.);
}
""")
finish['source']=0;finish['leaf']=1
drops=ctx.program(vertex_shader="""#version 330
in vec2 pt;in vec4 prop;
out vec3 v;
void main(){
 gl_Position=vec4(pt*vec2(2.,3.55555556)-1.,0.,1.);
 gl_PointSize=prop.x;v=prop.yzw;
}
""",fragment_shader="""#version 330
in vec3 v;out vec4 frag;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 p.x+=p.y*v.z;
 p.x*=v.y;
 float d=dot(p,p);
 if(d>1.)discard;
 float glint=v.y>4.?.95:.41+.58*smoothstep(.18,.7,d)+.36*p.y;
 frag=vec4(vec3(.77,.91,.98)*glint,v.x*(1.-smoothstep(.37,1.,d)));
}
""")
buf=ctx.buffer(reserve=1200000,dynamic=True)
dvao=ctx.vertex_array(drops,[(buf,'2f 4f','pt','prop')])
rain=rng.random((2800,6),dtype='f')
splash=rng.random((3800,8),dtype='f')
def particles(t,events,zoom,sm):
 g=rain
 X=(g[:,0]-.058*t*(1+g[:,2])-.04*sm)%1.04-.02
 Y=(g[:,1]+t*(.75+1.1*g[:,2]))%.61-.024
 pts=[np.stack([X,Y,W*(.004+.021*g[:,2]**4),(.033+.24*g[:,2]**5)*g[:,3],7+8*g[:,2],-.075+.04*g[:,4]],1)]
 for i,(x,y,age) in enumerate(events):
  if age<0 or age>.87:continue
  h=splash
  a=age-h[:,0]**3*.145
  phi=h[:,1]*6.283
  radius=.072+.085*h[:,2]+a*(.09+.46*h[:,3])
  fan=h[:,7]<.44
  phi=np.where(fan,(h[:,1]>.5)*pi+.66*np.sin(37*h[:,1]),phi)
  radius=np.where(fan,.128+.026*h[:,2]+a*(.38+.15*h[:,3]),radius)
  height=a*(.16+1.48*h[:,4]**2)-1.86*a*a
  height=np.where(fan,a*(.68+.41*np.sin(74*h[:,1])+.19*h[:,4])-2.15*a*a,height)
  ok=(a>0)&(height>0)
  px=x+zoom*(np.cos(phi)*radius+.06*a)
  py=y+zoom*(np.sin(phi)*radius*.15-height*.69)
  size=(.0016+.007*h[:,5]**4)*zoom*W
  pts.append(np.stack([px,py,np.maximum(1.1,size),(.42+.56*h[:,6])*(1-np.minimum(.9,a)),1.+h[:,7]*1.65,np.cos(phi)*(.34-a)],1)[ok])
 ar=np.concatenate(pts).astype('f')
 buf.write(ar);dvao.render(gl.POINTS,vertices=len(ar))
mid=fbo()
ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA
def ramp(t,a,b,c,d):
 return smooth(a,b,t)*(1-smooth(c,d,t))
def shot(t):
 # start, duration, animal, timing, phase, framing
 for index,(a,b,r,period,offset,view) in enumerate([
  (0,2.5,1,1.48,-.28,0),(2.5,6,1,1.20,.14,1),(6,9,1,2.34,.05,2),
  (9,11.5,0,2.14,-.235,0),(11.5,15,0,1.93,.12,1),(15,19,0,3.17,.10,2),
  (19,22,0,1.76,.35,3)]):
  if t<b:break
 u=t-a;f=u/(b-a);cycle=offset+u/period
 roar=0.
 if view==2:
  roar=ramp(u,.43,.93,1.85 if r else 2.7,2.55 if r else 3.66)
  roar*=.96+.035*sin(15*u)+.032*sin(25*u)
 if view==3:roar=.17*ramp(u,0,.5,1.7,2.95)
 return index,a,b,r,period,offset,view,cycle,roar
def render(t):
 index,a,b,r,period,offset,view,cy,roar=shot(t)
 d=rap if r else rex
 u=t-a;f=u/(b-a);stride=862 if r else 772
 ox=cy*stride
 dt=(cy%.5)*period
 bump=sin(49*dt)*exp(-dt*8)*(6 if r else 12)
 if view==0:
  width=1130-225*f if r else 978+174*f
  x=95+180*(1-f)-85*f;y=-140+25*cos(f*4)
 elif view==1:
  width=(3480 if r else 3150)+(510 if r else -260)*sin(f*2.7)
  x=(1080 if r else 800)-(1180 if r else 725)*smooth(-.23,1.24,f)
  y=-476 if r else -573
 elif view==2:
  width=(765 if r else 859)+283*roar-103*f
  x=1150;y=-720
 else:
  width=3960-515*f;x=214-470*f;y=-553
 yaw=.06*sin(f*3.8+index*4)
 def camera():
  return (ox+x+3.1*sin(t*3.3),y+3.3*sin(4.15*t)+bump+roar*5*sin(43*t),1/width,yaw)
 creature.use();creature.clear()
 ctx.enable(gl.BLEND|gl.PROGRAM_POINT_SIZE)
 program['tick']=t;program['cam']=camera()
 feet=d.walk(cy,ox,0,1,yaw,roar)
 if view==2:
  x,y=d.center-V(ox,0);x+=44+24*cos(4*f);y+=5*sin(t*7)-54*roar-10
  creature.clear();program['cam']=camera()
  feet=d.walk(cy,ox,0,1,yaw,roar)
 camx,camy,scale,_=camera()
 def proj(x,y):return (.5+(x-camx)*scale,.28125+(y-camy)*scale)
 if view==3:
  runner=-1.4+u/.51
  rap.walk(runner,ox-1850+u*1005,65,.67,-.04,.05,run=True)
 level=proj(0,0)[1]
 events=[]
 for step in range(floor(cy*2)-4,floor(cy*2)+1):
  age=(cy-step*.5)*period
  events.append((*proj((step*.5+.295)*stride+66,15 if step%2==0 else -15),age))
 # forest tracking
 travel=(camx-offset*stride)/1000
 if view==0:bw=.55*width/1075;bh=.55*width/1075;by=.865-bh*level/.5625
 elif view==2:bw=.51;bh=.51;by=.105+.00024*(camy+680)
 else:bw=.94*width/3450;bh=bw;by=.864-bh*level/.5625
 bx=[.03,-.12,.05,.31,.39,.27,.15][index]+travel*(.19 if view==0 else .143)
 mid.use();ctx.disable(gl.BLEND)
 background.use(0);creature.color_attachments[0].use(1);nt.use(2)
 scene['ground']=((camx-offset*stride)/width*bw-travel*(.19 if view==0 else .143)) if view!=2 else 0
 scene['bg']=(bw,bh,bx,by);scene['tick']=t;scene['level']=level;scene['zoom']=1000/width
 if view==3:
  for j in [floor(runner*2),floor(runner*2)-1]:
   age=(runner-j*.5)*.51
   events.pop(0)
   events.append((*proj(ox-1850+u*1005-1444*age+227,65),age))
 scene['steps']=events;scene['feet']=[(*proj(ex,ey),h) for ex,ey,h in feet]
 scene['blur']=[2.45,.77,3.4,1.2][view]
 scene['exposure']=1.01+.042*sin(t*2.1)
 svao.render(vertices=3)
 ctx.enable(gl.BLEND);particles(t,events,1000/width,travel)
 out.use();ctx.disable(gl.BLEND)
 mid.color_attachments[0].use(0);leaves.use(1)
 tree=[(-.44-f*.35,.81,-.63,1.95),(.26-f*1.44,.66,-.57,1.73),(-.76-.33*f,1.37,-.75,2.95), (1.44-.36*f,-.7,-.44,1.71),(.08-f*1.42,.8,-.92,2.17), (1.92-.22*f,-1.11,-.76,2.71),(-.31-.39*f,.9,-.9,2.0)][index]
 finish['tree']=tree;finish['tick']=t
 finish['tint']=(.98,1.,.99);finish['fade']=smooth(0,.36,t)*smooth(22,21.48,t)
 fvao.render(vertices=3)
 return out.read()
if __name__=='__main__':
 if 'movie' in sys.argv:
  tic=time.time()
  for i in range(528):
   im1=np.frombuffer(render(i/24),np.uint8)
   im2=np.frombuffer(render(i/24+.016),np.uint8)
   sys.stdout.buffer.write(cv2.addWeighted(im1,.5,im2,.5,0).tobytes())
   if i%24==0:print(i,round(time.time()-tic,2),file=sys.stderr)
 else:
  for a in sys.argv[1:]:
   frame=np.frombuffer(render(float(a)),np.uint8).reshape(H,W,3)
   cv2.imwrite('shot%s.jpg'%a,frame[:,:,::-1],[1,95])
