import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import houseSpecRaw from './data/houseSpec.json';
import {
  CameraPresetId,
  FloorKey,
  HouseSpec,
  LightingMode,
  RoomSelection,
} from './types/architecture';
import { getMaterialLibrary } from './three/materials';
import { HouseStructure } from './three/HouseStructure';
import { InteriorFurnishings } from './three/InteriorFurnishings';
import { LightingAndEnvironment } from './three/LightingAndEnvironment';
import { CAMERA_PRESETS, WalkthroughControls } from './three/WalkthroughControls';
import { MeasurementLayer } from './three/MeasurementLayer';
import { ControlPanel } from './components/ControlPanel';
import { exportSceneToGlb } from './utils/exportGlb';

const houseSpec = houseSpecRaw as unknown as HouseSpec;

const ALL_DOOR_IDS = [
  'D-gf-main',
  'D-gf-back',
  'D-gf-wc',
  'D-ff-balc',
  'D-ff-fb',
  'D-ff-ft',
  'D-ff-rb',
  'D-ff-rt',
  'D-sf-ter',
  'D-sf-rb',
  'D-sf-rt',
];

const SceneSyncBridge: React.FC<{
  invalidateRef: React.MutableRefObject<(() => void) | null>;
  shadowDeps: unknown[];
}> = ({ invalidateRef, shadowDeps }) => {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    invalidateRef.current = invalidate;
  }, [invalidate, invalidateRef]);
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, shadowDeps);
  return null;
};

export default function App() {
  const invalidateRef = useRef<(() => void) | null>(null);
  const mats = useMemo(() => getMaterialLibrary(() => invalidateRef.current?.()), []);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [visibleFloors, setVisibleFloors] = useState<Record<FloorKey | 'roof', boolean>>({
    ground: true,
    first: true,
    second: true,
    roof: true,
  });
  const [showFurniture, setShowFurniture] = useState(true);
  const [showColumnsHighlight, setShowColumnsHighlight] = useState(false);
  const [showPlotBounds, setShowPlotBounds] = useState(true);
  const [explodeGap, setExplodeGap] = useState(0);

  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [hourOfDay, setHourOfDay] = useState(9.5);
  const [enableAO, setEnableAO] = useState(true);

  const [presetTrigger, setPresetTrigger] = useState<{ id: CameraPresetId; seq: number }>({
    id: 'hero',
    seq: 0,
  });
  const [walkMode, setWalkMode] = useState(false);
  const [walkFloor, setWalkFloor] = useState<FloorKey>('ground');

  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<[number, number, number][]>([]);
  const [openDoors, setOpenDoors] = useState<Set<string>>(() => new Set(['D-gf-main', 'D-ff-balc']));
  const [selectedRoom, setSelectedRoom] = useState<RoomSelection | null>(null);
  const [exporting, setExporting] = useState(false);

  const toggleFloor = useCallback((k: FloorKey | 'roof') => {
    setVisibleFloors((prev) => ({ ...prev, [k]: !prev[k] }));
  }, []);

  const toggleDoor = useCallback((id: string) => {
    setOpenDoors((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAllDoors = useCallback(() => {
    setOpenDoors((prev) => (prev.size > 0 ? new Set() : new Set(ALL_DOOR_IDS)));
  }, []);

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setWalkMode(false);
    setPresetTrigger((prev) => ({ id, seq: prev.seq + 1 }));
    // Automatically reveal relevant floors when picking interior presets
    if (id === 'kitchen' || id === 'stairClearance' || id === 'doubleHeight') {
      setVisibleFloors((prev) => ({ ...prev, ground: true, first: id === 'doubleHeight', second: false, roof: false }));
    } else if (id === 'firstBedroom') {
      setVisibleFloors({ ground: true, first: true, second: false, roof: false });
    } else if (id === 'terrace') {
      setVisibleFloors({ ground: true, first: true, second: true, roof: false });
    } else if (id === 'hero' || id === 'front') {
      setVisibleFloors({ ground: true, first: true, second: true, roof: true });
    } else if (id === 'top') {
      setVisibleFloors({ ground: true, first: true, second: true, roof: false });
    }
  }, []);

  const handleSceneClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!measureMode) return;
      e.stopPropagation();
      const pt: [number, number, number] = [e.point.x, e.point.y, e.point.z];
      setMeasurePoints((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
    },
    [measureMode],
  );

  const handleExportGlb = useCallback(async () => {
    if (!sceneRef.current) return;
    setExporting(true);
    try {
      await exportSceneToGlb(sceneRef.current, 'avinash-house.glb');
    } finally {
      setExporting(false);
    }
  }, []);

  const handleCapturePhoto = useCallback(() => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `avinash-house-${presetTrigger.id}-${lightingMode}.png`;
    a.click();
  }, [presetTrigger.id, lightingMode]);

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden">
      <ControlPanel
        visibleFloors={visibleFloors}
        onToggleFloor={toggleFloor}
        showFurniture={showFurniture}
        onToggleFurniture={() => setShowFurniture((v) => !v)}
        showColumnsHighlight={showColumnsHighlight}
        onToggleColumnsHighlight={() => setShowColumnsHighlight((v) => !v)}
        showPlotBounds={showPlotBounds}
        onTogglePlotBounds={() => setShowPlotBounds((v) => !v)}
        explodeGap={explodeGap}
        onChangeExplode={setExplodeGap}
        lightingMode={lightingMode}
        onChangeLighting={setLightingMode}
        hourOfDay={hourOfDay}
        onChangeHour={setHourOfDay}
        enableAO={enableAO}
        onToggleAO={() => setEnableAO((v) => !v)}
        activePreset={presetTrigger.id}
        onSelectPreset={handleSelectPreset}
        walkMode={walkMode}
        onToggleWalk={() => setWalkMode((v) => !v)}
        walkFloor={walkFloor}
        onChangeWalkFloor={(f) => {
          setWalkFloor(f);
          if (!walkMode) setWalkMode(true);
        }}
        measureMode={measureMode}
        onToggleMeasure={() => setMeasureMode((v) => !v)}
        onClearMeasure={() => setMeasurePoints([])}
        onToggleAllDoors={toggleAllDoors}
        doorsOpenCount={openDoors.size}
        onExportGlb={handleExportGlb}
        onCapturePhoto={handleCapturePhoto}
        exporting={exporting}
      />

      {/* Top-Right Compass & Hints */}
      <div className="fixed top-3 right-3 z-20 flex flex-col items-end gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800 text-xs text-slate-300 shadow-lg">
          <span className="text-sky-400 font-semibold">N</span> Road Front • Click rooms for dimensions • Click doors to swing
        </div>
        {walkMode && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 text-xs shadow-lg">
            Click inside 3D view to steer • <b>W/A/S/D</b> move • <b>Q/E</b> up/down • <b>Shift</b> sprint • <b>ESC</b> exit
          </div>
        )}
        {selectedRoom && (
          <div className="pointer-events-auto px-3.5 py-2.5 rounded-xl bg-slate-950/90 backdrop-blur-md border border-sky-500/60 text-slate-100 text-xs shadow-xl min-w-[210px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[10px] uppercase tracking-wider text-sky-400 font-semibold">
                {selectedRoom.floor}
              </span>
              <button
                onClick={() => setSelectedRoom(null)}
                className="text-slate-400 hover:text-white text-[11px]"
              >
                ✕
              </button>
            </div>
            <div className="text-sm font-semibold mt-0.5">{selectedRoom.room.name}</div>
            <div className="text-slate-300 font-mono mt-0.5">{selectedRoom.room.dims}</div>
          </div>
        )}
      </div>

      {/* Main 3D Canvas (on-demand rendering + crisp sharp DPR + cached shadow maps) */}
      <Canvas
        frameloop="demand"
        shadows
        dpr={[1, 2]}
        camera={{
          fov: 45,
          near: 0.25,
          far: 150,
          position: CAMERA_PRESETS.hero.pos,
        }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ scene, gl }) => {
          sceneRef.current = scene;
          glCanvasRef.current = gl.domElement;
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
        }}
      >
        <SceneSyncBridge
          invalidateRef={invalidateRef}
          shadowDeps={[visibleFloors, showFurniture, explodeGap, lightingMode, hourOfDay, openDoors]}
        />
        <LightingAndEnvironment
          mode={lightingMode}
          hourOfDay={hourOfDay}
          lat={houseSpec.meta.defaultLocation.lat}
          lon={houseSpec.meta.defaultLocation.lon}
          enableAO={enableAO}
        />

        <group onClick={handleSceneClick}>
          <HouseStructure
            spec={houseSpec}
            mats={mats}
            visibleFloors={visibleFloors}
            showColumnsHighlight={showColumnsHighlight}
            showPlotBounds={showPlotBounds}
            explodeGap={explodeGap}
            lightingMode={lightingMode}
            openDoors={openDoors}
            onToggleDoor={toggleDoor}
            onSelectRoom={setSelectedRoom}
          />
          <InteriorFurnishings
            mats={mats}
            carSpec={houseSpec.site.car}
            visibleFloors={visibleFloors}
            showFurniture={showFurniture}
            lightingMode={lightingMode}
            explodeGap={explodeGap}
          />
        </group>

        <MeasurementLayer points={measurePoints} />

        <WalkthroughControls
          presetTrigger={presetTrigger}
          walkMode={walkMode}
          walkFloor={walkFloor}
          onExitWalk={() => setWalkMode(false)}
        />
      </Canvas>
    </div>
  );
}
