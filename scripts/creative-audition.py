"""Short A/B master mixes over the same recorded cue timings. Offline audition only."""
import json
from pathlib import Path
import wave
import numpy as np

evidence=Path('tests/evidence/creative')
events=json.loads((evidence/'campaign-960/analysis.json').read_text())['auditionEvents']
rate=32000

def read(file):
    with wave.open(str(file),'rb') as w:
        assert w.getframerate()==rate and w.getsampwidth()==2
        return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels())/32768

parts=[]
for track,first in enumerate([None,530,10000,11775],1):
    for suffix in ('','B'):
        f=Path('docs/creative-v1.2.44/sources/masters')/f'm00{track}{suffix}.wav'
        clip=read(f)[:rate*5]*.35
        for t,sound,lv in events:
            if first is None or not first<=t<first+300:
                continue
            a=round((t-first)*rate/60)
            sample=read(f'assets/audio/se{sound:03}.wav')[:,0]
            ix=np.arange(0,len(sample),[1,1,1.12246,1.33484][lv])[:len(clip)-a]
            audio=np.interp(ix,np.arange(len(sample)),sample)
            clip[a:a+len(ix)]+=.19*audio[:,None]
        clip[:160]*=np.linspace(0,1,160)[:,None]
        clip[-4800:]*=np.linspace(1,0,4800)[:,None]
        parts.append(clip*.63)
result=np.concatenate(parts)
assert np.max(np.abs(result))<1
with (evidence/'audition.wav').open('xb') as file:
    with wave.open(file,'wb') as out:
        out.setnchannels(2)
        out.setframerate(rate)
        out.setsampwidth(2)
        out.writeframes(np.rint(result*32767).astype('<i2').tobytes())
