import { LayerConfig, SpineSwayConfig, BreathFloatConfig } from '../types';

export interface RigPreset {
  id: string;
  label: string;
  sway: Partial<SpineSwayConfig>;
  motion: Partial<BreathFloatConfig>;
}

export const RIG_PRESETS: RigPreset[] = [
  {
    id: 'hair_silk',
    label: 'Strand Flow (Inextensible)',
    sway: {
      enabled: true,
      mode: 'strand_flow',
      amplitude: 0.011,
      waveFreq: 1.9,
      irregularity: 0.28,
      strandSpread: 1.4,
      directionDeg: 18,
      fixedRadius: 0.08,
      influenceRadius: 0.34,
      periodMult: 1,
      pendulumDeg: 0.6,
    },
    motion: { breathEnabled: false, floatEnabled: false },
  },
  {
    id: 'skirt_sway',
    label: 'Soft Skirt Sway',
    sway: {
      enabled: true,
      mode: 'linear',
      amplitude: 0.013,
      waveFreq: 2.0,
      irregularity: 0.24,
      directionDeg: 8,
      fixedRadius: 0.05,
      influenceRadius: 0.28,
      periodMult: 1,
      pendulumDeg: 1.2,
    },
    motion: { breathEnabled: true, breathScale: 0.004, breathLiftY: 0.002, breathPeriodMult: 1, floatEnabled: false },
  },
  {
    id: 'ribbon_flutter',
    label: 'Light Ribbon Flutter',
    sway: {
      enabled: true,
      mode: 'linear',
      amplitude: 0.014,
      waveFreq: 4.0,
      irregularity: 0.42,
      directionDeg: 12,
      fixedRadius: 0.025,
      influenceRadius: 0.20,
      periodMult: 2,
      pendulumDeg: 2.2,
    },
    motion: { breathEnabled: true, breathScale: 0.006, breathLiftY: 0.004, breathPeriodMult: 1, floatEnabled: false },
  },
  {
    id: 'body_breath',
    label: 'Gentle Torso Breath',
    sway: {
      enabled: false,
      mode: 'linear',
      amplitude: 0.003,
      waveFreq: 1.0,
      irregularity: 0.1,
      directionDeg: 0,
      fixedRadius: 0.15,
      influenceRadius: 0.3,
      periodMult: 1,
      pendulumDeg: 0.4,
    },
    motion: {
      breathEnabled: true,
      breathScale: 0.0085,
      breathLiftY: 0.0045,
      breathPeriodMult: 1,
      floatEnabled: true,
      floatAmpX: 0.001,
      floatAmpY: 0.0025,
      floatPeriodMult: 1,
      floatPhaseOffset: 0.0,
    },
  },
  {
    id: 'head_gentle',
    label: 'Rigid Head Tilt',
    sway: {
      enabled: true,
      mode: 'rigid',
      amplitude: 0.0,
      waveFreq: 1.0,
      irregularity: 0.0,
      directionDeg: 0,
      fixedRadius: 0.0,
      influenceRadius: 0.2,
      periodMult: 1,
      pendulumDeg: 1.05,
    },
    motion: {
      breathEnabled: true,
      breathScale: 0.0035,
      breathLiftY: 0.0048,
      breathPeriodMult: 1,
      floatEnabled: true,
      floatAmpX: 0.0008,
      floatAmpY: 0.002,
      floatPeriodMult: 1,
      floatPhaseOffset: 0.04,
    },
  },
  {
    id: 'weapon_float',
    label: 'Weapon / Staff Float',
    sway: {
      enabled: true,
      amplitude: 0.004,
      waveFreq: 1.2,
      irregularity: 0.15,
      directionDeg: 60,
      fixedRadius: 0.08,
      influenceRadius: 0.35,
      periodMult: 1,
      pendulumDeg: 0.9,
    },
    motion: {
      breathEnabled: true,
      breathScale: 0.003,
      breathLiftY: 0.004,
      breathPeriodMult: 1,
      floatEnabled: true,
      floatAmpX: 0.002,
      floatAmpY: 0.0045,
      floatPeriodMult: 1,
      floatPhaseOffset: 0.18,
    },
  },
  {
    id: 'static_bg',
    label: 'Static BG (Parallax)',
    sway: {
      enabled: false,
      amplitude: 0,
      waveFreq: 1,
      irregularity: 0,
      directionDeg: 0,
      fixedRadius: 0.5,
      influenceRadius: 0.5,
      periodMult: 1,
      pendulumDeg: 0,
    },
    motion: {
      breathEnabled: false,
      breathScale: 0,
      breathLiftY: 0,
      breathPeriodMult: 1,
      floatEnabled: false,
      floatAmpX: 0,
      floatAmpY: 0,
      floatPeriodMult: 1,
      floatPhaseOffset: 0,
    },
  },
];

export function applyPresetToLayer(layer: LayerConfig, presetId: string): void {
  const preset = RIG_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  Object.assign(layer.sway, preset.sway);
  Object.assign(layer.motion, preset.motion);
}
