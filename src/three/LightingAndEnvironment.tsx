import React, { Component, ReactNode, Suspense, useEffect, useMemo } from 'react';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import SunCalc from 'suncalc';
import { LightingMode } from '../types/architecture';
import { toThree } from './geometryUtils';

const InvalidateOnMount: React.FC = () => {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate]);
  return null;
};

class FXBoundary extends Component<{ fallback?: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}

interface LightingProps {
  mode: LightingMode;
  hourOfDay: number;
  lat: number;
  lon: number;
  enableAO: boolean;
}

const ProceduralFallbackEnv: React.FC<{ isNight: boolean; isSunset: boolean }> = ({ isNight, isSunset }) => (
  <Environment resolution={256} frames={1} environmentIntensity={isNight ? 0.25 : 0.85}>
    <color attach="background" args={[isNight ? '#0b1528' : isSunset ? '#df8a5a' : '#87b8e6']} />
    <Lightformer
      form="rect"
      intensity={isNight ? 0.3 : 2.8}
      color={isNight ? '#334155' : '#fff8ec'}
      scale={[26, 14, 1]}
      position={[8, 12, 6]}
      rotation={[Math.PI / 3, 0, 0]}
    />
    <Lightformer
      form="rect"
      intensity={isNight ? 0.25 : 1.5}
      color={isSunset ? '#ff9e64' : '#c6e2ff'}
      scale={[26, 10, 1]}
      position={[-10, 8, -8]}
      rotation={[Math.PI / 2.5, Math.PI / 3, 0]}
    />
    <Lightformer
      form="ring"
      intensity={isNight ? 0.2 : 0.9}
      color="#a89e92"
      scale={18}
      position={[0, -5, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    />
  </Environment>
);

export const LightingAndEnvironment: React.FC<LightingProps> = ({
  mode,
  hourOfDay,
  lat,
  lon,
  enableAO,
}) => {
  const { sunVec, altitudeDeg, sunColor, sunIntensity } = useMemo(() => {
    const d = new Date(2026, 4, 15, Math.floor(hourOfDay), Math.round((hourOfDay % 1) * 60), 0);
    const effectiveHour = mode === 'night' ? 21.0 : mode === 'sunset' ? 17.8 : hourOfDay;
    d.setHours(Math.floor(effectiveHour), Math.round((effectiveHour % 1) * 60), 0);

    const pos = SunCalc.getPosition(d, lat, lon);
    const alt = Math.max(pos.altitude, 0.04);
    const dist = 38;
    const horiz = dist * Math.cos(alt);

    const x = -horiz * Math.sin(pos.azimuth);
    const y = dist * Math.sin(alt);
    const z = horiz * Math.cos(pos.azimuth);

    const deg = (pos.altitude * 180) / Math.PI;
    let color = '#fff8ee';
    let intensity = 1.95;
    if (mode === 'night' || deg <= 0) {
      color = '#8cb4ff';
      intensity = 0.28;
    } else if (mode === 'sunset' || deg < 18) {
      color = '#ffae66';
      intensity = 1.65;
    }

    return {
      sunVec: [x, y, z] as [number, number, number],
      altitudeDeg: deg,
      sunColor: color,
      sunIntensity: intensity,
    };
  }, [mode, hourOfDay, lat, lon]);

  const isNight = mode === 'night' || altitudeDeg <= 0;
  const isSunset = mode === 'sunset';
  const interiorPower = isNight ? 4.2 : isSunset ? 2.1 : 0.45;
  const bgColor = isNight ? '#0a101d' : isSunset ? '#d88e68' : '#b7d4ec';
  const canLoadLocalHdr = typeof window !== 'undefined' && window.location.protocol !== 'file:';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 32, 85]} />

      {/* Physical Sky for dynamic SunCalc hour changes */}
      {!isNight && !isSunset && (
        <Sky
          distance={450000}
          sunPosition={sunVec}
          turbidity={4.0}
          rayleigh={1.1}
          mieCoefficient={0.004}
          mieDirectionalG={0.82}
        />
      )}

      {/* Real CC0 Poly Haven HDRI IBL + Sunset Backdrop (with procedural Lightformer fallback for file://) */}
      {canLoadLocalHdr ? (
        <FXBoundary fallback={<ProceduralFallbackEnv isNight={isNight} isSunset={isSunset} />}>
          <Suspense fallback={<ProceduralFallbackEnv isNight={isNight} isSunset={isSunset} />}>
            <Environment
              files={isSunset ? '/assets/sky_sunset.hdr' : '/assets/sky_day.hdr'}
              background={isSunset}
              backgroundBlurriness={0.03}
              environmentIntensity={isNight ? 0.25 : isSunset ? 0.8 : 0.52}
            />
            <InvalidateOnMount />
          </Suspense>
        </FXBoundary>
      ) : (
        <ProceduralFallbackEnv isNight={isNight} isSunset={isSunset} />
      )}

      <hemisphereLight
        args={[
          isNight ? '#2c4268' : isSunset ? '#ffd0a6' : '#d6ebff',
          isNight ? '#111827' : '#7b7267',
          isNight ? 0.35 : 0.36,
        ]}
      />

      {/* Primary Sun / Moon Key Light */}
      <directionalLight
        position={sunVec}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.00018}
        shadow-normalBias={0.015}
        shadow-camera-near={5}
        shadow-camera-far={65}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />

      {/* Opposite Sky-Bounce Fill Light so shaded facades retain depth */}
      <directionalLight
        position={[-sunVec[0] * 0.6, 14, -sunVec[2] * 0.6]}
        intensity={isNight ? 0.15 : 0.24}
        color={isSunset ? '#9bb8e8' : '#cfe5ff'}
      />

      {/* Interior & Exterior Accent Lights (active only in Sunset / Night to keep Day mode ultra-fast) */}
      {(isNight || isSunset) && (
        <>
          <pointLight position={toThree(7.0, 18.0, 26.8)} intensity={interiorPower * 2.2} distance={12} decay={1.8} color="#ffdca8" />
          <pointLight position={toThree(8.0, 10.5, 34.0)} intensity={interiorPower * 1.6} distance={11} decay={2} color="#ffe8c8" />
          <pointLight position={toThree(8.5, 20.5, 26.0)} intensity={interiorPower * 1.4} distance={12} decay={2} color="#ffe2ba" />
          <pointLight position={toThree(9.5, 11.2, 2.0)} intensity={interiorPower * 1.6} distance={9} decay={2} color="#ffd296" />
        </>
      )}

      {/* Post-processing: Sharp SMAA Edges + Tight N8AO + Selective Bloom + ACES Tone Mapping */}
      <FXBoundary>
        <EffectComposer multisampling={0}>
          {enableAO ? (
            <N8AO
              halfRes
              aoRadius={0.34}
              distanceFalloff={0.6}
              intensity={isNight ? 1.6 : 1.85}
              aoSamples={12}
              denoiseSamples={4}
              denoiseRadius={6}
              quality="medium"
            />
          ) : (
            <N8AO halfRes aoRadius={0.1} intensity={0} quality="performance" />
          )}
          <Bloom mipmapBlur luminanceThreshold={1.65} intensity={isNight ? 0.58 : isSunset ? 0.25 : 0.0} />
          <SMAA />
          <Vignette eskil={false} offset={0.28} darkness={0.2} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </FXBoundary>
    </>
  );
};
