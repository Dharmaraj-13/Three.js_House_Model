import * as THREE from 'three';
import { OpeningSpec, WallSpec } from '../types/architecture';

export const FT_TO_M = 0.3048;
export const PLOT_HALF_W_FT = 10.5;
export const PLOT_HALF_D_FT = 26.5;

/**
 * Maps architectural blueprint coordinates (feet):
 *   xFt: 0 (East/Left) -> 21 (West/Right)
 *   yFt: 0 (North/Road) -> 53 (South/Rear)
 *   elevFt: 0 (Road) upward
 * into right-handed Three.js world space (meters):
 *   +X = East, -X = West
 *   +Y = Up
 *   -Z = North (Road), +Z = South (Rear)
 */
export function toThree(xFt: number, elevFt: number, yFt: number): [number, number, number] {
  return [
    (PLOT_HALF_W_FT - xFt) * FT_TO_M,
    elevFt * FT_TO_M,
    (yFt - PLOT_HALF_D_FT) * FT_TO_M,
  ];
}

export function toThreeXZ(xFt: number, yFt: number): [number, number] {
  return [(PLOT_HALF_W_FT - xFt) * FT_TO_M, (yFt - PLOT_HALF_D_FT) * FT_TO_M];
}

/**
 * 2D Shape coordinate for ExtrudeGeometry rotated by rx = -Math.PI / 2:
 *   (sx, sy, sz) -> (sx, sz, -sy)
 */
function toShapePoint(xFt: number, yFt: number): THREE.Vector2 {
  return new THREE.Vector2(
    (PLOT_HALF_W_FT - xFt) * FT_TO_M,
    (PLOT_HALF_D_FT - yFt) * FT_TO_M,
  );
}

/**
 * Builds an extruded horizontal slab from blueprint (xFt, yFt) polygons and holes.
 * The top surface lies at y = 0 in local mesh space (so set mesh position.y = elev * FT_TO_M).
 */
export function createSlabGeometry(
  polygon: [number, number][],
  thicknessFt: number,
  holes: [number, number][][] = [],
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  polygon.forEach(([x, y], idx) => {
    const pt = toShapePoint(x, y);
    if (idx === 0) shape.moveTo(pt.x, pt.y);
    else shape.lineTo(pt.x, pt.y);
  });
  shape.closePath();

  for (const holePoly of holes) {
    const path = new THREE.Path();
    holePoly.forEach(([x, y], idx) => {
      const pt = toShapePoint(x, y);
      if (idx === 0) path.moveTo(pt.x, pt.y);
      else path.lineTo(pt.x, pt.y);
    });
    path.closePath();
    shape.holes.push(path);
  }

  const depthM = thicknessFt * FT_TO_M;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depthM,
    bevelEnabled: false,
    curveSegments: 8,
  });
  // Rotate so extrusion axis (+Z) points +Y, then shift down so top is at local y=0
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, -depthM, 0);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a wall geometry with true rectangular openings:
 * - Floor-level openings (sill <= 0.01) notch cleanly out of the outer perimeter
 *   so doorways have zero bottom strip and clean Earcut triangulation.
 * - Elevated openings (windows, ventilators) are punched as interior holes.
 * Local coordinates:
 *   X: 0 -> wallLengthM along direction (start -> end)
 *   Y: 0 -> wallHeightM upward
 *   Z: -thicknessM/2 -> +thicknessM/2
 */
export function createWallGeometry(wall: WallSpec, wallHeightFt: number): THREE.ExtrudeGeometry {
  const [sx, sz] = toThreeXZ(wall.start[0], wall.start[1]);
  const [ex, ez] = toThreeXZ(wall.end[0], wall.end[1]);
  const lengthM = Math.hypot(ex - sx, ez - sz);
  const heightM = wallHeightFt * FT_TO_M;
  const thickM = wall.thickness * FT_TO_M;

  const sortedFloorOpenings: OpeningSpec[] = wall.openings
    .filter((o) => o.sill <= 0.02)
    .slice()
    .sort((a, b) => a.offset - b.offset);

  const shape = new THREE.Shape();
  let cursorM = 0;
  let started = false;

  for (const op of sortedFloorOpenings) {
    const rawStartM = op.offset * FT_TO_M;
    const rawEndM = (op.offset + op.width) * FT_TO_M;
    const opStartM = rawStartM <= 0.015 ? 0 : rawStartM;
    const opEndM = rawEndM >= lengthM - 0.015 ? lengthM : rawEndM;
    const opTopM = Math.min(heightM - 0.02, op.height * FT_TO_M);
    if (opEndM <= opStartM) continue;

    if (!started) {
      if (opStartM === 0) {
        shape.moveTo(0, opTopM);
      } else {
        shape.moveTo(0, 0);
        shape.lineTo(opStartM, 0);
        shape.lineTo(opStartM, opTopM);
      }
      started = true;
    } else {
      if (opStartM > cursorM) {
        shape.lineTo(opStartM, 0);
      }
      shape.lineTo(opStartM, opTopM);
    }

    shape.lineTo(opEndM, opTopM);
    if (opEndM < lengthM) {
      shape.lineTo(opEndM, 0);
    }
    cursorM = opEndM;
  }

  if (!started) {
    shape.moveTo(0, 0);
    shape.lineTo(lengthM, 0);
  } else if (cursorM < lengthM) {
    shape.lineTo(lengthM, 0);
  }

  shape.lineTo(lengthM, heightM);
  shape.lineTo(0, heightM);
  shape.closePath();

  // Elevated openings (windows / ventilators)
  for (const op of wall.openings) {
    if (op.sill <= 0.02) continue;
    const x0 = Math.max(0.02, op.offset * FT_TO_M);
    const x1 = Math.min(lengthM - 0.02, (op.offset + op.width) * FT_TO_M);
    const y0 = Math.max(0.02, op.sill * FT_TO_M);
    const y1 = Math.min(heightM - 0.02, (op.sill + op.height) * FT_TO_M);
    if (x1 <= x0 || y1 <= y0) continue;

    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x1, y0);
    hole.lineTo(x1, y1);
    hole.lineTo(x0, y1);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickM,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -thickM / 2);
  geom.computeVertexNormals();
  return geom;
}

export function getWallTransform(wall: WallSpec, baseElevFt: number) {
  const [sx, sz] = toThreeXZ(wall.start[0], wall.start[1]);
  const [ex, ez] = toThreeXZ(wall.end[0], wall.end[1]);
  const dx = ex - sx;
  const dz = ez - sz;
  const lengthM = Math.hypot(dx, dz);
  const angleY = Math.atan2(-dz, dx);
  return {
    position: [sx, baseElevFt * FT_TO_M, sz] as [number, number, number],
    rotationY: angleY,
    lengthM,
  };
}

export function createWorldPlaneGeometry(widthM: number, heightM: number): THREE.PlaneGeometry {
  const geom = new THREE.PlaneGeometry(widthM, heightM);
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * widthM, uv.getY(i) * heightM);
  }
  uv.needsUpdate = true;
  return geom;
}

export function createWorldBoxGeometry(wM: number, hM: number, dM: number): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(wM, hM, dM);
  const uv = geom.attributes.uv;
  // BoxGeometry face order: +X(d,h), -X(d,h), +Y(w,d), -Y(w,d), +Z(w,h), -Z(w,h)
  const dims: [number, number][] = [
    [dM, hM],
    [dM, hM],
    [wM, dM],
    [wM, dM],
    [wM, hM],
    [wM, hM],
  ];
  for (let f = 0; f < 6; f++) {
    const [sx, sy] = dims[f];
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * sx, uv.getY(idx) * sy);
    }
  }
  uv.needsUpdate = true;
  return geom;
}

export function formatFeetInches(meters: number): string {
  const totalInches = meters / (FT_TO_M / 12);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches - feet * 12;
  return `${feet}'-${inches.toFixed(1)}" (${meters.toFixed(2)} m)`;
}
