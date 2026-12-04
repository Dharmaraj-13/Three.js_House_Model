import React, { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  Footprints,
  Layers,
  Moon,
  Ruler,
  SlidersHorizontal,
  Sun,
  Sunset,
} from 'lucide-react';
import { CameraPresetId, FloorKey, LightingMode } from '../types/architecture';
import { CAMERA_PRESETS } from '../three/WalkthroughControls';

interface ControlPanelProps {
  visibleFloors: Record<FloorKey | 'roof', boolean>;
  onToggleFloor: (k: FloorKey | 'roof') => void;
  showFurniture: boolean;
  onToggleFurniture: () => void;
  showColumnsHighlight: boolean;
  onToggleColumnsHighlight: () => void;
  showPlotBounds: boolean;
  onTogglePlotBounds: () => void;
  explodeGap: number;
  onChangeExplode: (v: number) => void;
  lightingMode: LightingMode;
  onChangeLighting: (m: LightingMode) => void;
  hourOfDay: number;
  onChangeHour: (h: number) => void;
  enableAO: boolean;
  onToggleAO: () => void;
  activePreset: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  walkMode: boolean;
  onToggleWalk: () => void;
  walkFloor: FloorKey;
  onChangeWalkFloor: (f: FloorKey) => void;
  measureMode: boolean;
  onToggleMeasure: () => void;
  onClearMeasure: () => void;
  onToggleAllDoors: () => void;
  doorsOpenCount: number;
  onExportGlb: () => void;
  onCapturePhoto: () => void;
  exporting: boolean;
}

function formatHour(h: number) {
  const hr = Math.floor(h);
  const min = Math.round((h % 1) * 60);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${h12}:${min.toString().padStart(2, '0')} ${ampm}`;
}

export const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="fixed top-4 left-4 z-30 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800/90 backdrop-blur-md border border-slate-700/80 text-slate-100 text-xs font-medium shadow-xl transition"
      >
        <SlidersHorizontal className="w-4 h-4 text-sky-400" />
        Controls
        <ChevronRight className="w-4 h-4 text-slate-400" />
      </button>
    );
  }

  return (
    <aside className="fixed top-3 left-3 bottom-3 z-30 w-80 max-w-[calc(100vw-24px)] flex flex-col rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-slate-800/90 text-slate-100 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-sky-400" />
            <h1 className="text-sm font-semibold tracking-tight">Avinash House 3D</h1>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            21&apos;×53&apos; North-Facing • GF 814 / 1F 814 / 2F 428 sft
          </p>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          title="Collapse panel"
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Controls */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 text-xs">
        {/* Camera Views */}
        <section>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            <Camera className="w-3.5 h-3.5 text-sky-400" /> Camera Presets
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => (
              <button
                key={id}
                onClick={() => props.onSelectPreset(id)}
                className={`px-2.5 py-1.5 rounded-lg text-left truncate border transition ${
                  props.activePreset === id && !props.walkMode
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-200 font-medium'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                {CAMERA_PRESETS[id].label}
              </button>
            ))}
          </div>
        </section>

        {/* First-Person Walkthrough */}
        <section className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/90 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <Footprints className="w-3.5 h-3.5 text-emerald-400" />
              First-Person Walk
            </span>
            <button
              onClick={props.onToggleWalk}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                props.walkMode
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {props.walkMode ? 'Exit Walk' : 'Start Walk'}
            </button>
          </div>
          <div className="flex items-center gap-1">
            {(['ground', 'first', 'second'] as FloorKey[]).map((fk) => (
              <button
                key={fk}
                onClick={() => props.onChangeWalkFloor(fk)}
                className={`flex-1 py-1 rounded text-[11px] border transition ${
                  props.walkFloor === fk
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {fk === 'ground' ? 'Ground' : fk === 'first' ? '1st Flr' : '2nd Flr'}
              </button>
            ))}
          </div>
        </section>

        {/* Sun & Atmosphere */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Sun className="w-3.5 h-3.5 text-amber-400" /> Lighting & Solar Study
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'day' as LightingMode, label: 'Day', icon: Sun },
              { id: 'sunset' as LightingMode, label: 'Sunset', icon: Sunset },
              { id: 'night' as LightingMode, label: 'Night', icon: Moon },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => props.onChangeLighting(id)}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border transition ${
                  props.lightingMode === id
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 font-medium'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
          {props.lightingMode === 'day' && (
            <div className="space-y-1 pt-0.5">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Sun Time (13.08°N, 80.27°E)</span>
                <span className="font-mono text-amber-300">{formatHour(props.hourOfDay)}</span>
              </div>
              <input
                type="range"
                min={6.2}
                max={18.0}
                step={0.1}
                value={props.hourOfDay}
                onChange={(e) => props.onChangeHour(parseFloat(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>
          )}
          <label className="flex items-center justify-between pt-0.5 cursor-pointer text-slate-300">
            <span>N8AO Contact Shadows (Realistic AO)</span>
            <input
              type="checkbox"
              checked={props.enableAO}
              onChange={props.onToggleAO}
              className="accent-sky-400 rounded"
            />
          </label>
        </section>

        {/* Floor & Layer Visibility */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Layers className="w-3.5 h-3.5 text-indigo-400" /> Floors & Structure
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['ground', 'Ground Floor'],
                ['first', 'First Floor'],
                ['second', 'Second Floor'],
                ['roof', 'Roof & Pergola'],
              ] as [FloorKey | 'roof', string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => props.onToggleFloor(key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition ${
                  props.visibleFloors[key]
                    ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-100'
                    : 'bg-slate-900/50 border-slate-800/80 text-slate-500'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Exploded Floor Separation</span>
              <span className="font-mono text-indigo-300">{props.explodeGap.toFixed(1)} m</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.1}
              value={props.explodeGap}
              onChange={(e) => props.onChangeExplode(parseFloat(e.target.value))}
              className="w-full accent-indigo-400"
            />
          </div>

          <div className="space-y-1.5 pt-1 text-slate-300">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Interiors, Car & Furniture</span>
              <input
                type="checkbox"
                checked={props.showFurniture}
                onChange={props.onToggleFurniture}
                className="accent-indigo-400"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Highlight C1 Columns (12&quot;×9&quot;)</span>
              <input
                type="checkbox"
                checked={props.showColumnsHighlight}
                onChange={props.onToggleColumnsHighlight}
                className="accent-rose-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Show Plot Boundary Outline</span>
              <input
                type="checkbox"
                checked={props.showPlotBounds}
                onChange={props.onTogglePlotBounds}
                className="accent-sky-400"
              />
            </label>
          </div>
        </section>

        {/* Interactive Tools */}
        <section className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Ruler className="w-3.5 h-3.5 text-sky-400" /> Inspection Tools
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={props.onToggleMeasure}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border transition ${
                props.measureMode
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                  : 'bg-slate-900/70 border-slate-800 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              {props.measureMode ? 'Measuring (Click 2 pts)' : 'Measure Distance'}
            </button>
            <button
              onClick={props.onClearMeasure}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-white"
            >
              Clear
            </button>
          </div>
          <button
            onClick={props.onToggleAllDoors}
            className="w-full py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-200 hover:bg-slate-800 transition"
          >
            {props.doorsOpenCount > 0 ? 'Close All Doors' : 'Open All Doors'} (or click any door)
          </button>
        </section>
      </div>

      {/* Footer Export Actions */}
      <div className="p-3 border-t border-slate-800/90 bg-slate-900/60 grid grid-cols-2 gap-2">
        <button
          onClick={props.onCapturePhoto}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition"
        >
          <Camera className="w-3.5 h-3.5 text-amber-300" />
          Photo PNG
        </button>
        <button
          onClick={props.onExportGlb}
          disabled={props.exporting}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 text-xs font-semibold transition"
        >
          <Download className="w-3.5 h-3.5" />
          {props.exporting ? 'Exporting...' : 'Export .GLB'}
        </button>
      </div>
    </aside>
  );
};
