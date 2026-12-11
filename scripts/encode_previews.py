"""Encode the Blender preview renders as transparent WebP."""
from pathlib import Path

from PIL import Image

previews = Path(__file__).resolve().parents[1] / "public" / "previews"
for source in previews.glob("*.png"):
    with Image.open(source) as image:
        image.save(source.with_suffix(".webp"), quality=88, method=6)
    source.unlink()
