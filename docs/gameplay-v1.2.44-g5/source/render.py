# Japanese offline dialogue production. Time knots in source ms, F0 in Hz,
# local stretch and stress. Use the G4 pitch detector with new performances.
from pathlib import Path
import json,sys,wave
import numpy as np
from g4_analysis import read, detect
def perform(x,points,weight,colour):
 hz,corr,env=detect(x)
 t=np.arange(len(x));mf,pc,dur,amp=np.array(points).T
 curve=lambda z:np.interp(t,mf*16,z)
 conf=np.clip((corr-.39)/.39,0,1)*np.clip((env-.005)/.025,0,1)
 conf=np.interp(t,np.arange(len(hz))*40,np.convolve(conf,np.ones(5)/5,'same'))
 f=np.interp(t,np.arange(len(hz))*40,hz)
 # Pitch-synchronous overlap-add. Map independent timing, voicing and vowel colour.
 sourceHz=f*conf+(1-conf)*206
 cycles=np.cumsum(sourceHz)/16000
 knots=np.interp(np.arange(1,cycles[-1]),cycles,t)
 outputHz=sourceHz*colour+(curve(pc)-sourceHz*colour)*conf*weight
 clock=np.cumsum(1+(curve(dur)-1)*weight)*1.5
 n=int(clock[-1]);new=np.arange(n)
 time=np.interp(new,clock,t)
 phase=np.cumsum(np.interp(time,t,outputHz))/24000
 marks=np.interp(np.arange(1,phase[-1]),phase,new)
 z=np.zeros(n);ampSum=np.zeros(n)
 for pos in marks:
  original=time[round(pos)]
  j=round(original)
  centre=knots[np.argmin(abs(knots-original))]
  w=24000/min(sourceHz[j]*colour,outputHz[j])*1.03
  out=np.arange(max(0,int(pos-w)+1),min(n,int(pos+w)+1))
  win=.5+.5*np.cos((out-pos)*np.pi/w)
  incoming=centre+(out-pos)*colour/1.5
  z[out]+=win*np.interp(incoming,t,x);ampSum[out]+=win
 z/=np.maximum(.28,ampSum)
 # Consonants stay unpitched.
 mix=np.interp(time,t,conf)
 y=(mix*z+(1-mix)*np.interp(time,t,x))*np.interp(time,t,curve(amp))
 y-=np.convolve(y,np.ones(160)/160,'same')
 y+=.18*(y-np.convolve(y,np.ones(8)/8,'same'))
 y=np.tanh(y/np.sqrt(np.mean(y*y))*.345)
 y[:85]*=np.linspace(0,1,85);y[-375:]*=np.linspace(1,0,375)
 # Predelay and a very short, low-level tail for space under the music.
 z=np.pad(y,(0,1180))
 for lag,gain in [(325,.068),(602,.051),(882,.032),(1155,.019)]:z[lag:lag+len(y)]+=y*gain
 z*=min(.885/max(abs(z)),.24/np.sqrt(np.mean(z*z)))
 return z
def save(p,x):
 with wave.open(str(p),'wb') as w:
  w.setparams((1,2,24000,0,'NONE','NONE'))
  w.writeframes(np.int16(np.rint(x*32767)).tobytes())

# Times follow consonant boundaries in the offline reads, never the source game.
patterns={
 'noMiss': [(0,205),(65,242),(130,293),(210,327),(267,310),(330,226),(397,249),(474,297),(545,311),(611,252),(684,209),(811,197)],
 'noDamage': [(0,208),(96,269),(157,295),(236,242),(308,254),(371,282),(448,328),(522,268),(585,230),(661,248),(742,316),(850,279),(930,221),(1053,189)],
 'rank': [(0,244),(80,278),(149,334),(201,275),(237,267),(253,299),(277,353),(291,371),(311,357),(325,336),(348,246),(368,239)],
 'quick': [(0,219),(88,303),(154,320),(241,284),(320,246),(407,274),(492,309),(573,248),(623,229),(689,324),(771,284),(846,229),(934,274),(984,322),(1054,302),(1129,236),(1250,191),(1320,202)],
 'eneMax': [(0,230),(102,301),(173,310),(271,267),(349,229),(416,244),(502,329),(573,295),(636,255),(783,224),(858,269),(947,318),(1022,276),(1085,220),(1169,206),(1304,182)],
 'F2':[(0,238),(100,262),(171,344),(224,375),(301,295),(405,249),(490,265),(558,357),(627,330),(702,279),(792,234)],
 'F3':[(0,249),(91,277),(148,353),(219,367),(273,303),(346,269),(402,313),(469,382),(516,331),(563,244)],
 'R2':[(0,226),(111,281),(183,351),(247,332),(334,294),(426,271),(559,235),(623,294),(677,369),(714,328),(841,274),(913,235)],
 'R3':[(0,235),(100,319),(173,370),(233,333),(318,284),(369,263),(462,293),(541,341),(615,358),(694,295),(801,222)],
 'V2':[(0,231),(51,271),(111,293),(180,268),(273,364),(318,327),(405,267),(523,346),(577,373),(638,339),(718,231)],
 'V3':[(0,243),(78,292),(157,344),(218,318),(297,266),(381,246),(447,279),(553,367),(605,348),(673,312),(773,235)],
 'surge':[(0,308),(100,368),(145,323),(194,277),(221,207)],
 'bomb':[(0,216),(50,252),(94,266),(156,314),(227,365),(279,321),(345,274),(396,340),(441,413),(480,398),(534,311),(563,265)]
}
dest=Path(sys.argv[1]);dest.mkdir()
group=[]
for name,knots in patterns.items():
 x=read('g5-'+name)
 announcer=name in ('quick','noMiss','noDamage','eneMax')
 def shape(t,h):
  if name=='rank':return (3.6 if 232<t<336 else 1.07,1.16 if t>240 else .97)
  if name=='bomb':return (1.29 if t>=350 else .86,1.58 if t>=355 else .95)
  if announcer:
   remaining=len(x)/16-t
   return (.89 if remaining>465 else .99,1.28 if remaining<355 else (.92 if remaining>520 else 1.05))
  return (.97 if h>310 else .89,1.3 if t>len(x)/16*.62 else .98)
 points=[(t,h,*shape(t,h)) for t,h in knots]
 y=perform(x,points,.93,1.048 if announcer else 1.097)
 if name=='surge':
  attack=y[:-840];continue
 if name=='bomb':
  y=np.concatenate((attack*.79,np.zeros(1910),y))
 save(dest/(name+'.wav'),y)
 print(name,round(len(y)/24000,3),round(np.sqrt(np.mean(y*y)),3),round(max(abs(y)),3))
 group.extend([y,np.zeros(3100)])
 if name in ('eneMax','bomb'):
  save(dest/('announcements.wav' if name=='eneMax' else 'spells.wav'),np.concatenate(group))
  group=[]
