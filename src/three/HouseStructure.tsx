import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  ColumnSpec,
  FloorKey,
  HouseSpec,
  LightingMode,
  RoomSelection,
  RoomSpec,
  SlabSpec,
  WallSpec,
} from '../types/architecture';
import {
  FT_TO_M,
  createSlabGeometry,
  createWallGeometry,
  createWorldBoxGeometry,
  createWorldPlaneGeometry,
  getWallTransform,
  toThree,
  toThreeXZ,
} from './geometryUtils';
import { MaterialLibrary } from './materials';
import { ArchitecturalRailing, WallOpenings } from './Openings';
import { StairFlight } from './StaircaseBuilder';

interface HouseStructureProps {
  spec: HouseSpec;
  mats: MaterialLibrary;
  visibleFloors: Record<FloorKey | 'roof', boolean>;
  showColumnsHighlight: boolean;
  showPlotBounds: boolean;
  explodeGap: number;
  lightingMode: LightingMode;
  openDoors: Set<string>;
  onToggleDoor: (id: string) => void;
  onSelectRoom: (sel: RoomSelection) => void;
}

const SlabMesh: React.FC<{ slab: SlabSpec; mats: MaterialLibrary }> = ({ slab, mats }) => {
  const geom = useMemo(
    () => createSlabGeometry(slab.polygon, slab.thickness, slab.holes || []),
    [slab],
  );
  const mat =
    slab.material === 'paver'
      ? mats.paver
      : slab.material === 'wood'
        ? mats.wood
        : slab.material === 'terraceTile'
          ? mats.terraceTile
          : slab.material === 'plaster'
            ? mats.extPlaster
            : mats.tile;

  return (
    <mesh
      geometry={geom}
      position={[0, slab.elevation * FT_TO_M, 0]}
      material={mat}
      castShadow
      receiveShadow
    />
  );
};

const WallMesh: React.FC<{
  wall: WallSpec;
  baseElevFt: number;
  heightFt: number;
  mats: MaterialLibrary;
  openDoors: Set<string>;
  onToggleDoor: (id: string) => void;
}> = ({ wall, baseElevFt, heightFt, mats, openDoors, onToggleDoor }) => {
  const geom = useMemo(() => createWallGeometry(wall, heightFt), [wall, heightFt]);
  const tx = useMemo(() => getWallTransform(wall, baseElevFt), [wall, baseElevFt]);
  const isAccent = wall.id === 'ff-front-wc-north';

  return (
    <group>
      <mesh
        geometry={geom}
        position={tx.position}
        rotation={[0, tx.rotationY, 0]}
        material={isAccent ? mats.extAccent : wall.exterior ? mats.extPlaster : mats.intWall}
        castShadow
        receiveShadow
      />
      <WallOpenings
        wall={wall}
        baseElevFt={baseElevFt}
        mats={mats}
        openDoors={openDoors}
        onToggleDoor={onToggleDoor}
      />
    </group>
  );
};

const COLUMN_HIGHLIGHT_MAT = new THREE.MeshStandardMaterial({
  color: '#ef4444',
  roughness: 0.4,
  emissive: '#991b1b',
  emissiveIntensity: 0.4,
});

const ColumnMesh: React.FC<{
  col: ColumnSpec;
  yStartFt: number;
  yEndFt: number;
  mats: MaterialLibrary;
  highlight: boolean;
  freestanding?: boolean;
}> = ({ col, yStartFt, yEndFt, mats, highlight, freestanding = false }) => {
  const cxFt = (col.x0 + col.x1) / 2;
  const cyFt = (col.y0 + col.y1) / 2;
  const wM = (col.x1 - col.x0) * FT_TO_M;
  const dM = (col.y1 - col.y0) * FT_TO_M;
  const hM = (yEndFt - yStartFt) * FT_TO_M;
  const pos = toThree(cxFt, (yStartFt + yEndFt) / 2, cyFt);

  // Inset embedded columns inside walls so they never Z-fight with wall plaster,
  // while keeping freestanding parking pillars exact 12"x9" and highlighted columns proud.
  const pad = highlight ? 0.016 : freestanding ? 0 : -0.028;

  return (
    <mesh
      position={pos}
      material={highlight ? COLUMN_HIGHLIGHT_MAT : mats.extPlaster}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[wM + pad, hM - (highlight ? 0 : 0.02), dM + pad]} />
    </mesh>
  );
};

const RoomFloorOverlay: React.FC<{
  room: RoomSpec;
  floorLabel: string;
  elevFt: number;
  mats: MaterialLibrary;
  onSelect: (sel: RoomSelection) => void;
}> = ({ room, floorLabel, elevFt, mats, onSelect }) => {
  const wM = (room.x1 - room.x0) * FT_TO_M;
  const dM = (room.y1 - room.y0) * FT_TO_M;
  const planeGeom = useMemo(() => createWorldPlaneGeometry(wM, dM), [wM, dM]);
  const pos = toThree((room.x0 + room.x1) / 2, elevFt + 0.032, (room.y0 + room.y1) / 2);
  const mat =
    room.floorType === 'wood' || room.floorType === 'woodDeck'
      ? mats.wood
      : room.floorType === 'mattTile'
        ? mats.mattTile
        : room.floorType === 'terraceTile'
          ? mats.terraceTile
          : room.floorType === 'paver'
            ? mats.paver
            : mats.tile;

  return (
    <mesh
      geometry={planeGeom}
      position={pos}
      rotation={[-Math.PI / 2, 0, 0]}
      material={mat}
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        onSelect({ floor: floorLabel, room });
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    />
  );
};

/**
 * Dropped gypsum POP perimeter false ceiling with warm cove LED strip & recessed spot pucks.
 */
const FalseCeiling: React.FC<{
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  ceilingElevFt: number;
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ x0, y0, x1, y1, ceilingElevFt, mats, lightsOn }) => {
  const wFt = x1 - x0;
  const dFt = y1 - y0;
  const border = 1.4;
  const dropFt = 0.35;
  const cy = ceilingElevFt - dropFt / 2;

  return (
    <group>
      {/* 4 peripheral dropped gypsum soffit bands */}
      <mesh position={toThree((x0 + x1) / 2, cy, y0 + border / 2)} material={mats.ceiling} receiveShadow>
        <boxGeometry args={[wFt * FT_TO_M, dropFt * FT_TO_M, border * FT_TO_M]} />
      </mesh>
      <mesh position={toThree((x0 + x1) / 2, cy, y1 - border / 2)} material={mats.ceiling} receiveShadow>
        <boxGeometry args={[wFt * FT_TO_M, dropFt * FT_TO_M, border * FT_TO_M]} />
      </mesh>
      <mesh position={toThree(x0 + border / 2, cy, (y0 + y1) / 2)} material={mats.ceiling} receiveShadow>
        <boxGeometry args={[border * FT_TO_M, dropFt * FT_TO_M, (dFt - border * 2) * FT_TO_M]} />
      </mesh>
      <mesh position={toThree(x1 - border / 2, cy, (y0 + y1) / 2)} material={mats.ceiling} receiveShadow>
        <boxGeometry args={[border * FT_TO_M, dropFt * FT_TO_M, (dFt - border * 2) * FT_TO_M]} />
      </mesh>

      {/* Recessed warm LED cove glow strip inside tray */}
      {lightsOn && (
        <group>
          <mesh position={toThree((x0 + x1) / 2, ceilingElevFt - 0.14, y0 + border + 0.04)} material={mats.coveGlow}>
            <boxGeometry args={[(wFt - border * 2) * FT_TO_M, 0.03, 0.03]} />
          </mesh>
          <mesh position={toThree((x0 + x1) / 2, ceilingElevFt - 0.14, y1 - border - 0.04)} material={mats.coveGlow}>
            <boxGeometry args={[(wFt - border * 2) * FT_TO_M, 0.03, 0.03]} />
          </mesh>
        </group>
      )}

      {/* 4 corner recessed circular LED downlight pucks */}
      {[
        [x0 + border * 0.5, y0 + border * 0.5],
        [x1 - border * 0.5, y0 + border * 0.5],
        [x0 + border * 0.5, y1 - border * 0.5],
        [x1 - border * 0.5, y1 - border * 0.5],
      ].map(([px, py], i) => (
        <mesh
          key={i}
          position={toThree(px, ceilingElevFt - dropFt - 0.005, py)}
          material={lightsOn ? mats.emissiveWarm : mats.ceiling}
        >
          <cylinderGeometry args={[0.06, 0.06, 0.015, 14]} />
        </mesh>
      ))}
    </group>
  );
};

const WallSconce: React.FC<{
  position: [number, number, number];
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ position, mats, lightsOn }) => (
  <group position={position}>
    <mesh material={mats.darkMetal} castShadow>
      <boxGeometry args={[0.09, 0.24, 0.09]} />
    </mesh>
    <mesh position={[0, 0.125, 0]} material={lightsOn ? mats.emissiveWarm : mats.frostedGlass}>
      <cylinderGeometry args={[0.038, 0.038, 0.02, 12]} />
    </mesh>
    <mesh position={[0, -0.125, 0]} material={lightsOn ? mats.emissiveWarm : mats.frostedGlass}>
      <cylinderGeometry args={[0.038, 0.038, 0.02, 12]} />
    </mesh>
  </group>
);

const StreetTree: React.FC<{ position: [number, number, number]; scale?: number; mats: MaterialLibrary }> = ({
  position,
  scale = 1,
  mats,
}) => (
  <group position={position} scale={scale}>
    {/* Trunk + fork */}
    <mesh position={[0, 1.0, 0]} material={mats.woodDark} castShadow>
      <cylinderGeometry args={[0.08, 0.14, 2.0, 10]} />
    </mesh>
    <mesh position={[0.25, 1.95, 0.1]} rotation={[0.15, 0, -0.45]} material={mats.woodDark} castShadow>
      <cylinderGeometry args={[0.04, 0.07, 1.0, 8]} />
    </mesh>
    <mesh position={[-0.22, 1.9, -0.12]} rotation={[-0.15, 0, 0.42]} material={mats.woodDark} castShadow>
      <cylinderGeometry args={[0.04, 0.07, 0.95, 8]} />
    </mesh>
    {/* Organic layered canopy */}
    {[
      [0, 2.85, 0, 0.85],
      [0.55, 2.55, 0.25, 0.65],
      [-0.52, 2.5, -0.25, 0.62],
      [0.15, 2.6, -0.52, 0.58],
      [-0.2, 2.7, 0.48, 0.58],
      [0, 3.35, 0.08, 0.54],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} material={i % 2 === 0 ? mats.foliage : mats.grass} castShadow receiveShadow>
        <icosahedronGeometry args={[r, 1]} />
      </mesh>
    ))}
  </group>
);

export const HouseStructure: React.FC<HouseStructureProps> = ({
  spec,
  mats,
  visibleFloors,
  showColumnsHighlight,
  showPlotBounds,
  explodeGap,
  lightingMode,
  openDoors,
  onToggleDoor,
  onSelectRoom,
}) => {
  const lightsOn = lightingMode === 'sunset' || lightingMode === 'night';
  const plotGroundGeom = useMemo(
    () => createSlabGeometry(spec.meta.plot.polygon, 0.4),
    [spec.meta.plot.polygon],
  );
  const innerLawnGeom = useMemo(
    () =>
      createSlabGeometry(
        [
          [0.45, 0.55],
          [20.55, 0.55],
          [20.55, 50.05],
          [0.45, 52.55],
        ],
        0.35,
      ),
    [],
  );
  const roofParapetShape = useMemo(() => spec.floors.roof.parapet.map((p) => p), [spec.floors.roof.parapet]);

  const outerGroundGeom = useMemo(() => createWorldPlaneGeometry(140, 140), []);
  const roadGeom = useMemo(() => createWorldPlaneGeometry(76, 21 * FT_TO_M), []);
  const sidewalkGeom = useMemo(() => createWorldBoxGeometry(76, 0.08, 3.0 * FT_TO_M), []);
  const curbGeom = useMemo(() => createWorldBoxGeometry(76, 0.12, 0.4 * FT_TO_M), []);

  const exp1 = explodeGap * 1;
  const exp2 = explodeGap * 2;
  const expR = explodeGap * 3;

  const [swX, swZ] = toThreeXZ(21.0, 50.5);
  const [seX, seZ] = toThreeXZ(0.0, 53.0);
  const rearLen = Math.hypot(swX - seX, swZ - seZ);
  const rearAngle = Math.atan2(-(swZ - seZ), swX - seX);

  return (
    <group name="AvinashHouseRoot">
      {/* ==================== SITE, ROAD, NEIGHBORS & COMPOUND WALL ==================== */}
      <group name="SiteContext">
        <mesh geometry={outerGroundGeom} position={[0, -0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.concrete} receiveShadow />

        {/* 21'-0" North Road + Footpath Apron */}
        <mesh geometry={roadGeom} position={[0, -0.02, toThreeXZ(10.5, -13.5)[1]]} rotation={[-Math.PI / 2, 0, 0]} material={mats.asphalt} receiveShadow />
        {[-24, -18, -12, -6, 0, 6, 12, 18, 24].map((rx) => (
          <mesh key={rx} position={[rx, 0.005, toThreeXZ(10.5, -13.5)[1]]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 0.14]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
          </mesh>
        ))}
        {/* Sidewalk Paver Strip (y = -3.0..0.0) */}
        <mesh geometry={sidewalkGeom} position={[0, 0.02, toThreeXZ(10.5, -1.5)[1]]} material={mats.paver} receiveShadow />
        <mesh geometry={curbGeom} position={[0, 0.04, toThreeXZ(10.5, -3.1)[1]]} material={mats.concrete} receiveShadow />

        {/* Street Trees & Compound Edge Shrubs */}
        <StreetTree position={toThree(-6.5, 0.04, -1.6)} scale={1.05} mats={mats} />
        <StreetTree position={toThree(28.0, 0.04, -1.6)} scale={0.95} mats={mats} />
        {/* Streetlamp outside plot */}
        <group position={toThree(-3.2, 0, -2.5)}>
          <mesh position={[0, 2.2, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.045, 0.07, 4.4, 10]} />
          </mesh>
          <mesh position={[0.25, 4.35, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.55, 0.06, 0.16]} />
          </mesh>
          <mesh position={[0.4, 4.31, 0]} material={lightsOn ? mats.emissiveWarm : mats.frostedGlass}>
            <boxGeometry args={[0.26, 0.02, 0.12]} />
          </mesh>
        </group>

        {/* Plot Base Lawn / Perimeter Garden (inset cleanly inside compound walls) */}
        <mesh geometry={innerLawnGeom} position={[0, 0.04, 0]} material={mats.grass} receiveShadow />

        {/* Driveway Ramp (Road y=-0.6' to Parking y=3.0', 0 -> 0.75') */}
        <mesh
          position={[toThreeXZ(10.5, 1.2)[0], 0.375 * FT_TO_M - 0.055, toThreeXZ(10.5, 1.2)[1]]}
          rotation={[-Math.atan2(0.75, 3.6), 0, 0]}
          material={mats.paver}
          receiveShadow
        >
          <boxGeometry args={[16.5 * FT_TO_M, 0.11, 3.8 * FT_TO_M]} />
        </mesh>

        {/* Compound Walls (clean non-overlapping butt joints) */}
        <mesh position={[toThreeXZ(0.2, 26.75)[0], 2.5 * FT_TO_M, toThreeXZ(0.2, 26.75)[1]]} material={mats.extPlaster} castShadow receiveShadow>
          <boxGeometry args={[0.4 * FT_TO_M, 5.0 * FT_TO_M, 52.1 * FT_TO_M]} />
        </mesh>
        <mesh position={[toThreeXZ(20.8, 25.5)[0], 2.5 * FT_TO_M, toThreeXZ(20.8, 25.5)[1]]} material={mats.extPlaster} castShadow receiveShadow>
          <boxGeometry args={[0.4 * FT_TO_M, 5.0 * FT_TO_M, 49.6 * FT_TO_M]} />
        </mesh>
        <mesh
          position={[(swX + seX) / 2, 2.5 * FT_TO_M, (swZ + seZ) / 2 - 0.04]}
          rotation={[0, rearAngle, 0]}
          material={mats.extPlaster}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[rearLen - 0.25, 5.0 * FT_TO_M, 0.4 * FT_TO_M]} />
        </mesh>
        {/* Front Compound Piers with Coping + Sconce Lanterns */}
        {[0.4, 3.2, 18.2, 20.6].map((px, i) => (
          <group key={i} position={[toThreeXZ(px, 0.35)[0], 2.75 * FT_TO_M, toThreeXZ(px, 0.35)[1]]}>
            <mesh material={mats.extAccent} castShadow receiveShadow>
              <boxGeometry args={[0.85 * FT_TO_M, 5.5 * FT_TO_M, 0.85 * FT_TO_M]} />
            </mesh>
            <mesh position={[0, 2.8 * FT_TO_M, 0]} material={mats.granite} castShadow>
              <boxGeometry args={[1.0 * FT_TO_M, 0.12 * FT_TO_M, 1.0 * FT_TO_M]} />
            </mesh>
            {(i === 1 || i === 2) && (
              <WallSconce position={[0, 0.35, -0.18]} mats={mats} lightsOn={lightsOn} />
            )}
          </group>
        ))}
        <mesh position={[toThreeXZ(1.8, 0.35)[0], 2.4 * FT_TO_M, toThreeXZ(1.8, 0.35)[1]]} material={mats.extPlaster} castShadow>
          <boxGeometry args={[2.4 * FT_TO_M, 4.8 * FT_TO_M, 0.4 * FT_TO_M]} />
        </mesh>
        <mesh position={[toThreeXZ(19.4, 0.35)[0], 2.4 * FT_TO_M, toThreeXZ(19.4, 0.35)[1]]} material={mats.extPlaster} castShadow>
          <boxGeometry args={[2.0 * FT_TO_M, 4.8 * FT_TO_M, 0.4 * FT_TO_M]} />
        </mesh>

        {/* Two-Leaf Telescopic Sliding Gate (parked open on East half x=3.70..9.85, leaving 7'-11" West driveway aligned with Swift bay) */}
        <group name="TelescopicDrivewayGate">
          {[
            { cx: 6.775, cz: 0.32, w: 6.15 },
            { cx: 6.9, cz: 0.58, w: 5.9 },
          ].map((leaf, li) => (
            <group key={li} position={[toThreeXZ(leaf.cx, leaf.cz)[0], 2.3 * FT_TO_M, toThreeXZ(leaf.cx, leaf.cz)[1]]}>
              <mesh material={mats.darkMetal} castShadow>
                <boxGeometry args={[leaf.w * FT_TO_M, 4.4 * FT_TO_M, 0.048]} />
              </mesh>
              {Array.from({ length: 8 }).map((_, i) => (
                <mesh key={i} position={[(-leaf.w / 2 + 0.45 + i * 0.74) * FT_TO_M, 0, -0.028]} material={mats.wood} castShadow>
                  <boxGeometry args={[0.36 * FT_TO_M, 4.0 * FT_TO_M, 0.022]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Site Utilities: Bore Well, Flush Sump & Septic Tank Inspection Slabs */}
        <group position={toThree(spec.site.boreWell.x, 0.25, spec.site.boreWell.y)}>
          <mesh material={mats.concrete} castShadow>
            <cylinderGeometry args={[0.55 * FT_TO_M, 0.55 * FT_TO_M, 0.5 * FT_TO_M, 16]} />
          </mesh>
          <mesh position={[0, 0.28 * FT_TO_M, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.25 * FT_TO_M, 0.25 * FT_TO_M, 0.1 * FT_TO_M, 16]} />
          </mesh>
        </group>
        <mesh
          position={toThree((spec.site.sump.x0 + spec.site.sump.x1) / 2, 0.758, (spec.site.sump.y0 + spec.site.sump.y1) / 2)}
          material={mats.concrete}
          receiveShadow
        >
          <boxGeometry args={[(spec.site.sump.x1 - spec.site.sump.x0) * FT_TO_M, 0.03 * FT_TO_M, (spec.site.sump.y1 - spec.site.sump.y0) * FT_TO_M]} />
        </mesh>
        <mesh
          position={toThree((spec.site.sump.x0 + spec.site.sump.x1) / 2, 0.774, (spec.site.sump.y0 + spec.site.sump.y1) / 2)}
          material={mats.brushedSteel}
        >
          <boxGeometry args={[1.5 * FT_TO_M, 0.015, 1.5 * FT_TO_M]} />
        </mesh>
        <mesh
          position={toThree((spec.site.septicTank.x0 + spec.site.septicTank.x1) / 2, 0.758, (spec.site.septicTank.y0 + spec.site.septicTank.y1) / 2)}
          material={mats.concrete}
          receiveShadow
        >
          <boxGeometry args={[(spec.site.septicTank.x1 - spec.site.septicTank.x0) * FT_TO_M, 0.03 * FT_TO_M, (spec.site.septicTank.y1 - spec.site.septicTank.y0) * FT_TO_M]} />
        </mesh>

        {/* Front Entry Granite Steps */}
        {[0, 1].map((sIdx) => (
          <mesh
            key={sIdx}
            position={toThree(5.75, 0.75 + (sIdx + 0.5) * 0.42, 17.5 - sIdx * 0.8)}
            material={mats.granite}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[4.2 * FT_TO_M, 0.42 * FT_TO_M, 1.0 * FT_TO_M]} />
          </mesh>
        ))}

        {/* Rainwater Downpipes at rear corners */}
        {[2.15, 18.85].map((rx, i) => (
          <mesh key={i} position={toThree(rx, 17.0, 47.7)} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 31.0 * FT_TO_M, 10]} />
          </mesh>
        ))}

        {showPlotBounds && (
          <lineSegments position={[0, 0.08, 0]}>
            <edgesGeometry args={[plotGroundGeom]} />
            <lineBasicMaterial color="#38bdf8" />
          </lineSegments>
        )}
      </group>

      {/* ==================== GROUND FLOOR ==================== */}
      {visibleFloors.ground && (
        <group name="GroundFloor">
          {spec.floors.ground.slabs.map((slab) => (
            <SlabMesh key={slab.id} slab={slab} mats={mats} />
          ))}
          {spec.floors.ground.rooms.map((r) => (
            <RoomFloorOverlay
              key={r.id}
              room={r}
              floorLabel="Ground Floor"
              elevFt={r.id === 'gf-parking' ? 0.75 : 2.0}
              mats={mats}
              onSelect={onSelectRoom}
            />
          ))}
          {spec.floors.ground.walls.map((w) => (
            <WallMesh
              key={w.id}
              wall={w}
              baseElevFt={spec.floors.ground.baseElevation}
              heightFt={spec.floors.ground.wallHeight}
              mats={mats}
              openDoors={openDoors}
              onToggleDoor={onToggleDoor}
            />
          ))}
          {spec.columns
            .filter((c) => c.floors.includes('ground'))
            .map((col) => {
              const isFrontFree = col.y0 < 10;
              return (
                <ColumnMesh
                  key={`gf-${col.id}`}
                  col={col}
                  yStartFt={isFrontFree ? 0.75 : 2.0}
                  yEndFt={isFrontFree ? 12.0 : 12.5}
                  mats={mats}
                  highlight={showColumnsHighlight}
                  freestanding={isFrontFree}
                />
              );
            })}

          {/* Under-Cantilever Teak Wood Ceiling Soffit + Recessed LED Puck Lights above Car Parking */}
          <mesh position={toThree(10.5, 11.96, 2.8)} material={mats.woodDark} castShadow receiveShadow>
            <boxGeometry args={[16.3 * FT_TO_M, 0.04, 3.4 * FT_TO_M]} />
          </mesh>
          {[4.5, 8.5, 12.5, 16.5].map((lx, i) => (
            <mesh
              key={i}
              position={toThree(lx, 11.93, 2.6)}
              material={lightsOn ? mats.emissiveWarm : mats.ceiling}
            >
              <cylinderGeometry args={[0.06, 0.06, 0.02, 12]} />
            </mesh>
          ))}
          {/* Main Entrance Wall Sconce */}
          <WallSconce position={toThree(3.5, 7.6, 17.9)} mats={mats} lightsOn={lightsOn} />

          {/* Kitchen False Ceiling */}
          <FalseCeiling x0={3.0} y0={35.1} x1={18.0} y1={47.0} ceilingElevFt={12.0} mats={mats} lightsOn={lightsOn} />

          <StairFlight stair={spec.stairs[0]} mats={mats} />
        </group>
      )}

      {/* ==================== FIRST FLOOR ==================== */}
      {visibleFloors.first && (
        <group name="FirstFloor" position={[0, exp1, 0]}>
          {spec.floors.first.slabs.map((slab) => (
            <SlabMesh key={slab.id} slab={slab} mats={mats} />
          ))}
          {spec.floors.first.rooms.map((r) => (
            <RoomFloorOverlay
              key={r.id}
              room={r}
              floorLabel="First Floor"
              elevFt={12.5}
              mats={mats}
              onSelect={onSelectRoom}
            />
          ))}
          {spec.floors.first.walls.map((w) => (
            <WallMesh
              key={w.id}
              wall={w}
              baseElevFt={spec.floors.first.baseElevation}
              heightFt={spec.floors.first.wallHeight}
              mats={mats}
              openDoors={openDoors}
              onToggleDoor={onToggleDoor}
            />
          ))}
          {spec.floors.first.railings?.map((r) => (
            <ArchitecturalRailing key={r.id} railing={r} baseElevFt={12.5} mats={mats} />
          ))}
          {spec.columns
            .filter((c) => c.floors.includes('first'))
            .map((col) => (
              <ColumnMesh
                key={`ff-${col.id}`}
                col={col}
                yStartFt={12.5}
                yEndFt={22.5}
                mats={mats}
                highlight={showColumnsHighlight}
              />
            ))}

          {/* Architectural Front Slab-Edge Trim & Balcony Box Frame */}
          <mesh position={toThree(10.5, 12.25, 0.99)} material={mats.extAccent} castShadow>
            <boxGeometry args={[16.5 * FT_TO_M, 0.52 * FT_TO_M, 0.09]} />
          </mesh>
          {/* Contemporary C-Frame around 1F Balcony */}
          <mesh position={toThree(2.48, 17.5, 0.88)} material={mats.extAccent} castShadow>
            <boxGeometry args={[0.48 * FT_TO_M, 10.0 * FT_TO_M, 0.28]} />
          </mesh>
          <mesh position={toThree(13.65, 17.5, 0.88)} material={mats.extAccent} castShadow>
            <boxGeometry args={[0.48 * FT_TO_M, 10.0 * FT_TO_M, 0.28]} />
          </mesh>
          <mesh position={toThree(8.06, 22.25, 0.88)} material={mats.extAccent} castShadow>
            <boxGeometry args={[11.65 * FT_TO_M, 0.55 * FT_TO_M, 0.32]} />
          </mesh>
          {/* Teak wood soffit under 1F Balcony ceiling + recessed LED pucks */}
          <mesh position={toThree(8.1, 21.96, 2.75)} material={mats.woodDark} castShadow>
            <boxGeometry args={[10.8 * FT_TO_M, 0.04, 3.6 * FT_TO_M]} />
          </mesh>
          {[4.5, 8.1, 11.7].map((lx, i) => (
            <mesh key={i} position={toThree(lx, 21.93, 2.75)} material={lightsOn ? mats.emissiveWarm : mats.ceiling}>
              <cylinderGeometry args={[0.055, 0.055, 0.018, 12]} />
            </mesh>
          ))}
          <WallSconce position={toThree(13.35, 17.2, 4.4)} mats={mats} lightsOn={lightsOn} />

          {/* Vertical Teak Louver Fin Screen */}
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={i} position={toThree(14.1 + i * 0.55, 17.5, 0.88)} material={mats.wood} castShadow>
              <boxGeometry args={[0.13 * FT_TO_M, 9.6 * FT_TO_M, 0.35 * FT_TO_M]} />
            </mesh>
          ))}

          {/* 1F Bedroom False Ceilings */}
          <FalseCeiling x0={3.0} y0={5.3} x1={13.6} y1={18.3} ceilingElevFt={22.0} mats={mats} lightsOn={lightsOn} />
          <FalseCeiling x0={3.0} y0={35.1} x1={13.6} y1={49.0} ceilingElevFt={22.0} mats={mats} lightsOn={lightsOn} />

          <StairFlight stair={spec.stairs[1]} mats={mats} />
        </group>
      )}

      {/* ==================== SECOND FLOOR ==================== */}
      {visibleFloors.second && (
        <group name="SecondFloor" position={[0, exp2, 0]}>
          {spec.floors.second.slabs.map((slab) => (
            <SlabMesh key={slab.id} slab={slab} mats={mats} />
          ))}
          {spec.floors.second.rooms.map((r) => (
            <RoomFloorOverlay
              key={r.id}
              room={r}
              floorLabel="Second Floor"
              elevFt={22.5}
              mats={mats}
              onSelect={onSelectRoom}
            />
          ))}
          {spec.floors.second.walls.map((w) => (
            <WallMesh
              key={w.id}
              wall={w}
              baseElevFt={spec.floors.second.baseElevation}
              heightFt={spec.floors.second.wallHeight}
              mats={mats}
              openDoors={openDoors}
              onToggleDoor={onToggleDoor}
            />
          ))}
          {spec.floors.second.railings?.map((r) => (
            <ArchitecturalRailing key={r.id} railing={r} baseElevFt={22.5} mats={mats} />
          ))}
          {spec.columns
            .filter((c) => c.floors.includes('second'))
            .map((col) => (
              <ColumnMesh
                key={`sf-${col.id}`}
                col={col}
                yStartFt={22.5}
                yEndFt={32.5}
                mats={mats}
                highlight={showColumnsHighlight}
              />
            ))}

          {/* Front Slab Edge Groove Band */}
          <mesh position={toThree(10.5, 22.25, 0.99)} material={mats.extAccent} castShadow>
            <boxGeometry args={[16.5 * FT_TO_M, 0.48 * FT_TO_M, 0.09]} />
          </mesh>
          {/* Terrace Wall Sconces */}
          <WallSconce position={toThree(14.5, 27.5, 17.9)} mats={mats} lightsOn={lightsOn} />
          <WallSconce position={toThree(8.7, 27.5, 23.0)} mats={mats} lightsOn={lightsOn} />

          {/* 2F Penthouse Bedroom False Ceiling */}
          <FalseCeiling x0={3.0} y0={35.1} x1={13.6} y1={49.0} ceilingElevFt={32.0} mats={mats} lightsOn={lightsOn} />
        </group>
      )}

      {/* ==================== ROOF, PARAPET & PERGOLA ==================== */}
      {visibleFloors.roof && (
        <group name="RoofAndPergola" position={[0, expR, 0]}>
          {spec.floors.roof.slabs.map((slab) => (
            <SlabMesh key={slab.id} slab={slab} mats={mats} />
          ))}
          <ArchitecturalRailing
            railing={{
              id: 'roof-parapet',
              points: [...roofParapetShape, roofParapetShape[0]],
              height: 3.0,
              curbHeight: 3.0,
              style: 'parapet',
            }}
            baseElevFt={32.5}
            mats={mats}
          />
          {/* Architectural Pergola Frame Over 2F Terrace Stair Entry */}
          <mesh position={toThree(13.75, 32.35, 16.5)} material={mats.extAccent} castShadow>
            <boxGeometry args={[10.0 * FT_TO_M, 0.55 * FT_TO_M, 3.0 * FT_TO_M]} />
          </mesh>
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={i} position={toThree(9.3 + i * 1.45, 32.2, 13.5)} material={mats.wood} castShadow>
              <boxGeometry args={[0.22 * FT_TO_M, 0.45 * FT_TO_M, 9.0 * FT_TO_M]} />
            </mesh>
          ))}
          {/* Overhead Water Tank on Stair Roof */}
          <group position={toThree(16.0, 32.5, 23.0)}>
            <mesh position={[0, 0.5 * FT_TO_M, 0]} material={mats.concrete} castShadow>
              <boxGeometry args={[3.8 * FT_TO_M, 1.0 * FT_TO_M, 3.8 * FT_TO_M]} />
            </mesh>
            <mesh position={[0, 2.75 * FT_TO_M, 0]} castShadow>
              <cylinderGeometry args={[1.65 * FT_TO_M, 1.65 * FT_TO_M, 3.5 * FT_TO_M, 24]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.05} />
            </mesh>
            <mesh position={[0, 4.55 * FT_TO_M, 0]}>
              <cylinderGeometry args={[0.75 * FT_TO_M, 0.75 * FT_TO_M, 0.15 * FT_TO_M, 16]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
