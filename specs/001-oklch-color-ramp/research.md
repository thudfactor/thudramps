# Research: OKLCH Color Ramp Generator

All Technical Context unknowns are resolved below. Decisions R1–R3 were chosen by the user on
2026-12-18. The rest are design decisions derived from the spec.

## R1. Color math library

- **Decision**: `culori` 4.x (MIT, no transitive dependencies), imported via the tree-shakable
  `culori/fn` entry point, with `@types/culori` as a dev dependency.
- **Rationale**: It provides hex parsing, OKLab/OKLCH/HSL/P3 conversion, gamut testing
  (`inGamut`), and nearest-neighbor search (`nearest` + `differenceEuclidean('oklab')`). All of
  these were verified working on Node 24.5 in a throwaway probe. See R7 for why its `toGamut` is
  not used.
- **Alternatives considered**:
  - *colorjs.io*: the most authoritative implementation, but larger, with much more API than
    needed.
  - *Hand-rolled*: no dependency, but we'd own the correctness of the conversion matrices and the
    gamut mapping.
- **Constitution II justification**: it replaces roughly 150 lines of numerically sensitive code
  that would otherwise need its own reference-value tests. It has no dependencies of its own, and
  importing only the needed functions keeps the loaded surface small.

## R2. Named-color dataset

- **Decision**: `color-name-list` (MIT), using its `bestof` export (4,909 entries, about 192 KB).
- **Rationale**: hand-picked names that are evocative without the extreme long tail of the full
  list. The probe matched `#5b1414` → "Sacramental Red", `#ad722c` → "Hamtaro Brown" and
  `#1a6384` → "Blue Velvet".
- **Alternatives considered**:
  - *XKCD survey* (about 950 names, CC0): plainer names that clash more often.
  - *Full color-name-list* (about 30k names): very precise matches, but many odd names and a much
    larger file.
- **Known risk**: some names are whimsical ("Hamtaro Brown", "100 Mph"), which affects SC-008.
  Mitigations: users can supply their own names (FR-011), and entries are filtered as in R6.
- **Constitution II justification**: it is a data-only package, needed for FR-011, and
  automatic naming cannot work without some named-color list.

## R3. Language and runtime

- **Decision**: TypeScript run directly by Node ≥ 24 using native type stripping, with no build
  step. `tsc --noEmit` is used only for type checking. ES modules (`"type": "module"`).
- **Rationale**: real types (Principle I treats types as part of the contract) with no compile
  output to keep in sync. Verified in the probe that `node --test` discovers and runs `*.test.ts`.
- **Constraints this imposes**:
  - Only erasable TypeScript syntax: no `enum`, `namespace` or parameter properties. Enforced
    with `erasableSyntaxOnly` in `tsconfig.json`.
  - Relative imports use `.ts` extensions (`allowImportingTsExtensions`, `noEmit`).
  - **Node refuses to strip types inside `node_modules`**, which the probe confirmed. The tool
    therefore runs from the repository or via `npm link`. Publishing to npm would need a compile
    step. That is deferred (YAGNI) and recorded as a follow-up.
- **Alternatives considered**:
  - *JS + JSDoc*: verbose annotations.
  - *TypeScript with a build step*: an extra step and output directory to maintain.

## R4. Test runner and argument parsing

- **Decision**: `node:test` + `node:assert/strict` for tests, and `node:util` `parseArgs` for the
  command-line interface.
- **Rationale**: both are in the Node standard library, so Principle II is satisfied with no
  extra dependencies.

## R5. Ramp construction

- **Lightness scale** (OKLCH L, the same for every ramp; meets FR-007 and SC-004):

  | Step | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
  |------|----|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|
  | L | 0.970 | 0.930 | 0.870 | 0.790 | 0.700 | 0.620 | 0.540 | 0.460 | 0.380 | 0.300 | 0.230 |

- **Chroma** = root C × taper(step), so muted roots give muted ramps (FR-009):

  | Step | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
  |------|----|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|
  | taper | 0.15 | 0.30 | 0.55 | 0.80 | 0.95 | 1.00 | 1.00 | 0.90 | 0.75 | 0.60 | 0.45 |

- **Hue**: the root hue is held constant. Achromatic roots (where culori leaves `h` undefined) get
  C = 0 at every step and their hue is output as `0`.
- Both tables are internal constants. Tuning them later is a patch-level change as long as SC-004
  still holds.
- **Alternatives considered**: placing steps around the root color's own lightness, which the
  user rejected (Q1). Rotating hue per step to imitate how pigments shift is out of scope (YAGNI).

## R6. Name derivation

- **Slug** (spec FR-011): Unicode NFKD normalization, strip combining marks, lowercase, remove apostrophes (`'` and `’`), replace
  each run of characters outside `[a-z0-9]` with a single `-`, then trim hyphens from the ends.
- **List filtering** (done once at load): drop entries whose slug is empty or doesn't start with a
  letter (e.g. "100 Mph"). Remove duplicate slugs, keeping the first.
- **Matching**: nearest entry by Euclidean distance in OKLab (ΔE-OK), with ties broken by list
  order, so the result is deterministic.
- **Clash resolution** (spec Edge Cases):
  - User-supplied names are reserved first.
  - Automatic names are then assigned in argument order, and an automatic name that is already
    taken gets the lowest free `-2`, `-3`, … suffix.
  - Two colors given the same user-supplied name is an input error.

## R7. Gamut mapping and output encoding

- **Revised during implementation (2026-12-18)**: culori's `toGamut` follows the CSS Color 4
  algorithm, which stops once it is within the just-noticeable difference (ΔE-OK 0.02) and then
  clips the RGB channels. A measurement across 10 saturated and brand roots showed that this final
  clip shifts lightness by up to 0.017 and hue by up to 10.8°. That breaks SC-003 (lightness within
  1%, hue within 2°) and SC-004 (same lightness across ramps).
- **Decision**: map with a plain chroma binary search. Hold L and H fixed and bisect C in
  [0, C_step] for 30 iterations, using culori's `inGamut(gamut)`. Keep the largest C that is in
  gamut. L and H are exact by construction, and the same measurement found no channel overshoot.
  culori is still used for conversion and gamut testing.
- **Wide-gamut value**: the step mapped into `p3`, then output as `oklch(L C H)`.
- **Fallback value**: the *unmapped* step mapped into `rgb` (sRGB) by the same search, then
  converted to HSL. It never goes through the P3 result.
- **Rounding** (FR-015): OKLCH L and C to 3 decimal places and H to 2. HSL hue and percentages to 1
  decimal place. Rounding OKLCH can push a value past the P3 boundary by up to 0.0005 in C. That
  is well below the just-noticeable difference, so it is accepted.
- **Base entry**: output as the user's original hex, normalized to 6-digit lowercase. Hex is
  already sRGB, and rounding to HSL would not reproduce it exactly.
- **HSL syntax**: the legacy comma form `hsl(6.6, 100%, 63.2%)`, for the widest compatibility.

## R8. CSS cascade structure (FR-013)

```css
:root { --x-500: hsl(…); --x-base: #5b1414; }
@media (color-gamut: p3) {
  @supports (color: oklch(0 0 0)) {
    :root { --x-500: oklch(…); }
  }
}
```

- **Why `@supports` is required**: a custom property accepts any value whether or not the browser
  understands it. Without `@supports`, a browser that doesn't support OKLCH would store the
  `oklch()` value anyway. Every `var()` that used it would then be invalid at computed-value time,
  and the color would fall back to its initial value. Browser fallback through the cascade
  (declaring the property twice) doesn't work for custom properties.
- **Why `@media (color-gamut: p3)`**: on an sRGB display, the browser would clip our P3 value
  itself, which is exactly what the user wants to avoid.
