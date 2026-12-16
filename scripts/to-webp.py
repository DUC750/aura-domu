"""Converts the PNGs in docs/screenshots and site-shots to .webp (smaller README) and removes the PNGs. Needs Pillow."""
import pathlib
from PIL import Image

shots = [p for d in ("docs/screenshots", "site-shots") for p in pathlib.Path(d).rglob("*.png")]
for png in sorted(shots):
    out = png.with_suffix(".webp")
    Image.open(png).convert("RGB").save(out, "WEBP", quality=84, method=6)
    print(out, out.stat().st_size)
    png.unlink()
