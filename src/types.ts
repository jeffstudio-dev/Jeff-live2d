export type BlendMode = 'normal' | 'screen' | 'add';

export type LayerRole =
  | 'background'
  | 'veil'
  | 'hair_back'
  | 'body'
  | 'skirt'
  | 'head'
  | 'blink'
  | 'hair_front'
  | 'ribbon'
  | 'weapon'
  | 'custom';

export interface PinLine {
  /** Normalized [0..1] start point (root anchor / fixed end) */
  x0: number;
  y0: number;
  /** Normalized [0..1] end point (direction / bone axis) */
  x1: number;
  y1: number;
}

export type SwayMode = 'linear' | 'strand_flow' | 'spline_flow' | 'rigid';

export interface SpineSwayConfig {
  enabled: boolean;
  /** 'linear' for vertical cloth/ribbons, 'strand_flow' for radial hair, 'spline_flow' for curved multi-bone hair/ribbon splines, 'rigid' for locked pivot */
  mode?: SwayMode;
  /** Optional normalized [[x,y], ...] polyline tracing a curved hair/ribbon bone chain from root (0) to tip (1) */
  spline?: Array<[number, number]>;
  /** Displacement amplitude in normalized canvas height units (e.g. 0.015 = 1.5% height) */
  amplitude: number;
  /** Spatial wave frequency along distance from Pin */
  waveFreq: number;
  /** Secondary harmonic irregularity (0..1) */
  irregularity: number;
  /** Per-strand angular phase staggering for 'strand_flow' mode (0..3) */
  strandSpread?: number;
  /** Sway direction in degrees (used in 'linear' mode) */
  directionDeg: number;
  /** Fixed zero-weight radius around Pin line (normalized) */
  fixedRadius: number;
  /** Influence falloff distance from Pin line (normalized) */
  influenceRadius: number;
  /** Phase offset in [0..1] */
  phaseOffset: number;
  /** Integer loop multiplier (1, 2, 3, 4) for seamless looping */
  periodMult: number;
  /** Pendulum rotation amplitude around Pin root in degrees */
  pendulumDeg: number;
  /** Optional parent rigid pivot (e.g. head neck pivot) inherited before local hair sway */
  parentPivot?: {
    x: number;
    y: number;
    pendulumDeg: number;
    phaseOffset: number;
    periodMult: number;
  } | null;
}

export interface BreathFloatConfig {
  breathEnabled: boolean;
  breathScale: number;
  breathLiftY: number;
  breathPeriodMult: number;
  floatEnabled: boolean;
  floatAmpX: number;
  floatAmpY: number;
  floatPeriodMult: number;
  floatPhaseOffset: number;
}

export interface BlinkConfig {
  enabled: boolean;
  /** How many blinks per loop cycle (usually 1 or 2) */
  blinksPerLoop: number;
  /** Blink duration in seconds */
  blinkDurationSec: number;
  /** Double blink probability / secondary offset */
  doubleBlink: boolean;
}

export interface ChestBounceConfig {
  enabled: boolean;
  /** Normalized bust center X, Y */
  cx: number;
  cy: number;
  /** Gaussian horizontal & vertical radii */
  rx: number;
  ry: number;
  /** Vertical breath rise amplitude */
  breathLift: number;
  /** Radial bust expansion factor during inhale */
  breathSwell: number;
  /** Secondary elastic bounce / jiggle amplitude */
  jiggleAmp: number;
  /** Integer loop cycles (1, 2, 3) */
  periodMult: number;
}

export interface PulseGlowConfig {
  enabled: boolean;
  /** Minimum opacity multiplier [0..1] */
  minOpacity: number;
  /** Maximum opacity multiplier [0..1] */
  maxOpacity: number;
  /** Integer loop cycles (1, 2, 3) */
  periodMult: number;
  /** Optional phase offset [0..1] */
  phaseOffset?: number;
}

export interface LayerConfig {
  id: string;
  label: string;
  role: LayerRole;
  image: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  /** Depth factor for 2.5D camera parallax (-0.4 background to +0.8 foreground) */
  zDepth: number;
  /** Mesh grid divisions for Spine deformation */
  meshDivX: number;
  meshDivY: number;
  /** Normalized [x0, y0, x1, y1] bounding box of non-transparent pixels */
  bbox: [number, number, number, number];
  pin: PinLine;
  sway: SpineSwayConfig;
  motion: BreathFloatConfig;
  blink?: BlinkConfig;
  chestBounce?: ChestBounceConfig;
  pulse?: PulseGlowConfig;
  /** Optional custom painted weight map flattened to (meshDivY+1)*(meshDivX+1) values in [0..1] */
  customWeights?: number[] | null;
}

export interface CameraConfig {
  enabled: boolean;
  panX: number;
  panY: number;
  zoom: number;
  periodMult: number;
  parallax: number;
}

export interface EntranceConfig {
  enabled: boolean;
  duration: number;
  zoomFrom: number;
  fadeFrom: string;
  flashStrength: number;
}

export interface FxConfig {
  godrays: {
    enabled: boolean;
    opacity: number;
    angle: number;
    speed: number;
  };
  bokeh: {
    enabled: boolean;
    opacity: number;
    count: number;
    color: string;
  };
  particles: {
    enabled: boolean;
    opacity: number;
    count: number;
    color: string;
  };
  glint: {
    enabled: boolean;
    opacity: number;
    periodMult: number;
    /** 0..1: also sweep dark metal (e.g. a dark weapon shaft); 0 = only bright highlights */
    darkBoost?: number;
    /** Optional explicit layer ids to sweep; default = every 'weapon' / 'ribbon' layer */
    layers?: string[];
    /** Screen direction the glint band travels, degrees (0 = left→right, -90 = upward). Default: classic diagonal */
    angleDeg?: number;
  };
}

export interface StillProject {
  name: string;
  version?: string;
  width: number;
  height: number;
  loopDuration: number;
  fps: number;
  masterImage: string;
  camera: CameraConfig;
  entrance: EntranceConfig;
  fx: FxConfig;
  layers: LayerConfig[];
  /** Per-character starting values for the global sliders (1 = 100%) */
  defaults?: {
    windScale?: number;
    chestScale?: number;
  };
}

export interface WeightBrushState {
  active: boolean;
  mode: 'paint' | 'erase';
  radius: number; // normalized [0.02..0.2]
  strength: number; // [0.05..1.0]
}
