"""Implicit surfaces for Forest Crossing. Units are metres before species scaling.
Dependencies numpy scipy scikit-image fast-simplification. Run python sculpt.py.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs
import sys
sq=np.sqrt
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def union(a,b,k):
 u=np.maximum(k-abs(a-b),0)
 return np.minimum(a,b)-u*u*(.25/k)
def diff(a,b,k):return -union(-a,b,k)
def ball(x,y,z,c,r,ang=0):
 u=x-c[0];v=y-c[1];w=z-c[2]
 if ang:
  u,v=u*np.cos(ang)+v*np.sin(ang),v*np.cos(ang)-u*np.sin(ang)
 return (sq((u/r[0])**2+(v/r[1])**2+(w/r[2])**2)-1)*min(r)
def line(x,y,z,a,b):
 dx,dy,dz=np.subtract(b[:3],a[:3]);u=x-a[0];v=y-a[1];w=z-a[2]
 t=np.clip((dx*u+dy*v+dz*w)/(dx*dx+dy*dy+dz*dz),0,1)
 return sq((u-dx*t)**2+(v-dy*t)**2+(w-dz*t)**2)-a[3]-(b[3]-a[3])*t
def chain(x,y,z,points,k=.04):
 d=12
 for a,b in zip(points,points[1:]):d=union(d,line(x,y,z,a,b),k)
 return d
def loft(x,y,z,controls,exponent=2):
 rows=np.array(controls,dtype='f')
 xx=np.clip(x,rows[0,0],rows[-1,0])
 c,h,w=PchipInterpolator(rows[:,0],rows[:,1:],axis=0)(xx).astype('f').transpose(3,0,1,2)
 surf=((abs((y-c)/h)**exponent+(abs(z)/w)**exponent)**(1/exponent)-1)*np.minimum(w,h)
 return np.maximum(surf,abs(x-xx)+np.maximum(rows[0,0]-x,x-rows[-1,0]))
def head(x,y,z,r):
 # Maxilla, orbital shield and cheek are part of the same surface.
 rows=[(-.51,.28,.16,.23),(-.28,.35,.45,.49),(-.07,.387,.565,.574),(.18,.45,.556,.593),(.37,.48,.557,.573),(.55,.487,.474,.509),(.76,.47,.394,.452),(.98,.408,.374,.435),(1.2,.351,.392,.432),(1.48,.329,.401,.423),(1.72,.326,.361,.381),(1.909,.302,.30,.307),(2.027,.266,.213,.174),(2.078,.24,.013,.012)]
 d=loft(x,y,z,rows,2.63)
 d=diff(d,ball(x,y,z,(1.01,.391,.497),(.359,.185,.123),-.14),.074)
 d=union(d,ball(x,y,z,(.094,.196,.481),(.411,.239,.159),-.39),.093)
 d=union(d,chain(x,y,z,[(-.117,.548,.449,.105),(.153,.304,.54,.082),(.463,.243,.482,.053),(.68,.206,.44,.008)]),.064)
 d=union(d,chain(x,y,z,[(.122,.77,.459,.151),(.267,.893,.49,.163),(.466,.764,.51,.129),(.652,.668,.489,.092),(.817,.593,.416,.062),(1.047,.557,.39,.01)]),.091)
 d=union(d,chain(x,y,z,[(.115,.752,.373,.212),(.246,.962,.452,.142),(.19,1.103,.526,.063),(.133,1.213 if not r else 1.128,.59,.012)]),.044)
 d=union(d,chain(x,y,z,[(.681,.762,.281,.086),(.932,.672,.281,.063),(1.33,.641,.26,.058),(1.742,.526,.265,.047),(1.949,.422,.19,.032)]),.039)
 d=union(d,ball(x,y,z,(.497,.502,.438),(.213,.156,.127),-.23),.057)
 d=diff(d,ball(x,y,z,(.544,.57,.601),(.183,.111,.167),-.23),.032)
 d=union(d,chain(x,y,z,[(.403,.557,.496,.031),(.48,.497,.517,.035),(.558,.49,.514,.027),(.67,.524,.484,.022)]),.019)
 d=diff(d,ball(x,y,z,(1.796,.407,.348),(.107,.047,.108),-.77),.022)
 # folds around the orbit, vertical grooves along the lips
 radius=sq(((x-.54)*.72)**2+(y-.56)**2)
 d+=.006*np.sin(139*radius+np.sin(38*x))*np.exp(-((radius-.15)/.076)**2)*smooth(.382,.535,z)
 d+=.0075*np.sin(49*x+np.sin(y*15+x*12))*smooth(.43,.023,y)
 return d
def field(X,Y,Z,r):
 H=2.87 if r else 3.32;F=.78 if r else 1; A=2.29 if r else 2.03;N=3.77 if r else 3.53
 k,ky,kz=(.9,.82,.786) if r else (1,1,1)
 Hs=H+(-.39 if r else .16)
 x=X;y=Y-H;z=abs(Z)
 rows=[[-7.79,-.51,.007,.006],[-7.61,-.48,.046,.043],[-7,-.44,.091,.072],[-6,-.52,.151,.12],[-5,-.46,.245,.17],[-3.8,-.29,.31,.253],[-2.6,-.09,.42,.35],[-1.53,.04,.61,.46],[-.81,.08,.8,.578],[-.14,.04,.974,.71],[.54,-.022,1.04,.8],[1.17,-.08,1.065,.835],[1.78,-.11,.988,.759],[2.18,-.103,.836,.62],[2.52,-.013,.647,.505],[2.88,.118,.59,.439],[N-.29,.26,.556,.432],[N+.06,.283,.469,.39],[N+.38,.3,.08,.073],[N+.4,.3,.002,.002]]
 for a in rows:
  if r:a[1]+=-.56*smooth(.55,3.56,a[0])+.18*np.exp(-a[0]**2*1.6)
  a[2]*=F;a[3]*=F
 d=loft(x,y,z,rows)
 # spinal tendons and intercostal relief
 d-=.019*np.cos(16*x+1.42*y+1.7*y*y)*smooth(.24,.85,x)*smooth(2.28,1.7,x)*smooth(.36,.7,z)
 d+=.014*np.cos(21*y-6.6*x+np.sin(7*x+1.3*y))*smooth(2.1,2.88,x)*smooth(N+.15,N-.4,x)
 if x.max()>N-.55:
  skull=head((x-N)/k,(Y-Hs)/ky,z/kz,r)
  d=union(d,skull,.164)
 hind=np.zeros_like(d);front=np.zeros_like(d)
 if x.max()>-1.7 and x.min()<1.71:
  ZL=.475 if r else .597
  # Thigh: superficial iliotibial mass, rear flexor and kneecap
  u=(x-.14)/F; v=y/F; w=(z-ZL)/F
  thigh=ball(u,v,w,(.017,-.157,.0),(.716,1.052,.491),.427)
  thigh=union(thigh,ball(u,v,w,(-.271,-.148,.024),(.485,.83,.453),.57),.097)
  thigh=union(thigh,ball(x,y,z,(.426,-.716,ZL*1.135),(.485*F,.738,.378*F),.44),.134)
  thigh=union(thigh,ball(x,y,z,(.604,-1.064,ZL*1.171),(.385*F,.39,.312*F),.26),.09)
  thigh=union(thigh,ball(x,y,z,(.16,-.351,ZL*1.076+.248*F),(.295*F,.743,.245*F),.41),.112)
  shin=chain(x,Y,z,[(.62,H-1.147,ZL*1.17,.308*F),(.075,(H-.01)*.5,ZL*1.14,.328*F),(-.38,1.319,ZL*1.1,.218*F),(-.619,1.186,ZL*1.09,.192*F)],.058)
  shin=union(shin,ball(x,Y,z,(.064,(H-.04)*.5,ZL*1.123),(.629,.353*F,.299*F),.52 if not r else .38),.083)
  shin=union(shin,chain(x,Y,z,[(-.63,1.19,ZL*1.09,.195*F),(-.465,.778,ZL*1.09,.144*F),(-.202,.215,ZL*1.09,.193*F)]),.038)
  shin=union(shin,ball(x,Y,z,(-.078,.161,ZL*1.09),(.381,.166,.301*F)),.047)
  leg=union(thigh,shin,.109)
  hind=smooth(.24,-.24,leg-d)
  d=union(d,leg,.257 if not r else .204)
 if x.max()>1 and x.min()<3.45:
  sz=.489 if r else .635;sY=H-(.395 if r else .163);eY=sY-(.93 if r else .819);wY=eY-(.666 if r else .481);wx=A+(.28 if r else .209)
  arm=ball(x,Y,z,(A-.051,sY+.076,sz*.983),(.35*F,.616,.264*F),.176)
  arm=union(arm,ball(x,Y,z,(A-.134,sY-.332,sz*1.192),(.24,.566,.231),-.359),.076)
  arm=union(arm,chain(x,Y,z,[(A-.228,sY-.438,sz*1.25,.19),(A-.36,eY,sz*1.33,.168),(A-.134,eY-.21,sz*1.43,.178),(wx,wY,sz*1.57,.12),(wx+.157,wY-.173,sz*1.61,.154)],.051),.069)
  front=smooth(.196,-.196,arm-d)
  d=union(d,arm,.182)
 return d,hind,front
def make(r):
 S=.0185 if not r else .0168
 X=np.arange(-7.87,5.77,S,dtype='f');Y=np.arange(-.081,4.85,S,dtype='f');Z=np.arange(-1.414,1.415,S,dtype='f')
 origin=np.array([X[0],Y[0],Z[0]])
 a=np.zeros((len(X),len(Y),len(Z)),np.float32)
 leg=np.zeros_like(a,dtype=np.uint8);arm=np.zeros_like(leg)
 for i in range(0,len(X),13):
  sl=slice(i,i+13);x=X[sl,None,None]
  d,l,m=field(x,Y[None,:,None],Z[None,None,:],r)
  a[sl]=d;leg[sl]=l*255;arm[sl]=m*255
 a=gaussian_filter(a,.48)
 p,f,no,_=marching_cubes(a,level=0,gradient_direction='ascent',allow_degenerate=False)
 del a
 # Allocate more tessellation to the face by scaling its local area.
 p=p*S+origin
 print('raw',r,p.shape,f.shape,flush=True)
 split=3.14
 p[:,0]+=np.maximum(0,p[:,0]-split)*1.48
 p,f=fs.simplify(p,f,target_count=105000,agg=5)
 p[:,0]-=np.maximum(0,p[:,0]-split)*(1.48/2.48)
 u=((p-origin)/S).T
 h=map_coordinates(leg,u,order=1);m=map_coordinates(arm,u,order=1)
 # Ensure front face winding. Positive volume means normals face out.
 v1,v2,v3=p[f].transpose(1,0,2)
 volume=np.einsum('ij,ij->',np.cross(v1,v2),v3)/6
 if volume<0:f=f[:,::-1]
 print('result',p.shape,f.shape,'volume',volume,'bounds',p.min(0),p.max(0),flush=True)
 with open('rap.bin' if r else 'rex.bin','wb') as out:
  np.array([len(p),len(f)],'<u4').tofile(out)
  np.rint(p*4000).astype('<i2').tofile(out)
  np.stack([h,m],axis=1).tofile(out)
  f.astype('<u2').tofile(out)
if __name__=='__main__':
 for r in [False,True]:make(r)
