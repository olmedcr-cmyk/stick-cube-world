"""Verifica el artefacto compilado, su firma y los recursos locales incluidos."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json
import os
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET


def verify():
    root = Path(__file__).resolve().parent
    apk = root / "app/build/outputs/apk/debug/app-debug.apk"
    metadata = json.loads((apk.parent / "output-metadata.json").read_text())
    version = metadata["elements"][0]["versionName"]
    assert re.fullmatch(r"\d+\.\d+\.\d+", version)
    sdk = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
    if not sdk:
        raise RuntimeError("Define ANDROID_HOME para localizar las herramientas de verificación.")
    build_tools = Path(sdk) / "build-tools/36.0.0"

    def run(arguments):
        result = subprocess.run(arguments, capture_output=True, text=True, timeout=30)
        if result.returncode:
            raise RuntimeError(result.stderr or result.stdout)
        return result.stdout

    signature = run([str(build_tools / "apksigner"), "verify", "--verbose", str(apk)])
    run([str(build_tools / "zipalign"), "-c", "-P", "16", "4", str(apk)])
    badging = run([str(build_tools / "aapt2"), "dump", "badging", str(apk)])
    assert "package: name='com.stick.pet'" in badging
    assert "minSdkVersion:'33'" in badging and "targetSdkVersion:'36'" in badging
    permissions = [line for line in badging.splitlines() if line.startswith("uses-permission:")]
    assert permissions == []
    manifest = json.loads((root / "app/build/generated/stickAssets/bundle-manifest.json").read_text())
    with ZipFile(apk) as archive:
        assert archive.testzip() is None
        for resource in manifest["files"]:
            actual = sha256(archive.read("assets/" + resource["path"])).hexdigest()
            assert actual == resource["sha256"], resource["path"]
        assert not any(name.endswith((".jks", ".keystore", ".env")) for name in archive.namelist())
    compiled = run([str(build_tools / "aapt2"), "dump", "xmltree", str(apk), "--file", "AndroidManifest.xml"])
    assert "com.stick.pet.glyph.StickGlyphService" not in compiled
    assert "com.nothing.glyph.toy.aod_support" not in compiled
    assert "com.stick.pet.StickWidgetProvider" in compiled
    lint = ET.parse(root / "app/build/reports/lint-results-debug.xml").getroot()
    issues = [{key: issue.attrib[key] for key in ("id", "severity", "message")} for issue in lint.findall("issue")]
    assert not any(issue["severity"] in ("Error", "Fatal") for issue in issues)
    delivery = root / f"app/build/outputs/delivery/Stick-{version}-debug.apk"
    delivery.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(apk, delivery)
    assert sha256(delivery.read_bytes()).digest() == sha256(apk.read_bytes()).digest()
    result = {
        "apk": str(apk.relative_to(root)), "bytes": apk.stat().st_size,
        "delivery": str(delivery.relative_to(root)),
        "sha256": sha256(apk.read_bytes()).hexdigest(),
        "signature": signature.strip().splitlines(), "zipAlignment": True,
        "package": "com.stick.pet", "version": version, "minSdk": 33, "targetSdk": 36,
        "permissions": permissions, "verifiedWebAssets": len(manifest["files"]),
        "glyphAodServicePackaged": False, "widgetPackaged": True,
        "lint": issues, "deviceTested": False,
    }
    report = root / "app/build/reports/apk-verification.json"
    report.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    verify()
