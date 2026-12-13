import wave,numpy as np
def read(path):
 with wave.open(path+'.wav') as f:
  assert f.getframerate()==16000
  x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)/32768
 nz=np.where(abs(x)>.003)[0]
 return x[max(0,nz[0]-200):nz[-1]+400]
def detect(x):
 y=np.pad(x,(220,220))
 pitch=[];corr=[];env=[]
 for k in range(0,len(x),40):
  s=y[k:k+440];s=s-np.mean(s)
  r=np.correlate(s,s,'full')[439:570]
  q=np.r_[0,np.cumsum(s*s)]
  r=2*r/((q[440:309:-1]+q[-1]-q[:131])+1e-8)
  peaks=np.where((r[1:-1]>=r[2:])&(r[1:-1]>r[:-2])&(np.arange(1,len(r)-1)>33))[0]+1
  j=next((i for i in peaks if r[i]>=.87*max(r[peaks])),100)
  pitch.append(16000/j);corr.append(r[j]);env.append(np.sqrt(np.mean(s*s)))
 return np.array(pitch),np.array(corr),np.array(env)
