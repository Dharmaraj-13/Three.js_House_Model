import React, { useEffect, useRef } from 'react';
import { OrbitControls, PointerLockControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraPresetId, FloorKey } from '../types/architecture';
import { toThree } from './geometryUtils';

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: {
    label: 'Hero 3D Exterior',
    pos: toThree(-18, 22, -22),
    target: toThree(10.5, 14, 25),
  },
  front: {
    label: 'North Front Elevation',
    pos: toThree(10.5, 16, -24),
    target: toThree(10.5, 14, 15),
  },
  top: {
    label: 'Blueprint Top View',
    pos: toThree(10.5, 58, 26.5),
    target: toThree(10.5, 0, 26.5),
  },
  doubleHeight: {
    label: 'Double-Height Hall',
    pos: toThree(4.5, 7.5, 20.5),
    target: toThree(9.5, 14.5, 31.0),
  },
  kitchen: {
    label: 'Kitchen & Dining',
    pos: toThree(15.0, 7.5, 39.5),
    target: toThree(5.5, 5.2, 43.0),
  },
  stairClearance: {
    label: 'Stair / GF Toilet Check',
    pos: toThree(11.0, 6.2, 20.0),
    target: toThree(16.5, 7.0, 24.5),
  },
  firstBedroom: {
    label: '1F Front Bed & Balcony',
    pos: toThree(11.5, 18.0, 15.0),
    target: toThree(7.5, 16.5, 3.0),
  },
  terrace: {
    label: '2F Open Terrace',
    pos: toThree(4.0, 32.0, -3.0),
    target: toThree(11.0, 25.0, 24.0),
  },
};

interface ControlsProps {
  presetTrigger: { id: CameraPresetId; seq: number };
  walkMode: boolean;
  walkFloor: FloorKey;
  onExitWalk: () => void;
}

export const WalkthroughControls: React.FC<ControlsProps> = ({
  presetTrigger,
  walkMode,
  walkFloor,
  onExitWalk,
}) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const orbitRef = useRef<any>(null);
  const { camera, invalidate, performance } = useThree();
  const animRef = useRef<{
    active: boolean;
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
  }>({
    active: false,
    goalPos: new THREE.Vector3(...CAMERA_PRESETS.hero.pos),
    goalTarget: new THREE.Vector3(...CAMERA_PRESETS.hero.target),
  });

  const keysRef = useRef<Record<string, boolean>>({});

  // Trigger camera preset animation
  useEffect(() => {
    const p = CAMERA_PRESETS[presetTrigger.id];
    if (!p) return;
    animRef.current = {
      active: true,
      goalPos: new THREE.Vector3(...p.pos),
      goalTarget: new THREE.Vector3(...p.target),
    };
    invalidate();
  }, [presetTrigger, invalidate]);

  // Snap eye elevation when switching walk floor
  useEffect(() => {
    if (!walkMode) return;
    const eyeElevFt = walkFloor === 'ground' ? 7.4 : walkFloor === 'first' ? 17.9 : 27.9;
    const spawnCoords: Record<FloorKey, [number, number]> = {
      ground: [7.5, 22.0],
      first: [12.0, 24.0],
      second: [11.5, 12.0],
    };
    const [sx, sy] = spawnCoords[walkFloor];
    const [wx, wy, wz] = toThree(sx, eyeElevFt, sy);
    camera.position.set(wx, wy, wz);
    camera.lookAt(...toThree(sx, eyeElevFt, sy + 10));
    animRef.current.active = false;
    invalidate();
  }, [walkMode, walkFloor, camera, invalidate]);

  // Keyboard listener for WASD walk mode
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (walkMode) invalidate();
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [walkMode, invalidate]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (walkMode) {
      const k = keysRef.current;
      const moving =
        k['KeyW'] || k['ArrowUp'] || k['KeyS'] || k['ArrowDown'] ||
        k['KeyA'] || k['ArrowLeft'] || k['KeyD'] || k['ArrowRight'] ||
        k['KeyE'] || k['KeyQ'];
      if (!moving) return;

      const speed = (k['ShiftLeft'] ? 4.2 : 2.3) * dt;
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() > 0.0001) forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      if (k['KeyW'] || k['ArrowUp']) camera.position.addScaledVector(forward, speed);
      if (k['KeyS'] || k['ArrowDown']) camera.position.addScaledVector(forward, -speed);
      if (k['KeyD'] || k['ArrowRight']) camera.position.addScaledVector(right, speed);
      if (k['KeyA'] || k['ArrowLeft']) camera.position.addScaledVector(right, -speed);
      if (k['KeyE']) camera.position.y += speed * 0.7;
      if (k['KeyQ']) camera.position.y -= speed * 0.7;
      state.invalidate();
      return;
    }

    if (animRef.current.active && orbitRef.current) {
      camera.position.lerp(animRef.current.goalPos, dt * 5.2);
      orbitRef.current.target.lerp(animRef.current.goalTarget, dt * 5.2);
      orbitRef.current.update();
      state.invalidate();
      if (
        camera.position.distanceTo(animRef.current.goalPos) < 0.06 &&
        orbitRef.current.target.distanceTo(animRef.current.goalTarget) < 0.06
      ) {
        animRef.current.active = false;
      }
    }
  });

  if (walkMode) {
    return <PointerLockControls onUnlock={onExitWalk} onChange={() => invalidate()} />;
  }

  return (
    <OrbitControls
      ref={orbitRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.01}
      minDistance={1.5}
      maxDistance={45}
      onStart={() => {
        animRef.current.active = false;
        performance.regress();
      }}
      onChange={() => {
        invalidate();
        performance.regress();
      }}
    />
  );
};
