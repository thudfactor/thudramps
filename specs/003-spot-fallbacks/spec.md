# Feature Specification: Spot Fallbacks

**Feature Branch**: n/a (no branch created; spec directory `003-spot-fallbacks`)

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "Spot fallbacks: invert the main stylesheet's cascade so OKLCH is the
default value for every step, and emit our own sRGB (hsl) fallback only for steps where the
browser's naive clipping on an sRGB display would produce a noticeable shift. Structure (option
A): (1) a full hsl fallback set inside @supports not (color: oklch(0 0 0)) for browsers without
OKLCH support; (2) the oklch values (already P3-mapped) for all steps as the default; (3) inside
@media not (color-gamut: p3), hsl overrides only for flagged steps. A step is flagged when the
difference between its wide value and its clipped value is noticeable, measured in OKLab so that
both hue (chroma-weighted, not raw hue angle) and lightness shifts count. Threshold is a
constant, not a CLI option. In-gamut steps never need an override. The -base property remains the
exact input hex. Measured cost of keeping the non-OKLCH fallback block: ~1 KB brotli for 10 ramps,
judged negligible. The comparison stylesheet should indicate which steps are flagged. This is a
breaking change to the main output format (release 0.3.0); golden fixtures need updating."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correct only the steps that clipping would visibly damage (Priority: P1)

A design-system maintainer generates ramps with `ramp`. Most steps are inside sRGB, and for most
of the rest the browser's own clipping on an sRGB display looks fine. They want the stylesheet
to use the `oklch()` value wherever that is safe, and to substitute the tool's own sRGB mapping
only where clipping would visibly shift a step's hue or lightness.

**Why this priority**: This is the feature. It makes the stylesheet smaller and easier to read,
and it limits the tool's correction to the steps that need it.

**Independent Test**: Generate the main stylesheet for a mix of muted and vivid colors (for
example `5b1414 1a6384 ff0000 ff00ff`). Every step's default value should be its `oklch()` value.
The sRGB-display section should hold overrides only for steps whose clipping shift exceeds either of the
thresholds (FR-006), and those overrides should have the same values as the full fallback.

**Acceptance Scenarios**:

1. **Given** any set of colors, **When** the main stylesheet is generated, **Then** every step's
   unconditional value is its wide-gamut `oklch()` value, and `-base` is the exact input hex.
2. **Given** a step whose wide-gamut value is inside sRGB, **When** the stylesheet is generated,
   **Then** that step has no sRGB-display override.
3. **Given** a step outside sRGB whose clipping shift is within both thresholds, **When** the
   stylesheet is generated, **Then** that step has no sRGB-display override.
4. **Given** a step whose clipping shift exceeds either threshold, **When** the stylesheet is
   generated, **Then** it has an override that applies only on displays narrower than P3, and
   its value is the tool's `hsl()` fallback.
5. **Given** a ramp in which no step exceeds the threshold, **When** the stylesheet is generated,
   **Then** that ramp contributes nothing to the sRGB-display section. If no ramp contributes,
   the section is left out entirely.

---

### User Story 2 - Keep working in browsers without OKLCH (Priority: P2)

A visitor uses a browser that doesn't support `oklch()`. Every step still resolves to a usable
color: the tool's `hsl()` fallback.

**Why this priority**: A custom property holding an unusable `oklch()` value breaks every
`var()` that reads it, so without this the palette disappears in those browsers. The measured
cost is about 1 KB compressed for 10 ramps.

**Independent Test**: Load the stylesheet in an environment where `@supports (color: oklch(0 0
0))` is false. Every step should resolve to its `hsl()` fallback.

**Acceptance Scenarios**:

1. **Given** a browser without OKLCH support, **When** the stylesheet is applied, **Then** every
   step resolves to its `hsl()` fallback, whatever the display.
2. **Given** a browser with OKLCH support, **When** the stylesheet is applied, **Then** the
   OKLCH-unsupported block has no effect.

---

### User Story 3 - See which steps were corrected (Priority: P3)

A reviewer using the comparison stylesheet can tell which steps got a spot fallback in the main
stylesheet. They can then check by eye, on the steps that matter, that the threshold is drawing
the line in the right place.

**Why this priority**: The threshold is a judgment call. Making its decisions visible is how it
gets checked, but the main feature works without this.

**Independent Test**: Generate both stylesheets for the same colors. The comparison sheet marks
exactly the steps that have an override in the main sheet's sRGB-display section.

**Acceptance Scenarios**:

1. **Given** the same arguments, **When** both stylesheets are generated, **Then** the set of
   steps marked in the comparison sheet equals the set of steps overridden in the main sheet.
2. **Given** the comparison sheet, **When** it is generated, **Then** its existing `-wide`,
   `-fallback` and `-clipped` properties are unchanged from 0.2.0.

---

### Edge Cases

- **Achromatic roots** (`808080`): every step is inside sRGB, so the ramp has no overrides.
- **Clipping shift exactly at a threshold**: not flagged. A step is flagged only when |ΔL| or
  |ΔH| is strictly greater than its threshold.
- **Hue error at very low chroma**: a large hue-angle change in a near-gray step is invisible,
  and must not flag the step on its own. That's why the hue term is weighted by chroma (FR-005).
- **Displays wider than P3** (Rec. 2020): these match `(color-gamut: p3)`, so they get no
  overrides, which is correct because the `oklch()` values already fit inside P3.
- **Browsers that support `oklch()` but not the `color-gamut` media feature**: none of the
  current major engines. Such a browser would get no overrides and would show the clipped colors.
- **Every step flagged, or none**: both are valid. The stylesheet stays well-formed, and an
  empty sRGB-display section is left out (Story 1, scenario 5).
- **Invalid input**: validation, error reporting and exit codes are unchanged.

## Clarifications

### Session 2026-12-19

- Q: Should chroma loss count toward the clipping error? → A: No. Only lightness and
  chroma-weighted hue count. *(The combined form √(ΔL² + ΔH²) > 0.02 was revised in session
  2026-12-20, below.)*
- Q: How should the comparison sheet mark flagged steps? → A: With a `--<ramp>-<step>-spot: 1`
  property, declared only on flagged steps.
- Q: Is the fallback block for browsers without OKLCH worth keeping? → A: Yes. That block serves
  every browser that lacks OKLCH but has custom properties (roughly 2015 to early 2023), and
  without it those browsers would get no color at all. It costs about 1 KB brotli per 10 ramps.

### Session 2026-12-20 (after visual review)

- Observation: on a P3 display with 10 vivid colors, unflagged red, hot-pink and magenta steps
  showed a clear difference, with the fallback closer to the `oklch()` value than the clipped
  value. Cyan, spring and green showed a smaller but still visible difference. Dark orange
  (500–950) looked *better* clipped. Its clipping error is almost all hue (about 4.5°), while the
  fallback loses about four times more chroma than clipping does.
- Analysis: the red, pink, magenta and green errors are almost entirely lightness (ΔL), and the
  dark orange error is almost entirely hue (ΔH). A single combined threshold can't flag the first
  group without also flagging the second.
- Q: How should lightness and hue be judged? → A: Separately, with independent thresholds. Flag
  when |ΔL| > 0.0075 or |ΔH| > 0.025. Lightness gets the strict threshold because fixed
  lightness per step is the ramps' core promise.

## Requirements *(mandatory)*

### Functional Requirements

**Main stylesheet structure**

- **FR-001**: The main stylesheet MUST declare, unconditionally on `:root`, every step's
  `oklch()` value and every ramp's `-base` hex.
- **FR-002**: The main stylesheet MUST declare every step's `hsl()` fallback (`-base` excepted)
  inside a block that applies only when the browser doesn't support `oklch()` colors.
- **FR-003**: The main stylesheet MUST declare, inside a block that applies only on displays
  narrower than P3, an `hsl()` override for each flagged step (FR-005), and for no other step.
  When no step is flagged, the block MUST be left out.
- **FR-004**: The blocks MUST be ordered so that the cascade gives these results:

  | Browser and display | Every step resolves to |
  |---------------------|------------------------|
  | OKLCH supported, P3 or wider | `oklch()` value |
  | OKLCH supported, narrower than P3, step not flagged | `oklch()` value (the browser clips it) |
  | OKLCH supported, narrower than P3, step flagged | `hsl()` fallback |
  | OKLCH not supported, any display | `hsl()` fallback |

**Deciding which steps to correct**

- **FR-005**: A step MUST be flagged when its clipping shift exceeds either threshold (FR-006).
  The clipping shift compares the step's wide-gamut value with its clipped value (feature 002,
  FR-005) in OKLab. It has two parts, judged separately:
  - the lightness difference |ΔL|;
  - the chroma-weighted hue difference |ΔH|, where ΔH = 2·√(C₁·C₂)·sin(Δh/2).

  Chroma loss (ΔC) MUST NOT count, because some chroma loss on an sRGB display is unavoidable and
  the tool's own fallback loses chroma too.
- **FR-006**: The two thresholds MUST be internal constants, not CLI options or library
  parameters: 0.0075 for |ΔL| and 0.025 for |ΔH|. A step is flagged when either is strictly
  exceeded.
- **FR-007**: A step whose wide-gamut value is inside sRGB MUST never be flagged. Its clipped
  value is the same color, so its error is zero within rounding.

**Values**

- **FR-008**: The `oklch()` and `hsl()` values MUST be the same values, at the same precision, as
  in 0.2.0. This feature changes where values appear, not what they are.
- **FR-009**: The output MUST stay deterministic and keep the existing formatting conventions:
  ramp order, step order, LF line endings and a trailing newline.

**Comparison stylesheet**

- **FR-010**: The comparison stylesheet MUST declare `--<ramp>-<step>-spot: 1` for each flagged
  step, in the same unconditional `:root` block as its other properties, and MUST NOT declare it
  for any other step. A preview environment can test for the property to mark the step.
- **FR-011**: The comparison stylesheet's existing properties MUST be unchanged from 0.2.0.

**Library and release**

- **FR-012**: The ramp data returned by the library MUST expose, for each step, whether it is
  flagged, so the library and both stylesheets agree.
- **FR-013**: This change to the main output MUST ship as release 0.3.0, with a changelog entry
  that has migration notes. The 0.1.0 golden fixtures MUST be replaced by fixtures for the new
  structure, and the comparison fixtures updated to match.

### Key Entities

- **Clipping shift**: for one step, how far clipping moves its lightness (|ΔL|) and its
  chroma-weighted hue (|ΔH|) in OKLab, between its wide-gamut value and what an sRGB display
  would show if the browser clipped it. Chroma loss is left out.
- **Flagged step**: a step whose clipping shift exceeds either threshold. It gets an `hsl()` override
  on displays narrower than P3.
- **Spot-fallback section**: the part of the main stylesheet that applies only on displays
  narrower than P3, holding overrides for flagged steps only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every combination in the FR-004 table, every step resolves to the listed
  value. This is verified for a test palette that includes in-gamut, slightly out-of-gamut and
  strongly out-of-gamut steps.
- **SC-002** *(revised 2026-12-20 after visual review)*: in a side-by-side review on a P3
  display, every step whose clipping is visibly wrong is flagged. Steps where clipping looks as
  good as, or better than, the fallback (such as dark orange) are not. There's no limit on the
  number of overrides: each costs one declaration. For reference, 36 of 110 steps are flagged in
  the 10-color vivid review palette, and 20 of 154 in the 14-color reference palette.
- **SC-003**: 100% of in-gamut steps have no override.
- **SC-004**: The flagged steps marked in the comparison sheet match the main sheet's overrides
  exactly (100%) for every test palette.
- **SC-005**: Both stylesheets load in current major browsers with zero CSS parse errors.
- **SC-006**: A maintainer upgrading from 0.2.0 can tell from the changelog alone what changed in
  the output and whether they need to do anything.

## Assumptions

- **The thresholds were tuned by visual review**: the 0.02 combined threshold was replaced by
  separate lightness and hue thresholds after a review on 2026-12-20 (research R2).
- **The clipping model is feature 002's**: per-channel clamping into sRGB. It stands in for what
  current browsers do. It isn't meant to reproduce any one engine exactly.
- **The values aren't recomputed**: the `oklch()` values stay mapped to P3, and the `hsl()`
  fallbacks keep lightness and hue fixed while reducing chroma, exactly as in 0.2.0.
- **Page weight**: keeping a full `hsl()` set for browsers without OKLCH costs about 1 KB
  compressed (brotli) for 10 ramps. That is judged negligible next to keeping those browsers
  working.
- **No opt-out yet**: an option to leave out the OKLCH-unsupported block, or to restore the 0.2.0
  structure, is out of scope until someone needs it (constitution Principle II).
- **Versioning**: the project is pre-1.0, so a breaking change to the output is a minor version
  bump (0.2.0 → 0.3.0), with migration notes (constitution Principle IV).
