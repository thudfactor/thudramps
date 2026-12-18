import { isInGamut, toOklch, type Gamut } from './color.ts';
import { InputError, type InputProblem } from './errors.ts';
import { normalizeHex } from './parse.ts';
import { STEP_LABELS, LIGHTNESS, CHROMA_TAPER } from './scale.ts';
import type { ColorInput, Oklch, Ramp, Step } from './types.ts';

export interface RootColor {
  hex: string;
  l: number;
  c: number;
  h: number | undefined;
}

const BISECTION_STEPS = 30;

export function analyzeRoot(hex: string): RootColor {
  const color = toOklch(hex);
  if (!color) throw new InputError([{ argument: hex, reason: 'not a hex color' }]);
  return { hex, l: color.l, c: color.c, h: color.h };
}

export function fitChroma(l: number, c: number, h: number, gamut: Gamut): number {
  const fits = (chroma: number) => isInGamut[gamut]({ mode: 'oklch', l, c: chroma, h });
  if (fits(c)) return c;
  let lo = 0;
  let hi = c;
  for (let i = 0; i < BISECTION_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

const round = (value: number, places: number) => Number(value.toFixed(places));
const floorTo = (value: number, places: number) => Math.floor(value * 10 ** places) / 10 ** places;
const roundHue = (h: number) => round(h, 2) % 360;

function wideValue(root: RootColor, l: number, c: number): Oklch {
  if (root.h === undefined) return { l, c: 0, h: 0 };
  return { l, c: floorTo(fitChroma(l, c, root.h, 'p3'), 3), h: roundHue(root.h) };
}

export function buildSteps(root: RootColor): Step[] {
  return STEP_LABELS.map((label) => {
    const l = LIGHTNESS[label];
    const c = root.c * CHROMA_TAPER[label];
    return { label, wide: wideValue(root, l, c) };
  });
}

export function generateRamps(inputs: readonly ColorInput[]): Ramp[] {
  const problems: InputProblem[] = [];
  const hexes: string[] = [];
  for (const input of inputs) {
    const result = normalizeHex(input.hex);
    if ('hex' in result) hexes.push(result.hex);
    else problems.push({ argument: input.hex, reason: result.reason });
  }
  if (problems.length > 0) throw new InputError(problems);

  return hexes.map((hex, i) => ({
    name: `color-${i + 1}`,
    nameSource: 'auto',
    base: hex,
    steps: buildSteps(analyzeRoot(hex)),
  }));
}
