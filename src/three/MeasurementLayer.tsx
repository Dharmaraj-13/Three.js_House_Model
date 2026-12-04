import React, { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { formatFeetInches } from './geometryUtils';

interface MeasurementLayerProps {
  points: [number, number, number][];
}

export const MeasurementLayer: React.FC<MeasurementLayerProps> = ({ points }) => {
  const { distText, midpoint } = useMemo(() => {
    if (points.length < 2) return { distText: '', midpoint: [0, 0, 0] as [number, number, number] };
    const p1 = new THREE.Vector3(...points[0]);
    const p2 = new THREE.Vector3(...points[1]);
    const d = p1.distanceTo(p2);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    return {
      distText: formatFeetInches(d),
      midpoint: [mid.x, mid.y + 0.14, mid.z] as [number, number, number],
    };
  }, [points]);

  return (
    <group name="MeasurementOverlay">
      {points.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      ))}
      {points.length === 2 && (
        <>
          <Line points={[points[0], points[1]]} color="#38bdf8" lineWidth={3} />
          <Html position={midpoint} center>
            <div className="px-2.5 py-1 rounded-md bg-slate-950/90 border border-sky-400/70 text-sky-200 text-xs font-mono whitespace-nowrap shadow-lg">
              {distText}
            </div>
          </Html>
        </>
      )}
    </group>
  );
};
