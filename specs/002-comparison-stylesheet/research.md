# Research: Side-by-Side Comparison Stylesheet

There were no open questions in the Technical Context. The entries below record the design
decisions, which the user approved in plan review on 2026-12-18.

## R1. Definition of the clipped value

- **Decision**: `clipped = round(hsl(clampRgb(wide_rounded)))`.
  - `wide_rounded` is the step's `wide` value exactly as it appears in the CSS (L and C to 3
    decimal places, H to 2).
  - It is converted to sRGB, each of R, G and B is clamped to [0, 1] independently, and the result
    is converted to HSL and rounded with the fallback rules (001 research R7).
- **Rationale**: it models what a browser on an sRGB display does with the `oklch()` string we
  actually ship. Starting from the rounded value means the reference matches the CSS text, not an
  internal float.
- **Verified**: culori's `clampRgb` performs exactly this per-channel clamp
  (`fixup_rgb(rgb(c))` in `culori/src/clamp.js`). For a vivid P3 green
  (`oklch(0.7 0.28 142.5)`) it gives raw sRGB of `r=-0.26, g=0.77, b=-0.23`, clamped to
  `0, 0.77, 0`.
- **Alternatives considered**: clipping the *unmapped* step, which would overstate the damage,
  since nobody ships values outside P3. Writing our own clamp would duplicate what culori already
  provides.

## R2. Command-line options with an optional value

- **Decision**: before calling `parseArgs`, pull every `--compare` and `--compare=<value>` token
  out of the argument list with a small pure function (`extractCompare(args)`). Pass the remaining
  arguments to `parseArgs` unchanged.
  - `--compare` alone → derive the path.
  - `--compare=<path>` → use that path.
  - `--compare=` (empty) → input error.
  - Repeating `--compare` → input error.
- **Rationale**: `node:util` `parseArgs` supports only boolean options and options that always
  take a value. Doing this before parsing keeps the stdlib parser (001 research R4) and avoids a
  dependency.
- **Alternatives considered**:
  - *Two flags* (`--compare` and `--compare-file <path>`): offered to the user, who kept the `=`
    form.
  - *A third-party argument parser*: a dependency with no justification under Principle II.

## R3. Deriving the comparison path

- **Decision**: a pure function `deriveComparePath(filename)` using `node:path` `parse`/`format`.
  It inserts `.compare` before the final extension, or appends `.compare.css` when there is no
  extension. The directory is kept.
- **Same-file check**: `path.resolve(main) === path.resolve(compare)`, done before any write. Case
  and symlink differences are not considered; that limit is documented and accepted.

## R4. Write order and failure behavior

- **Decision**: validate all arguments and paths, then render both stylesheets in memory, then
  write the main file, then the comparison file. Each write uses the existing overwrite notice. If
  either write fails, the tool reports `ramp: <path>: <error>` and exits 2.
- **Consequence**: if the comparison write fails, the main file has already been written. This is
  documented. Atomic writes (temp file and rename) are deferred under YAGNI.

## R5. Proving the main output is unchanged (FR-002 / SC-003)

- **Decision**: before any 002 code changes, save the current `renderCss` output for fixed inputs
  as golden files in `tests/fixtures/main-0.1.0/`. A regression test compares current output to
  them byte for byte.
- **Inputs**:
  - `#5b1414:oxblood ad722c 1a6384` (with names);
  - `00ff00 ff0000 0000ff` (vivid);
  - `808080 000000 ffffff` (achromatic).

## R6. How large the clipped-versus-fallback gap really is (finding)

- **Context**: the original SC-004 required a visible gap (ΔE-OK ≥ 0.02) for every vivid primary
  and secondary. Implementation showed this is false. The user chose to restate the criterion as
  correctness plus measured findings (2026-12-18).
- **Why the gaps are small**: `-clipped` starts from the shipped value, which is already limited to
  P3 (R1). For most hues P3 extends only a little beyond sRGB at a fixed lightness, so clipping from
  the P3 edge changes little. The error is almost entirely in lightness, and the hue moves under 1°.
- **Largest gap per vivid root**:

  | Root | Step | ΔE-OK | ΔL | Δh |
  |------|------|-------|----|----|
  | `#ff0000` | 400 | 0.047 | −0.035 | 0.1° |
  | `#ff00ff` | 300 | 0.029 | −0.016 | 0.9° |
  | `#00ffff` | 500 | 0.017 | +0.017 | 0.8° |
  | `#00ff00` | 400 | 0.012 | +0.011 | 0.0° |
  | `#0000ff` | 600 | 0.011 | −0.009 | 0.2° |
  | `#ffff00` | 400 | 0.003 | +0.002 | 0.5° |

- **Across 14 roots** (the vivid set plus brand and mid-tone colors), 97 steps have wide values
  outside sRGB:
  - 15 differ by less than HSL rounding noise (ΔE-OK < 0.002). These steps are only just outside
    the gamut, where clipping and chroma reduction land on almost the same color.
  - 74 fall between 0.002 and 0.02.
  - 8 are at or above the just-noticeable difference of 0.02.
- **Implication**: for P3-limited output, the main thing browser clipping gets wrong is lightness,
  concentrated in reds and magentas. 001's fixed-lightness mapping still matters most there. A
  "no gamut mapping at all" comparison would show larger gaps; it was rejected in R1 because it
  wouldn't show what the shipped file does.
