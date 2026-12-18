# Contract: Library API changes

This extends [001 library-api.md](../../001-oklch-color-ramp/contracts/library-api.md). All
changes add to the API (a minor version: 0.2.0).

```ts
export interface Step {
  label: StepLabel;
  wide: Oklch;
  fallback: Hsl;
  clipped: Hsl;   // new: the naive per-channel sRGB clip of `wide`
}

/** Render the comparison stylesheet described in comparison-css.md. Pure and deterministic. */
export function renderComparisonCss(ramps: readonly Ramp[]): string;
```

The exported runtime names become exactly `InputError`, `generateRamps`, `parseColorArgs`,
`renderComparisonCss` and `renderCss`.

The command-line helpers (`extractCompare`, `deriveComparePath`) stay internal to the CLI and are
not exported.
