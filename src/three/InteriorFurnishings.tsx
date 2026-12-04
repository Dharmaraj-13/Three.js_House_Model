import React, { useMemo } from 'react';
import * as THREE from 'three';
import { FloorKey, LightingMode } from '../types/architecture';
import { FT_TO_M, toThree } from './geometryUtils';
import { MaterialLibrary } from './materials';

interface InteriorsProps {
  mats: MaterialLibrary;
  visibleFloors: Record<FloorKey | 'roof', boolean>;
  showFurniture: boolean;
  lightingMode: LightingMode;
  explodeGap: number;
}

const PottedPlant: React.FC<{ position: [number, number, number]; scale?: number; mats: MaterialLibrary }> = ({
  position,
  scale = 1,
  mats,
}) => {
  const stemGeoms = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.04, 0.5, 0.03), new THREE.Vector3(0.09, 0.75, 0.06)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(-0.05, 0.48, -0.02), new THREE.Vector3(-0.11, 0.72, -0.05)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.01, 0.52, -0.04), new THREE.Vector3(0.02, 0.82, -0.08)]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 8, 0.012, 6, false));
  }, []);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.17, 0]} material={mats.terracotta} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.12, 0.34, 18]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={mats.terracotta} castShadow>
        <torusGeometry args={[0.165, 0.018, 8, 20]} />
      </mesh>
      {stemGeoms.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.woodDark} castShadow />
      ))}
      {[
        [0.11, 0.78, 0.08, 0.14],
        [-0.12, 0.74, -0.06, 0.13],
        [0.02, 0.85, -0.09, 0.15],
        [-0.04, 0.65, 0.12, 0.12],
        [0.14, 0.62, -0.04, 0.11],
      ].map(([x, y, z, r], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          scale={[1.2, 0.65, 0.9]}
          material={i % 2 === 0 ? mats.foliage : mats.grass}
          castShadow
        >
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
    </group>
  );
};

const QueenBed: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ position, rotationY = 0, mats, lightsOn }) => {
  const fabricMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5b6573', roughness: 0.88 }),
    [],
  );
  const linenMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f3f1ed', roughness: 0.82 }),
    [],
  );
  const throwMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8f6c47', roughness: 0.84 }),
    [],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wooden Frame & Recessed Legs */}
      <mesh position={[0, 0.18, 0]} material={mats.woodDark} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.2, 1.94]} />
      </mesh>
      {[
        [-0.7, 0.04, 0.88],
        [0.7, 0.04, 0.88],
        [-0.7, 0.04, -0.88],
        [0.7, 0.04, -0.88],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} material={mats.darkMetal}>
          <cylinderGeometry args={[0.025, 0.018, 0.08, 10]} />
        </mesh>
      ))}
      {/* Tufted Vertical Panel Headboard */}
      <mesh position={[0, 0.58, 0.92]} material={fabricMat} castShadow receiveShadow>
        <boxGeometry args={[1.66, 0.92, 0.11]} />
      </mesh>
      {/* Plump Mattress */}
      <mesh position={[0, 0.37, -0.02]} material={linenMat} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.21, 1.84]} />
      </mesh>
      {/* Textured Runner Blanket */}
      <mesh position={[0, 0.43, -0.44]} material={throwMat} castShadow receiveShadow>
        <boxGeometry args={[1.52, 0.14, 0.96]} />
      </mesh>
      {/* Rounded Pillows */}
      {[-0.36, 0.36].map((px, i) => (
        <mesh
          key={i}
          position={[px, 0.52, 0.68]}
          rotation={[0.3, 0, 0]}
          scale={[1, 0.32, 0.65]}
          material={linenMat}
          castShadow
        >
          <sphereGeometry args={[0.3, 16, 12]} />
        </mesh>
      ))}
      {/* Nightstands + Warm Glow Table Lamps */}
      {[-1.02, 1.02].map((nx, i) => (
        <group key={i} position={[nx, 0, 0.72]}>
          <mesh position={[0, 0.23, 0]} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.46, 0.4]} />
          </mesh>
          <mesh position={[0, 0.54, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.022, 0.055, 0.18, 14]} />
          </mesh>
          <mesh position={[0, 0.67, 0]} material={lightsOn ? mats.emissiveWarm : linenMat}>
            <cylinderGeometry args={[0.085, 0.13, 0.15, 18]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const BathroomFixtures: React.FC<{
  wcPos: [number, number, number];
  wcRotY?: number;
  vanityPos?: [number, number, number];
  vanityRotY?: number;
  showerPos: [number, number, number];
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ wcPos, wcRotY = 0, vanityPos, vanityRotY = 0, showerPos, mats, lightsOn }) => {
  const wcBowlGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.1, 0.18),
      new THREE.Vector2(0.17, 0.36),
      new THREE.Vector2(0.18, 0.4),
      new THREE.Vector2(0.15, 0.4),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);

  const basinGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.12, 0.01),
      new THREE.Vector2(0.21, 0.09),
      new THREE.Vector2(0.22, 0.13),
      new THREE.Vector2(0.19, 0.13),
      new THREE.Vector2(0.14, 0.04),
      new THREE.Vector2(0.0, 0.03),
    ];
    return new THREE.LatheGeometry(pts, 22);
  }, []);

  const faucetGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.12, 0.02),
      new THREE.Vector3(0, 0.16, 0.08),
      new THREE.Vector3(0, 0.11, 0.12),
    ]);
    return new THREE.TubeGeometry(curve, 12, 0.011, 8, false);
  }, []);

  return (
    <group>
      {/* Sculpted Lathe Ceramic Western WC */}
      <group position={wcPos} rotation={[0, wcRotY, 0]}>
        <mesh geometry={wcBowlGeom} scale={[0.92, 1, 1.18]} material={mats.ceramic} castShadow receiveShadow />
        <mesh position={[0, 0.58, -0.19]} material={mats.ceramic} castShadow>
          <boxGeometry args={[0.38, 0.36, 0.16]} />
        </mesh>
        <mesh position={[0, 0.77, -0.19]} material={mats.brushedSteel}>
          <cylinderGeometry args={[0.022, 0.022, 0.015, 12]} />
        </mesh>
      </group>

      {vanityPos && (
        <group position={vanityPos} rotation={[0, vanityRotY, 0]}>
          <mesh position={[0, 0.76, 0]} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.24, 0.44]} />
          </mesh>
          <mesh position={[0, 0.89, 0]} material={mats.granite} castShadow>
            <boxGeometry args={[0.64, 0.03, 0.46]} />
          </mesh>
          <mesh position={[0, 0.9, 0.03]} geometry={basinGeom} material={mats.ceramic} castShadow />
          <mesh position={[0, 0.9, -0.12]} geometry={faucetGeom} material={mats.brushedSteel} />
          <mesh position={[0, 1.52, -0.19]} material={lightsOn ? mats.emissiveWarm : mats.brushedSteel}>
            <boxGeometry args={[0.56, 0.72, 0.025]} />
          </mesh>
          <mesh position={[0, 1.52, -0.17]} material={mats.clearGlass}>
            <boxGeometry args={[0.52, 0.68, 0.015]} />
          </mesh>
        </group>
      )}

      {/* Chrome Rain Shower Column + Overhead Disk */}
      <group position={showerPos}>
        <mesh position={[0, 1.4, 0]} material={mats.brushedSteel}>
          <cylinderGeometry args={[0.014, 0.014, 1.4, 10]} />
        </mesh>
        <mesh position={[0.18, 2.08, 0]} material={mats.brushedSteel}>
          <cylinderGeometry args={[0.13, 0.13, 0.02, 18]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Sleek modern crossover SUV with clean beveled lower hull + tapered cabin + properly angled glass.
 */
const ParkedCar: React.FC<{
  position: [number, number, number];
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ position, mats, lightsOn }) => {
  const paintMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#2c3d52',
        metalness: 0.78,
        roughness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.65,
      }),
    [],
  );
  const cabinGlassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#1e293b',
        metalness: 0.15,
        roughness: 0.06,
        transparent: true,
        opacity: 0.75,
        clearcoat: 1.0,
        envMapIntensity: 2.0,
      }),
    [],
  );
  const tireMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 }), []);
  const tailMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#ef4444',
        emissiveIntensity: lightsOn ? 2.2 : 0.35,
      }),
    [lightsOn],
  );

  // Lower body side silhouette: +X -> +Z (front hood facing South), -X -> -Z (rear trunk)
  const lowerBodyGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.86, 0.24);
    shape.lineTo(1.86, 0.24);
    shape.lineTo(1.94, 0.44);
    shape.lineTo(1.86, 0.72);
    shape.lineTo(0.84, 0.82);
    shape.lineTo(-1.84, 0.82);
    shape.lineTo(-1.92, 0.56);
    shape.closePath();

    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 1.52,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    g.translate(0, 0, -0.76);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);

  // Tapered upper cabin roof silhouette (narrower than lower body!)
  const cabinGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.55, 0.8);
    shape.lineTo(0.82, 0.8);
    shape.lineTo(0.32, 1.28);
    shape.lineTo(-1.02, 1.28);
    shape.closePath();

    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 1.26,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.63);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group position={position}>
      <mesh geometry={lowerBodyGeom} material={paintMat} castShadow receiveShadow />
      <mesh geometry={cabinGeom} material={paintMat} castShadow receiveShadow />

      {/* Flush Tinted Front Windshield (hood z=0.82 -> roof z=0.32) */}
      <mesh position={[0, 1.05, 0.59]} rotation={[-0.78, 0, 0]} material={cabinGlassMat}>
        <boxGeometry args={[1.24, 0.66, 0.025]} />
      </mesh>
      {/* Flush Rear Hatch Glass (roof z=-1.02 -> trunk z=-1.55) */}
      <mesh position={[0, 1.05, -1.29]} rotation={[0.82, 0, 0]} material={cabinGlassMat}>
        <boxGeometry args={[1.22, 0.68, 0.025]} />
      </mesh>
      {/* Side Cabin Windows */}
      {[-0.675, 0.675].map((sx, i) => (
        <mesh key={i} position={[sx, 1.05, -0.35]} material={cabinGlassMat}>
          <boxGeometry args={[0.02, 0.36, 1.48]} />
        </mesh>
      ))}
      {/* Side Mirrors & Roof Rails */}
      {[-0.89, 0.89].map((mx, i) => (
        <mesh key={i} position={[mx, 0.84, 0.52]} material={paintMat}>
          <boxGeometry args={[0.16, 0.09, 0.11]} />
        </mesh>
      ))}
      {[-0.5, 0.5].map((rx, i) => (
        <mesh key={i} position={[rx, 1.33, -0.35]} material={mats.brushedSteel}>
          <boxGeometry args={[0.035, 0.03, 1.18]} />
        </mesh>
      ))}

      {/* Front Grille */}
      <mesh position={[0, 0.5, 1.95]} material={mats.darkMetal}>
        <boxGeometry args={[1.1, 0.22, 0.04]} />
      </mesh>

      {/* 4 Multi-Spoke Alloy Wheels */}
      {[
        [-0.78, 0.32, 1.16],
        [0.78, 0.32, 1.16],
        [-0.78, 0.32, -1.16],
        [0.78, 0.32, -1.16],
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={tireMat} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.22, 24]} />
          </mesh>
          <mesh material={mats.brushedSteel}>
            <cylinderGeometry args={[0.2, 0.2, 0.23, 16]} />
          </mesh>
          <mesh material={mats.darkMetal}>
            <cylinderGeometry args={[0.06, 0.06, 0.24, 10]} />
          </mesh>
        </group>
      ))}

      {/* LED Headlights (South/+Z) & Wrap-around Taillights (North/-Z) */}
      {[-0.58, 0.58].map((lx, i) => (
        <group key={i}>
          <mesh position={[lx, 0.62, 1.92]} material={lightsOn ? mats.emissiveWarm : mats.clearGlass}>
            <boxGeometry args={[0.3, 0.08, 0.04]} />
          </mesh>
          <mesh position={[lx, 0.64, -1.91]} material={tailMat}>
            <boxGeometry args={[0.32, 0.08, 0.04]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const InteriorFurnishings: React.FC<InteriorsProps> = ({
  mats,
  visibleFloors,
  showFurniture,
  lightingMode,
  explodeGap,
}) => {
  const sofaMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.88 }), []);
  const cushionAccentMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.85 }), []);
  const rugMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8f8477', roughness: 0.96 }), []);

  const kitchenFaucetGeom = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.24, 0),
      new THREE.Vector3(0, 0.32, -0.09),
      new THREE.Vector3(0, 0.22, -0.15),
    ]);
    return new THREE.TubeGeometry(c, 12, 0.012, 8, false);
  }, []);

  if (!showFurniture) return null;

  const lightsOn = lightingMode === 'sunset' || lightingMode === 'night';
  const exp1 = explodeGap * 1;
  const exp2 = explodeGap * 2;

  return (
    <group name="InteriorFurnishings">
      {/* ==================== GROUND FLOOR FURNISHINGS ==================== */}
      {visibleFloors.ground && (
        <group name="GroundInteriors">
          <ParkedCar position={toThree(14.44, 0.75, 10.28)} mats={mats} lightsOn={lightsOn} />

          {/* Living Hall Upholstered Sofa + Throw Pillows */}
          <group position={toThree(12.9, 2.0, 28.2)}>
            <mesh position={[0, 0.1, 0]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.84, 0.1, 1.94]} />
            </mesh>
            <mesh position={[0, 0.28, 0]} material={sofaMat} castShadow receiveShadow>
              <boxGeometry args={[0.86, 0.26, 1.96]} />
            </mesh>
            <mesh position={[-0.35, 0.56, 0]} material={sofaMat} castShadow>
              <boxGeometry args={[0.18, 0.44, 1.96]} />
            </mesh>
            {[-0.88, 0.88].map((az, i) => (
              <mesh key={i} position={[0, 0.42, az]} material={sofaMat} castShadow>
                <boxGeometry args={[0.82, 0.34, 0.16]} />
              </mesh>
            ))}
            {[-0.55, 0.55].map((cz, i) => (
              <mesh
                key={i}
                position={[-0.18, 0.52, cz]}
                rotation={[0, 0, -0.25]}
                scale={[0.35, 0.85, 0.85]}
                material={cushionAccentMat}
                castShadow
              >
                <sphereGeometry args={[0.2, 12, 10]} />
              </mesh>
            ))}
          </group>

          <group position={toThree(10.4, 2.0, 24.4)}>
            <mesh position={[0, 0.22, 0]} material={sofaMat} castShadow>
              <boxGeometry args={[0.78, 0.38, 0.78]} />
            </mesh>
            <mesh position={[0, 0.5, -0.31]} material={sofaMat} castShadow>
              <boxGeometry args={[0.78, 0.42, 0.16]} />
            </mesh>
          </group>
          <mesh position={toThree(12.6, 2.25, 24.5)} material={mats.wood} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.5, 18]} />
          </mesh>

          <mesh position={toThree(10.0, 2.01, 28.4)} rotation={[-Math.PI / 2, 0, 0]} material={rugMat} receiveShadow>
            <planeGeometry args={[1.6, 2.3]} />
          </mesh>
          <group position={toThree(10.3, 2.0, 28.5)}>
            <mesh position={[0, 0.36, 0]} material={mats.clearGlass} castShadow>
              <boxGeometry args={[0.68, 0.03, 1.1]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.58, 0.34, 0.96]} />
            </mesh>
          </group>

          {/* Fluted Wood TV Feature Panel & OLED Screen */}
          <group position={toThree(3.15, 2.0, 27.3)}>
            <mesh position={[-0.04, 1.5, 0]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.04, 2.4, 1.8]} />
            </mesh>
            <mesh position={[-0.12, 0.25, 0]} material={mats.wood} castShadow>
              <boxGeometry args={[0.35, 0.4, 1.7]} />
            </mesh>
            <mesh position={[-0.08, 1.45, 0]} material={mats.darkMetal} castShadow>
              <boxGeometry args={[0.04, 0.82, 1.4]} />
            </mesh>
          </group>

          {/* Double-Height Multi-Globe Pendant Chandelier */}
          <group position={toThree(6.8, 22.0, 26.8)}>
            <mesh position={[0, 0.1, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.36, 0.36, 0.06, 24]} />
            </mesh>
            {[
              [0, 0, -2.5],
              [0.18, 0.14, -3.1],
              [-0.18, -0.14, -2.8],
              [0.15, -0.16, -3.4],
              [-0.16, 0.16, -2.2],
            ].map(([cx, cz, drop], i) => (
              <group key={i}>
                <mesh position={[cx, drop / 2, cz]} material={mats.darkMetal}>
                  <cylinderGeometry args={[0.005, 0.005, Math.abs(drop), 6]} />
                </mesh>
                <mesh position={[cx, drop, cz]} material={lightsOn ? mats.emissiveWarm : mats.clearGlass}>
                  <sphereGeometry args={[0.1, 16, 16]} />
                </mesh>
              </group>
            ))}
          </group>

          <PottedPlant position={toThree(3.9, 2.0, 23.8)} mats={mats} />

          {/* Kitchen Modular Cabinets, Granite Counters, Upper Cabinets & Gooseneck Faucet */}
          <mesh position={toThree(4.0, 3.4, 41.35)} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[2.0 * FT_TO_M, 2.75 * FT_TO_M, 7.5 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(4.0, 4.82, 41.35)} material={mats.granite} castShadow receiveShadow>
            <boxGeometry args={[2.06 * FT_TO_M, 0.1 * FT_TO_M, 7.55 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(7.5, 3.4, 46.1)} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[9.0 * FT_TO_M, 2.75 * FT_TO_M, 2.0 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(7.5, 4.82, 46.1)} material={mats.granite} castShadow receiveShadow>
            <boxGeometry args={[9.05 * FT_TO_M, 0.1 * FT_TO_M, 2.06 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(11.0, 3.4, 43.1)} material={mats.wood} castShadow receiveShadow>
            <boxGeometry args={[2.0 * FT_TO_M, 2.75 * FT_TO_M, 4.0 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(11.0, 4.82, 43.1)} material={mats.granite} castShadow receiveShadow>
            <boxGeometry args={[2.06 * FT_TO_M, 0.1 * FT_TO_M, 4.06 * FT_TO_M]} />
          </mesh>
          {/* Upper Kitchen Wall Cabinets */}
          <mesh position={toThree(3.6, 9.6, 44.5)} material={mats.woodDark} castShadow>
            <boxGeometry args={[1.1 * FT_TO_M, 2.2 * FT_TO_M, 4.5 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(5.6, 9.6, 46.5)} material={mats.woodDark} castShadow>
            <boxGeometry args={[3.8 * FT_TO_M, 2.2 * FT_TO_M, 1.1 * FT_TO_M]} />
          </mesh>

          <mesh position={toThree(4.0, 4.92, 40.5)} material={mats.darkMetal} castShadow>
            <boxGeometry args={[1.5 * FT_TO_M, 0.08 * FT_TO_M, 2.2 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(3.8, 7.2, 40.5)} material={mats.brushedSteel} castShadow>
            <boxGeometry args={[1.5 * FT_TO_M, 0.5 * FT_TO_M, 2.2 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(3.45, 9.4, 40.5)} material={mats.brushedSteel}>
            <boxGeometry args={[0.8 * FT_TO_M, 4.0 * FT_TO_M, 0.8 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(8.3, 4.89, 46.1)} material={mats.brushedSteel}>
            <boxGeometry args={[1.8 * FT_TO_M, 0.04, 1.3 * FT_TO_M]} />
          </mesh>
          <mesh position={toThree(8.3, 4.92, 46.6)} geometry={kitchenFaucetGeom} material={mats.brushedSteel} />
          <mesh position={toThree(4.35, 4.95, 36.3)} material={mats.brushedSteel} castShadow receiveShadow>
            <boxGeometry args={[2.0 * FT_TO_M, 5.9 * FT_TO_M, 2.0 * FT_TO_M]} />
          </mesh>
          {[
            [12.75, 42.1],
            [12.75, 44.1],
            [11.0, 40.25],
          ].map(([sx, sy], i) => (
            <group key={i} position={toThree(sx, 2.0, sy)}>
              <mesh position={[0, 0.34, 0]} material={mats.darkMetal} castShadow>
                <cylinderGeometry args={[0.025, 0.03, 0.68, 10]} />
              </mesh>
              <mesh position={[0, 0.02, 0]} material={mats.darkMetal}>
                <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
              </mesh>
              <mesh position={[0, 0.68, 0]} material={mats.woodDark} castShadow>
                <cylinderGeometry args={[0.17, 0.17, 0.06, 18]} />
              </mesh>
            </group>
          ))}

          <group position={toThree(17.45, 2.0, 36.85)}>
            <mesh position={[0, 1.15, 0]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.35, 2.3, 0.92]} />
            </mesh>
            <mesh position={[0.16, 1.35, 0]} material={lightsOn ? mats.emissiveWarm : mats.brass}>
              <boxGeometry args={[0.04, 1.1, 0.66]} />
            </mesh>
            <mesh position={[0.25, 0.85, 0]} material={mats.wood} castShadow>
              <boxGeometry args={[0.28, 0.05, 0.85]} />
            </mesh>
          </group>

          <BathroomFixtures
            wcPos={toThree(15.9, 2.0, 23.6)}
            wcRotY={0}
            showerPos={toThree(17.7, 2.0, 20.5)}
            mats={mats}
            lightsOn={lightsOn}
          />
        </group>
      )}

      {/* ==================== FIRST FLOOR FURNISHINGS ==================== */}
      {visibleFloors.first && (
        <group name="FirstInteriors" position={[0, exp1, 0]}>
          <QueenBed position={toThree(6.0, 12.5, 14.8)} mats={mats} lightsOn={lightsOn} />
          <mesh position={toThree(16.9, 16.0, 14.4)} material={mats.wood} castShadow>
            <boxGeometry args={[2.0 * FT_TO_M, 7.0 * FT_TO_M, 6.8 * FT_TO_M]} />
          </mesh>
          <BathroomFixtures
            wcPos={toThree(16.0, 12.5, 2.7)}
            wcRotY={Math.PI}
            vanityPos={toThree(17.2, 12.5, 8.6)}
            vanityRotY={Math.PI / 2}
            showerPos={toThree(17.7, 12.5, 5.5)}
            mats={mats}
            lightsOn={lightsOn}
          />
          <PottedPlant position={toThree(3.8, 12.5, 2.2)} scale={0.9} mats={mats} />
          <PottedPlant position={toThree(12.6, 12.5, 2.2)} scale={0.9} mats={mats} />

          <QueenBed position={toThree(7.8, 12.5, 45.9)} mats={mats} lightsOn={lightsOn} />
          <mesh position={toThree(16.0, 16.0, 48.0)} material={mats.wood} castShadow>
            <boxGeometry args={[3.8 * FT_TO_M, 7.0 * FT_TO_M, 2.0 * FT_TO_M]} />
          </mesh>
          <BathroomFixtures
            wcPos={toThree(16.0, 12.5, 36.4)}
            wcRotY={Math.PI}
            showerPos={toThree(17.7, 12.5, 39.8)}
            mats={mats}
            lightsOn={lightsOn}
          />
        </group>
      )}

      {/* ==================== SECOND FLOOR FURNISHINGS ==================== */}
      {visibleFloors.second && (
        <group name="SecondInteriors" position={[0, exp2, 0]}>
          <QueenBed position={toThree(7.8, 22.5, 45.8)} mats={mats} lightsOn={lightsOn} />
          <mesh position={toThree(16.0, 26.0, 48.0)} material={mats.wood} castShadow>
            <boxGeometry args={[3.8 * FT_TO_M, 7.0 * FT_TO_M, 2.0 * FT_TO_M]} />
          </mesh>
          <BathroomFixtures
            wcPos={toThree(16.0, 22.5, 36.4)}
            wcRotY={Math.PI}
            showerPos={toThree(17.7, 22.5, 39.8)}
            mats={mats}
            lightsOn={lightsOn}
          />

          <PottedPlant position={toThree(3.4, 22.5, 2.6)} scale={1.15} mats={mats} />
          <PottedPlant position={toThree(17.4, 22.5, 2.6)} scale={1.15} mats={mats} />
          <PottedPlant position={toThree(3.5, 22.5, 33.2)} scale={1.15} mats={mats} />
          <group position={toThree(9.0, 22.5, 8.5)}>
            <mesh position={[0, 0.22, 0]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.75, 0.08, 0.75]} />
            </mesh>
            {[-1.1, 1.1].map((ox, i) => (
              <group key={i} position={[ox, 0, 0]}>
                <mesh position={[0, 0.22, 0]} material={mats.wood} castShadow>
                  <boxGeometry args={[0.68, 0.36, 0.68]} />
                </mesh>
                <mesh position={[ox > 0 ? 0.28 : -0.28, 0.48, 0]} material={mats.wood} castShadow>
                  <boxGeometry args={[0.12, 0.42, 0.68]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  );
};
