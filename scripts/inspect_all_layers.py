import json
import os
import pymupdf as fitz

PDF_DIR = r"D:\ME\Avinash_House\PDF"
FILES = {
    "marking": "Baskaran  Marking Plan _ 21 nov.pdf",
    "ground": "Baskaran ground floor  Plan _ 21 nov.pdf",
    "first": "Baskaran first  floor  Plan _ 21 nov.pdf",
    "second": "Baskaran  second  floor  Plan _ 21 nov.pdf",
}

def parse_sheet(path, ox=190.84, oy=676.72):
    doc = fitz.open(path)
    page = doc[0]
    drawings = page.get_drawings()
    cols = [
        d["rect"]
        for d in drawings
        if d.get("fill") == (0.0, 0.0, 0.0)
        and 2 < d["rect"].width < 25
        and 2 < d["rect"].height < 25
    ]
    ppi = (max(c.x1 for c in cols) - min(c.x0 for c in cols)) / 198.0

    def to_ft(px, py):
        return (round((px - ox) / (ppi * 12), 4), round((oy - py) / (ppi * 12), 4))

    by_color = {}
    for d in drawings:
        col = tuple(round(v, 2) for v in d["color"]) if d.get("color") else None
        fill = tuple(round(v, 2) for v in d["fill"]) if d.get("fill") else None
        key = f"stroke={col}|fill={fill}|dash={bool(d.get('dashes'))}"
        r = d["rect"]
        x0, y1 = to_ft(r.x0, r.y0)
        x1, y0 = to_ft(r.x1, r.y1)
        by_color.setdefault(key, []).append({
            "bbox": [x0, y0, x1, y1],
            "w": round(x1 - x0, 3),
            "h": round(y1 - y0, 3),
            "items": [
                (it[0], [to_ft(p.x, p.y) for p in it[1:] if hasattr(p, "x")])
                for it in d["items"]
            ],
        })
    return {"ppi": ppi, "layers": by_color}

data = {}
for k, fn in FILES.items():
    ox, oy = (137.2, 676.0) if k == "marking" else (190.84, 676.72)
    data[k] = parse_sheet(os.path.join(PDF_DIR, fn), ox, oy)
    print(f"=== {k} ({fn}) ===")
    for layer, objs in data[k]["layers"].items():
        print(f"  {layer}: {len(objs)}")

# Print specific key layers for Ground, First, Second:
# - Grey dashed / solid lines in First floor (void boundary!)
# - Purple/magenta (0.58, 0.29, 0.58) furniture bboxes
# - Blue (0.0, 0.0, 1.0) fixtures/windows
# - Olive (0.58, 0.58, 0.0) doors
# - Green (0.45, 0.72, 0.36) windows
# - Black dashed (front/rear overhang & terrace lines)
for k in ["ground", "first", "second"]:
    print("\n" + "#" * 70)
    print(f"DETAILS FOR {k.upper()}")
    for layer, objs in data[k]["layers"].items():
        if any(tag in layer for tag in ["(0.58, 0.58, 0.0)", "(0.45, 0.72, 0.36)", "(0.46, 0.46, 0.46)", "(0.5, 0.5, 0.5)", "(0.0, 0.0, 0.0)|fill=None|dash=True", "(0.0, 0.0, 1.0)|fill=None"]):
            print(f"  -- {layer} ({len(objs)}) --")
            for o in objs:
                if o["bbox"][1] > -5 and o["bbox"][0] < 20:
                    print(f"    bbox={o['bbox']} ({o['w']}'x{o['h']}')")
