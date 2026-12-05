import React, { Component, ReactNode, Suspense, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MaterialLibrary } from './materials';

interface SwiftCarModelProps {
  position: [number, number, number];
  rotationY?: number;
  mats: MaterialLibrary;
  lightsOn: boolean;
}

const SWIFT_GLB_URL = '/assets/models/swift.glb';
const DRACO_DECODER_PATH = '/assets/draco/';

/**
 * 2024 Maruti Suzuki Swift (4th Gen, Dual-Tone Metallic Blue + Midnight Black Roof).
 * Primary visual: User-provided 2024 Suzuki Swift GLB (Draco + WebP optimized to 3.93 MB,
 * 1:1 scale: ~3.868 m length, ~1.724 m body / 1.889 m mirrors width), centered & grounded on y=0.
 * Instant fallback / file:// mode: Precision procedural 2024 Maruti Suzuki Swift.
 */
class GlbErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Fallback cleanly renders procedural Swift if GLB fails to load
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const SwiftGlbMesh: React.FC<{ lightsOn: boolean }> = ({ lightsOn }) => {
  const gltf = useGLTF(SWIFT_GLB_URL, DRACO_DECODER_PATH);
  const { gl, invalidate } = useThree();

  const { clonedScene, beamMats, tailMats } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const beams: THREE.MeshStandardMaterial[] = [];
    const tails: THREE.MeshStandardMaterial[] = [];

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      const srcList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const nextList = srcList.map((rawMat) => {
        const m = rawMat.clone();
        const name = (m.name || '').toLowerCase();

        if (m instanceof THREE.MeshPhysicalMaterial || m instanceof THREE.MeshStandardMaterial) {
          // Disable expensive double-scene transmission render passes for crisp frameloop="demand" glass
          if (m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0) {
            m.transmission = 0;
            m.transparent = true;
            if (name === 'red_emis') {
              m.opacity = 0.86;
            } else if (name === 'glass') {
              m.opacity = 0.56;
            } else if (name === 'inglass' || name === 'reflection') {
              m.opacity = 0.36;
            }
          }

          if (name === 'exterior') {
            if (m instanceof THREE.MeshPhysicalMaterial) {
              m.clearcoat = 1.0;
              m.clearcoatRoughness = 0.05;
            }
            m.metalness = Math.max(m.metalness, 0.42);
            m.roughness = Math.min(m.roughness, 0.22);
            m.envMapIntensity = 1.45;
          } else if (name === 'exterior-roof') {
            if (m instanceof THREE.MeshPhysicalMaterial) {
              m.clearcoat = 1.0;
              m.clearcoatRoughness = 0.06;
            }
            m.roughness = Math.min(m.roughness, 0.18);
            m.envMapIntensity = 1.35;
          } else if (name === 'glass' || name === 'glass.002') {
            if (m instanceof THREE.MeshPhysicalMaterial) {
              m.clearcoat = 1.0;
              m.clearcoatRoughness = 0.03;
            }
            m.transparent = true;
            m.opacity = name === 'glass.002' ? 0.28 : 0.56;
            m.roughness = 0.05;
            m.envMapIntensity = 1.85;
          } else if (name === 'lights-beam') {
            m.emissive = new THREE.Color('#fef9c3');
            beams.push(m);
          } else if (name === 'red_emis') {
            m.emissive = new THREE.Color('#ef4444');
            tails.push(m);
          }
        }
        return m;
      });

      mesh.material = Array.isArray(mesh.material) ? nextList : nextList[0];
      const primary = nextList[0];
      mesh.receiveShadow = true;
      mesh.castShadow = !(primary && 'transparent' in primary && primary.transparent);
    });

    // Normalize pivot cleanly: center X/Z and place tyre bottoms flush at local y = 0
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    box.getCenter(center);
    root.position.set(-center.x, -box.min.y, -center.z);
    root.updateMatrixWorld(true);

    return { clonedScene: root, beamMats: beams, tailMats: tails };
  }, [gltf.scene]);

  useEffect(() => {
    for (const m of beamMats) {
      m.emissiveIntensity = lightsOn ? 3.2 : 0.45;
      m.needsUpdate = true;
    }
    for (const m of tailMats) {
      m.emissiveIntensity = lightsOn ? 2.6 : 0.4;
      m.needsUpdate = true;
    }
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [beamMats, tailMats, lightsOn, gl, invalidate]);

  return <primitive object={clonedScene} />;
};

const FRONT_AXLE_Z = 1.15;
const REAR_AXLE_Z = -1.3;
const TIRE_RADIUS = 0.3108;
const RIM_RADIUS = 0.1905;
const TIRE_WIDTH = 0.185;
const WHEEL_TRACK_HALF = 0.765;

function makeLicensePlateTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(14, 14, 34, 100);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 31, 74);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 66px sans-serif';
  ctx.fillText(text, 278, 86);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeAlloySpokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#11151d';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#d4dbe4';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const baseAngle = (i * Math.PI * 2) / 5;
    for (const offset of [-0.15, 0.15]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(baseAngle + offset);
      const grad = ctx.createLinearGradient(0, -230, 32, 0);
      grad.addColorStop(0, '#eef2f6');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-11, -46);
      ctx.lineTo(-19, -226);
      ctx.lineTo(13, -226);
      ctx.lineTo(16, -46);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + 0.3;
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSuzukiBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(12, 12, 104, 104, 22);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 100, 100);
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(68, 22);
  ctx.lineTo(100, 44);
  ctx.lineTo(58, 66);
  ctx.lineTo(94, 86);
  ctx.lineTo(60, 108);
  ctx.lineTo(28, 86);
  ctx.lineTo(70, 64);
  ctx.lineTo(34, 44);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const ProceduralSwiftCar: React.FC<{
  mats: MaterialLibrary;
  lightsOn: boolean;
}> = ({ mats, lightsOn }) => {
  const bluePaintMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        name: 'SwiftLusterBlueMetallic',
        color: '#1342c6',
        metalness: 0.45,
        roughness: 0.19,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.55,
      }),
    [],
  );

  const blackRoofMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        name: 'SwiftMidnightBlackRoof',
        color: '#10141c',
        metalness: 0.32,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.5,
      }),
    [],
  );

  const trimBlackMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        name: 'SwiftMatteTrim',
        color: '#161a22',
        roughness: 0.72,
        metalness: 0.08,
      }),
    [],
  );

  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        name: 'SwiftTintedGlass',
        color: '#0e1726',
        metalness: 0.15,
        roughness: 0.05,
        transparent: true,
        opacity: 0.64,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 2.1,
      }),
    [],
  );

  const tireMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        name: 'SwiftRubberTire',
        color: '#14171d',
        roughness: 0.86,
        metalness: 0.02,
      }),
    [],
  );

  const interiorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.88 }),
    [],
  );

  const drlMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#ffffff',
        emissiveIntensity: lightsOn ? 2.6 : 0.7,
        roughness: 0.2,
      }),
    [lightsOn],
  );

  const headlampGlowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fefce8',
        emissive: '#fef3c7',
        emissiveIntensity: lightsOn ? 2.8 : 0.18,
        roughness: 0.18,
      }),
    [lightsOn],
  );

  const tailLampMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#ef4444',
        emissiveIntensity: lightsOn ? 2.4 : 0.42,
        roughness: 0.22,
      }),
    [lightsOn],
  );

  const plateMat = useMemo(() => {
    const tex = makeLicensePlateTexture('SWIFT');
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.08 });
  }, []);

  const alloyFaceMat = useMemo(() => {
    const tex = makeAlloySpokeTexture();
    return new THREE.MeshPhysicalMaterial({
      map: tex,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
    });
  }, []);

  const badgeMat = useMemo(() => {
    const tex = makeSuzukiBadgeTexture();
    return new THREE.MeshPhysicalMaterial({
      map: tex,
      transparent: true,
      metalness: 0.78,
      roughness: 0.2,
      clearcoat: 0.9,
    });
  }, []);

  const lowerBodyGeom = useMemo(() => {
    const sillY = 0.195;
    const archR = 0.398;
    const dy = TIRE_RADIUS - sillY;
    const alpha = Math.asin(dy / archR);
    const dx = archR * Math.cos(alpha);

    const shape = new THREE.Shape();
    shape.moveTo(-1.895, sillY);
    shape.lineTo(REAR_AXLE_Z - dx, sillY);
    shape.absarc(REAR_AXLE_Z, TIRE_RADIUS, archR, Math.PI + alpha, -alpha, true);
    shape.lineTo(FRONT_AXLE_Z - dx, sillY);
    shape.absarc(FRONT_AXLE_Z, TIRE_RADIUS, archR, Math.PI + alpha, -alpha, true);
    shape.lineTo(1.855, sillY);
    shape.quadraticCurveTo(1.9, 0.38, 1.885, 0.63);
    shape.quadraticCurveTo(1.83, 0.74, 1.66, 0.78);
    shape.quadraticCurveTo(1.18, 0.89, 0.64, 0.95);
    shape.lineTo(-1.46, 1.03);
    shape.quadraticCurveTo(-1.74, 1.01, -1.875, 0.68);
    shape.quadraticCurveTo(-1.9, 0.42, -1.895, sillY);
    shape.closePath();

    const bevelThickness = 0.065;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 1.735 - bevelThickness * 2,
      bevelEnabled: true,
      bevelThickness,
      bevelSize: 0.03,
      bevelSegments: 4,
      curveSegments: 24,
    });
    g.translate(0, 0, -(1.735 - bevelThickness * 2) / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);

  const roofCapGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.54, 1.375);
    shape.lineTo(0.08, 1.375);
    shape.quadraticCurveTo(-0.02, 1.47, -0.38, 1.488);
    shape.quadraticCurveTo(-1.05, 1.49, -1.48, 1.445);
    shape.lineTo(-1.6, 1.425);
    shape.closePath();

    const bevelThickness = 0.045;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 1.24 - bevelThickness * 2,
      bevelEnabled: true,
      bevelThickness,
      bevelSize: 0.032,
      bevelSegments: 3,
      curveSegments: 16,
    });
    g.translate(0, 0, -(1.24 - bevelThickness * 2) / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);

  const frontGrilleGeom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.36, 0.14);
    s.lineTo(0.36, 0.14);
    s.quadraticCurveTo(0.49, 0.09, 0.48, -0.02);
    s.quadraticCurveTo(0.44, -0.14, 0.28, -0.15);
    s.lineTo(-0.28, -0.15);
    s.quadraticCurveTo(-0.44, -0.14, -0.48, -0.02);
    s.quadraticCurveTo(-0.49, 0.09, -0.36, 0.14);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.computeVertexNormals();
    return g;
  }, []);

  const tireGeom = useMemo(() => {
    const hw = TIRE_WIDTH / 2;
    const pts = [
      new THREE.Vector2(RIM_RADIUS - 0.004, -hw * 0.86),
      new THREE.Vector2(TIRE_RADIUS - 0.026, -hw),
      new THREE.Vector2(TIRE_RADIUS, -hw * 0.72),
      new THREE.Vector2(TIRE_RADIUS, hw * 0.72),
      new THREE.Vector2(TIRE_RADIUS - 0.026, hw),
      new THREE.Vector2(RIM_RADIUS - 0.004, hw * 0.86),
    ];
    const g = new THREE.LatheGeometry(pts, 32);
    g.rotateZ(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group>
      <mesh geometry={lowerBodyGeom} material={bluePaintMat} castShadow receiveShadow />
      <mesh position={[0, 0.42, -0.05]} material={trimBlackMat} castShadow>
        <boxGeometry args={[1.32, 0.44, 3.35]} />
      </mesh>
      {[-0.82, 0.82].map((sx, i) => (
        <mesh key={i} position={[sx, 0.19, -0.075]} material={trimBlackMat} castShadow>
          <boxGeometry args={[0.08, 0.055, 1.62]} />
        </mesh>
      ))}
      <mesh position={[0, 0.185, 1.84]} material={trimBlackMat} castShadow>
        <boxGeometry args={[1.48, 0.045, 0.16]} />
      </mesh>
      <mesh position={[0, 0.23, -1.87]} material={trimBlackMat} castShadow>
        <boxGeometry args={[1.44, 0.13, 0.1]} />
      </mesh>
      <mesh geometry={roofCapGeom} material={blackRoofMat} castShadow receiveShadow />
      <mesh position={[0, 1.43, -1.16]} rotation={[-0.45, 0, 0]} material={trimBlackMat} castShadow>
        <cylinderGeometry args={[0.008, 0.013, 0.2, 8]} />
      </mesh>
      {[-0.585, 0.585].map((px, i) => (
        <mesh
          key={`ap-${i}`}
          position={[px * 0.96, 1.19, 0.36]}
          rotation={[0.84, 0, i === 0 ? -0.14 : 0.14]}
          material={blackRoofMat}
          castShadow
        >
          <boxGeometry args={[0.075, 0.075, 0.82]} />
        </mesh>
      ))}
      {[-0.635, 0.635].map((px, i) => (
        <mesh
          key={`bp-${i}`}
          position={[px, 1.2, -0.32]}
          rotation={[0, 0, i === 0 ? -0.17 : 0.17]}
          material={blackRoofMat}
        >
          <boxGeometry args={[0.05, 0.44, 0.1]} />
        </mesh>
      ))}
      {[-0.59, 0.59].map((px, i) => (
        <mesh
          key={`cp-${i}`}
          position={[px, 1.22, -1.36]}
          rotation={[-0.62, 0, i === 0 ? -0.16 : 0.16]}
          material={blackRoofMat}
          castShadow
        >
          <boxGeometry args={[0.08, 0.46, 0.28]} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0.35]} rotation={[-0.78, 0, 0]} material={glassMat}>
        <boxGeometry args={[1.18, 0.72, 0.025]} />
      </mesh>
      <mesh position={[0, 1.23, -1.52]} rotation={[0.72, 0, 0]} material={glassMat}>
        <boxGeometry args={[1.12, 0.56, 0.025]} />
      </mesh>
      {[-0.63, 0.63].map((sx, i) => (
        <mesh
          key={`sg-${i}`}
          position={[sx, 1.19, -0.49]}
          rotation={[0, 0, i === 0 ? -0.17 : 0.17]}
          material={glassMat}
        >
          <boxGeometry args={[0.022, 0.38, 1.66]} />
        </mesh>
      ))}
      <group>
        {[-0.33, 0.33].map((sx, i) => (
          <group key={i} position={[sx, 0.88, -0.18]}>
            <mesh position={[0, 0.1, 0]} material={interiorMat}>
              <boxGeometry args={[0.42, 0.44, 0.14]} />
            </mesh>
            <mesh position={[0, 0.38, -0.02]} material={interiorMat}>
              <boxGeometry args={[0.2, 0.16, 0.1]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.88, 0.26]} material={interiorMat}>
          <boxGeometry args={[1.2, 0.22, 0.36]} />
        </mesh>
        <mesh position={[-0.33, 1.0, 0.14]} rotation={[0.48, 0, 0]} material={trimBlackMat}>
          <torusGeometry args={[0.14, 0.018, 8, 20]} />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <group key={`mir-${side}`} position={[side * 0.9615, 0.98, 0.38]}>
          <mesh position={[-side * 0.09, -0.02, 0.02]} material={trimBlackMat}>
            <boxGeometry args={[0.13, 0.04, 0.06]} />
          </mesh>
          <mesh position={[side * 0.02, 0.01, 0]} material={blackRoofMat} castShadow>
            <boxGeometry args={[0.17, 0.1, 0.11]} />
          </mesh>
          <mesh position={[side * 0.02, 0.01, 0.056]} material={drlMat}>
            <boxGeometry args={[0.11, 0.015, 0.01]} />
          </mesh>
        </group>
      ))}
      {[-0.865, 0.865].map((hx, sideIdx) =>
        [-0.08, -0.78].map((hz, doorIdx) => (
          <mesh key={`hdl-${sideIdx}-${doorIdx}`} position={[hx, 0.88 + doorIdx * 0.03, hz]} material={bluePaintMat}>
            <boxGeometry args={[0.028, 0.032, 0.16]} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.49, 1.888]} geometry={frontGrilleGeom} material={trimBlackMat} castShadow />
      <mesh position={[0, 0.47, 1.94]} material={plateMat}>
        <boxGeometry args={[0.46, 0.105, 0.012]} />
      </mesh>
      <mesh position={[0, 0.695, 1.864]} rotation={[-0.45, 0, 0]} material={badgeMat}>
        <planeGeometry args={[0.105, 0.105]} />
      </mesh>
      {[-0.63, 0.63].map((fx, i) => (
        <mesh key={`fog-${i}`} position={[fx, 0.35, 1.855]} rotation={[0, i === 0 ? -0.25 : 0.25, 0]} material={trimBlackMat}>
          <boxGeometry args={[0.2, 0.12, 0.05]} />
        </mesh>
      ))}
      {[-0.63, 0.63].map((lx, i) => {
        const s = i === 0 ? -1 : 1;
        return (
          <group key={`hl-${i}`} position={[lx, 0.68, 1.8]} rotation={[-0.22, s * 0.36, 0]}>
            <mesh material={trimBlackMat}>
              <boxGeometry args={[0.31, 0.12, 0.08]} />
            </mesh>
            <mesh position={[0, 0.005, 0.038]} material={headlampGlowMat}>
              <cylinderGeometry args={[0.038, 0.038, 0.02, 16]} />
            </mesh>
            <mesh position={[s * 0.02, -0.04, 0.042]} material={drlMat}>
              <boxGeometry args={[0.26, 0.02, 0.012]} />
            </mesh>
          </group>
        );
      })}
      {[-0.64, 0.64].map((tx, i) => (
        <group key={`tl-${i}`} position={[tx, 0.85, -1.79]} rotation={[0.24, i === 0 ? 0.28 : -0.28, 0]}>
          <mesh material={trimBlackMat}>
            <boxGeometry args={[0.31, 0.145, 0.06]} />
          </mesh>
          <mesh position={[0, 0, -0.028]} material={tailLampMat}>
            <boxGeometry args={[0.26, 0.095, 0.015]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.49, -1.934]} rotation={[0, Math.PI, 0]} material={plateMat}>
        <boxGeometry args={[0.46, 0.105, 0.012]} />
      </mesh>
      <mesh position={[0, 0.87, -1.805]} rotation={[0.45, Math.PI, 0]} material={badgeMat}>
        <planeGeometry args={[0.095, 0.095]} />
      </mesh>
      <mesh position={[0, 1.44, -1.61]} material={tailLampMat}>
        <boxGeometry args={[0.28, 0.022, 0.02]} />
      </mesh>
      {[
        [-WHEEL_TRACK_HALF, TIRE_RADIUS, FRONT_AXLE_Z],
        [WHEEL_TRACK_HALF, TIRE_RADIUS, FRONT_AXLE_Z],
        [-WHEEL_TRACK_HALF, TIRE_RADIUS, REAR_AXLE_Z],
        [WHEEL_TRACK_HALF, TIRE_RADIUS, REAR_AXLE_Z],
      ].map(([wx, wy, wz], i) => {
        const outSign = wx < 0 ? -1 : 1;
        return (
          <group key={`whl-${i}`} position={[wx, wy, wz]}>
            <mesh geometry={tireGeom} material={tireMat} castShadow />
            <mesh rotation={[0, 0, Math.PI / 2]} material={trimBlackMat}>
              <cylinderGeometry args={[RIM_RADIUS, RIM_RADIUS, TIRE_WIDTH * 0.88, 24]} />
            </mesh>
            <mesh position={[outSign * 0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brushedSteel}>
              <cylinderGeometry args={[0.135, 0.135, 0.022, 20]} />
            </mesh>
            <mesh
              position={[outSign * (TIRE_WIDTH * 0.44), 0, 0]}
              rotation={[0, outSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
              material={alloyFaceMat}
            >
              <circleGeometry args={[RIM_RADIUS, 28]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const SwiftCarModel: React.FC<SwiftCarModelProps> = ({
  position,
  rotationY = 0,
  mats,
  lightsOn,
}) => {
  const canLoadGlb = typeof window !== 'undefined' && window.location.protocol !== 'file:';
  const fallback = <ProceduralSwiftCar mats={mats} lightsOn={lightsOn} />;

  return (
    <group position={position} rotation={[0, rotationY, 0]} name="MarutiSuzukiSwift2024">
      {canLoadGlb ? (
        <GlbErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <SwiftGlbMesh lightsOn={lightsOn} />
          </Suspense>
        </GlbErrorBoundary>
      ) : (
        fallback
      )}
    </group>
  );
};
