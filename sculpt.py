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
 # Distinct vault and maxilla profiles. Radii describe the cross sections
 # between the jaw hinge and the tip, in the local space of the skull.
 if r:
  # Long wedge from the lacrimal to the premaxilla. Keep the upper jaw
  # deep in front of the eye, with a downward break at the tooth row.
  rows=[(-.53,.24,.22,.21),(-.28,.347,.482,.437),(-.01,.406,.563,.551),
        (.22,.44,.578,.594),(.414,.463,.538,.544),(.60,.445,.45,.469),
        (.79,.433,.377,.427),(1.02,.351,.356,.391),(1.235,.30,.385,.375),
        (1.46,.279,.394,.377),(1.72,.251,.374,.368),(1.87,.208,.328,.343),
        (1.973,.159,.281,.293),(2.046,.121,.226,.204),(2.082,.1,.11,.097),
        (2.093,.082,.018,.016)]
  d=loft(x,y,z,rows,2.74)
  d=diff(d,ball(x,y,z,(1.046,.402,.424),(.309,.169,.12),-.264),.072)
  d=union(d,chain(x,y,z,[(-.111,.673,.345,.146),(.169,.841,.441,.144),
    (.393,.777,.473,.113),(.618,.679,.482,.087),(.79,.58,.421,.056),(.968,.513,.36,.017)]),.066)
  d=union(d,chain(x,y,z,[(.412,.847,.288,.088),(.742,.729,.271,.076),
    (1.062,.616,.251,.054),(1.398,.592,.22,.05),(1.726,.516,.203,.035),(1.92,.353,.216,.014)]),.043)
  # Flaring cheekbone and shallow temporal hollow under the swept brow.
  d=union(d,ball(x,y,z,(.157,.156,.48),(.392,.195,.161),-.14),.081)
  d=union(d,chain(x,y,z,[(-.132,.383,.435,.156),(.16,.27,.55,.135),
    (.429,.296,.501,.088),(.694,.244,.412,.063),(.94,.176,.363,.025)]),.064)
  d=diff(d,ball(x,y,z,(.074,.526,.575),(.236,.163,.11),.16),.052)
  d+=.012*np.sin(28*x+7*z+np.cos(24*z))*smooth(.534,.75,y)*smooth(1.63,.54,x)
 else:
  rows=[(-.564,.303,.206,.257),(-.28,.363,.514,.52),(-.042,.425,.604,.638),(.22,.471,.579,.641),(.4,.48,.536,.556),(.57,.491,.465,.509),(.77,.472,.394,.458),(.98,.418,.385,.406),(1.22,.36,.419,.425),(1.48,.333,.411,.411),
        (1.69,.316,.372,.394),(1.858,.288,.341,.382),(1.959,.254,.299,.337),
        (2.029,.205,.239,.272),(2.083,.179,.169,.174),(2.115,.149,.084,.081),(2.124,.14,.015,.01)]
  d=loft(x,y,z,rows,3.08-.53*smooth(1.32,2.1,x))
  d=diff(d,ball(x,y,z,(1.036,.417,.452),(.333,.171,.158),-.174),.052)
  d=diff(d,ball(x,y,z,(.017,.597,.651),(.216,.197,.144),.31),.064)
  d=union(d,ball(x,y,z,(.073,.196,.511),(.413,.254,.175),-.39),.075)
  d=union(d,chain(x,y,z,[(-.117,.548,.522,.133),(.153,.304,.604,.135),(.463,.217,.482,.066),(.73,.154,.446,.023)]),.051)
  d=union(d,chain(x,y,z,[(.122,.77,.459,.167),(.285,.893,.502,.165),(.466,.752,.533,.144),(.652,.665,.49,.098),(.817,.574,.416,.062),(1.047,.56,.36,.01)]),.068)
  d=union(d,chain(x,y,z,[(.086,.772,.391,.238),(.196,1.014,.485,.154),(.112,1.166,.557,.09),(.012,1.323,.629,.015)]),.054)
  d=union(d,chain(x,y,z,[(.681,.762,.281,.096),(.932,.708,.263,.082),(1.33,.688,.286,.074),(1.706,.584,.245,.058),(1.934,.443,.218,.026)]),.031)
  d=union(d,chain(x,y,z,[(.691,.659,0,.199),(1.29,.686,0,.125),(1.614,.631,0,.118),(1.858,.548,0,.117),(2.012,.393,0,.104),(2.066,.203,0,.075)]),.032)
  d+=.013*np.cos(x*40+12*z)*smooth(.61,.81,y)*smooth(.63,.95,x)
 d=union(d,ball(x,y,z,(.497,.502,.438),(.213,.156,.127),-.23),.057)
 d=diff(d,ball(x,y,z,(.544,.57,.601),(.19,.108,.178) if r else (.174,.099,.169),-.23),.032)
 d=union(d,chain(x,y,z,[(.403,.557,.496,.031),(.48,.497,.517,.035),(.558,.49,.514,.027),(.67,.524,.484,.022)]),.019)
 # Paired nares run across the turn of the muzzle, tapering toward
 # the tooth row. Carve through the lip and into a blind nasal passage.
 xc,yc,zc=(1.906,.306,.301) if r else (1.925,.361,.316)
 dx,dy,dz=x-xc,y-yc,z-zc
 inward=-.59*dx-.781*dz-.205*dy
 across=.798*dx-.603*dz
 along=.975*dy-.22*(.59*dx+.781*dz)
 skew=.31 if r else .455
 offset=across+skew*along+.51*along*along
 span=.149 if r else .166
 width=(.045 if r else .055)*(1+.22*np.clip(along/span,-1.,1.))
 radius=sq((offset/width)**2+(along/span)**2)
 d-=.024*np.exp(-((radius-1.21)/.452)**2-(inward/.077)**2)
 bore=(sq(((offset+.094*inward)/width)**2+(along/span)**2+((inward-.011)/.161)**2)-1)*.05
 d=diff(d,bore,.013)
 # Broad median scutes wrap over the nose. Pair the central strip with
 # longitudinal furrows so the muzzle is readable in a frontal view.
 arc=x-.84*y
 narrow=(.096 if r else .118)+.016*np.sin(arc*14)
 gate=smooth(1.27,1.82,x)*smooth(-.025,.155,y)
 strip=smooth(narrow+.035,narrow-.026,z)
 d+=gate*(.018*np.exp(-((z-narrow)/.026)**2)
          -strip*(.014+.011*np.cos(arc*72+6*z+np.sin(arc*13))))
 d+=.009*np.sin(48*z+5*y+np.cos(y*18))*smooth(1.866,2.08,x)*smooth(.42,.11,y)
 # folds around the orbit, vertical grooves along the lips
 radius=sq(((x-.54)*.72)**2+(y-.56)**2)
 d+=.006*np.sin(139*radius+np.sin(38*x))*np.exp(-((radius-.15)/.076)**2)*smooth(.382,.535,z)
 d+=.0075*np.sin(49*x+np.sin(y*15+x*12))*smooth(.43,.023,y)
 return d
def field(X,Y,Z,r):
 H=2.87 if r else 3.32;F=.78 if r else 1; A=2.29 if r else 2.03;N=3.77 if r else 3.53
 k,ky,kz=(.9,.922,.862) if r else (1,1,1)
 Hs=H+(-.39 if r else .16)
 x=X;y=Y-H;z=abs(Z)
 rows=[[-7.79,-.51,.007,.006],[-7.61,-.48,.046,.043],[-7,-.44,.091,.072],[-6,-.52,.151,.12],[-5,-.46,.245,.17],[-3.8,-.29,.31,.253],[-2.6,-.09,.42,.35],[-1.53,.04,.61,.46],[-.81,.08,.8,.578],[-.14,.04,.974,.71],[.54,-.022,1.04,.8],[1.17,-.08,1.065,.835],[1.78,-.11,.988,.759],[2.18,-.103,.836,.62],[2.52,-.013,.647,.505],[2.88,.118,.59,.439],[N-.29,.26,.556,.432],[N+.06,.283,.469,.39],[N+.38,.3,.08,.073],[N+.4,.3,.002,.002]]
 for a in rows:
  u=a[0]
  if r:
   a[1]+=-.704*smooth(.24,3.04,u)+.249*np.exp(-u*u*1.06)+.16*smooth(2.75,3.59,u)
   a[2]*=1-.147*np.exp(-((u-.79)/.8)**2)-.17*smooth(2.1,2.78,u)
   a[3]*=1-.17*np.exp(-((u-.82)/.77)**2)-.145*smooth(2.1,2.91,u)
  else:
   a[1]+=.178*np.exp(-((u-1.41)/1.06)**2)-.139*np.exp(-((u-2.49)/.38)**2)+.123*np.exp(-((u-3.26)/.5)**2)
   a[2]*=1+.137*np.exp(-((u-1.26)/1.27)**2)+.095*np.exp(-((u-2.98)/.8)**2)
   a[3]*=1+.097*np.exp(-((u-1.34)/.92)**2)+.125*np.exp(-((u+1.11)/1.39)**2)
  a[2]*=F;a[3]*=F
 d=loft(x,y,z,rows)
 # spinal tendons and intercostal relief
 d-=(.036 if r else .025)*np.cos(16*x+3.7*y+2.7*y*y)*smooth(.24,.85,x)*smooth(2.28,1.7,x)*smooth(.22,.48,z)
 d+=.014*np.cos(21*y-6.6*x+np.sin(7*x+1.3*y))*smooth(2.1,2.88,x)*smooth(N+.15,N-.4,x)
 if x.max()>N-.55:
  skull=head((x-N)/k,(Y-Hs)/ky,z/kz,r)
  d=union(d,skull,.164)
 hind=np.zeros_like(d);front=np.zeros_like(d)
 if x.max()>-1.7 and x.min()<1.71:
  ZL=.475 if r else .597
  # Thigh: superficial iliotibial mass, rear flexor and kneecap
  u=(x-.14)/F; v=y/F; w=(z-ZL)/F
  thigh=ball(u,v,w,(.017,-.157,.0),(.599 if r else .769,1.052,.436 if r else .504),.427)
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
  arm=ball(x,Y,z,(A-.051,sY+.087,sz*.983),(.37*F,.75 if r else .704,.298*F),.176)
  arm=union(arm,ball(x,Y,z,(A-.134,sY-.332,sz*1.192),(.24,.566,.231),-.359),.076)
  arm=union(arm,chain(x,Y,z,[(A-.228,sY-.438,sz*1.25,.19),(A-.36,eY,sz*1.33,.168),(A-.134,eY-.21,sz*1.43,.178),(wx,wY,sz*1.57,.12),(wx+.157,wY-.173,sz*1.61,.154)],.051),.069)
  arm=union(arm,chain(x,Y,z,[(A-.018,sY+.09,sz,.208),(A-.34,sY+.42,sz*.87,.169),(A-.82,sY+.571,sz*.68,.051)]),.14)
  front=smooth(.196,-.196,arm-d)
  d=union(d,arm,.182)
 return d,hind,front
def make(r):
 S=.0156 if not r else .0144
 X=np.arange(-7.87,5.77,S,dtype='f');Y=np.arange(-.081,5.01,S,dtype='f');Z=np.arange(-1.414,1.415,S,dtype='f')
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
 p[:,0]+=np.maximum(0,p[:,0]-split)*2.56
 p,f=fs.simplify(p,f,target_count=127000,agg=5)
 p[:,0]-=np.maximum(0,p[:,0]-split)*(2.56/3.56)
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
