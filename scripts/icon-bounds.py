"""Measures how much of its box each official icon fills, for src/lib/icon-bounds.json: left, top, right and bottom, in percent.
Run with Python and Pillow after updating the botc-release submodule: python scripts/icon-bounds.py"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).parent.parent
bounds = {}
for file in sorted((ROOT / 'vendor/botc-release/resources/characters').rglob('*.webp')):
    icon = Image.open(file).convert('RGBA')
    side = max(icon.size)
    dx, dy = (side - icon.width) / 2, (side - icon.height) / 2
    l, t, r, b = icon.getchannel('A').point(lambda a: 255 if a > 64 else 0).getbbox()
    bounds[file.stem] = [round(v / side * 100) for v in (l + dx, t + dy, r + dx, b + dy)]
(ROOT / 'src/lib/icon-bounds.json').write_text('{\n' + ',\n'.join(f'{json.dumps(k)}:{json.dumps(v, separators=(",", ":"))}' for k, v in bounds.items()) + '\n}\n', encoding='utf8')
print(len(bounds), 'icons')
