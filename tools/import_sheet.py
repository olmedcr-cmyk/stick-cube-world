"""Extrae celdas verificadas del sheet sin redibujar ni suavizar sus píxeles."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    'idle': ('idle', 'Quieto'), 'idle2': ('idle2', 'Reposo 2'),
    'sit': ('sit', 'Sentarse'), 'mad': ('mad', 'Enfadarse'),
    'unlabeled_row_121': ('motion', 'Gesto alterno'),
    'cube_turn': ('cube_turn', 'Girar el cubo'),
    'dizzy_sick': ('dizzy', 'Marearse'),
    'ready_to_sleep': ('ready_sleep', 'Prepararse para dormir'),
}


def extract(source, regions_path):
    source = Path(source)
    before = hashlib.sha256(source.read_bytes()).hexdigest()
    regions = json.loads(Path(regions_path).read_text())
    with Image.open(source) as image:
        if image.size != (400, 450):
            raise ValueError('El sheet esperado mide 400 × 450 píxeles.')
        image = image.convert('RGBA')
        animations = {}
        for group, (key, label) in GROUPS.items():
            frames = []
            for entry in regions['groups'][group]:
                x, y, width, height = entry['rect']
                if not (0 <= x < x + width <= image.width and 0 <= y < y + height <= image.height):
                    raise ValueError('Recorte fuera de la imagen.')
                if width > 32 or height > 32:
                    raise ValueError('La celda no cabe sin alterar sus píxeles.')
                crop = image.crop((x, y, x + width, y + height))
                if any(pixel[3] != 0 and pixel not in [(0, 0, 0, 255), (255, 255, 255, 255)] for pixel in crop.get_flattened_data()):
                    raise ValueError('El recorte contiene un borde o una etiqueta de color.')
                offset_x, offset_y = (32 - width) // 2, 32 - height
                bitmap = [['0'] * 32 for _ in range(32)]
                for cy in range(height):
                    for cx in range(width):
                        if crop.getpixel((cx, cy)) == (0, 0, 0, 255):
                            bitmap[offset_y + cy][offset_x + cx] = '1'
                frames.append({
                    'bitmap': [''.join(row) for row in bitmap],
                    'durationMs': 440 if 'still' in entry['markers'] else 110,
                    'background': 'light', 'frameIndex': entry['index'],
                    'sourceRect': entry['rect'], 'offset': [offset_x, offset_y],
                    'markers': entry['markers'],
                })
            animations[key] = {
                'label': label, 'source': {'basename': source.name, 'sha256': before},
                'sourceLabel': regions['labels'][group], 'kind': 'sheet',
                'timing': 'Ritmo elegido: 110 ms; celdas STILL, 440 ms. El PNG no contiene tiempos.',
                'alignment': 'Recortes centrados y apoyados abajo sin escalar; offsets no documentados en el sheet.',
                'frames': frames,
            }
    if hashlib.sha256(source.read_bytes()).hexdigest() != before:
        raise RuntimeError('El archivo fuente cambió durante la extracción.')
    return {'version': 1, 'width': 32, 'height': 32, 'animations': animations}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--regions', type=Path, default=ROOT / 'assets/imported/sheet-regions.json')
    args = parser.parse_args()
    data = extract(args.source, args.regions)
    outputs = [ROOT / 'assets/imported/sheet.json', ROOT / 'sheet-data.js']
    if any(output.resolve() == args.source.resolve() for output in outputs):
        raise ValueError('La salida no puede ser el original.')
    serialized = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    outputs[0].write_text(serialized + '\n', encoding='utf-8')
    outputs[1].write_text('/* Datos extraídos del PNG aportado; no dibujados. */\nglobalThis.CubeSheetData = ' + serialized + ';\n', encoding='utf-8')
    print(f'{len(data["animations"])} secuencias, {sum(len(a["frames"]) for a in data["animations"].values())} celdas extraídas. Original intacto.')


if __name__ == '__main__':
    main()
