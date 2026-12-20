import type { Color } from 'culori/fn';
import { clipToSrgb, isInGamut, toHsl, toOklch, type Gamut } from './color.ts';
import { InputError, type InputProblem } from './errors.ts';
import { assignNames } from './naming.ts';
import { checkName, normalizeHex } from './parse.ts';
import { STEP_LABELS, LIGHTNESS, CHROMA_TAPER } from './scale.ts';
import type { ColorInput, Hsl, Oklch, Ramp, Step } from './types.ts';

export interface RootColor {
  hex: string;
  l: number;
  c: number;
  h: number | undefined;
}

const BISECTION_STEPS = 30;
const SPOT_LIGHTNESS = 0.0075;
const SPOT_HUE = 0.025;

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

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

function roundedHsl(color: Color): Hsl {
  const hsl = toHsl(color);
  const s = round(clampPercent(hsl.s * 100), 1);
  return {
    h: s === 0 || hsl.h === undefined ? 0 : round(hsl.h, 1) % 360,
    s,
    l: round(clampPercent(hsl.l * 100), 1),
  };
}

function fallbackValue(root: RootColor, l: number, c: number): Hsl {
  const chroma = root.h === undefined ? 0 : fitChroma(l, c, root.h, 'rgb');
  return roundedHsl({ mode: 'oklch', l, c: chroma, h: root.h });
}

function clippedValue(wide: Oklch): Hsl {
  return roundedHsl(clipToSrgb({ mode: 'oklch', ...wide }));
}

export function clippingShift(wide: Oklch): { dL: number; dH: number } {
  const clip = toOklch(clipToSrgb({ mode: 'oklch', ...wide }));
  const dL = Math.abs(wide.l - clip.l);
  if (clip.h === undefined) return { dL, dH: 0 };
  const dh = ((clip.h - wide.h + 540) % 360) - 180;
  return { dL, dH: Math.abs(2 * Math.sqrt(wide.c * clip.c) * Math.sin((dh * Math.PI) / 360)) };
}

function needsSpot(wide: Oklch): boolean {
  const { dL, dH } = clippingShift(wide);
  return dL > SPOT_LIGHTNESS || dH > SPOT_HUE;
}

export function buildSteps(root: RootColor): Step[] {
  return STEP_LABELS.map((label) => {
    const l = LIGHTNESS[label];
    const c = root.c * CHROMA_TAPER[label];
    const wide = wideValue(root, l, c);
    return {
      label,
      wide,
      fallback: fallbackValue(root, l, c),
      clipped: clippedValue(wide),
      spot: needsSpot(wide),
    };
  });
}

export function generateRamps(inputs: readonly ColorInput[]): Ramp[] {
  const problems: InputProblem[] = [];
  const normalized: ColorInput[] = [];
  for (const input of inputs) {
    const argument = input.name === undefined ? input.hex : `${input.hex}:${input.name}`;
    const hex = normalizeHex(input.hex);
    const name = input.name === undefined ? undefined : checkName(input.name);
    if ('reason' in hex) problems.push({ argument, reason: hex.reason });
    if (name && 'reason' in name) problems.push({ argument, reason: name.reason });
    if ('hex' in hex) normalized.push(input.name === undefined ? { hex: hex.hex } : { hex: hex.hex, name: input.name });
  }
  if (problems.length > 0) throw new InputError(problems);

  const names = assignNames(normalized);
  return normalized.map(({ hex }, i) => ({
    ...names[i]!,
    base: hex,
    steps: buildSteps(analyzeRoot(hex)),
  }));
}
