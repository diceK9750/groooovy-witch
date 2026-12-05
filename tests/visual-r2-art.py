"""Compare the approved and revised P001 atlas cells and export audit images."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PIXEL = Image.Resampling.NEAREST
BG = '#1d2539'
FG = '#e9def4'


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
index = Path('data/asset-frames.js')
assert (args.baseline / index).read_bytes() == (ROOT / index).read_bytes()
frame_map = json.loads((ROOT / index).read_text(encoding='utf-8').split('artFrames = ')[1].strip().removesuffix(';'))
player = frame_map['P001']
assert player['anchor'] == [36, 48] and player['fps'] == 10
states = player['states']
assert list(map(len, states.values())) == [6, 4, 4, 4, 2, 6, 2]
atlas = Path('assets/art/actors.png')
old = Image.open(args.baseline / atlas).convert('RGBA')
new = Image.open(ROOT / atlas).convert('RGBA')
assert old.size == new.size
masked = new.copy()
rows = []
sheet = Image.new('RGBA', (6 * 166 + 110, 7 * 116 + 55), BG)
labels = ImageDraw.Draw(sheet)
labels.text((15, 12), 'P001  |  ORIGINAL / R2  |  72 x 64 native pixels', fill=FG)
for row, (state, frames) in enumerate(states.items()):
    yy = 45 + 116 * row
    labels.text((15, yy + 25), state.upper(), fill=FG)
    for n, (x, y, width, height) in enumerate(frames):
        assert (width, height) == (72, 64)
        box = (x, y, x + width, y + height)
        before, after = old.crop(box), new.crop(box)
        masked.paste(before, (x, y))
        a, b = before.getbbox(), after.getbbox()
        assert b and b[0] > 0 and b[1] > 0 and b[2] < width and b[3] < height
        assert before.getpixel((36, 48)) == after.getpixel((36, 48)) == (197, 255, 240, 255)
        assert after.getpixel((44, 25)) == (255, 247, 228, 255)
        diff = ImageChops.difference(before, after)
        changed = sum(any(pixel) for pixel in diff.getdata())
        assert changed > 0
        rows.append(dict(state=state, frame=n + 1, rect=[x, y, width, height], oldBounds=a, newBounds=b,
                         changedPixels=changed))
        xx = 106 + n * 166
        labels.text((xx + 61, yy), f'{n+1:02}', fill=FG)
        sheet.alpha_composite(before, (xx, yy + 15))
        sheet.alpha_composite(after, (xx + 73, yy + 15))
assert masked.tobytes() == old.tobytes(), 'RGBA outside the P001 cells differs'
sheet.convert('RGB').save(args.output / 'p001-all-28.png', optimize=True)

detail = Image.new('RGBA', (850, 340), BG)
labels = ImageDraw.Draw(detail)
for i, (name, img) in enumerate((('ORIGINAL', old), ('STEP 07R2', new))):
    x, y, width, height = states['flight'][1]
    frame = img.crop((x, y, x + width, y + height))
    left = 20 + i * 416
    labels.text((left, 18), name + ' / FLIGHT 02', fill=FG)
    detail.alpha_composite(frame, (left, 55))
    detail.alpha_composite(frame.resize((288, 256), PIXEL), (left + 90, 44))
    labels.text((left + 5, 150), '1x', fill=FG)
    labels.text((left + 90, 308), '4x nearest', fill=FG)
detail.convert('RGB').save(args.output / 'p001-native-and-4x.png', optimize=True)

magic = Image.open(ROOT / 'assets/art/magic.png').convert('RGBA')
bounds = {}
for glyph in ('F1', 'F2', 'F3', 'R1', 'R2', 'R3', 'V1', 'V2', 'V3'):
    x, y, w, h = frame_map[glyph]['states']['flight'][0]
    bounds[glyph] = magic.crop((x, y, x + w, y + h)).getbbox()
result = dict(atlasSize=old.size, anchor=player['anchor'], fps=player['fps'], frames=rows,
              oldSha256=digest(args.baseline / atlas), newSha256=digest(ROOT / atlas),
              outsideP001Identical=True, magicAlphaBounds=bounds)
(args.output / 'atlas.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8', newline='\n')
