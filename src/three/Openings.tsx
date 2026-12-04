import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OpeningSpec, RailingSpec, WallSpec } from '../types/architecture';
import { FT_TO_M, getWallTransform, toThreeXZ } from './geometryUtils';
import { MaterialLibrary } from './materials';

interface DoorLeafProps {
  opening: OpeningSpec;
  wallThickM: number;
  mats: MaterialLibrary;
  isOpen: boolean;
  onToggle: () => void;
}

const DoorLeaf: React.FC<DoorLeafProps> = ({
  opening,
  wallThickM,
  mats,
  isOpen,
  onToggle,
}) => {
  const hingeRef = useRef<THREE.Group>(null);
  const hingeRightRef = useRef<THREE.Group>(null);
  const widthM = opening.width * FT_TO_M;
  const heightM = opening.height * FT_TO_M;
  const frameThick = 0.05;
  const frameDepth = wallThickM + 0.03;
  const isMain = opening.id === 'D-gf-main';
  const isToilet = opening.id.includes('wc') || opening.id.includes('ft') || opening.id.includes('rt');
  const isFrench = opening.type === 'frenchDoor';

  const swingOut = opening.swingDir?.startsWith('out');
  const swingSign = opening.swingDir?.includes('right') ? -1 : 1;
  const targetAngle = isOpen ? (swingOut ? -1.38 : 1.38) * swingSign : 0;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isFrench && hingeRef.current && hingeRightRef.current) {
      const a = isOpen ? 1.35 : 0;
      const diff = Math.abs(hingeRef.current.rotation.y - a);
      if (diff > 0.002) {
        hingeRef.current.rotation.y = THREE.MathUtils.lerp(hingeRef.current.rotation.y, a, dt * 8);
        hingeRightRef.current.rotation.y = THREE.MathUtils.lerp(hingeRightRef.current.rotation.y, -a, dt * 8);
        state.invalidate();
      } else if (diff > 0) {
        hingeRef.current.rotation.y = a;
        hingeRightRef.current.rotation.y = -a;
        state.gl.shadowMap.needsUpdate = true;
      }
    } else if (hingeRef.current) {
      const diff = Math.abs(hingeRef.current.rotation.y - targetAngle);
      if (diff > 0.002) {
        hingeRef.current.rotation.y = THREE.MathUtils.lerp(
          hingeRef.current.rotation.y,
          targetAngle,
          dt * 8,
        );
        state.invalidate();
      } else if (diff > 0) {
        hingeRef.current.rotation.y = targetAngle;
        state.gl.shadowMap.needsUpdate = true;
      }
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onToggle();
  };

  if (isFrench) {
    const sideW = widthM * 0.22;
    const leafW = (widthM - sideW * 2 - frameThick * 2) / 2;
    const doorH = heightM - frameThick;

    return (
      <group>
        <mesh position={[frameThick / 2, heightM / 2, 0]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[frameThick, heightM, frameDepth]} />
        </mesh>
        <mesh position={[widthM - frameThick / 2, heightM / 2, 0]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[frameThick, heightM, frameDepth]} />
        </mesh>
        <mesh position={[widthM / 2, heightM - frameThick / 2, 0]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[widthM, frameThick, frameDepth]} />
        </mesh>
        {/* Granite Door Threshold */}
        <mesh position={[widthM / 2, 0.01, 0]} material={mats.granite} receiveShadow>
          <boxGeometry args={[widthM, 0.02, frameDepth]} />
        </mesh>

        {[sideW / 2 + frameThick * 0.5, widthM - sideW / 2 - frameThick * 0.5].map((cx, i) => (
          <group key={i} position={[cx, doorH / 2, 0]}>
            <mesh material={mats.clearGlass}>
              <boxGeometry args={[sideW - 0.03, doorH - 0.04, 0.018]} />
            </mesh>
            <mesh position={[i === 0 ? sideW / 2 : -sideW / 2, 0, 0]} material={mats.darkMetal}>
              <boxGeometry args={[0.035, doorH, frameDepth * 0.7]} />
            </mesh>
          </group>
        ))}

        {/* Translucent pleated curtains flanking the French doors inside */}
        {[-0.08, widthM + 0.08].map((cx, i) => (
          <group key={`curt-${i}`} position={[cx, doorH / 2, -wallThickM / 2 - 0.06]}>
            {[0, 1, 2, 3].map((p) => (
              <mesh
                key={p}
                position={[(i === 0 ? 1 : -1) * p * 0.055, 0, (p % 2) * 0.018]}
                material={mats.curtainSheer}
                castShadow
              >
                <cylinderGeometry args={[0.024, 0.028, doorH + 0.12, 8]} />
              </mesh>
            ))}
          </group>
        ))}

        <group
          ref={hingeRef}
          position={[frameThick + sideW, 0, 0]}
          onClick={handleClick}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = 'auto')}
        >
          <FrenchLeaf width={leafW} height={doorH} mats={mats} mirror={false} />
        </group>
        <group
          ref={hingeRightRef}
          position={[widthM - frameThick - sideW, 0, 0]}
          onClick={handleClick}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = 'auto')}
        >
          <FrenchLeaf width={leafW} height={doorH} mats={mats} mirror />
        </group>
      </group>
    );
  }

  const leafW = widthM - frameThick * 2;
  const leafH = heightM - frameThick;
  const hingeLeft = !opening.swingDir?.includes('right');
  const hingeX = hingeLeft ? frameThick : widthM - frameThick;
  const leafCenterOffset = hingeLeft ? leafW / 2 : -leafW / 2;
  const handleOffset = hingeLeft ? leafW - 0.09 : -(leafW - 0.09);

  return (
    <group>
      {/* Teak Chaukhat Frame with Architrave Trim */}
      <mesh position={[frameThick / 2, heightM / 2, 0]} material={mats.woodDark} castShadow>
        <boxGeometry args={[frameThick, heightM, frameDepth]} />
      </mesh>
      <mesh position={[widthM - frameThick / 2, heightM / 2, 0]} material={mats.woodDark} castShadow>
        <boxGeometry args={[frameThick, heightM, frameDepth]} />
      </mesh>
      <mesh position={[widthM / 2, heightM - frameThick / 2, 0]} material={mats.woodDark} castShadow>
        <boxGeometry args={[widthM + 0.04, frameThick, frameDepth]} />
      </mesh>

      <group
        ref={hingeRef}
        position={[hingeX, 0, 0]}
        onClick={handleClick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <mesh
          position={[leafCenterOffset, leafH / 2 + 0.005, 0]}
          material={isToilet ? mats.woodDark : mats.wood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[leafW, leafH - 0.01, 0.044]} />
        </mesh>

        {isMain ? (
          <>
            {[-0.25, -0.12, 0.01, 0.14, 0.27].map((dx, i) => (
              <mesh
                key={i}
                position={[leafCenterOffset + dx, leafH * 0.5, 0.025]}
                material={mats.woodDark}
                castShadow
              >
                <boxGeometry args={[0.042, leafH * 0.86, 0.014]} />
              </mesh>
            ))}
            <mesh position={[handleOffset, 1.05, 0.048]} material={mats.brass}>
              <cylinderGeometry args={[0.012, 0.012, 0.48, 12]} />
            </mesh>
            <mesh position={[handleOffset, 1.05, -0.048]} material={mats.brass}>
              <cylinderGeometry args={[0.012, 0.012, 0.48, 12]} />
            </mesh>
          </>
        ) : (
          <>
            {/* Recessed architectural groove inlays on interior doors */}
            <mesh position={[leafCenterOffset, leafH * 0.65, 0.023]} material={mats.woodDark}>
              <boxGeometry args={[leafW * 0.72, leafH * 0.42, 0.006]} />
            </mesh>
            <mesh position={[leafCenterOffset, leafH * 0.24, 0.023]} material={mats.woodDark}>
              <boxGeometry args={[leafW * 0.72, leafH * 0.26, 0.006]} />
            </mesh>
            <mesh position={[handleOffset, 0.98, 0.036]} rotation={[0, 0, Math.PI / 2]} material={mats.brushedSteel}>
              <cylinderGeometry args={[0.01, 0.01, 0.11, 10]} />
            </mesh>
            <mesh position={[handleOffset, 0.98, -0.036]} rotation={[0, 0, Math.PI / 2]} material={mats.brushedSteel}>
              <cylinderGeometry args={[0.01, 0.01, 0.11, 10]} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
};

const FrenchLeaf: React.FC<{ width: number; height: number; mats: MaterialLibrary; mirror: boolean }> = ({
  width,
  height,
  mats,
  mirror,
}) => {
  const dir = mirror ? -1 : 1;
  const cx = dir * (width / 2);
  return (
    <group>
      <mesh position={[cx, height / 2, 0]} material={mats.clearGlass}>
        <boxGeometry args={[width - 0.07, height - 0.12, 0.016]} />
      </mesh>
      <mesh position={[dir * 0.025, height / 2, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[0.05, height, 0.045]} />
      </mesh>
      <mesh position={[dir * (width - 0.025), height / 2, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[0.05, height, 0.045]} />
      </mesh>
      <mesh position={[cx, 0.045, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[width, 0.09, 0.045]} />
      </mesh>
      <mesh position={[cx, height - 0.03, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[width, 0.06, 0.045]} />
      </mesh>
      <mesh position={[dir * (width - 0.06), 1.0, 0.04]} material={mats.brushedSteel}>
        <boxGeometry args={[0.02, 0.14, 0.03]} />
      </mesh>
    </group>
  );
};

interface WindowUnitProps {
  opening: OpeningSpec;
  wallThickM: number;
  exterior: boolean;
  mats: MaterialLibrary;
}

const WindowUnit: React.FC<WindowUnitProps> = ({ opening, wallThickM, exterior, mats }) => {
  const w = opening.width * FT_TO_M;
  const h = opening.height * FT_TO_M;
  const isVent = opening.type === 'ventilator';
  const frameT = 0.045;
  const panels = w > 1.35 ? 3 : 2;
  const showCurtains = !isVent && w > 0.65;

  return (
    <group>
      {/* Black granite sill with slight lip */}
      <mesh position={[w / 2, 0.014, 0]} material={mats.granite} castShadow receiveShadow>
        <boxGeometry args={[w + 0.09, 0.032, wallThickM + 0.07]} />
      </mesh>

      {/* Dark Powder-Coated Aluminum Outer Frame */}
      <mesh position={[frameT / 2, h / 2, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[frameT, h, wallThickM * 0.8]} />
      </mesh>
      <mesh position={[w - frameT / 2, h / 2, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[frameT, h, wallThickM * 0.8]} />
      </mesh>
      <mesh position={[w / 2, h - frameT / 2, 0]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[w, frameT, wallThickM * 0.8]} />
      </mesh>
      <mesh position={[w / 2, frameT / 2 + 0.02, 0]} material={mats.darkMetal}>
        <boxGeometry args={[w, frameT, wallThickM * 0.8]} />
      </mesh>

      {isVent ? (
        <group>
          {Array.from({ length: 5 }).map((_, idx) => {
            const ly = 0.09 + idx * ((h - 0.14) / 5);
            return (
              <mesh
                key={idx}
                position={[w / 2, ly, 0]}
                rotation={[0.45, 0, 0]}
                material={mats.frostedGlass}
              >
                <boxGeometry args={[w - 0.08, 0.085, 0.01]} />
              </mesh>
            );
          })}
        </group>
      ) : (
        <group>
          {/* Staggered sliding sash tracks */}
          {Array.from({ length: panels }).map((_, pIdx) => {
            const pw = (w - frameT * 2) / panels;
            const px = frameT + pw * (pIdx + 0.5);
            const pz = pIdx % 2 === 0 ? 0.015 : -0.015;
            return (
              <group key={pIdx} position={[px, h / 2, pz]}>
                <mesh material={mats.clearGlass}>
                  <boxGeometry args={[pw - 0.02, h - frameT * 2 - 0.02, 0.012]} />
                </mesh>
                <mesh position={[pw / 2 - 0.014, 0, 0]} material={mats.darkMetal} castShadow>
                  <boxGeometry args={[0.028, h - frameT * 2, 0.032]} />
                </mesh>
                <mesh position={[-pw / 2 + 0.014, 0, 0]} material={mats.darkMetal} castShadow>
                  <boxGeometry args={[0.028, h - frameT * 2, 0.032]} />
                </mesh>
              </group>
            );
          })}

          {/* Interior pleated sheer curtains tucked at left & right sides (adds deep ArchViz realism!) */}
          {showCurtains && (
            <group position={[0, h / 2 - 0.05, -wallThickM / 2 - 0.04]}>
              {[0.08, w - 0.08].map((cx, sideIdx) => (
                <group key={sideIdx} position={[cx, 0, 0]}>
                  {[0, 1, 2].map((f) => (
                    <mesh
                      key={f}
                      position={[(sideIdx === 0 ? 1 : -1) * f * 0.045, 0, (f % 2) * 0.014]}
                      material={mats.curtainSheer}
                    >
                      <cylinderGeometry args={[0.02, 0.024, h + 0.16, 8]} />
                    </mesh>
                  ))}
                </group>
              ))}
              {/* Curtain rod */}
              <mesh position={[w / 2, h / 2 + 0.08, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkMetal}>
                <cylinderGeometry args={[0.01, 0.01, w + 0.18, 8]} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* Exterior Concrete Chajja (Clean Minimal Weather Shade) */}
      {exterior && opening.chajja && (
        <mesh
          position={[w / 2, h + 0.04, wallThickM * 0.5 + 0.13]}
          material={mats.extPlaster}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[w + 0.14, 0.055, 0.26]} />
        </mesh>
      )}
    </group>
  );
};

interface WallOpeningsProps {
  wall: WallSpec;
  baseElevFt: number;
  mats: MaterialLibrary;
  openDoors: Set<string>;
  onToggleDoor: (id: string) => void;
}

export const WallOpenings: React.FC<WallOpeningsProps> = ({
  wall,
  baseElevFt,
  mats,
  openDoors,
  onToggleDoor,
}) => {
  const tx = useMemo(() => getWallTransform(wall, baseElevFt), [wall, baseElevFt]);
  const thickM = wall.thickness * FT_TO_M;

  return (
    <group position={tx.position} rotation={[0, tx.rotationY, 0]}>
      {wall.openings.map((op) => {
        const xM = op.offset * FT_TO_M;
        const yM = op.sill * FT_TO_M;
        const wM = op.width * FT_TO_M;
        const hM = op.height * FT_TO_M;

        if (op.type === 'cased') {
          return (
            <group key={op.id} position={[xM, yM, 0]}>
              <mesh position={[0.02, hM / 2, 0]} material={mats.woodDark}>
                <boxGeometry args={[0.04, hM, thickM + 0.02]} />
              </mesh>
              <mesh position={[wM - 0.02, hM / 2, 0]} material={mats.woodDark}>
                <boxGeometry args={[0.04, hM, thickM + 0.02]} />
              </mesh>
              <mesh position={[wM / 2, hM - 0.02, 0]} material={mats.woodDark}>
                <boxGeometry args={[wM, 0.04, thickM + 0.02]} />
              </mesh>
            </group>
          );
        }

        if (op.type === 'door' || op.type === 'frenchDoor') {
          return (
            <group key={op.id} position={[xM, yM, 0]}>
              <DoorLeaf
                opening={op}
                wallThickM={thickM}
                mats={mats}
                isOpen={openDoors.has(op.id)}
                onToggle={() => onToggleDoor(op.id)}
              />
            </group>
          );
        }

        return (
          <group key={op.id} position={[xM, yM, 0]}>
            <WindowUnit
              opening={op}
              wallThickM={thickM}
              exterior={wall.exterior}
              mats={mats}
            />
          </group>
        );
      })}
    </group>
  );
};

export const ArchitecturalRailing: React.FC<{
  railing: RailingSpec;
  baseElevFt: number;
  mats: MaterialLibrary;
}> = ({ railing, baseElevFt, mats }) => {
  const baseY = baseElevFt * FT_TO_M;
  const totalH = railing.height * FT_TO_M;
  const curbH = railing.curbHeight * FT_TO_M;

  const segments = useMemo(() => {
    const out: { cx: number; cz: number; len: number; angle: number }[] = [];
    for (let i = 0; i < railing.points.length - 1; i++) {
      const [x1, z1] = toThreeXZ(railing.points[i][0], railing.points[i][1]);
      const [x2, z2] = toThreeXZ(railing.points[i + 1][0], railing.points[i + 1][1]);
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.02) continue;
      out.push({
        cx: (x1 + x2) / 2,
        cz: (z1 + z2) / 2,
        len,
        angle: Math.atan2(-(z2 - z1), x2 - x1),
      });
    }
    return out;
  }, [railing.points]);

  return (
    <group position={[0, baseY, 0]}>
      {/* Clean non-overlapping corner posts for parapet railings */}
      {railing.style === 'parapet' &&
        railing.points.slice(0, railing.points.length > 2 && railing.points[0][0] === railing.points[railing.points.length - 1][0] && railing.points[0][1] === railing.points[railing.points.length - 1][1] ? -1 : undefined).map((pt, pIdx) => {
          const [px, pz] = toThreeXZ(pt[0], pt[1]);
          return (
            <group key={`post-${pIdx}`} position={[px, 0, pz]}>
              <mesh position={[0, totalH / 2, 0]} material={mats.extPlaster} castShadow receiveShadow>
                <boxGeometry args={[0.115, totalH, 0.115]} />
              </mesh>
              <mesh position={[0, totalH + 0.02, 0]} material={mats.extAccent}>
                <boxGeometry args={[0.165, 0.04, 0.165]} />
              </mesh>
            </group>
          );
        })}

      {segments.map((seg, idx) => {
        if (railing.style === 'parapet') {
          const trimmedLen = Math.max(0.04, seg.len - 0.115);
          return (
            <group key={idx} position={[seg.cx, 0, seg.cz]} rotation={[0, seg.angle, 0]}>
              <mesh position={[0, totalH / 2, 0]} material={mats.extPlaster} castShadow receiveShadow>
                <boxGeometry args={[trimmedLen, totalH, 0.115]} />
              </mesh>
              <mesh position={[0, totalH + 0.02, 0]} material={mats.extAccent}>
                <boxGeometry args={[trimmedLen, 0.04, 0.165]} />
              </mesh>
            </group>
          );
        }

        const glassH = Math.max(0.2, totalH - curbH - 0.04);
        const spigotCount = Math.max(2, Math.floor(seg.len / 0.8) + 1);
        return (
          <group key={idx} position={[seg.cx, 0, seg.cz]} rotation={[0, seg.angle, 0]}>
            <mesh position={[0, curbH / 2, 0]} material={mats.extPlaster} castShadow receiveShadow>
              <boxGeometry args={[seg.len + 0.08, curbH, 0.11]} />
            </mesh>
            <mesh position={[0, curbH + 0.01, 0]} material={mats.granite} receiveShadow>
              <boxGeometry args={[seg.len + 0.1, 0.022, 0.13]} />
            </mesh>
            <mesh position={[0, curbH + glassH / 2, 0]} material={mats.clearGlass}>
              <boxGeometry args={[seg.len, glassH, 0.018]} />
            </mesh>
            <mesh position={[0, totalH - 0.02, 0]} material={mats.brushedSteel} castShadow>
              <boxGeometry args={[seg.len + 0.04, 0.038, 0.052]} />
            </mesh>
            {Array.from({ length: spigotCount }).map((_, sIdx) => {
              const sx = -seg.len / 2 + 0.08 + (sIdx * (seg.len - 0.16)) / Math.max(1, spigotCount - 1);
              return (
                <mesh key={sIdx} position={[sx, curbH + 0.075, 0]} material={mats.brushedSteel}>
                  <cylinderGeometry args={[0.022, 0.025, 0.14, 12]} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};
