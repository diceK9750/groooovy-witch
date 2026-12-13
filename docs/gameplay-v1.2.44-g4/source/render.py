# Offline Japanese performance edit. Each knot is (source ms, target Hz, duration factor, emphasis).
from pathlib import Path
import sys,wave
import numpy as np
from g4_analysis import read, detect
score={
 'no-miss':[(0,231,1,1),(65,272,1,1),(125,315,.92,.96),(190,346,1,1.18),(236,388,1.1,1.26),(278,348,1,1),(332,275,.93,1.14),(397,251,.87,.86),(459,237,.88,.85),(517,277,1,1.17),(576,353,1.06,1.5),(628,309,1,.9)],
 'no-damage':[(0,248,1,1),(60,293,1,.88),(99,303,.92,1),(153,329,1,1.2),(195,374,1.1,1.46),(236,358,1,1.29),(295,308,.94,1.12),(340,261,.99,1),(394,242,.88,.85),(440,237,.9,.87),(505,291,1.16,1.34),(543,328,1.2,1.45),(592,291,1,.97)],
 'rank-up':[(0,243,1,1),(74,312,1.1,1),(130,317,.84,.88),(199,259,.85,.85),(247,242,1,1.23),(300,315,1.1,1.26),(338,390,1.12,1.3),(406,353,.97,1.07),(490,308,.91,1),(563,279,1,1.28),(619,231,.9,1.43),(655,227,.88,.9)],
 'high-speed':[(0,261,1,1.1),(75,266,1.1,1),(108,263,.94,.9),(151,300,1,.84),(218,382,1.61,1.17),(254,411,1.55,1.22),(289,399,1.31,1.2),(342,330,1.12,.97),(381,276,.97,1),(415,260,1,.86)],
 'ene-max':[(0,238,1,1),(78,273,.98,.93),(115,297,.9,.93),(174,338,.96,1),(210,301,1,1),(253,254,1.07,1.23),(312,234,.91,.94),(367,272,1.01,.9),(426,324,1,1.03),(506,298,.85,1),(548,315,1.03,1.3),(592,355,1.14,1.55),(647,304,1.19,1.69),(700,246,1.05,1.42),(746,243,1,.93)]
}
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
 y=np.tanh(y/np.sqrt(np.mean(y*y))*.30)
 y[:85]*=np.linspace(0,1,85);y[-375:]*=np.linspace(1,0,375)
 # Predelay and a very short, low-level tail for space under the music.
 z=np.pad(y,(0,1180))
 for lag,gain in [(325,.068),(602,.051),(882,.032),(1155,.019)]:z[lag:lag+len(y)]+=y*gain
 z*=min(.91/max(abs(z)),.212/np.sqrt(np.mean(z*z)))
 return z
def save(p,x):
 with wave.open(str(p),'wb') as w:
  w.setparams((1,2,24000,0,'NONE','NONE'))
  w.writeframes(np.int16(np.rint(x*32767)).tobytes())
alternate={
 'no-damage':[(0,240,1,1),(58,253,.95,1),(96,305,1,.82),(168,350,.93,.84),(235,311,.86,1),(277,291,1,1),(318,349,1.14,1.24),(356,320,1.1,1.21),(432,294,1,1.2),(497,268,1.02,1.6),(565,212,1,1.2)],
 'ene-max':[(0,222,1,1),(79,256,.96,.92),(132,296,.84,1),(182,286,.96,1.1),(231,268,.88,.91),(295,339,.99,1.06),(352,346,.97,1),(445,283,.83,1.04),(522,256,.9,.96),(574,253,.9,.94),(640,294,1.04,1.2),(690,340,1.2,1.36),(722,305,1.04,1.22)]
}
dest=Path(sys.argv[1]);dest.mkdir()
for tag,amount,colour in [('A',.56,1.056),('B',1.,1.087),('C',.93,1.11)]:
 demo=[]
 for name,points in score.items():
  alt=alternate if tag=='C' else {}
  y=perform(read(('g4-w-0-' if name in alt else 'g4-v-0-')+name),alt.get(name,points),amount,colour)
  save(dest/(tag+'-'+name+'.wav'),y)
  demo.extend([y,np.zeros(4700)])
  print(tag,name,round(len(y)/24000,3),round(np.sqrt(np.mean(y*y)),3))
 save(dest/(tag+'.wav'),np.concatenate(demo))
