from pathlib import Path
import numpy as np, wave, sys
# Pitched accents and dynamic contours. Map source time to a continuous
# performance clock. Leave sibilants intact, release to a short early reflection.
scores={
 'no-miss':([.94,1.08,1.12,1.02,1.14,1.19,1.09,1.02],[.82,1.1,.92,1.2,1.22,.94,.78,.67]),
 'no-damage':([1.01,1.12,1.08,.96,1.12,1.21,1.13,1.02,1.09],[.9,1.08,.88,1.12,1.17,1.1,1,1.15,.91]),
 'rank-up':([.96,1.12,1.11,.94,1.08,1.23,1.18,1.11,1.05,1.02],[.86,1.1,.88,.76,1.23,1.3,1.03,.87,1.08,.96]),
 'high-speed':([.94,1.12,1.19,1.09,1.06,1.08,1.23,1.22,1.16,1.04,.98],[.85,1.03,1.08,.92,.91,1.05,1.26,1.18,.99,1.14,.95]),
 'ene-max':([.98,1.15,1.07,1.02,1.12,1.01,1.07,1.25,1.23,1.09,1.11,1.08,1.01],[.93,1.06,.95,1,.98,.87,1.08,1.31,1.21,.94,.91,1.1,.9]),
}
def peak(x):return np.max(abs(x))
def waveout(p,x):
 with wave.open(str(p),'wb') as f:
  f.setparams((1,2,24000,0,'NONE','NONE'))
  f.writeframes(np.int16(np.rint(x*32767)).tobytes())
out=Path(sys.argv[1])
out.mkdir(exist_ok=False)
demo=[]
for name,(speeds,vol) in scores.items():
 with wave.open('g3-b-'+name+'.wav') as f:
  assert f.getframerate()==16000
  a=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)/32768
 indices=np.where(abs(a)>.003)[0]
 a=a[max(0,indices[0]-210):indices[-1]+550]
 t=np.linspace(0,1,len(a))
 def curve(y):return np.interp(t,np.linspace(0,1,len(y)),y)
 clock=np.cumsum(1/curve(speeds))/16000
 # Read the shaped performance at 24 kHz.
 x=np.interp(np.arange(0,clock[-1],1/24000),clock,a*curve(vol))
 x=x-np.convolve(x,np.ones(200)/200,mode='same')
 rms=np.sqrt(np.mean(x*x))
 x=np.tanh(x/rms*.197)
 x=x+.17*(x-np.convolve(x,np.ones(7)/7,mode='same'))
 x[:90]*=np.linspace(0,1,90);x[-500:]*=np.linspace(1,0,500)
 y=np.pad(x,(0,1330))
 for lag,gain in [(398,.097),(779,.064),(1199,.029)]:
  y[lag:lag+len(x)]+=gain*x
 y*=min(.88/peak(y),.184/np.sqrt(np.mean(y*y)))
 print(name,round(len(y)/24000,3),round(peak(y),3),round(np.sqrt(np.mean(y*y)),3))
 waveout(out/('voice-'+name+'.wav'),y);demo.extend([y,np.zeros(3900)])
waveout(out/'sample.wav',np.concatenate(demo))
