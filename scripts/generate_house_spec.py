import json
import os

OUT_PATH = r"D:\ME\Avinash_House\src\data\houseSpec.json"
os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

# Coordinate convention in feet (ft):
#   x: 0.0 (East / Left on PDF) -> 21.0 (West / Right on PDF)
#   y: 0.0 (North / Front Road) -> 53.0 (South / Rear East boundary)
#   elevation: 0.0 (Road level) upward
#
# All horizontal slabs are inset by 0.06 ft inside exterior wall outer faces so slabs
# never z-fight through exterior plaster walls, and intersecting walls butt cleanly
# without overlapping coplanar corner faces.

SPEC = {
    "meta": {
        "name": "Avinash House (Baskaran Residence)",
        "units": "feet",
        "northDirection": "front-road",
        "defaultLocation": {
            "name": "Chennai / Tamil Nadu, India",
            "lat": 13.0827,
            "lon": 80.2707,
        },
        "plot": {
            "widthFront": 21.0,
            "depthEast": 53.0,
            "depthWest": 50.5,
            "roadWidth": 21.0,
            "polygon": [[0.0, 0.0], [21.0, 0.0], [21.0, 50.5], [0.0, 53.0]],
        },
        "elevations": {
            "road": 0.0,
            "parking": 0.75,
            "groundFloor": 2.0,
            "firstFloor": 12.5,
            "secondFloor": 22.5,
            "roof": 32.5,
            "parapetHeight": 3.0,
            "groundWallHeight": 10.5,
            "firstWallHeight": 10.0,
            "secondWallHeight": 10.0,
            "slabThickness": 0.5,
        },
    },
    "site": {
        "boreWell": {"x": 1.0, "y": 1.0, "diameter": 1.1},
        "sump": {"x0": 4.24, "y0": 3.46, "x1": 7.44, "y1": 8.19},
        "septicTank": {"x0": 12.82, "y0": 6.08, "x1": 16.02, "y1": 10.82},
        # 2024 Maruti Suzuki Swift (3860 x 1735 x 1520 mm, 2133 mm w/ mirrors)
        # Shifted from raw CAD center x=14.44 -> x=13.50 so West wing mirror stays 9" clear of C1-W4 pillar (x=17.75),
        # and centered at y=10.50 for equal 14" front/rear clearances inside the 15'0" parking bay.
        "car": {
            "x": 13.5,
            "y": 10.5,
            "width": 5.692,
            "length": 12.664,
            "height": 4.987,
            "widthWithMirrors": 6.998,
            "wheelbase": 8.038,
            "heading": "south",
        },
    },
    "columns": [
        # Row 4 (North / Front - exposed inside open Car Parking on Ground Floor)
        {"id": "C1-E4", "x0": 2.25, "y0": 4.50, "x1": 3.25, "y1": 5.25, "floors": ["ground", "first"]},
        {"id": "C1-W4", "x0": 17.75, "y0": 4.50, "x1": 18.75, "y1": 5.25, "floors": ["ground", "first"]},
        # Row 3 (Parking / Hall)
        {"id": "C1-E3", "x0": 2.25, "y0": 18.00, "x1": 3.25, "y1": 18.75, "floors": ["ground", "first"]},
        {"id": "C1-W3", "x0": 17.75, "y0": 18.00, "x1": 18.75, "y1": 18.75, "floors": ["ground", "first", "second"]},
        # Row 2 (Hall / Rear Suite)
        {"id": "C1-E2", "x0": 2.25, "y0": 34.34, "x1": 3.25, "y1": 35.09, "floors": ["ground", "first", "second"]},
        {"id": "C1-W2", "x0": 17.75, "y0": 34.34, "x1": 18.75, "y1": 35.09, "floors": ["ground", "first", "second"]},
        # Row 1 (South / Rear)
        {"id": "C1-E1", "x0": 2.25, "y0": 47.095, "x1": 3.25, "y1": 47.845, "floors": ["ground", "first", "second"]},
        {"id": "C1-W1", "x0": 17.75, "y0": 47.095, "x1": 18.75, "y1": 47.845, "floors": ["ground", "first", "second"]},
    ],
    "floors": {
        "ground": {
            "label": "Ground Floor",
            "areaSft": 814,
            "baseElevation": 2.0,
            "wallHeight": 10.5,
            "slabs": [
                {
                    "id": "gf-parking-slab",
                    "elevation": 0.75,
                    "thickness": 0.75,
                    "polygon": [[2.25, 3.0], [18.75, 3.0], [18.75, 18.0], [2.25, 18.0]],
                    "material": "paver",
                },
                {
                    "id": "gf-house-slab",
                    "elevation": 2.0,
                    "thickness": 2.0,
                    "polygon": [[2.27, 18.02], [18.73, 18.02], [18.73, 47.83], [2.27, 47.83]],
                    "material": "plaster",
                },
            ],
            "walls": [
                # East outer wall (full length y=18.00..47.85)
                {
                    "id": "gf-east",
                    "start": [2.625, 18.0],
                    "end": [2.625, 47.85],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-gf-e1", "type": "window", "offset": 1.92, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                        {"id": "W-gf-e2", "type": "window", "offset": 12.89, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                    ],
                },
                # West outer wall (full length y=18.00..47.85)
                {
                    "id": "gf-west",
                    "start": [18.375, 18.0],
                    "end": [18.375, 47.85],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "V-gf-wc", "type": "ventilator", "offset": 4.23, "width": 2.0, "sill": 4.5, "height": 2.0, "chajja": True},
                        {"id": "W-gf-stair", "type": "window", "offset": 12.99, "width": 2.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "W-gf-din", "type": "window", "offset": 23.76, "width": 2.66, "sill": 3.0, "height": 4.0, "chajja": True},
                    ],
                },
                # North main wall (butts cleanly between East x=3.0 and West x=18.0)
                {
                    "id": "gf-north",
                    "start": [3.0, 18.375],
                    "end": [18.0, 18.375],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "D-gf-main", "type": "door", "offset": 1.0, "width": 3.5, "sill": 0.0, "height": 7.25, "swingDir": "in-left", "label": "Main Entrance"},
                        {"id": "W-gf-front", "type": "window", "offset": 5.43, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                    ],
                },
                # South rear wall (butts cleanly between x=3.0 and x=18.0)
                {
                    "id": "gf-south",
                    "start": [3.0, 47.47],
                    "end": [18.0, 47.47],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-gf-kit", "type": "window", "offset": 5.18, "width": 2.66, "sill": 3.5, "height": 3.5, "chajja": True},
                        {"id": "D-gf-back", "type": "door", "offset": 9.0, "width": 2.5, "sill": 0.0, "height": 7.0, "swingDir": "in-right", "label": "Backyard Door"},
                    ],
                },
                # Hall / Kitchen divider wall (4.5" thick)
                {
                    "id": "gf-kit-div",
                    "start": [3.0, 34.905],
                    "end": [18.0, 34.905],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "O-gf-kit", "type": "cased", "offset": 6.76, "width": 3.0, "sill": 0.0, "height": 7.5},
                    ],
                },
                # GF Toilet West/Inner wall (with door)
                {
                    "id": "gf-wc-inner",
                    "start": [13.82, 18.75],
                    "end": [13.82, 24.75],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-gf-wc", "type": "door", "offset": 0.0, "width": 2.5, "sill": 0.0, "height": 6.8, "swingDir": "in-left", "label": "Toilet Door"},
                    ],
                },
                # GF Toilet South wall
                {
                    "id": "gf-wc-south",
                    "start": [13.63, 24.94],
                    "end": [18.0, 24.94],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [],
                },
                # Pooja divider nib wall
                {
                    "id": "gf-pooja-nib",
                    "start": [16.0, 38.78],
                    "end": [18.0, 38.78],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [],
                },
            ],
            "rooms": [
                {"id": "gf-parking", "name": "Car Parking", "dims": "16'6\" × 15'0\"", "x0": 2.25, "y0": 3.0, "x1": 18.75, "y1": 18.0, "floorType": "paver"},
                {"id": "gf-hall", "name": "Double-Height Hall", "dims": "10'7.5\" × 16'0\"", "x0": 3.0, "y0": 18.75, "x1": 13.63, "y1": 34.72, "floorType": "tile"},
                {"id": "gf-toilet", "name": "Toilet (Under Stair)", "dims": "4'0\" × 6'0\"", "x0": 14.0, "y0": 18.75, "x1": 18.0, "y1": 24.75, "floorType": "mattTile"},
                {"id": "gf-kitchen", "name": "Kitchen", "dims": "9'0\" × 12'0\"", "x0": 3.0, "y0": 35.09, "x1": 12.0, "y1": 47.09, "floorType": "tile"},
                {"id": "gf-dining", "name": "Dining", "dims": "6'0\" × 8'1.5\"", "x0": 12.0, "y0": 38.97, "x1": 18.0, "y1": 47.09, "floorType": "tile"},
                {"id": "gf-pooja", "name": "Pooja", "dims": "2'0\" × 3'6\"", "x0": 16.0, "y0": 35.09, "x1": 18.0, "y1": 38.59, "floorType": "tile"},
            ],
        },
        "first": {
            "label": "First Floor",
            "areaSft": 814,
            "baseElevation": 12.5,
            "wallHeight": 10.0,
            "slabs": [
                {
                    "id": "ff-main-slab",
                    "elevation": 12.5,
                    "thickness": 0.5,
                    # Inset 0.06' inside exterior walls so slab edges never z-fight through white plaster
                    "polygon": [
                        [2.31, 1.06],
                        [18.69, 1.06],
                        [18.69, 49.79],
                        [2.31, 49.79],
                        [2.31, 45.41],
                        [1.07, 45.41],
                        [1.07, 38.78],
                        [2.31, 38.78],
                    ],
                    "holes": [
                        [
                            [3.01, 21.76],
                            [9.51, 21.76],
                            [10.51, 22.76],
                            [10.51, 30.71],
                            [9.51, 31.72],
                            [3.01, 31.72],
                        ],
                        [
                            [15.01, 21.85],
                            [18.00, 21.85],
                            [18.00, 34.72],
                            [13.50, 34.72],
                            [13.50, 31.72],
                            [15.01, 31.72],
                        ],
                    ],
                    "material": "plaster",
                }
            ],
            "railings": [
                {
                    "id": "ff-balcony-rail",
                    "points": [[3.0, 1.19], [13.63, 1.19]],
                    "height": 3.25,
                    "curbHeight": 0.75,
                    "style": "glass",
                },
                {
                    "id": "ff-void-rail",
                    "points": [
                        [3.01, 21.76],
                        [9.51, 21.76],
                        [10.51, 22.76],
                        [10.51, 30.71],
                        [9.51, 31.72],
                        [3.01, 31.72],
                    ],
                    "height": 3.2,
                    "curbHeight": 0.25,
                    "style": "glass",
                },
            ],
            "walls": [
                # Front Toilet North exterior wall (between 13.63 and West wall inner face 18.0)
                {
                    "id": "ff-front-wc-north",
                    "start": [13.63, 1.375],
                    "end": [18.0, 1.375],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [],
                },
                # Front Bedroom North wall (facing Balcony, between 3.0 and 13.63)
                {
                    "id": "ff-fb-north",
                    "start": [3.0, 4.875],
                    "end": [13.63, 4.875],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "D-ff-balc", "type": "frenchDoor", "offset": 2.13, "width": 6.38, "sill": 0.0, "height": 7.5, "swingDir": "in-double", "label": "Balcony French Doors"},
                    ],
                },
                # East outer wall (Front + Gallery up to East bay start y=38.72)
                {
                    "id": "ff-east-front",
                    "start": [2.625, 1.0],
                    "end": [2.625, 38.72],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-ff-fb-e", "type": "window", "offset": 8.67, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                        {"id": "W-ff-hall-e", "type": "window", "offset": 22.91, "width": 5.67, "sill": 2.0, "height": 6.0, "chajja": True},
                    ],
                },
                # East Bay Projection walls (clean butt joints at x=1.385 and x=3.0)
                {"id": "ff-bay-n", "start": [1.385, 38.9075], "end": [3.0, 38.9075], "thickness": 0.375, "exterior": True, "openings": []},
                {"id": "ff-bay-s", "start": [1.385, 45.2825], "end": [3.0, 45.2825], "thickness": 0.375, "exterior": True, "openings": []},
                {
                    "id": "ff-bay-e",
                    "start": [1.1975, 38.72],
                    "end": [1.1975, 45.47],
                    "thickness": 0.375,
                    "exterior": True,
                    "openings": [
                        {"id": "W-ff-bay", "type": "window", "offset": 0.38, "width": 6.0, "sill": 2.0, "height": 5.5, "chajja": True},
                    ],
                },
                # East outer wall (after East bay y=45.47 to rear y=49.85)
                {"id": "ff-east-rear", "start": [2.625, 45.47], "end": [2.625, 49.85], "thickness": 0.75, "exterior": True, "openings": []},
                # West outer wall (entire 1F length y=1.0..49.85)
                {
                    "id": "ff-west",
                    "start": [18.375, 1.0],
                    "end": [18.375, 49.85],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "V-ff-ft", "type": "ventilator", "offset": 1.17, "width": 2.0, "sill": 4.5, "height": 2.0, "chajja": True},
                        {"id": "W-ff-fdr", "type": "window", "offset": 11.89, "width": 1.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "W-ff-st1", "type": "window", "offset": 18.50, "width": 1.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "W-ff-st2", "type": "window", "offset": 31.39, "width": 1.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "V-ff-rt", "type": "ventilator", "offset": 34.73, "width": 2.0, "sill": 4.5, "height": 2.0, "chajja": True},
                    ],
                },
                # Rear South outer wall (butts cleanly between x=3.0 and x=18.0)
                {
                    "id": "ff-south",
                    "start": [3.0, 49.475],
                    "end": [18.0, 49.475],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-ff-rb", "type": "window", "offset": 7.80, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                    ],
                },
                # Front Bedroom South Wall
                {
                    "id": "ff-fb-south",
                    "start": [3.0, 18.565],
                    "end": [18.0, 18.565],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-ff-fb", "type": "door", "offset": 7.13, "width": 3.0, "sill": 0.0, "height": 7.0, "swingDir": "in-right", "label": "Front Bedroom Door"},
                    ],
                },
                # Front Bedroom / Dress & Toilet divider
                {
                    "id": "ff-fdr-div",
                    "start": [13.82, 1.75],
                    "end": [13.82, 18.375],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "O-ff-fdr", "type": "cased", "offset": 8.88, "width": 3.5, "sill": 0.0, "height": 7.2},
                    ],
                },
                # Front Dress / Front Toilet divider
                {
                    "id": "ff-ft-div",
                    "start": [14.01, 10.44],
                    "end": [18.0, 10.44],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-ff-ft", "type": "door", "offset": 0.0, "width": 2.5, "sill": 0.0, "height": 6.8, "swingDir": "in-left", "label": "Front Toilet Door"},
                    ],
                },
                # Rear Bedroom North Wall
                {
                    "id": "ff-rb-north",
                    "start": [3.0, 34.905],
                    "end": [18.0, 34.905],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-ff-rb", "type": "door", "offset": 7.13, "width": 3.0, "sill": 0.0, "height": 7.0, "swingDir": "in-right", "label": "Rear Bedroom Door"},
                    ],
                },
                # Rear Bedroom / Toilet & Dress divider
                {
                    "id": "ff-rdr-div",
                    "start": [13.82, 35.09],
                    "end": [13.82, 49.10],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "O-ff-rdr", "type": "cased", "offset": 7.88, "width": 3.0, "sill": 0.0, "height": 7.2},
                    ],
                },
                # Rear Toilet / Dress divider
                {
                    "id": "ff-rt-div",
                    "start": [14.01, 42.28],
                    "end": [18.0, 42.28],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-ff-rt", "type": "door", "offset": 0.0, "width": 2.5, "sill": 0.0, "height": 6.8, "swingDir": "in-left", "label": "Rear Toilet Door"},
                    ],
                },
            ],
            "rooms": [
                {"id": "ff-balcony", "name": "Front Balcony", "dims": "10'7.5\" × 3'6\"", "x0": 3.0, "y0": 1.19, "x1": 13.63, "y1": 4.5, "floorType": "woodDeck"},
                {"id": "ff-front-bed", "name": "Front Bedroom", "dims": "10'7.5\" × 13'1.5\"", "x0": 3.0, "y0": 5.25, "x1": 13.63, "y1": 18.38, "floorType": "wood"},
                {"id": "ff-front-dress", "name": "Front Dress", "dims": "4'0\" × 7'9\"", "x0": 14.01, "y0": 10.63, "x1": 18.0, "y1": 18.38, "floorType": "wood"},
                {"id": "ff-front-toilet", "name": "Front Toilet", "dims": "4'0\" × 8'6\"", "x0": 14.01, "y0": 1.75, "x1": 18.0, "y1": 10.25, "floorType": "mattTile"},
                {"id": "ff-gallery", "name": "Double-Height Gallery", "dims": "4'6\" corridor + 3'0\" walk", "x0": 10.51, "y0": 18.75, "x1": 15.01, "y1": 34.72, "floorType": "tile"},
                {"id": "ff-rear-bed", "name": "Rear Master Bedroom", "dims": "10'7.5\" × 14'0\"", "x0": 3.0, "y0": 35.09, "x1": 13.63, "y1": 49.10, "floorType": "wood"},
                {"id": "ff-rear-dress", "name": "Rear Dress", "dims": "4'0\" × 6'7.5\"", "x0": 14.01, "y0": 42.47, "x1": 18.0, "y1": 49.10, "floorType": "wood"},
                {"id": "ff-rear-toilet", "name": "Rear Toilet", "dims": "4'0\" × 6'0\"", "x0": 14.01, "y0": 35.09, "x1": 18.0, "y1": 42.09, "floorType": "mattTile"},
            ],
        },
        "second": {
            "label": "Second Floor",
            "areaSft": 428,
            "baseElevation": 22.5,
            "wallHeight": 10.0,
            "slabs": [
                {
                    "id": "sf-main-slab",
                    "elevation": 22.5,
                    "thickness": 0.5,
                    # Inset 0.06' inside exterior walls
                    "polygon": [
                        [2.31, 1.06],
                        [18.69, 1.06],
                        [18.69, 49.79],
                        [2.31, 49.79],
                        [2.31, 45.41],
                        [1.07, 45.41],
                        [1.07, 38.78],
                        [2.31, 38.78],
                    ],
                    "holes": [
                        [
                            [15.01, 21.85],
                            [18.00, 21.85],
                            [18.00, 34.72],
                            [13.50, 34.72],
                            [13.50, 31.72],
                            [15.01, 31.72],
                        ],
                    ],
                    "material": "plaster",
                },
            ],
            "railings": [
                # Open Terrace perimeter parapet (clean non-overlapping corner butt joints)
                {"id": "sf-terrace-parapet-n", "points": [[2.25, 1.19], [18.75, 1.19]], "height": 3.0, "curbHeight": 3.0, "style": "parapet"},
                {"id": "sf-terrace-parapet-e", "points": [[2.44, 1.38], [2.44, 34.34]], "height": 3.0, "curbHeight": 3.0, "style": "parapet"},
                {"id": "sf-terrace-parapet-w", "points": [[18.56, 1.38], [18.56, 18.0]], "height": 3.0, "curbHeight": 3.0, "style": "parapet"},
            ],
            "walls": [
                # Stair Hall East wall (y=18.0..34.72)
                {
                    "id": "sf-stair-east",
                    "start": [9.135, 18.0],
                    "end": [9.135, 34.72],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-sf-hall", "type": "window", "offset": 7.40, "width": 2.67, "sill": 2.5, "height": 4.5, "chajja": True},
                    ],
                },
                # Stair Hall North wall (butts cleanly between x=9.51 and x=18.0)
                {
                    "id": "sf-stair-north",
                    "start": [9.51, 18.375],
                    "end": [18.0, 18.375],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "D-sf-ter", "type": "door", "offset": 0.62, "width": 3.0, "sill": 0.0, "height": 7.0, "swingDir": "out-left", "label": "Terrace Door"},
                    ],
                },
                # East Bay Projection
                {"id": "sf-bay-n", "start": [1.385, 38.9075], "end": [3.0, 38.9075], "thickness": 0.375, "exterior": True, "openings": []},
                {"id": "sf-bay-s", "start": [1.385, 45.2825], "end": [3.0, 45.2825], "thickness": 0.375, "exterior": True, "openings": []},
                {
                    "id": "sf-bay-e",
                    "start": [1.1975, 38.72],
                    "end": [1.1975, 45.47],
                    "thickness": 0.375,
                    "exterior": True,
                    "openings": [
                        {"id": "W-sf-bay", "type": "window", "offset": 0.38, "width": 6.0, "sill": 2.0, "height": 5.5, "chajja": True},
                    ],
                },
                {"id": "sf-east-prebay", "start": [2.625, 34.34], "end": [2.625, 38.72], "thickness": 0.75, "exterior": True, "openings": []},
                {"id": "sf-east-postbay", "start": [2.625, 45.47], "end": [2.625, 49.85], "thickness": 0.75, "exterior": True, "openings": []},
                # West outer wall (y=18.0..49.85)
                {
                    "id": "sf-west",
                    "start": [18.375, 18.0],
                    "end": [18.375, 49.85],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-sf-st1", "type": "window", "offset": 1.50, "width": 1.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "W-sf-st2", "type": "window", "offset": 14.39, "width": 1.66, "sill": 3.0, "height": 4.0, "chajja": True},
                        {"id": "V-sf-rt", "type": "ventilator", "offset": 17.77, "width": 2.0, "sill": 4.5, "height": 2.0, "chajja": True},
                    ],
                },
                # Rear South outer wall (butts cleanly between x=3.0 and x=18.0)
                {
                    "id": "sf-south",
                    "start": [3.0, 49.475],
                    "end": [18.0, 49.475],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [
                        {"id": "W-sf-rb", "type": "window", "offset": 7.80, "width": 2.66, "sill": 2.5, "height": 4.5, "chajja": True},
                    ],
                },
                # Rear Bedroom North Wall (facing East terrace between x=3.0 and x=8.76)
                {
                    "id": "sf-rb-north-ext",
                    "start": [3.0, 34.7175],
                    "end": [8.76, 34.7175],
                    "thickness": 0.75,
                    "exterior": True,
                    "openings": [],
                },
                {
                    "id": "sf-rb-north-int",
                    "start": [9.51, 34.905],
                    "end": [18.0, 34.905],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-sf-rb", "type": "door", "offset": 0.62, "width": 3.0, "sill": 0.0, "height": 7.0, "swingDir": "in-right", "label": "2F Bedroom Door"},
                    ],
                },
                # Rear Bedroom / Toilet & Dress divider
                {
                    "id": "sf-rdr-div",
                    "start": [13.82, 35.09],
                    "end": [13.82, 49.10],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "O-sf-rdr", "type": "cased", "offset": 7.88, "width": 3.0, "sill": 0.0, "height": 7.2},
                    ],
                },
                # Rear Toilet / Dress divider
                {
                    "id": "sf-rt-div",
                    "start": [14.01, 42.28],
                    "end": [18.0, 42.28],
                    "thickness": 0.375,
                    "exterior": False,
                    "openings": [
                        {"id": "D-sf-rt", "type": "door", "offset": 0.0, "width": 2.5, "sill": 0.0, "height": 6.8, "swingDir": "in-left", "label": "2F Toilet Door"},
                    ],
                },
            ],
            "rooms": [
                {"id": "sf-terrace", "name": "Open Terrace", "dims": "16'6\" × 17'0\" + L-strip", "x0": 2.63, "y0": 1.38, "x1": 18.37, "y1": 18.0, "floorType": "terraceTile"},
                {"id": "sf-terrace-east", "name": "Terrace Side Strip", "dims": "6'1\" × 16'4\"", "x0": 2.63, "y0": 18.0, "x1": 8.76, "y1": 34.34, "floorType": "terraceTile"},
                {"id": "sf-stair-hall", "name": "Stair Lobby", "dims": "5'6\" × 16'0\"", "x0": 9.51, "y0": 18.75, "x1": 15.01, "y1": 34.72, "floorType": "tile"},
                {"id": "sf-rear-bed", "name": "2F Penthouse Bedroom", "dims": "10'7.5\" × 14'0\"", "x0": 3.0, "y0": 35.09, "x1": 13.63, "y1": 49.10, "floorType": "wood"},
                {"id": "sf-rear-dress", "name": "2F Dress", "dims": "4'0\" × 6'7.5\"", "x0": 14.01, "y0": 42.47, "x1": 18.0, "y1": 49.10, "floorType": "wood"},
                {"id": "sf-rear-toilet", "name": "2F Toilet", "dims": "4'0\" × 6'0\"", "x0": 14.01, "y0": 35.09, "x1": 18.0, "y1": 42.09, "floorType": "mattTile"},
            ],
        },
        "roof": {
            "label": "Roof & Pergola",
            "baseElevation": 32.5,
            "slabs": [
                {
                    "id": "roof-main",
                    "elevation": 32.5,
                    "thickness": 0.5,
                    "polygon": [
                        [8.82, 18.06],
                        [18.69, 18.06],
                        [18.69, 49.79],
                        [2.31, 49.79],
                        [2.31, 45.41],
                        [1.07, 45.41],
                        [1.07, 38.78],
                        [2.31, 38.78],
                        [2.31, 34.40],
                        [8.82, 34.40],
                    ],
                    "material": "plaster",
                }
            ],
            "parapet": [
                [8.95, 18.19],
                [18.56, 18.19],
                [18.56, 49.66],
                [2.44, 49.66],
                [2.44, 45.28],
                [1.20, 45.28],
                [1.20, 38.91],
                [2.44, 38.91],
                [2.44, 34.53],
                [8.95, 34.53],
            ],
        },
    },
    "stairs": [
        {
            "id": "stair-gf-1f",
            "fromElevation": 2.0,
            "toElevation": 12.5,
            "width": 3.0,
            "entryX": 13.5,
            "wallX": 18.0,
            "southY": 34.72,
            "northY": 18.75,
            "straightStartY": 31.72,
            "straightEndY": 21.96,
            "numStraightTreads": 13,
            "hasTopSteps": True,
        },
        {
            "id": "stair-1f-2f",
            "fromElevation": 12.5,
            "toElevation": 22.5,
            "width": 3.0,
            "entryX": 13.5,
            "wallX": 18.0,
            "southY": 34.72,
            "northY": 18.75,
            "straightStartY": 31.72,
            "straightEndY": 21.96,
            "numStraightTreads": 13,
            "hasTopSteps": True,
        },
    ],
}

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(SPEC, f, indent=2)

print(f"Wrote {OUT_PATH} successfully.")
