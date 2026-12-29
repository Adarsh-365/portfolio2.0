"""Optional step after regenerating 3D artwork with Blender. Requires Pillow."""
from pathlib import Path
from PIL import Image
src = Path(__file__).resolve().parent / "renders"
dst = src.parent.parent / "dist" / "town"
dst.mkdir(parents=True, exist_ok=True)
for path in src.glob("*.png"):
    if not path.name.startswith("car"):
        Image.open(path).save(dst / (path.stem + ".webp"),quality=90)
cars = Image.new('RGBA',(212*8,212*4))
for i in range(32):
    cars.paste(Image.open(src / f"car{i:02}.png"),(212*(i%8),212*(i//8)))
cars.save(dst / "cars.webp",quality=94)
