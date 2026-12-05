export type FloorKey = 'ground' | 'first' | 'second';
export type LightingMode = 'day' | 'sunset' | 'night';

export type CameraPresetId =
  | 'hero'
  | 'front'
  | 'top'
  | 'doubleHeight'
  | 'kitchen'
  | 'stairClearance'
  | 'firstBedroom'
  | 'terrace';

export interface OpeningSpec {
  id: string;
  type: 'door' | 'frenchDoor' | 'window' | 'ventilator' | 'cased';
  offset: number; // feet from wall start
  width: number;  // feet
  sill: number;   // feet above floor
  height: number; // feet
  swingDir?: string;
  label?: string;
  chajja?: boolean;
}

export interface WallSpec {
  id: string;
  start: [number, number];
  end: [number, number];
  thickness: number; // feet
  exterior: boolean;
  openings: OpeningSpec[];
}

export interface SlabSpec {
  id: string;
  elevation: number; // feet
  thickness: number; // feet
  polygon: [number, number][];
  holes?: [number, number][][];
  material: string;
}

export interface RailingSpec {
  id: string;
  points: [number, number][];
  height: number;
  curbHeight: number;
  style: 'glass' | 'parapet';
}

export interface RoomSpec {
  id: string;
  name: string;
  dims: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  floorType: string;
}

export interface FloorSpec {
  label: string;
  areaSft: number;
  baseElevation: number;
  wallHeight: number;
  slabs: SlabSpec[];
  railings?: RailingSpec[];
  walls: WallSpec[];
  rooms: RoomSpec[];
}

export interface ColumnSpec {
  id: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  floors: FloorKey[];
}

export interface StairSpec {
  id: string;
  fromElevation: number;
  toElevation: number;
  width: number;
  entryX: number;
  wallX: number;
  southY: number;
  northY: number;
  straightStartY: number;
  straightEndY: number;
  numStraightTreads: number;
  hasTopSteps: boolean;
}

export interface HouseSpec {
  meta: {
    name: string;
    units: string;
    northDirection: string;
    defaultLocation: { name: string; lat: number; lon: number };
    plot: {
      widthFront: number;
      depthEast: number;
      depthWest: number;
      roadWidth: number;
      polygon: [number, number][];
    };
    elevations: Record<string, number>;
  };
  site: {
    boreWell: { x: number; y: number; diameter: number };
    sump: { x0: number; y0: number; x1: number; y1: number };
    septicTank: { x0: number; y0: number; x1: number; y1: number };
    car: {
      x: number;
      y: number;
      width: number;
      length: number;
      height?: number;
      widthWithMirrors?: number;
      wheelbase?: number;
      heading: string;
    };
  };
  columns: ColumnSpec[];
  floors: {
    ground: FloorSpec;
    first: FloorSpec;
    second: FloorSpec;
    roof: {
      label: string;
      baseElevation: number;
      slabs: SlabSpec[];
      parapet: [number, number][];
    };
  };
  stairs: StairSpec[];
}

export interface RoomSelection {
  floor: string;
  room: RoomSpec;
}
