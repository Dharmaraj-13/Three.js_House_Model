import os, pymupdf as fitz

PDF_DIR = r"D:\ME\Avinash_House\PDF"
ox, oy = 190.84, 676.72

def load(name):
    doc = fitz.open(os.path.join(PDF_DIR, name))
    page = doc[0]
    drawings = page.get_drawings()
    cols = [d["rect"] for d in drawings if d.get("fill") == (0.0, 0.0, 0.0) and 2 < d["rect"].width < 25 and 2 < d["rect"].height < 25]
    ppi = (max(c.x1 for c in cols) - min(c.x0 for c in cols)) / 198.0
    def to_ft(px, py):
        return (round((px - ox) / (ppi * 12), 4), round((oy - py) / (ppi * 12), 4))
    return drawings, to_ft

# 1. First floor void polygon (grey lines around x=[2..12], y=[18..35])
d1, ft1 = load("Baskaran first  floor  Plan _ 21 nov.pdf")
print("=== FIRST FLOOR VOID / WALKWAY LINES ===")
for d in d1:
    col = tuple(round(v, 2) for v in d["color"]) if d.get("color") else None
    if col in ((0.46, 0.46, 0.46), (0.5, 0.5, 0.5)):
        for it in d["items"]:
            if it[0] == "l":
                p1 = ft1(it[1].x, it[1].y)
                p2 = ft1(it[2].x, it[2].y)
                if 2.0 <= min(p1[0], p2[0]) <= 12.0 and 18.0 <= min(p1[1], p2[1]) <= 35.5:
                    print(f"  {col} {p1} -> {p2}")

# 2. Ground floor furniture & utilities (0.58, 0.29, 0.58), (0.46, 0.46, 0.46), (0.0, 0.0, 1.0)
dg, ftg = load("Baskaran ground floor  Plan _ 21 nov.pdf")
print("=== GROUND FLOOR SUMP / SEPTIC / BORE / FIXTURES ===")
for d in dg:
    col = tuple(round(v, 2) for v in d["color"]) if d.get("color") else None
    if col in ((0.46, 0.46, 0.46), (0.0, 0.0, 1.0)):
        r = d["rect"]
        p0 = ftg(r.x0, r.y1)
        p1 = ftg(r.x1, r.y0)
        w, h = round(p1[0]-p0[0], 3), round(p1[1]-p0[1], 3)
        if w > 0.4 or h > 0.4:
            if 0 <= p0[0] <= 20 and 0 <= p0[1] <= 52:
                print(f"  {col} x=[{p0[0]}, {p1[0]}] y=[{p0[1]}, {p1[1]}] ({w}'x{h}')")

# 3. Purple furniture clusters on Ground, First, Second
for lbl, fn in [("GF", "Baskaran ground floor  Plan _ 21 nov.pdf"), ("1F", "Baskaran first  floor  Plan _ 21 nov.pdf"), ("2F", "Baskaran  second  floor  Plan _ 21 nov.pdf")]:
    dd, ftd = load(fn)
    print(f"=== {lbl} PURPLE ITEMS ===")
    rects = []
    for d in dd:
        col = tuple(round(v, 2) for v in d["color"]) if d.get("color") else None
        if col == (0.58, 0.29, 0.58):
            r = d["rect"]
            p0 = ftd(r.x0, r.y1)
            p1 = ftd(r.x1, r.y0)
            w, h = round(p1[0]-p0[0], 3), round(p1[1]-p0[1], 3)
            if w > 1.0 or h > 1.0:
                rects.append((p0[0], p0[1], p1[0], p1[1], w, h))
    for r in sorted(set(rects)):
        print(f"  x=[{r[0]}, {r[2]}] y=[{r[1]}, {r[3]}] ({r[4]}'x{r[5]}')")
