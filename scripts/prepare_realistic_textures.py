import os
from PIL import Image, ImageEnhance, ImageOps

BASE = r"D:\ME\Avinash_House\public\assets\textures"

# 1. Derive realistic architectural white plaster diffuse from Poly Haven plastered_wall/diff.jpg
plaster_src = Image.open(os.path.join(BASE, "plaster", "diff.jpg")).convert("L")
# Compress histogram softly into [235, 253] so real trowel variation stays visible while keeping pure white walls
lo, hi = plaster_src.getextrema()
span = max(1, hi - lo)
white_plaster = plaster_src.point(lambda p: int(234 + ((p - lo) / span) * 19)).convert("RGB")
white_plaster.save(os.path.join(BASE, "plaster", "white_diff.jpg"), quality=90)

# 2. Derive clean neutral concrete exterior ground from plaster + subtle contrast
concrete_dir = os.path.join(BASE, "concrete")
os.makedirs(concrete_dir, exist_ok=True)
concrete_diff = plaster_src.point(lambda p: int(132 + ((p - lo) / span) * 34)).convert("RGB")
concrete_diff.save(os.path.join(concrete_dir, "diff.jpg"), quality=88)

plaster_norm = Image.open(os.path.join(BASE, "plaster", "norm.jpg"))
plaster_norm.save(os.path.join(concrete_dir, "norm.jpg"), quality=88)

print("Generated white_diff.jpg and concrete/{diff,norm}.jpg successfully.")
