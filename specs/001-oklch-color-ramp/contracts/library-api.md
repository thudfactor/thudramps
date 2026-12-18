# Contract: Library API (`src/index.ts`)

These are the only exports. Everything else is internal (Principle III). The command-line tool
(`src/cli.ts`) is a thin wrapper that uses only these exports.

```ts
export type StepLabel = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

export interface Oklch { l: number; c: number; h: number }      // h = 0 when achromatic
export interface Hsl   { h: number; s: number; l: number }      // s, l in 0–100

export interface Step { label: StepLabel; wide: Oklch; fallback: Hsl }

export interface Ramp {
  name: string;
  nameSource: 'user' | 'auto';
  base: string;            // normalized #rrggbb
  steps: readonly Step[];  // length 11, lightest → darkest
}

export interface ColorInput { hex: string; name?: string }

export interface InputProblem { readonly argument: string; readonly reason: string }

export class InputError extends Error {
  readonly problems: readonly InputProblem[];
}

/** Parse CLI-style tokens ("5b1414", "#5b1414:crimson"). Throws InputError listing all problems. */
export function parseColorArgs(args: readonly string[]): ColorInput[];

/** Build named ramps. Throws InputError on invalid hex/name or duplicate user names. Pure + deterministic. */
export function generateRamps(inputs: readonly ColorInput[]): Ramp[];

/** Render ramps to the CSS described in css-output.md. Pure + deterministic. */
export function renderCss(ramps: readonly Ramp[]): string;
```

Behavior guaranteed by tests:

- `generateRamps` returns step `wide` values inside P3 (allowing for rounding) and `fallback`
  values inside sRGB.
- `renderCss(generateRamps(x))` returns byte-identical output for identical `x` (FR-014).
- The order of the returned ramps matches the order of the inputs.
