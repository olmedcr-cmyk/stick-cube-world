"""Verifica importación exacta, tiempos, límites y preservación de originales."""

from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("cube_gif_import", ROOT / "tools" / "import_gifs.py")
IMPORTER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(IMPORTER)
SOURCE_NAMES = [
    IMPORTER.PREFIX + "Scratch Head (1).gif",
    IMPORTER.PREFIX + "Wake up.gif",
    IMPORTER.PREFIX + "Stretch.gif",
    IMPORTER.PREFIX + "Sleep.gif",
]


def source_files() -> list[Path]:
    """Prefiere las copias conservadas; permite validar la entrega desde Descargas."""
    sources = []
    for basename in SOURCE_NAMES:
        candidates = [ROOT / "assets" / "reference" / basename, Path.home() / "Downloads" / basename]
        source = next((path for path in candidates if path.is_file()), None)
        if source is None:
            return []
        sources.append(source)
    return sources


def write_fixture(path: Path, size: tuple[int, int] = (32, 32), count: int = 3) -> None:
    frames = []
    for index in range(count):
        frame = Image.new("RGB", size, "white")
        frame.putpixel((10 + index % 2, 10), (0, 0, 0))
        frames.append(frame)
    frames[0].save(path, format="GIF", save_all=True, append_images=frames[1:],
                   duration=[100 + index % 3 * 10 for index in range(count)], loop=0,
                   optimize=False, disposal=2)


class GifImporterTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.directory = Path(self.temporary.name)
        self.input = self.directory / (IMPORTER.PREFIX + "Stretch.gif")
        self.output = self.directory / "derived" / "gifs.json"
        self.javascript = self.output.with_name("gif-data.js")

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def import_fixture(self) -> dict:
        return IMPORTER.import_gifs([self.input], self.output, self.javascript)

    def test_every_source_frame_pixel_duration_and_hash(self) -> None:
        paths = source_files()
        if not paths:
            self.skipTest("Faltan los cuatro GIF originales; esta prueba no simula su contenido.")
        before = {path: hashlib.sha256(path.read_bytes()).hexdigest() for path in paths}
        data = IMPORTER.import_gifs(paths, self.output, self.javascript)
        self.assertEqual((data["width"], data["height"]), (32, 32))
        frame_total = 0
        for path in paths:
            animation_id, _ = IMPORTER.animation_identity(path)
            animation = data["animations"][animation_id]
            self.assertEqual(animation["source"]["basename"], path.name)
            self.assertEqual(animation["source"]["sha256"], before[path])
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), before[path])
            with Image.open(path) as original:
                self.assertEqual(len(animation["frames"]), original.n_frames)
                self.assertEqual(animation["sourceLoop"], original.info.get("loop"))
                for index, imported in enumerate(animation["frames"]):
                    original.seek(index)
                    composed = original.convert("RGBA")
                    self.assertEqual(imported["durationMs"], original.info["duration"])
                    self.assertEqual(imported["frameIndex"], index)
                    self.assertEqual(len(imported["bitmap"]), 32)
                    # Compara cada celda contra el GIF decodificado, sin invocar
                    # la función de conversión que se está verificando.
                    for y, row in enumerate(imported["bitmap"]):
                        self.assertEqual(len(row), 32)
                        self.assertLessEqual(set(row), {"0", "1"})
                        for x, value in enumerate(row):
                            red, green, blue, alpha = composed.getpixel((x, y))
                            ink = ((min(red, green, blue) >= 250) if imported["background"] == "dark"
                                   else (red, green, blue) == (0, 0, 0)) and alpha > 0
                            self.assertEqual(value, "1" if ink else "0",
                                             (animation_id, index, x, y))
                frame_total += original.n_frames
            self.assertEqual(animation["durationMs"], sum(frame["durationMs"] for frame in animation["frames"]))
        self.assertEqual(frame_total, 102)
        self.assertTrue(all(frame["background"] == "dark" for frame in data["animations"]["sleep"]["frames"]))
        self.assertTrue(all(frame["background"] == "light" for frame in data["animations"]["stretch"]["frames"]))
        self.assertEqual(json.loads(self.output.read_text()), data)

    def test_repeated_frames_are_not_deduplicated(self) -> None:
        write_fixture(self.input)
        before = self.input.read_bytes()
        frames = self.import_fixture()["animations"]["stretch"]["frames"]
        self.assertEqual(len(frames), 3)
        self.assertEqual(frames[0]["bitmap"], frames[2]["bitmap"])
        self.assertNotEqual(frames[0]["bitmap"], frames[1]["bitmap"])
        self.assertEqual([frame["durationMs"] for frame in frames], [100, 110, 120])
        self.assertEqual([frame["frameIndex"] for frame in frames], [0, 1, 2])
        self.assertEqual(self.input.read_bytes(), before)

    def test_background_is_kept_for_each_frame(self) -> None:
        first = Image.new("RGB", (32, 32), "white")
        first.putpixel((10, 10), (0, 0, 0))
        second = Image.new("RGB", (32, 32), "black")
        second.putpixel((10, 10), (255, 255, 255))
        first.save(self.input, format="GIF", save_all=True, append_images=[second],
                   duration=[100, 200], optimize=False)
        frames = self.import_fixture()["animations"]["stretch"]["frames"]
        self.assertEqual([frame["background"] for frame in frames], ["light", "dark"])
        self.assertEqual(frames[0]["bitmap"], frames[1]["bitmap"])

    def test_refuses_original_overwrite(self) -> None:
        write_fixture(self.input)
        before = self.input.read_bytes()
        for output, javascript in ((self.input, self.javascript), (self.output, self.input)):
            with self.assertRaisesRegex(ValueError, "sobrescribir"):
                IMPORTER.import_gifs([self.input], output, javascript)
        self.assertEqual(self.input.read_bytes(), before)
        self.assertFalse(self.output.exists())

    def test_refuses_overwrite_via_hardlink(self) -> None:
        write_fixture(self.input)
        alias = self.directory / "alias.json"
        alias.hardlink_to(self.input)
        with self.assertRaisesRegex(ValueError, "sobrescribir"):
            IMPORTER.import_gifs([self.input], alias, self.javascript)

    def test_refuses_same_output_file(self) -> None:
        write_fixture(self.input)
        with self.assertRaisesRegex(ValueError, "distintos"):
            IMPORTER.import_gifs([self.input], self.output, self.output)

    def test_rejects_dimensions_and_preserves_original(self) -> None:
        write_fixture(self.input, size=(31, 32))
        before = self.input.read_bytes()
        with self.assertRaisesRegex(ValueError, "32 × 32"):
            self.import_fixture()
        self.assertEqual(before, self.input.read_bytes())
        self.assertFalse(self.output.exists())

    def test_rejects_oversized_input(self) -> None:
        self.input.write_bytes(b"0" * (IMPORTER.MAX_INPUT_BYTES + 1))
        with self.assertRaisesRegex(ValueError, "bytes"):
            self.import_fixture()
        self.assertFalse(self.output.exists())

    def test_accepts_frame_limit_and_rejects_next_frame(self) -> None:
        write_fixture(self.input, count=IMPORTER.MAX_FRAMES)
        self.assertEqual(len(self.import_fixture()["animations"]["stretch"]["frames"]), IMPORTER.MAX_FRAMES)
        write_fixture(self.input, count=IMPORTER.MAX_FRAMES + 1)
        with self.assertRaisesRegex(ValueError, "fotogramas"):
            self.import_fixture()

    def test_rejects_unknown_color_without_approximating(self) -> None:
        frame = Image.new("RGB", (32, 32), "white")
        frame.putpixel((10, 10), (127, 127, 127))
        frame.save(self.input, format="GIF", duration=100)
        with self.assertRaisesRegex(ValueError, "colores"):
            self.import_fixture()

    def test_rejects_duplicate_animation_inputs(self) -> None:
        write_fixture(self.input)
        with self.assertRaisesRegex(ValueError, "misma animación"):
            IMPORTER.import_gifs([self.input, self.input], self.output, self.javascript)
        self.assertFalse(self.output.exists())

    def test_cli_uses_argument_list_and_writes_browser_data(self) -> None:
        write_fixture(self.input)
        result = subprocess.run([sys.executable, str(ROOT / "tools" / "import_gifs.py"),
                                 str(self.input), "--output", str(self.output),
                                 "--javascript", str(self.javascript)],
                                capture_output=True, text=True, timeout=30, check=True)
        self.assertIn("3 fotogramas", result.stdout)
        data = json.loads(self.output.read_text())
        javascript = self.javascript.read_text()
        prefix = "globalThis.CubeGifData = "
        self.assertEqual(json.loads(javascript.split(prefix, 1)[1].removesuffix(";\n")), data)
        self.assertNotIn(str(self.directory), javascript)


if __name__ == "__main__":
    unittest.main()
