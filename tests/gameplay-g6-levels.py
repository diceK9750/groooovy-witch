"""From work/, with TEMP pointing at a clean scratch directory used by gameplay-g6-mix.mjs."""
import json
import math
import os
import subprocess
import wave
from pathlib import Path

import numpy as np

d = Path('tests/evidence/gameplay-g6')
meta = json.loads((d / 'capture.json').read_text())
rate, first = meta['rate'], meta['first']
scratch = Path(os.environ['TEMP'])
samples = np.memmap(scratch / 'g6.f32', mode='r', dtype='<f4').reshape(-1, 16)
assert samples.nbytes == meta['raw'] and rate == 48000
assert not (meta['gaps'] or meta['pageErrors'] or meta['inputErrors'] or meta['externalRequests'])


def db(value):
    return round(20 * math.log10(max(value, 1e-12)), 4)


def rms(x):
    return db(np.sqrt(np.mean(np.square(x, dtype=np.float64))))


def peak4(x):
    # Fourfold interpolation of the mixed waveform, without playback gain.
    buf = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate),
                                   '-ac', '2', '-i', '-', '-ar', str(rate * 4), '-f', 'f32le', '-'],
                                  input=x.astype('<f4').tobytes())
    return db(np.abs(np.frombuffer(buf, dtype='<f4')).max())


def measure(x, limit):
    stereo, before = x[:, :2], x[:, 2]
    assert np.isfinite(x).all()
    within = np.flatnonzero(before < limit)
    assert within[0] == 0 and within[-1] == len(before) - 1
    return dict(peak=float(np.abs(stereo).max()), peakDbFS=db(np.abs(stereo).max()),
                peak4xDb=peak4(stereo), samplesAtFullScale=int((np.abs(stereo) >= 1).sum()),
                preCurvePeak=float(before.max()), curveRange=limit,
                framesInKnee=int((before > .85).sum()), framesAtInputLimit=len(before)-len(within),
                longestRunAtInputLimit=int(np.max(np.diff(within))) - 1)


def window(t1, t2):
    return slice(round(t1*rate)-first, round(t2*rate)-first)


result = dict(rate=rate, frames=len(samples), duration=len(samples)/rate, conditions={}, pairs={})
words = [c['word'] for c in meta['mixes'][0]['calls']]
assert words[:15] == ['F2', 'R2', 'V2', 'F3', 'R3', 'V3', 'noDamage', 'quick', 'rank',
                      'noMiss', 'eneMax', 'bomb', 'F2', 'quick', 'rank']
assert len(set(words)) == 12
levels = []
for i, mix in enumerate(meta['mixes']):
    label, info = mix['label'], mix['info']
    calls = mix['calls']
    s = info['speech']
    assert s['completed'] == s['started'] == s['accepted'] == len(words)
    assert [c['word'] for c in calls] == words
    assert not (s['unavailable'] or info['dropped'] or info['duplicates'] or info['failed'])
    assert info['peakVoices'] <= 8 and round(mix['level'], 2) == [.96, 1.92][i % 2]
    x = samples[:, 4*i:4*i+4]
    stereo = x[:, :2]
    meters = measure(x, 1 + i % 2)
    print(label, meters)
    assert meters['framesAtInputLimit'] == meters['samplesAtFullScale'] == 0 and meters['peak4xDb'] < 0
    # Verify the browser output follows the same curve over its extended domain.
    v = x[:, 2].astype('f8')
    ref = np.where(v <= .85, v, .85 + .12*np.tanh((v-.85)/.12))
    error = float(np.max(np.abs(np.abs(stereo).max(axis=1)-ref)))
    assert error < 2e-6
    meters.update(maxCurveError=error, calls=len(calls), peakVoices=info['peakVoices'],
                  effects=info['started'], sceneRmsDbFS=[rms(stereo[window(t['start'], t['end'])])
                                                        for t in meta['scenes']])
    result['conditions'][label] = meters
    with wave.open(str(d / (label+'.wav')), 'wb') as w:
        w.setparams((2, 2, rate, 0, 'NONE', 'not compressed'))
        w.writeframes(np.rint(stereo * 32767).astype('<i2').tobytes())
    rows = []
    for c in calls:
        r = window(c['time'], c['time']+c['duration'])
        # Mono speech on the SE slider, expressed at logical master gain before the ceiling.
        rows.append((rms(x[r, 3]*.63), rms(stereo[r])))
    levels.append(rows)

for mode, k in [('default', 0), ('max', 2)]:
    pairs = []
    for j, word in enumerate(words):
        a, b = levels[k][j], levels[k+1][j]
        delay = [meta['mixes'][i]['calls'][j]['time'] for i in [k, k+1]]
        pairs.append(dict(word=word, offsetMs=round((delay[1]-delay[0])*1000, 3),
                          voiceDbFS=[a[0], b[0]], voiceDeltaDb=round(b[0]-a[0], 4),
                          mixDbFS=[a[1], b[1]], mixDeltaDb=round(b[1]-a[1], 4)))
    result['pairs'][mode] = pairs
    print(mode, [p['voiceDeltaDb'] for p in pairs])
    assert all(abs(p['voiceDeltaDb']-6.0206) < .01 for p in pairs)
report = Path('docs/gameplay-v1.2.44-g6')
report.mkdir(exist_ok=True)
(report / 'measurements.json').write_text(json.dumps(result, indent=2)+'\n', newline='\n')
# Optional gain-only pilot, recorded before the change to the shaper.
pilot = scratch / 'g6-gain-only' / 'g6.f32'
if pilot.exists():
    x = np.memmap(pilot, mode='r', dtype='<f4').reshape(-1, 16)
    data = dict(label='G5 soft curve with 1.92 voice gain, max sliders', frames=len(x),
                **measure(x[:, 12:16], 1))
    (report / 'pilot.json').write_text(json.dumps(data, indent=2)+'\n', newline='\n')
