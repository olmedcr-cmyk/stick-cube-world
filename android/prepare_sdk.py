"""Descarga sólo el AAR oficial; verifica su versión y conserva la licencia."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen

SDK_SHA256 = "be00ee9cd7115f6b11984c6e31fe98e298fb726940d1555063610685ef3bbf29"
BASE = "https://raw.githubusercontent.com/Nothing-Developer-Programme/GlyphMatrix-Developer-Kit/main/"


def prepare():
    destination = Path(__file__).resolve().parent / "sdk"
    destination.mkdir(exist_ok=True)
    aar = destination / "glyph-matrix-sdk-2.0.aar"
    if not aar.exists():
        with urlopen(BASE + aar.name, timeout=30) as response:
            data = response.read(2_000_001)
        if len(data) > 2_000_000 or sha256(data).hexdigest() != SDK_SHA256:
            raise ValueError("El SDK no coincide con la versión revisada. No se ha guardado.")
        aar.write_bytes(data)
    if sha256(aar.read_bytes()).hexdigest() != SDK_SHA256:
        raise ValueError("El AAR local no coincide con el SHA-256 esperado.")
    license_path = destination / "LICENSE.md"
    if not license_path.exists():
        with urlopen(BASE + "LICENSE.md", timeout=20) as response:
            license_path.write_bytes(response.read(100_000))
    print("Glyph Matrix SDK 2.0 verificado. Licencia en android/sdk/LICENSE.md.")


if __name__ == "__main__":
    prepare()
