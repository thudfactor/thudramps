# Research: Spot Fallbacks

## R1. How to compute the clipping shift

**Decision** *(step 4 revised 2026-12-20)*: compute it in `ramp.ts`, once per step, from full-precision colors:

1. Take the step's shipped `wide` value (already rounded: L to 3 places, C floored to 3, h to 2).
2. Clip it with the existing `clipToSrgb` and convert the result to OKLCH, *without* rounding it
   to `hsl()` precision first.
3. Compute ΔL = L_wide − L_clip. Compute ΔH = 2·√(C_wide·C_clip)·sin(Δh/2), with Δh wrapped into
   [−180°, 180°].
4. `clippingShift` returns |ΔL| and |ΔH|. The step is flagged when |ΔL| > `SPOT_LIGHTNESS`
   (0.0075) or |ΔH| > `SPOT_HUE` (0.025), both strictly greater (R2).

**Rationale**:
- Starting from the shipped `wide` value measures what the browser actually receives.
- Skipping the rounding avoids flagging steps because of `hsl()` precision.
- ΔH in this form is already in OKLab distance units, and it shrinks to 0 as chroma does, which
  covers the near-gray edge case.
- If the clipped value has no hue (it has become achromatic), take ΔH = 0. The value then has no
  hue to be wrong.

**Alternatives considered**:
- **Full ΔE_OK between the wide and clipped values**: rejected in clarification Q1, because it
  counts chroma loss that no fallback can avoid.
- **The combined √(ΔL² + ΔH²) > 0.02**: the original decision, replaced after the visual review
  (R2).
- **Computing the shift from the rounded `clipped` Hsl**: rejected, because it adds rounding
  noise of up to about 0.002.
- **Exposing the shift through the library**: rejected for now (Principle II). Only the boolean is
  needed (R4).

## R2. The thresholds

**Decision** *(revised 2026-12-20 after visual review)*: separate thresholds, `SPOT_LIGHTNESS =
0.0075` for |ΔL| and `SPOT_HUE = 0.025` for |ΔH|. A step is flagged when either is exceeded.

**History**: the plan started with a combined √(ΔL² + ΔH²) > 0.02. On the reference palette that
flagged only 3 of 154 steps, and the distribution had no natural gap. A visual review was made the
release gate for exactly that reason.

**Visual review** (2026-12-20, P3 display, 10 vivid colors: `ff0000 ff0080 ff00ff 8000ff 0055ff
00c8ff 00ff80 00ff00 ffd000 ff6600`):
- **Red, hot-pink, magenta**: unflagged steps were clearly off, with the fallback closer to the
  `oklch()` value than the clipped one. Their clipping shift is almost all lightness: |ΔL| from
  0.007 to 0.035, with hue moving less than 3°.
- **Green**: a smaller but visible difference. The shift is lightness only: |ΔL| up to 0.012, with
  no hue change.
- **Cyan, spring**: a smaller but visible difference. Both parts move: |ΔL| from 0.007 to 0.019, and
  hue by 6–7° (|ΔH| up to 0.023).
- **Orange 500–950**: clipped looked *closer* than the fallback. The shift is almost all hue:
  |ΔL| ≈ 0.001, a 4.5° hue change (|ΔH| 0.006–0.015). Meanwhile the fallback loses about four
  times more chroma than clipping (0.020 against 0.005 at step 600).

**Rationale**:
- The reviewer is sensitive to lightness shifts well below 0.02, and tolerates hue shifts of a few
  degrees when the alternative costs significant chroma. A single combined threshold can't fit
  both: at 0.01 it flags dark orange.
- Fixed lightness per step is the ramps' core promise, so lightness gets the strict threshold.
- 0.0075 flags every lightness shift the reviewer called visible. That includes red-900 (0.010)
  and green-700 (0.008), while leaving out the barely moved light and dark ends (red-950 at
  0.007, green-800 at 0.007).
- 0.025 is a safety net for large hue shifts. No step in either palette reaches it on hue alone.

**Result**:

| Palette | Steps | Flagged |
|---------|-------|---------|
| 10-color vivid review | 110 | 36 |
| 14-color reference | 154 | 20 |

These counts are above the original SC-002 limit of 10%. That criterion was revised: it was a
guess, and each override costs only one declaration.

**Alternatives considered**:
- **A lower combined threshold (0.01)**: rejected, because it flags dark orange, against the
  review.
- **A hue-versus-chroma trade-off rule** (flag hue only when |ΔH| is larger than the extra chroma
  the fallback costs): this encodes the orange judgment directly. Rejected as more complex than
  one review justifies (Principle II). Revisit if a hue shift between 0.015 and 0.025 is ever
  judged visibly wrong.
- **|ΔL| at 0.005**: flags 51 of 110, including steps where the reviewer saw no difference.
- **A CLI option**: deferred (docs/backlog.md).

## R3. Structure of the stylesheet and media-query syntax

**Decision**:

```css
:root { /* every step's oklch(), every -base */ }

@supports not (color: oklch(0 0 0)) {
  :root { /* every step's hsl() */ }
}

@media not all and (color-gamut: p3) {
  :root { /* hsl() for flagged steps only */ }
}
```

**Rationale**:
- **Order**: for equal specificity, the later rule wins. That gives every result in the FR-004
  table.
  - A browser without OKLCH that is on an sRGB display matches both blocks. For flagged steps
    they hold the same values, so the overlap does no harm.
  - Nesting the media block inside `@supports (color: oklch(0 0 0))` would make no difference to
    the result, so it adds indentation for nothing.
- **`not all and (…)` rather than the shorter `not (…)`**: the shorter form is Media Queries
  Level 4 grammar, and browsers that parse only Level 3 treat it as invalid, so it would never
  match.
  - Safari 15.4–16.3 supports `oklch()` but, as far as we know, not the Level 4 `not` grammar.
    The longer form is valid in both grammars and means the same thing.
  - If a browser rejected the query, it would show clipped colors, which is degraded but not
    broken. Using the safe form costs nothing.
- **`@supports not`**: has been supported everywhere since 2015. Every browser too old to
  understand it also lacks custom properties.

**Alternatives considered**:
- **Keeping 0.2.0's structure with `hsl()` as the default**: rejected by the spec.
- **`@media (color-gamut: srgb) and not (color-gamut: p3)`**: rejected as longer, with no extra
  benefit.

## R4. How the flag reaches the library and both stylesheets

**Decision**: add `spot: boolean` to `Step`. `buildSteps` sets it, and both renderers read it.

**Rationale**:
- With a single source, the two sheets can't disagree (SC-004).
- Adding a field to an exported interface is a backward-compatible type change.

**Alternatives considered**:
- **Recomputing the flag in `css.ts`**: rejected, because it would duplicate the color math in
  the renderer.

## R5. Fixtures and the value-preservation check

**Decision**:
- **New golden files**: capture `tests/fixtures/main-0.3.0/` from the new renderer for the same
  three cases as before (named, vivid, achromatic), and replace the byte-identity test with one
  against these.
- **Keep the 0.1.0 golden files as a value oracle for FR-008**:
  - The new sheet's unconditional `:root` block must hold exactly the 0.1.0 `oklch()`
    declarations plus `-base`.
  - Its `@supports not` block must hold exactly the 0.1.0 `hsl()` declarations, with `-base`
    excluded.
- **Comparison sheet**: there are no comparison golden files today. The unit tests in
  `css.test.ts` cover it, gaining assertions for `-spot`.

**Rationale**:
- Byte identity with 0.1.0 is gone by design, but FR-008 (same values) can still be proven.
- Comparing declaration sets catches any value drift without depending on layout.

**Alternatives considered**:
- **Deleting the 0.1.0 fixtures**: rejected, because they're the only independent record of the
  values.

## R6. Versioning

**Decision**: release 0.3.0. The changelog gets a **Changed** section (the stylesheet structure)
with migration notes, and an **Added** section (`Step.spot`, the `-spot` comparison property).

**Rationale**: the project is pre-1.0, and its 0.2.0 practice was minor bumps. Under SemVer §4 a
minor bump is allowed to break compatibility before 1.0. Principle IV still requires migration
notes.

**Migration notes to include**:
- **Plain `var()` use**: nothing to do.
- **Overriding the fallbacks or the `@media (color-gamut: p3)` block**: code that depended on that
  block, for example to override it, must target the new blocks.
- **Pages run in browsers without OKLCH**: unchanged.
