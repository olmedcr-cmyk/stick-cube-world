#!/usr/bin/env python3
"""Importa los GIF originales como máscaras de píxeles, sin dibujar ni interpolar.

Requiere Pillow. La máscara conserva la posición en el lienzo original 32 × 32.
``background`` conserva la polaridad de cada fotograma: en fondo claro la tinta
es negra; en fondo oscuro la tinta es blanca. Los tonos 250–255 pertenecen al
blanco del GIF, incluido el 252 usado en algunos de los archivos aportados.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
from typing import Any

from PIL import Image


WIDTH = HEIGHT = 32
MAX_INPUT_BYTES = 2_000_000
MAX_FRAMES = 512
PREFIX = "LCD Handhelds - Cube World - Stickman (Normal) - "
ANIMATIONS = {
    "Scratch Head": ("scratch_head", "Rascarse la cabeza"),
    "Wake up": ("wake_up", "Despertar"),
    "Stretch": ("stretch", "Estirarse"),
    "Sleep": ("sleep", "Dormir"),
}
DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "imported" / "gifs.json"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def animation_identity(path: Path) -> tuple[str, str]:
    """Acepta únicamente los nombres conocidos; nunca ejecuta el nombre."""
    if path.suffix.lower() != ".gif" or not path.stem.startswith(PREFIX):
        raise ValueError(f"Nombre de GIF no reconocido: {path.name}")
    name = re.sub(r" \(\d+\)$", "", path.stem[len(PREFIX):])
    if name not in ANIMATIONS:
        raise ValueError(f"Animación no reconocida: {path.name}")
    return ANIMATIONS[name]


def pixel_kind(pixel: tuple[int, int, int, int]) -> str:
    red, green, blue, alpha = pixel
    if alpha == 0:
        return "transparent"
    if (red, green, blue) == (0, 0, 0):
        return "dark"
    if min(red, green, blue) >= 250:
        return "light"
    raise ValueError("El GIF contiene colores que no son blanco o negro; no se aproximarán.")


def frame_bitmap(frame: Image.Image) -> tuple[str, list[str]]:
    """Decide el fondo por mayoría del lienzo, corroborada por su borde.

    Una esquina sola no basta: en Sleep los pies alcanzan las esquinas bajas.
    Exigir una mayoría coincidente en el lienzo y en el borde evita invertir
    silenciosamente un encuadre ambiguo. No se recorta ni elimina ningún píxel.
    """
    kinds = [pixel_kind(pixel) for pixel in frame.get_flattened_data()]
    dark = kinds.count("dark")
    light = kinds.count("light")
    if dark == light:
        raise ValueError("No se puede decidir el fondo de un fotograma ambiguo.")
    background = "dark" if dark > light else "light"
    border = [kinds[y * WIDTH + x] for y in range(HEIGHT) for x in range(WIDTH)
              if x in (0, WIDTH - 1) or y in (0, HEIGHT - 1)]
    opposite = "light" if background == "dark" else "dark"
    if border.count(background) <= border.count(opposite):
        raise ValueError("El borde no confirma la polaridad del fondo del fotograma.")
    bitmap = ["".join("1" if value == opposite else "0"
                      for value in kinds[y * WIDTH:(y + 1) * WIDTH])
              for y in range(HEIGHT)]
    return background, bitmap


def decode_gif(path: Path) -> tuple[str, dict[str, Any]]:
    animation_id, label = animation_identity(path)
    if path.stat().st_size > MAX_INPUT_BYTES:
        raise ValueError(f"El GIF supera el límite de {MAX_INPUT_BYTES} bytes: {path.name}")
    original = path.read_bytes()
    if len(original) > MAX_INPUT_BYTES:
        raise ValueError(f"El GIF supera el límite de bytes: {path.name}")
    digest = sha256(original)
    frames: list[dict[str, Any]] = []
    with Image.open(io.BytesIO(original)) as gif:
        if gif.format != "GIF" or gif.size != (WIDTH, HEIGHT):
            raise ValueError(f"Se requiere un GIF de {WIDTH} × {HEIGHT}: {path.name}")
        if not 1 <= gif.n_frames <= MAX_FRAMES:
            raise ValueError(f"El GIF excede el límite de {MAX_FRAMES} fotogramas: {path.name}")
        loop = gif.info.get("loop")
        for frame_index in range(gif.n_frames):
            # seek + convert aplica los rectángulos parciales y la disposición GIF.
            gif.seek(frame_index)
            composed = gif.convert("RGBA")
            duration = gif.info.get("duration")
            if not isinstance(duration, int) or duration < 0:
                raise ValueError(f"Falta la duración original del fotograma {frame_index}: {path.name}")
            background, bitmap = frame_bitmap(composed)
            frames.append({"frameIndex": frame_index, "durationMs": duration,
                           "background": background, "bitmap": bitmap})
    if sha256(path.read_bytes()) != digest:
        raise ValueError(f"El archivo de origen cambió durante la lectura: {path.name}")
    return animation_id, {
        "label": label,
        "source": {"basename": path.name, "sha256": digest, "bytes": len(original)},
        "sourceLoop": loop,
        "durationMs": sum(frame["durationMs"] for frame in frames),
        "frames": frames,
    }


def same_file(left: Path, right: Path) -> bool:
    if left.resolve() == right.resolve():
        return True
    return left.exists() and right.exists() and os.path.samefile(left, right)


def atomic_write(path: Path, contents: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="\n",
                                         dir=path.parent, delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(contents)
        os.replace(temporary, path)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def import_gifs(paths: list[Path], output: Path, javascript: Path) -> dict[str, Any]:
    if not paths:
        raise ValueError("Se requiere al menos un GIF original.")
    if same_file(output, javascript):
        raise ValueError("Las salidas JSON y JavaScript deben ser archivos distintos.")
    for destination in (output, javascript):
        for source in paths:
            if same_file(destination, source):
                raise ValueError("La salida no puede sobrescribir un GIF original.")
    animations: dict[str, Any] = {}
    for path in paths:
        animation_id, animation = decode_gif(path)
        if animation_id in animations:
            raise ValueError(f"Dos archivos corresponden a la misma animación: {animation_id}")
        animations[animation_id] = animation
    data = {
        "schemaVersion": 1,
        "width": WIDTH,
        "height": HEIGHT,
        "provenance": "Píxeles y duraciones importados de los GIF originales aportados por el usuario.",
        "bitmapConvention": "1 = tinta: negro sobre fondo claro, blanco sobre fondo oscuro; sin suavizado ni recorte.",
        "backgroundDetection": "Mayoría de píxeles negros o blancos, corroborada por el borde de cada fotograma.",
        "animations": animations,
    }
    # Comprobación final antes de escribir derivados: no modificar los originales.
    for path in paths:
        animation_id, _ = animation_identity(path)
        if sha256(path.read_bytes()) != animations[animation_id]["source"]["sha256"]:
            raise ValueError(f"El origen cambió antes de guardar los derivados: {path.name}")
    serialized = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    atomic_write(output, serialized + "\n")
    atomic_write(javascript, "/* Datos importados; regenerar con tools/import_gifs.py. */\n"
                 "globalThis.CubeGifData = " + serialized + ";\n")
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path, help="GIF originales de Cube World")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="JSON derivado")
    parser.add_argument("--javascript", type=Path, help="Datos para navegador; por defecto gif-data.js junto al JSON")
    args = parser.parse_args()
    try:
        data = import_gifs(args.paths, args.output,
                           args.javascript or args.output.with_name("gif-data.js"))
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(f"Importadas {len(data['animations'])} animaciones y "
          f"{sum(len(animation['frames']) for animation in data['animations'].values())} fotogramas.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
