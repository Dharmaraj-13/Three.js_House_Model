# Avinash House — Interactive 3D Architectural Model

Interactive, dimensionally accurate 3D architectural model generated directly from the CAD vector PDFs in `PDF/`.

## Blueprint Specifications Modeled
- **Plot:** North-facing `21'-0"` road front, `53'-0"` East depth, `50'-6"` West depth (trapezoidal rear), `2'-3"` clear side setbacks.
- **Structural Grid (`Baskaran Marking Plan`):** 8 RCC columns `C1 (12" × 9")` on Ground & First Floors, 5 columns continuing to Second Floor.
- **Ground Floor (`814 sft`):** `16'-6" × 15'-0"` Car Parking (with Sump, Septic Tank, Bore Well), `10'-7.5" × 16'-0"` Double-Height Hall, `4'-0" × 6'-0"` Toilet tucked under the `3'-0"` staircase, `9'-0" × 12'-0"` U-counter Kitchen, `6'-0" × 8'-1.5"` Dining + Pooja niche.
- **First Floor (`814 sft`):** `7'-6" × 10'-0"` chamfered double-height Hall void (`HALL BELOW`), `10'-7.5" × 13'-1.5"` Front Bedroom + `3'-6"` Balcony + Dress + Toilet (`2'-0"` front cantilever), `10'-7.5" × 14'-0"` Rear Master Suite (`2'-0"` rear cantilever + `1'-3"` East cantilevered window bay).
- **Second Floor (`428 sft`):** Enclosed Stair Hall (`DN`), Penthouse Bedroom Suite (`10'-7.5" × 14'-0"` + Dress + Toilet), and Open Terrace with parapet walls + rooftop pergola.

## Running Locally
```powershell
npm run dev
```

## Outputs & Sharing
- **Standard web build (`dist/`):** `npm run build` — deploy directly to Netlify, Cloudflare Pages, Vercel, or GitHub Pages.
- **Portable single-file HTML (`dist-portable/index.html`):** `npm run build:portable` — double-click to open offline in Chrome/Edge without a server.
- **3D Model File (`.glb`):** Click **Export .GLB** inside the app's bottom-left bar to download `avinash-house.glb` for Blender, SketchUp, Windows 3D Viewer, or mobile AR.
