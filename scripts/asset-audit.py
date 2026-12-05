"""Check Step 05 pixel sheets and catalog the adopted local assets."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
VERSION = 'step05-art-audio-1'
PRESENTATION_VERSION = 'step05-art-audio-2'
FX = ['normal','rock','fire','laser','bomb','pickup','hit','kill','freeze']
EFFECTS = ['前射撃','後射撃','上下射撃','ボム','被弾','取得','強化','RATEUP','ENE不足','撃破','開始','結果']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def key_mapping():
    pairs = {'P001':'P001','O01':'O001','B01':'B001','B02':'B002'}
    pairs.update({f'E{i:02}':f'E{i:03}' for i in range(1,16)})
    pairs.update({weapon:f'W{i:03}' for i,weapon in enumerate(
        ('F1','F2','F3','R1','R2','R3','V1','V2','V3'), 1)})
    pairs.update({item:f'I{i:03}' for i,item in enumerate(('F','R','V','ENE','RATE'), 1)})
    pairs.update({kind:f'FX{i:03}' if kind!='freeze' else 'FX003-FREEZE'
                  for i,kind in enumerate(FX,1)})
    return pairs


def inspect(audio_data):
    images = sorted((ROOT/'assets'/'art').glob('*.png'))
    audio = sorted((ROOT/'assets'/'audio').iterdir())
    assert len(images)==11 and len(audio)==16
    objects={}
    for file in images+audio:
        relative=file.relative_to(ROOT).as_posix()
        objects[relative]={'sha256':sha(file.read_bytes()),'bytes':file.stat().st_size}
    packs={}
    backgrounds={}
    for file in images:
        with Image.open(file) as image:
            assert image.mode=='RGBA'
            im=image.copy()
        relative=file.relative_to(ROOT).as_posix()
        objects[relative]['size']=list(im.size)
        if file.stem.startswith('bg'):
            a=im.crop((0,0,1,im.height))
            b=im.crop((im.width-1,0,im.width,im.height))
            assert a.tobytes()==b.tobytes(), relative+' wrap mismatch'
            backgrounds[file.stem]={'file':relative,'edgeMatch':True,'size':list(im.size)}
        else:
            packs[file.stem]=im
    frames=json.loads((ROOT/'data'/'asset-frames.js').read_text(encoding='utf-8').split('artFrames = ')[1].strip().rstrip(';'))
    labels=key_mapping()
    assert set(labels)==set(frames)
    asset_rows={}
    repeated=[]
    sprites=0
    for key, meta in frames.items():
        art=packs[meta['sheet']]
        states={}
        for state, rects in meta['states'].items():
            hashes=[]
            for x,y,w,h in rects:
                assert x>0 and y>0 and x+w<art.width and y+h<art.height
                sprite=art.crop((x,y,x+w,y+h))
                assert sprite.getchannel('A').getbbox()
                assert set(sprite.getchannel('A').getdata())=={0,255}, (key,state)
                assert art.crop((x-1,y-1,x+w+1,y)).getchannel('A').getbbox() is None
                assert art.crop((x-1,y+h,x+w+1,y+h+1)).getchannel('A').getbbox() is None
                assert art.crop((x-1,y,x,y+h)).getchannel('A').getbbox() is None
                assert art.crop((x+w,y,x+w+1,y+h)).getchannel('A').getbbox() is None
                hashes.append(sha(sprite.tobytes()))
                sprites+=1
            if len(hashes)!=len(set(hashes)):
                repeated.append([labels[key],state,len(hashes),len(set(hashes))])
            states[state]=len(rects)
        asset_rows[labels[key]]={'runtime':key,'file':f'assets/art/{meta["sheet"]}.png','states':states,
                                 'anchor':meta['anchor'],'fps':meta['fps']}
    for path in audio:
        assert path.stem in audio_data
        assert audio_data[path.stem]['bytes']==path.stat().st_size
        data=audio_data[path.stem]
        assert data['channels']==(2 if path.suffix=='.ogg' else 1)
        cue=data.get('decoded',data)
        assert cue['frames']==data['frames']
        assert cue['wrapStep']<.035
        measured=asset_rows[path.stem.upper()]={'file':path.relative_to(ROOT).as_posix(),**data}
        measured.pop('bytes')
    return {'version':VERSION,'files':objects,'assets':asset_rows,'backgrounds':backgrounds,'sprites':sprites,'repeatedFrames':repeated,
            'imageDecodedBytes':sum(w*h*4 for w,h in (file['size'] for file in objects.values() if 'size' in file)),
            'mediaBytes':sum(info['bytes'] for info in objects.values())}


def manifest(info):
    lines=[
        '# 素材台帳 Step 05', '',
        f'素材版 **{VERSION}**。承認 D013/D014。確認日 2026-12-05 JST。画像はCodexがこの案件用に原寸作画し、音楽とSEはCodexがこの案件用の作曲データから合成した。規格・採用画像・音源・再現ソースをPrivate featureに収録。新規有料サービス、外部画像・曲・サンプル・モデルの使用は0件。既存素材の許諾やライセンスに依存しない。今回の利用範囲は案件のPrivate検証。', '',
        '全行の状態はStep 05採用。画像は目視・構造・実画面を検査、音声は合成・デコード・再生・波形を検査。人間の聴感と物理端末は未検収。UI001–010はStep 06の制作範囲。', '',
        f'組み込み版 **{PRESENTATION_VERSION}**（CODEX-GW-05R1）はB01/B02撃破8枠の表示、境界の発音順、模擬ゲームパッドでの音量更新を修正。下記は同じ27採用ファイルと原寸フレームの台帳。 [R1検証](STEP05R1_VERIFICATION.md)', '',
        'PNG原寸の生成は `python scripts/art-workshop.py --sheet tests/evidence/step05/contact-sheet.png`。フレームの絶対rectは `data/asset-frames.js`。音源生成は `python scripts/audio-workshop.py`。PCM WAV原本は同コマンドの `--pcm-dir` で再生成。', '',
        '|ID|実装ID・用途|相対パス|実寸・状態・アンカー／音声形式・ループ|',
        '|---|---|---|---|',
    ]
    for key, asset in info['assets'].items():
        file=asset['file']
        if 'states' in asset:
            names='、'.join(f'{state} {frames}' for state,frames in asset['states'].items())
            dimensions = {'P001':'72×64','B001':'128×128','B002':'160×128'}.get(key,'48×48' if key[0] in 'EO' else '32×32')
            anchor='/'.join(map(str,asset['anchor']))
            lines.append(f'|{key}|{asset["runtime"]}|`{file}`|{dimensions}、{asset["fps"]}fps、anchor {anchor}、{names}|')
        else:
            i=int(key[2:]) if key.startswith('SE') else None
            label=EFFECTS[i-1] if i else asset['name']
            length=(asset['frames']/asset['rate'])
            extra=f'、{asset["bpm"]} BPM／{asset["bars"]}小節／loop 0–{asset["loop"][1]} samples' if not i else ''
            lines.append(f'|{key}|{label}|`{file}`|44.1kHz {asset["channels"]}ch、{length:.3f}s{extra}|')
    for key, asset in info['backgrounds'].items():
        stage,layer=key.split('-')
        file=asset['file']
        speed=[.12,.30,.60,1][int(layer)-1]
        lines.append(f'|{stage.upper()}-0{layer}|{stage} {layer}層|`{file}`|480×270をnearestで960×540、横ループ、36 × {speed} px/s|')
    lines.extend(['','## 配信ファイルのSHA-256','','|相対パス|Bytes|SHA-256|','|---|---:|---|'])
    for file,data in info['files'].items():
        lines.append(f'|`{file}`|{data["bytes"]}|`{data["sha256"]}`|')
    lines.extend(['','個々の画像IDは表の共有atlasを参照し、配信ファイルのSHA-256に対応する。状態順序と範囲は実フレーム表に記載。前回の文章設計はGit履歴と [Step 01素材設計](STEP01_ASSET_DESIGN.md) に収録。',
                  '', '[機械検査JSON](../tests/evidence/step05/asset-audit.json) · [コンタクトシート](../tests/evidence/step05/contact-sheet.png) · [採用・未検証と性能](STEP05_VERIFICATION.md)'])
    return '\n'.join(lines)+'\n'


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--audio-metrics',type=Path,required=True)
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    info=inspect(json.loads(args.audio_metrics.read_text(encoding='utf-8-sig')))
    print(json.dumps({key:info[key] for key in ('version','sprites','repeatedFrames','imageDecodedBytes','mediaBytes')},ensure_ascii=True))
    if args.write:
        (ROOT/'tests'/'evidence'/'step05'/'asset-audit.json').write_text(
            json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
        (ROOT/'docs'/'ASSET_MANIFEST.md').write_text(manifest(info),encoding='utf-8',newline='\n')
