import numpy as np
from scipy import signal as sig
from scipy.io import wavfile
np.random.seed(741)
sr=48000
N=sr*22
mix=np.zeros((N,2))
pi=np.pi;sin=np.sin;exp=np.exp
U=np.random.uniform
def axis(s):return np.arange(round(s*sr))/sr
def unit(x):return x/np.sqrt(np.mean(x*x)+1.e-15)
def band(x,lo,hi,n=2):
 return sig.sosfilt(sig.butter(n,[lo,hi],btype='bandpass',fs=sr,output='sos'),x)
def noise(t,lo,hi):return unit(band(np.random.randn(len(t)),lo,hi))
def grain(t,width):
 return np.interp(t,np.arange(0,t[-1]+width*2,width),np.random.randn(int(np.ceil((t[-1]+width*2)/width))+1)[:len(np.arange(0,t[-1]+width*2,width))])
def sweep(hz):return np.cumsum(hz)*(2*pi/sr)
def curve(t,x,y):return np.interp(t,x,y)
def add(start,x,pan=0):
 i=round(start*sr)
 for j,w in enumerate([1-pan,1+pan]):
  k=i+int(max((1-2*j)*pan*21,0))
  m=min(len(x),N-k)
  if m>0:mix[max(k,0):k+m,j]+=np.sqrt(w)*x[max(0,-k):m]
t=axis(22)
# rain and distant water
for p in [-.97,.97]:
 rain=noise(t,570,10500)*.013+noise(t,160,1200)*.010+noise(t,55,168)*.009
 add(0,rain*(1+.11*grain(t,.32)+.18*sin(t*1.2)),p)
 for i in range(500):
  a=U(0,22);dur=U(.014,.096)
  x=axis(dur)
  f=U(420,3000)
  v=sin(sweep(f*(1+U(.17,.58)*x/dur)))*.52+.62*noise(x,1300,10000)
  add(a,v*U(.007,.038)*exp(-x*6/dur)*(-np.expm1(-x*1450)),p*U(.1,1))
 for a in [U(.1,1.5),U(3.1,4.4),U(9,11),U(12,13),U(18,19)]:
  x=axis(U(1,2.5))
  fr=U(3100,4950)
  add(a,.003*sin(sweep(fr+35*sin(125*x)+90*grain(x,.18)))*np.maximum(0,sin(x*121))**2*sin(pi*x/x[-1]),p)
# birds across the gully
for a,base in [(.23,1630),(2.08,2410),(4.8,1300),(10.62,1980),(13.41,1220),(20.2,2170)]:
 p=U(-.85,.85)
 for j in range(np.random.randint(2,5)):
  x=axis(U(.095,.19));w=x/x[-1]
  ph=sweep(base*U(.9,1.12)*(1+.34*sin(w*pi)-.1*w)+34*sin(91*x))
  add(a+j*.205,.010*(sin(ph)+.36*sin(2*ph))*sin(pi*w)**2,p)
# distant rumble
for a in [-.8,4.6,8.02,13.6,17.9]:
 x=axis(4.75)
 add(a,(noise(x,26,74)*.033+noise(x,65,229)*.008)*sin(pi*x/x[-1])**2*(.9+.17*grain(x,.26)),U(-.35,.35))
def foot(a,r,vol,pan):
 x=axis(1.66)
 s=1.21 if r else .86
 attack=1-exp(-x*280)
 # initial clack and weight
 hz=(43+99*exp(-x*26)-10*x)*s*U(.92,1.09)
 hit=.40*sin(sweep(hz))*exp(-x*7.9*s)+.21*noise(x,37,96)*exp(-x*6.7*s)+.17*noise(x,82,336)*exp(-x*19)+.07*noise(x,510,3600)*exp(-x*57)
 add(a-.025,vol*hit*attack,pan*.53)
 add(a+.038,vol*.081*noise(x,29,60)*exp(-x*3.9)*(1-exp(-x*13)),pan*.22)
 # water impact and bubble cascade
 for k in [-1,1]:
  splash=(noise(x,160,730)*.054+noise(x,720,3200)*.051+noise(x,3200,11700)*.019)*(1+.29*grain(x,.008))*exp(-x*7)*(1-exp(-x*55))
  add(a+U(0,.03),vol*splash,pan*.56+k*.42)
 for k in range(188):
  delay=U(0,.63)**1.5
  f=U(230,2700)*(.74+delay*2.65)
  y=axis(U(.021,.081))
  s=sin(sweep(f*(1+U(2,12)*y)))
  add(a+.014+delay,vol*U(.008,.057)*(s+.48*np.random.randn(len(y)))*exp(-y*U(70,165))*(1-exp(-y*1540)),np.clip(pan+U(-.55,.55),-.96,.96))
 # lift
 x=axis(.35)
 add(a-.32,vol*.019*(noise(x,150,700)+.55*noise(x,700,4500))*sin(pi*x/.35)**2,pan)
for a,b,r,period,phase,vol in [(0,2.5,1,1.48,-.28,.87),(2.5,6,1,1.2,.14,.61),(6,9,1,2.34,.05,.27),(9,11.5,0,2.14,-.235,1.25),(11.5,15,0,1.93,.12,.87),(15,19,0,3.17,.1,.44),(19,22,0,1.76,.35,.78),(19.4,22,1,.51,-1.4+.4/.51,.41)]:
 for k in range(-5,20):
  at=a+(k*.5-phase)*period
  if a<=at<b:foot(at,r,vol*U(.86,1.06),(-.21+.43*(at-a)/(b-a))+.08*(-1)**k)
def roar(a,d,r,vol):
 x=axis(d);u=x/d
 # independent throat voices with irregular vocal pulses, subharmonics and resonances
 times=[0,.095,.16,.23,.30,.39,.53,.63,.71,.80,.89,1]
 power=curve(u,times,[.01,.21,.34,.98,1,.87,.80,.86,.72,.46,.21,0])
 pitch=curve(u,times,[.41,.55,.47,.88,.99,1.1,.76,.84,.73,.49,.37,.26])
 out=0
 for base,amp in [(49,.95),(81,.61),(123,.25),(28,.5)]:
  hz=base*(1.47 if r else .92)*pitch*(1+.034*sin(2*pi*x*U(3.4,7.5))+.056*grain(x,.031)+.116*grain(x,.0037))
  ph=sweep(hz);v=ph+.13*grain(x,.001)
  glottis=np.tanh(3.2*sin(v)+.68*sin(.5*v)+.26*sin(1.47*v))
  pulse=exp(7.2*(sin(v)-1))*(1+.47*sin(.51*ph))
  h=glottis*.58+pulse*2.6
  h=h*(1+.23*grain(x,.007))+.18*noise(x,70,1530)
  out+=amp*h
 out=unit(out)
 throat=np.tanh(1.25*out+.21*noise(x,50,1450))
 body=.96*unit(band(out,32,172))+.72*unit(band(throat,133,345))
 air=noise(x,75,4500)*(.66+.32*grain(x,.013))
 source=throat+.31*air+.17*noise(x,360,4600)
 formants=np.zeros_like(x)
 for lo,hi,amp in [(315,440,.63),(537,733,.65),(895,1170,.4),(1520,2040,.21),(2350,3850,.13)]:
  f=1.43 if r else .94
  a1=unit(band(source,lo*f,hi*f));a2=unit(band(source,lo*f*.62,hi*f*.66))
  formants+=amp*(pitch*a1+(1-pitch)*a2)
 # rising raspy trumpet over the low growl
 cry=(309 if r else 204)*curve(u,times,[.25,.45,.44,.87,1.23,1,.72,.81,.59,.42,.25,.2])
 ph=sweep(cry*(1+.018*sin(47*x)+.034*grain(x,.018)+.054*grain(x,.003)))
 shriek=sin(ph+1.3*sin(ph*1.97)+.4*sin(.47*ph)+.4*grain(x,.002))
 y=body+.88*formants+.51*air+.23*noise(x,1640,5500)+(.85 if r else .65)*shriek*pitch
 y=np.tanh(y*.47)+.45*unit(band(out,33,104))
 y+=.11*noise(x,900,5500)
 env=power**.82*(1+.08*grain(x,.015)+.06*sin(27*x))
 add(a,y*env*vol,.072)
 for k in [-1,1]:
  add(a+.032+U(0,.03),band(y,200,2100)*env*vol*.26,k*.89)
roar(6.055,2.91,True,.331)
roar(14.99,3.98,False,.40)
roar(19.13,2.37,False,.087)
for a,d,vol in [(1.55,1.64,.041),(4.04,1.71,.059),(8.48,1.85,.048),(11.69,2.9,.096),(18.4,1.4,.073)]:
 x=axis(d)
 ph=sweep(32+11*sin(2*pi*x/d)+4*grain(x,.018))
 snort=unit(band(np.tanh(3*sin(ph))+.59*noise(x,135,663),52,317))
 add(a,vol*(snort+.4*noise(x,312,1280)+.34*noise(x,59,121))*sin(pi*x/d)**1.5,-.08)
# wet forest reflections and diffuse decay
for k in range(2):
 x=axis(2.6)
 ir=noise(x,95,4900)*exp(-x*3.2)*(x>.047)
 ir=ir/np.linalg.norm(ir)
 for delay,g in [(.086,.21),(.138,.13),(.244,.105),(.41,.058)]:
  ir[int(sr*delay*U(.87,1.16))]+=g*3.5
 mix[:,k]+=.29*sig.fftconvolve(mix[:,k],ir)[:N]
 mix[:,k]=band(mix[:,k],26,16300)
mix=np.tanh(1.55*mix)*.946
mix*=np.minimum(1,np.minimum(t/.27,(22-t)/.68))[:,None]
print(np.max(abs(mix)),np.std(mix),np.std(mix.reshape(22,-1),axis=1))
wavfile.write('track.wav',sr,(mix*32767).astype('int16'))
