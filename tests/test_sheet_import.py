"""Contrasta cada recorte importado con los píxeles y originales aportados."""

from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / "assets" / "reference"
SOURCE = REFERENCE / "sheet.png"
REGIONS = ROOT / "assets" / "imported" / "sheet-regions.json"
SPEC = importlib.util.spec_from_file_location("cube_sheet_import", ROOT / "tools" / "import_sheet.py")
IMPORTER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(IMPORTER)


class SheetImporterTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.directory = Path(self.temporary.name)

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def changed_regions(self, rectangle: list[int]) -> Path:
        regions = json.loads(REGIONS.read_text())
        regions["groups"]["idle"][0]["rect"] = rectangle
        path = self.directory / "regions.json"
        path.write_text(json.dumps(regions))
        return path

    def test_all_100_frames_match_source_pixels_without_clipping(self) -> None:
        before = SOURCE.read_bytes()
        data = IMPORTER.extract(SOURCE, REGIONS)
        self.assertEqual((data["width"], data["height"]), (32, 32))
        expected_counts = {"idle": 1, "idle2": 6, "sit": 14, "mad": 18,
                           "motion": 8, "cube_turn": 18, "dizzy": 30, "ready_sleep": 5}
        self.assertEqual({key: len(value["frames"]) for key, value in data["animations"].items()},
                         expected_counts)
        with Image.open(SOURCE) as original:
            pixels = original.convert("RGBA")
            self.assertEqual(pixels.size, (400, 450))
            for animation_id, animation in data["animations"].items():
                self.assertEqual(animation["source"]["sha256"], hashlib.sha256(before).hexdigest())
                for index, frame in enumerate(animation["frames"]):
                    with self.subTest(animation=animation_id, frame=index):
                        x, y, width, height = frame["sourceRect"]
                        offset_x, offset_y = frame["offset"]
                        self.assertGreaterEqual(offset_x, 0)
                        self.assertGreaterEqual(offset_y, 0)
                        self.assertLessEqual(offset_x + width, 32)
                        self.assertLessEqual(offset_y + height, 32)
                        expected = {(offset_x + cx, offset_y + cy)
                                    for cy in range(height) for cx in range(width)
                                    if pixels.getpixel((x + cx, y + cy)) == (0, 0, 0, 255)}
                        bitmap = frame["bitmap"]
                        self.assertEqual(len(bitmap), 32)
                        self.assertTrue(all(len(row) == 32 and set(row) <= {"0", "1"}
                                            for row in bitmap))
                        actual = {(cx, cy) for cy, row in enumerate(bitmap)
                                  for cx, value in enumerate(row) if value == "1"}
                        self.assertEqual(actual, expected)
                        self.assertEqual(len(actual), len(expected))
                        self.assertEqual(frame["background"], "light")
                        self.assertEqual(frame["frameIndex"], index)
        self.assertEqual(SOURCE.read_bytes(), before)

    def test_saved_json_and_browser_data_equal_real_extraction(self) -> None:
        data = IMPORTER.extract(SOURCE, REGIONS)
        saved = json.loads((ROOT / "assets/imported/sheet.json").read_text())
        record = next(entry for entry in json.loads((REFERENCE / "manifest.json").read_text())
                      if entry["file"] == "sheet.png")
        # Original y copia tienen los mismos bytes con distintos nombres.
        for key, animation in saved["animations"].items():
            basename = animation["source"]["basename"]
            self.assertIn(basename, {SOURCE.name, record["sourceName"]})
            data["animations"][key]["source"]["basename"] = basename
        self.assertEqual(saved, data)
        javascript = (ROOT / "sheet-data.js").read_text()
        serialized = javascript.split("globalThis.CubeSheetData = ", 1)[1].removesuffix(";\n")
        self.assertEqual(json.loads(serialized), data)

    def test_reference_and_available_original_hashes_are_preserved(self) -> None:
        record = next(entry for entry in json.loads((REFERENCE / "manifest.json").read_text())
                      if entry["file"] == "sheet.png")
        original = Path.home() / "Downloads" / record["sourceName"]
        sources = [SOURCE] + ([original] if original.is_file() else [])
        before = {path: path.read_bytes() for path in sources}
        IMPORTER.extract(SOURCE, REGIONS)
        for path in sources:
            with self.subTest(copy=path.name):
                self.assertEqual(path.read_bytes(), before[path])
                self.assertEqual(len(before[path]), record["bytes"])
                self.assertEqual(hashlib.sha256(before[path]).hexdigest(), record["sha256"])

    def test_idle_matches_first_original_scratch_gif_frame(self) -> None:
        idle = IMPORTER.extract(SOURCE, REGIONS)["animations"]["idle"]["frames"][0]["bitmap"]
        with Image.open(REFERENCE / "scratch-head.gif") as original:
            original.seek(0)
            pixels = original.convert("RGBA")
            self.assertEqual(pixels.size, (32, 32))
            expected = ["".join("1" if pixels.getpixel((x, y)) == (0, 0, 0, 255) else "0"
                                for x in range(32)) for y in range(32)]
        self.assertEqual(idle, expected)

    def test_transparent_black_pixel_does_not_become_ink(self) -> None:
        frame = IMPORTER.extract(SOURCE, REGIONS)["animations"]["dizzy"]["frames"][28]
        x, y, _, _ = frame["sourceRect"]
        with Image.open(SOURCE) as original:
            self.assertEqual(original.convert("RGBA").getpixel((x, y)), (0, 0, 0, 0))
        offset_x, offset_y = frame["offset"]
        self.assertEqual(frame["bitmap"][offset_y][offset_x], "0")

    def test_invalid_and_oversized_rectangles_are_rejected(self) -> None:
        for rectangle in [[-1, 1, 12, 21], [399, 1, 12, 21], [1, 449, 12, 21],
                          [1, 1, 0, 21], [1, 1, 12, -1], [1, 1, 33, 21], [1, 1, 12, 33]]:
            with self.subTest(rectangle=rectangle), self.assertRaises(ValueError):
                IMPORTER.extract(SOURCE, self.changed_regions(rectangle))

    def test_border_color_is_rejected_instead_of_becoming_sprite(self) -> None:
        with self.assertRaisesRegex(ValueError, "color"):
            IMPORTER.extract(SOURCE, self.changed_regions([0, 0, 12, 21]))
        for color in [(0, 183, 239, 255), (237, 28, 36, 255), (111, 49, 152, 255),
                      (127, 127, 127, 255), (0, 0, 0, 128)]:
            with Image.open(SOURCE) as original:
                fixture = original.convert("RGBA")
            fixture.putpixel((1, 1), color)
            path = self.directory / "altered.png"
            fixture.save(path)
            with self.subTest(color=color), self.assertRaisesRegex(ValueError, "color"):
                IMPORTER.extract(path, REGIONS)

    def test_wrong_source_dimensions_are_rejected(self) -> None:
        path = self.directory / "small.png"
        Image.new("RGBA", (399, 450), "white").save(path)
        before = path.read_bytes()
        with self.assertRaisesRegex(ValueError, "400 × 450"):
            IMPORTER.extract(path, REGIONS)
        self.assertEqual(path.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
