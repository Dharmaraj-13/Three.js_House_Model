import React, { useMemo } from 'react';
import * as THREE from 'three';
import { StairSpec } from '../types/architecture';
import { FT_TO_M, toThreeXZ } from './geometryUtils';
import { MaterialLibrary } from './materials';

interface StairFlightProps {
  stair: StairSpec;
  mats: MaterialLibrary;
}

export const StairFlight: React.FC<StairFlightProps> = ({ stair, mats }) => {
  const data = useMemo(() => {
    const totalRisers = 18;
    const totalRiseFt = stair.toElevation - stair.fromElevation;
    const riserFt = totalRiseFt / totalRisers;
    const riserM = riserFt * FT_TO_M;

    const steps: {
      xFt: number;
      yFt: number;
      wFt: number;
      dFt: number;
      elevFt: number;
      nosDir: 'east' | 'north' | 'west';
    }[] = [];

    // 1. Bottom 2 steps entering from Hall/Lobby (x=13.5..15.0) onto South landing (x=15..18, y=31.72..34.72)
    steps.push({ xFt: 13.875, yFt: 33.22, wFt: 0.75, dFt: 3.0, elevFt: stair.fromElevation + riserFt * 1, nosDir: 'east' });
    steps.push({ xFt: 14.625, yFt: 33.22, wFt: 0.75, dFt: 3.0, elevFt: stair.fromElevation + riserFt * 2, nosDir: 'east' });
    // South 3x3 corner landing (riser 3)
    steps.push({ xFt: 16.5, yFt: 33.22, wFt: 3.0, dFt: 3.0, elevFt: stair.fromElevation + riserFt * 3, nosDir: 'north' });

    // 2. Main straight flight: 13 treads walking North (y=31.72 -> 21.96)
    const straightLen = stair.straightStartY - stair.straightEndY;
    const treadDFt = straightLen / stair.numStraightTreads;
    for (let i = 0; i < stair.numStraightTreads; i++) {
      const cy = stair.straightStartY - (i + 0.5) * treadDFt;
      steps.push({
        xFt: 16.5,
        yFt: cy,
        wFt: 3.0,
        dFt: treadDFt,
        elevFt: stair.fromElevation + riserFt * (4 + i),
        nosDir: 'north',
      });
    }

    // 3. North 3x3 corner landing (y=18.75..21.96, x=15.0..18.0) - riser 17
    steps.push({
      xFt: 16.5,
      yFt: 20.35,
      wFt: 3.0,
      dFt: 3.21,
      elevFt: stair.fromElevation + riserFt * 17,
      nosDir: 'west',
    });

    // 4. Final step onto upper slab (x=14.25..15.0 -> 13.5..14.25) - riser 18 reaches upper floor
    steps.push({
      xFt: 14.25,
      yFt: 20.25,
      wFt: 1.5,
      dFt: 3.0,
      elevFt: stair.toElevation - 0.02,
      nosDir: 'west',
    });

    // Sloped RCC waist slab underneath the main straight flight (critical for GF Toilet headroom check!)
    const startPt = toThreeXZ(16.5, stair.straightStartY);
    const endPt = toThreeXZ(16.5, stair.straightEndY);
    const startY = (stair.fromElevation + riserFt * 3) * FT_TO_M;
    const endY = (stair.fromElevation + riserFt * 16.5) * FT_TO_M;
    const dy = endY - startY;
    const dz = endPt[1] - startPt[1];
    const slopeLen = Math.hypot(dy, dz);
    const pitch = Math.atan2(dy, -dz);

    return { steps, riserM, startPt, endPt, startY, endY, slopeLen, pitch };
  }, [stair]);

  const railX = toThreeXZ(15.08, 26.8)[0];
  const [, railZ0] = toThreeXZ(15.08, 31.72);
  const [, railZ1] = toThreeXZ(15.08, 21.96);
  const railCenterZ = (railZ0 + railZ1) / 2;
  const railCenterY = (data.startY + data.endY) / 2 + 0.46;

  return (
    <group name={stair.id}>
      {data.steps.map((s, idx) => {
        const [tx, tz] = toThreeXZ(s.xFt, s.yFt);
        const topY = s.elevFt * FT_TO_M;
        const wM = s.wFt * FT_TO_M;
        const dM = s.dFt * FT_TO_M;
        const bodyH = Math.max(data.riserM, 0.16);
        return (
          <group key={idx} position={[tx, topY, tz]}>
            {/* White/Plastered Riser Block */}
            <mesh position={[0, -bodyH / 2 - 0.02, 0]} material={mats.intWall} castShadow receiveShadow>
              <boxGeometry args={[wM, bodyH, dM]} />
            </mesh>
            {/* Granite Tread Nosing Cap */}
            <mesh position={[0, -0.015, 0]} material={mats.granite} castShadow receiveShadow>
              <boxGeometry args={[wM + 0.015, 0.03, dM + 0.015]} />
            </mesh>
          </group>
        );
      })}

      {/* Sloped RCC Waist Slab (visible under the stairs inside GF Toilet / Hall) */}
      <mesh
        position={[data.startPt[0], (data.startY + data.endY) / 2 - 0.16, (data.startPt[1] + data.endPt[1]) / 2]}
        rotation={[data.pitch, 0, 0]}
        material={mats.intWall}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[3.0 * FT_TO_M, 0.14, data.slopeLen + 0.2]} />
      </mesh>

      {/* Sloped Glass Balustrade + Teak/SS Handrail along inner edge x=15' */}
      <mesh
        position={[railX, railCenterY, railCenterZ]}
        rotation={[data.pitch, 0, 0]}
        material={mats.clearGlass}
      >
        <boxGeometry args={[0.016, 0.85, data.slopeLen]} />
      </mesh>
      <mesh
        position={[railX, railCenterY + 0.44, railCenterZ]}
        rotation={[data.pitch, 0, 0]}
        material={mats.woodDark}
        castShadow
      >
        <boxGeometry args={[0.055, 0.045, data.slopeLen + 0.1]} />
      </mesh>
      {/* Brushed SS Handrail Posts */}
      {[0, 0.5, 1].map((t, i) => {
        const pz = THREE.MathUtils.lerp(railZ0, railZ1, t);
        const py = THREE.MathUtils.lerp(data.startY, data.endY, t) + 0.45;
        return (
          <mesh key={i} position={[railX, py, pz]} material={mats.brushedSteel} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.9, 10]} />
          </mesh>
        );
      })}
    </group>
  );
};
