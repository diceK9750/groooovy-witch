"""Original scores and sound palette. Run from repository root with numpy. No samples."""
from pathlib import Path
import wave
import numpy as np

from tempfile import mkdtemp
BUILD=Path(mkdtemp(prefix='score-', dir='.'))
print(BUILD)
OUT=BUILD/'masters'
OUT.mkdir(exist_ok=True)
E=BUILD/'previews'
E.mkdir(parents=True,exist_ok=True)
SR=32000
rng=np.random.default_rng(6244)
sin=np.sin
tau=np.pi*2

def save(path, samples):
    x=np.clip(samples,-1,1)
    with wave.open(str(path),'wb') as f:
        f.setparams((1 if x.ndim==1 else 2,2,SR,0,'NONE',''))
        f.writeframes(np.int16(np.round(32766*x)).tobytes())

def hz(note):
    return 440*2**((note-69)/12)

def voice(inst,key,seconds):
    t=np.arange(max(1,round(seconds*SR)))/SR
    x=t/seconds
    p=tau*hz(key)*t
    env=np.minimum(1,t/.005)*np.minimum(1,(seconds-t)/.032)
    if inst=='bass': return env*(sin(p)+.34*sin(2*p)+.20*sin(3*p))*np.exp(-2*x)
    if inst=='string':
        return np.minimum(1,t/.11)*np.minimum(1,(seconds-t)/.16)*sum((sin(p*h*.996)+sin(p*h*1.003))/h for h in (1,2,3,4))*.42
    if inst=='celesta':return env*(sin(p+.55*sin(p*3.01)*np.exp(-22*t))+.42*sin(p*2.002)+.18*sin(p*4.1))*np.exp(-4*x)
    if inst=='reed':
        q=p+.115*sin(tau*5.6*t)*np.minimum(1,t*4)-.45*np.exp(-70*t)
        return env*(sin(q)+.33*sin(q*3)+.17*sin(q*4)+.12*sin(q*5))*(1-.54*x)
    if inst=='pluck':return env*(sin(p+.8*sin(p*2)*np.exp(-t*12))+.22*sin(2*p))*np.exp(-3*x)
    if inst=='brass':
        q=p+.16*sin(33*t)
        return env*sum(sin(h*q)/(h**.82) for h in range(1,7))*(1-.52*x)
    if inst=='kick':return sin(tau*(52*t-2.4*np.exp(-40*t)))*np.exp(-6*x)*env
    noise=rng.normal(0,.44,len(x))
    if inst=='snare':return env*(noise+.6*sin(p))*np.exp(-4*x)
    return env*np.diff(noise,prepend=0)*np.exp(-6*x)

# Scale degrees, rests and held eighth notes. The rising third and answering sixth return in every scene.
themes=[
 [[2,4,6,7,9,None,8,7],[6,None,4,2,1,None,2,None],[0,2,4,6,7,6,4,2],[3,None,2,1,4,None,None,None]],
 [[2,4,6,7,None,9,8,7],[6,4,None,2,4,1,2,None],[0,2,4,6,7,9,11,None],[10,9,7,6,4,None,None,1]],
 [[2,None,4,6,7,None,6,4],[3,2,1,None,0,1,2,None],[4,6,7,9,8,None,6,5],[4,None,3,2,1,None,None,None]],
 [[2,2,4,6,7,None,9,7],[6,None,4,6,8,7,6,4],[3,3,5,7,9,10,9,7],[6,5,4,3,2,None,1,None]]]
progressions=[[0,5,3,4,2,5,1,4],[0,4,5,3,0,2,3,4],[0,5,2,6,3,0,5,4],[0,6,5,4,3,5,6,4]]
def score(k,alt):
    tempo=[112,150,136,174][k]+(-12 if alt else 0)
    beat=60/tempo
    tonic=[62,62,59,59][k]
    scale=[0,2,4,5,7,9,11] if k<2 else [0,2,3,5,7,8,10]
    length=round(64*beat*SR)
    a=np.zeros((length,2))
    def degree(d):return tonic+scale[d%7]+12*(d//7)
    def play(inst,at,key,dur,vol,pan=0):
        b=voice(inst,key,dur*beat)
        y=b[:,None]*vol*np.sqrt([1-pan,1+pan])
        start=round(at*SR*beat)%length
        n=min(length-start,len(y))
        a[start:start+n]+=y[:n]
        if n<len(y):a[:len(y)-n]+=y[n:]
    for bar in range(16):
        at=4*bar
        root=progressions[k][(bar+2*alt)%8]
        for j,d in enumerate([root,root+2,root+4,root+6]):
            play('string',at,degree(d)-12,4.25,.052,[-.55,.32,-.28,.52][j])
        seq=themes[k][bar%4].copy()
        if bar in (5,6,12,13):seq=[None if x==None else x+2 for x in seq]
        if bar==7:seq=[6,5,4,3,2,1,0,1]
        if bar==15:seq=[4,None,1,None,0,None,None,None]
        if alt:seq=seq[2:]+seq[:2]
        for j,d in enumerate(seq):
            if d==None:continue
            dur=next((z-j for z in range(j+1,8) if seq[z]!=None),8-j)*.48
            if bar in (8,9):continue
            lead='pluck' if alt else ['celesta','reed','reed','brass'][k]
            play(lead,at+j*.5,degree(d),dur+.045,.215,-.09)
            if bar>=10:play('celesta',at+j*.5+.013,degree(d-2),dur,.077,.39)
        for j in range(8):
            t=at+j/2
            if j in ([0,3,4,6] if k!=3 else range(8)):
                play('bass',t,degree(root+(4 if j in [3,7] else 0))-24,.84 if k==0 else .48,.25)
            if j%2==1 or bar in (8,9):
                d=root+[0,2,4,6,7,4,2,4][j]
                play('celesta' if k!=2 else 'pluck',t,degree(d)+(12 if bar in (8,9) else 0),.72,.109 if bar in (8,9) else .062,.52 if j%4<2 else -.46)
            if k==0 and bar<8:continue
            if j in ([0,4] if k==0 else [0,3,4,7] if k!=3 else [0,1,3,4,5,7]):play('kick',t,35,.66,.37)
            if j in (2,6) or (bar%4==3 and j==7):
                play('snare',t,54,.46,.25)
                if bar%4==3:play('snare',t+.25,57,.21,.14)
            play('hat',t,0,.34 if j%2 else .18,.092 if j%2 else .056,.25)
    # wrap the ambience and the release tails into the loop
    a+=.17*np.roll(a[:,::-1],round(beat*.75*SR),axis=0)+.09*np.roll(a,round(beat*1.5*SR),axis=0)
    a=np.tanh(a*1.34)*.86
    return a

comparisons=[]
for k in range(4):
    for alt in (0,1):
        song=score(k,alt)
        save(OUT/('m00%d%s.wav'%(k+1,'B' if alt else '')),song)
        comparisons.append(song[:int(SR*2.6)].mean(1))
save(E/'music-ab.wav',np.concatenate(comparisons))
sounds=[]
for i,dur in enumerate([.102,.143,.172,.95,.27,.21,.54,.44,.27,.255,.67,1.16]):
    t=np.arange(round(SR*dur))/SR
    x=t/dur
    def chirp(f,to,decay=3):
        return sin(tau*t*(f+(to-f)*x/2))*np.exp(-decay*x)
    def sparks(notes,step):
        y=np.zeros_like(t)
        for j,n in enumerate(notes):
            b=voice('celesta',n,dur-j*step)
            y[-len(b):]+=b
        return y
    noise=rng.normal(0,.32,len(t))
    if i==0:y=chirp(920,166,5)+.48*chirp(480,100)+noise*np.exp(-12*x)
    if i==1:y=chirp(1130,490,5)+.57*chirp(1840,1310,6)+.27*chirp(335,250)
    if i==2:y=sparks([81,88],.045)+.42*chirp(740,1530)
    if i==3:y=chirp(166,31,4)+.73*chirp(80,42)+noise*(1-x)+.46*sparks([62,69,74,81,86],.057)
    if i==4:y=chirp(360,49)+noise*np.exp(-4*x)+chirp(185,39)
    if i==5:y=sparks([78,86],.061)
    if i==6:y=sparks([74,78,81,86,90],.066)
    if i==7:y=sparks([71,78,83,90],.084)
    if i==8:y=chirp(243,146)+.67*chirp(239,145)+np.where(t>.14,sin(tau*t*148)*.55,0)
    if i==9:y=chirp(253,47,6)+chirp(118,60)+noise*np.exp(-5*x)+.39*sparks([83,90],.054)
    if i==10:y=sparks([66,69,73,74,81],.085)
    if i==11:y=sparks([62,69,78,81,85,86],.123)+.32*chirp(293.66,293.66)
    y*=np.minimum(t/.002,1)*np.minimum((dur-t)/.023,1)
    y*=.8/max(abs(y))
    save(BUILD/('se%03d.wav'%(1+i)),y)
    sounds.extend([y,np.zeros(4500)])
save(E/'effects.wav',np.concatenate(sounds))
