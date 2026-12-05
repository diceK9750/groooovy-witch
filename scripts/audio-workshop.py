"""Compose original cyclic music and synthesize sound effects. Python/NumPy + FFmpeg."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 44100
TAU = 2 * math.pi
# Scale degrees are paired with beats. Each score has a distinct eight-bar
# opening and response; the accompaniment changes between repeated sections.
SCORES = {
    'm001': ('星を束ねる箒', 110, 16, 60, (0,2,4,5,7,9,11), (0,5,3,4,0,1,3,4),
             [[(2,1),(4,1),(5,.5),(4,.5),(1,1)],[(0,2),(2,1),(3,1)],
              [(4,1.5),(6,.5),(7,1),(5,1)],[(2,2),(4,1)],
              [(7,1),(6,1),(4,.5),(2,.5),(4,1)],[(5,1.5),(3,.5),(2,1),(1,1)],
              [(0,1),(2,1),(4,1),(3,1)],[(1,1.5),(2,.5),(0,1.5)]]),
    'm002': ('空庭の星巡り', 140, 32, 62, (0,2,4,5,7,9,11), (0,4,5,3,0,1,3,4),
             [[(4,.75),(2,.25),(4,.5),(6,.5),(7,1),(6,1)],[(4,1),(1,.5),(2,.5),(4,1.5)],
              [(6,.5),(7,.5),(9,1),(7,.5),(6,.5),(4,1)],[(3,1.5),(2,.5),(0,1),(2,1)],
              [(7,.5),(9,.5),(11,1),(9,1),(7,1)],[(8,.75),(7,.25),(5,1),(3,1),(4,1)],
              [(6,.5),(4,.5),(5,1),(3,1),(2,1)],[(1,1),(4,1),(6,.5),(4,.5),(2,.5)]]),
    'm003': ('星蝕の回廊', 156, 32, 61, (0,2,3,5,7,8,10), (0,5,3,6,0,2,5,4),
             [[(4,1.5),(2,.5),(0,1),(3,1)],[(5,.75),(4,.25),(3,1),(7,1.5)],
              [(6,.5),(5,.5),(3,1),(1,1),(3,1)],[(4,2),(5,.5),(4,.5),(1,1)],
              [(7,.5),(9,.5),(10,.75),(9,.25),(7,1),(6,1)],[(5,1),(4,.5),(3,.5),(4,1.5)],
              [(2,1),(5,.5),(4,.5),(2,1),(1,1)],[(4,.75),(1,.25),(0,1),(1,1.5)]]),
    'm004': ('星晶の決闘', 160, 24, 59, (0,2,3,5,7,8,11), (0,0,5,4,3,5,1,4),
             [[(0,.5),(4,.5),(7,.75),(7,.25),(6,.5),(4,.5),(2,1)],[(0,1),(2,.5),(4,.5),(5,.5),(4,.5),(2,.5),(0,.5)],
              [(5,.5),(8,.5),(9,1),(7,.5),(8,.5),(5,1)],[(4,.75),(6,.25),(7,1),(6,.5),(4,.5),(1,.75)],
              [(3,.5),(5,.5),(10,.75),(8,.25),(7,.5),(5,.5),(3,1)],[(5,.5),(7,.5),(9,.5),(7,.5),(5,1),(3,1)],
              [(1,.5),(4,.5),(6,.5),(8,.5),(6,1),(4,1)],[(4,.5),(6,.5),(8,.5),(6,.5),(4,.5),(1,.5),(-1,.75)]]),
}


def hz(step):
    return 440 * 2 ** ((step-69)/12)


def envelope(t, attack, release):
    return np.minimum(1,t/attack) * np.minimum(1,(len(t)/RATE-t)/release)


def instrument(name, t, pitch):
    phase = TAU * t * pitch
    if name == 'bell':
        return (np.sin(phase + .18*np.sin(2*phase))*np.exp(-2*t) +
                .24*np.sin(2.76*phase)*np.exp(-9*t) + .20*np.sin(3*phase)*np.exp(-6*t)) * envelope(t,.009,.13)
    if name == 'lead':
        vibrato = .09*np.sin(TAU*5.2*t)*np.minimum(1,t*5)
        return (np.sin(phase+vibrato) + .38*np.sin(2*phase+vibrato) +
                .16*np.sin(3*phase) + .07*np.sin(4*phase)) * envelope(t,.016,.085)
    if name == 'pad':
        return (np.sin(phase)+.4*np.sin((1.003*phase)+.2)+.2*np.sin(2*phase)) * envelope(t,.24,.35)
    if name == 'pluck':
        return (np.sin(phase)+.27*np.sin(2*phase)+.15*np.sin(3*phase)) * np.exp(-6*t) * envelope(t,.006,.07)
    return (np.sin(phase)+.31*np.sin(2*phase)*np.exp(-4*t)) * envelope(t,.012,.09)


def drum(kind, rng):
    t = np.arange(round(RATE*.21))/RATE
    noise = rng.uniform(-1,1,len(t))
    if kind == 'kick':
        wave_data=np.sin(TAU*(46*t+63*(1-np.exp(-26*t))/26))*np.exp(-23*t)
    elif kind == 'snare':
        wave_data=(np.sin(TAU*170*t)*.25+np.convolve(noise,[1,-.5],mode='same')*.4)*np.exp(-25*t)
    else:
        wave_data=(noise-np.roll(noise,1))*.44*np.exp(-62*t)
    return wave_data*envelope(t,.003,.02)


def music(score_index):
    _, bpm, bars, key, scale, roots, tune = list(SCORES.values())[score_index]
    beat = 60/bpm
    length = round(bars*4*beat*RATE)
    pcm = np.zeros((length,2),dtype=np.float32)
    rng = np.random.default_rng(5080+score_index)

    def add(offset, signal, volume, pan=0):
        start = round(offset*beat*RATE)
        for ch, balance in enumerate((1-max(0,pan),1+min(0,pan))):
            n=min(len(signal),length-start)
            pcm[start:start+n,ch] += volume*balance*signal[:n]
            if n<len(signal):
                pcm[:len(signal)-n,ch] += volume*balance*signal[n:]

    def note(offset, duration, degree, octave, voice, gain, pan=0):
        midi = key + scale[degree%7] + 12*(octave+degree//7)
        t=np.arange(max(1,round(duration*beat*RATE)))/RATE
        add(offset,instrument(voice,t,hz(midi)),gain,pan)

    for bar in range(bars):
        phrase, measure = divmod(bar, 8)
        start = bar*4
        chord = roots[(measure+2 if phrase%2 and measure<4 else measure)%8]
        notes = [chord,chord+2,chord+4,chord+6]
        for i, degree in enumerate(notes[:3]):
            note(start,4.35,degree,-1 if i==2 else 0,'pad',.045,-.32+i*.32)
        pulse = [0,1.5,2,3.5] if score_index>0 else [0,2.5]
        for i, onset in enumerate(pulse):
            note(start+onset,.72,chord+(4 if i==2 else 0),-2,'bass',.125)
        arpeggio=[0,2,1,3,0,1,2,3] if phrase%2==0 else [2,0,3,1,2,1,0,3]
        for i,index in enumerate(arpeggio):
            if i%2==0 or score_index>0:
                note(start+i*.5,.52,notes[index],0,'pluck',.075,-.46 if i%2 else .28)
        melody=tune[measure if phrase!=2 else (measure+4)%8]
        offset=start
        for i,(degree,duration) in enumerate(melody):
            voice='bell' if score_index==0 or phrase==2 else 'lead'
            note(offset,duration*.93,degree,0,voice,.138,.14)
            note(offset+.34,duration*.7,degree,0,'bell',.035,-.46)
            if phrase%2 and i==len(melody)-1:
                note(offset,duration*.8,degree-2,0,'bell',.067,.32)
            offset+=duration
        if score_index > 0:
            for b in [0,2] + ([1.5,3.25] if score_index==3 else []):
                add(start+b,drum('kick',rng),.20)
            for b in [1,3]:
                add(start+b,drum('snare',rng),.11,.22)
            for b in [0,.5,1.5,2,2.5,3.5]:
                add(start+b,drum('hat',rng),.052,-.25)
    # A circular delay brings the previous end tail into the start, including
    # the section at the seam. Keep at least 4dB headroom in the source.
    delay=round(RATE*.153)
    wet=pcm.copy()
    wet[:,0]+=np.roll(pcm[:,1],delay)*.10
    wet[:,1]+=np.roll(pcm[:,0],delay+331)*.095
    wet-=wet.mean(axis=0)
    return wet*(.63/np.max(np.abs(wet)))


# (duration, per-event partial start, duration, start/end frequency, gain,
# modulation depth). Distinct contours/cadences help at quiet playback levels.
FX = [
 (.13, [(0,.12,830,490,1,.23)]), (.17, [(0,.15,460,900,.72,.44),(.034,.10,650,580,.36,.22)]),
 (.18, [(0,.16,980,1340,.60,.19),(0,.16,1230,1650,.45,.17)]),
 (.88, [(0,.67,225,61,.78,.58),(.10,.57,330,119,.63,.38),(.26,.57,480,820,.53,.22)]),
 (.28, [(0,.22,330,103,1,.86),(.03,.21,221,146,.44,.36)]),
 (.30, [(0,.17,640,650,.68,.21),(.086,.18,965,980,.84,.19)]),
 (.48, [(0,.20,523,536,.64,.17),(.098,.22,659,671,.67,.18),(.198,.25,1046,1046,.80,.16)]),
 (.46, [(0,.17,780,800,.67,.18),(.084,.18,1046,1061,.7,.17),(.165,.26,1318,1318,.77,.17)]),
 (.28, [(0,.11,405,305,.72,.40),(.132,.12,288,205,.81,.48)]),
 (.34, [(0,.29,520,122,.70,.75),(.068,.25,760,230,.53,.31)]),
 (.70, [(0,.30,392,393,.58,.22),(.14,.31,523,524,.67,.20),(.29,.37,784,784,.70,.22)]),
 (.92, [(0,.34,440,440,.57,.20),(.14,.40,659,659,.66,.22),(.34,.55,880,880,.68,.22)]),
]


def effect(index):
    duration, notes=FX[index]
    out=np.zeros(round(RATE*duration), dtype=np.float32)
    for offset,length,f0,f1,volume,fm in notes:
        a=round(offset*RATE)
        t=np.arange(min(len(out)-a,round(length*RATE)))/RATE
        phase=TAU*(f0*t+(f1-f0)/(2*length)*t*t)
        audio=(np.sin(phase+fm*np.sin(phase*2.36))+.16*np.sin(phase*3.02))
        if index in (3,4,9):
            rng=np.random.default_rng(5990+index+a)
            audio+=np.convolve(rng.uniform(-1,1,len(t)),[.13,.21,.1],mode='same')*np.exp(-13*t)
        out[a:a+len(t)] += volume*audio*envelope(t,.005,.05)*np.exp(-1.6*t/length)
    return out*(.55/np.max(np.abs(out)))


def wav(path, signal):
    with wave.open(str(path),'wb') as writer:
        writer.setnchannels(1 if signal.ndim==1 else signal.shape[1])
        writer.setsampwidth(2)
        writer.setframerate(RATE)
        writer.writeframes(np.rint(signal*32767).astype('<i2').tobytes())


def report(signal):
    return {
        'frames':len(signal),'rate':RATE,'channels':1 if signal.ndim==1 else signal.shape[1],
        'peakDbfs':round(20*math.log10(np.max(np.abs(signal))),3),
        'rmsDbfs':round(20*math.log10(np.sqrt(np.mean(signal**2))),3),
        'wrapStep':round(float(np.max(np.abs(signal[-1]-signal[0]))),6),
    }


def export(out, demo, pcm_out=None):
    out.mkdir(parents=True,exist_ok=True)
    metrics={}
    with tempfile.TemporaryDirectory(prefix='gw-pcm-') as scratch:
        for i,(key,(name,bpm,bars,*_)) in enumerate(SCORES.items()):
            if demo and key!='m002':
                continue
            data=music(i)
            path=(pcm_out or Path(scratch))/f'{key}.wav'
            wav(path,data)
            target=out/f'{key}.ogg'
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-map_metadata','-1',
                            '-fflags','+bitexact','-c:a','libvorbis','-q:a','4','-flags:a','+bitexact',str(target)],check=True)
            raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(target),'-f','f32le','-'])
            decoded=np.frombuffer(raw,dtype='<f4').reshape(-1,2)
            metrics[key]={**report(data),'name':name,'bpm':bpm,'bars':bars,'loop':[0,len(decoded)],
                          'decoded':report(decoded),'bytes':target.stat().st_size}
        for i in range(len(FX)):
            if demo and i not in (0,3,4):
                continue
            key=f'se{i+1:03}'
            audio=effect(i)
            wav(out/f'{key}.wav',audio)
            metrics[key]={**report(audio),'bytes':(out/f'{key}.wav').stat().st_size}
    return metrics


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pilot',type=Path)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--pcm-dir',type=Path)
    args=parser.parse_args()
    if args.pcm_dir:
        args.pcm_dir.mkdir(parents=True,exist_ok=True)
    metrics=export(args.pilot or args.output or ROOT/'assets'/'audio',bool(args.pilot),args.pcm_dir)
    print(json.dumps(metrics,ensure_ascii=True,indent=2))
