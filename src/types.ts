import type { StepLabel } from './scale.ts';

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export interface Step {
  label: StepLabel;
  wide: Oklch;
  fallback: Hsl;
  clipped: Hsl;
  spot: boolean;
}

export interface Ramp {
  name: string;
  nameSource: 'user' | 'auto';
  base: string;
  steps: readonly Step[];
}

export interface ColorInput {
  hex: string;
  name?: string;
}
