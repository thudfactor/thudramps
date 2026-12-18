# Feature Specification: Side-by-Side Comparison Stylesheet

**Feature Branch**: n/a (no branch created; spec directory `002-comparison-stylesheet`)

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Side-by-side comparison stylesheet: an extra CSS output that exposes
each ramp step's OKLCH value and its HSL fallback simultaneously, so people can eyeball the gamut
mapping, e.g. in a Storybook story. The main generated stylesheet's @media (color-gamut: p3) /
@supports switching must stay as-is; it makes a side-by-side comparison impossible because each
property resolves to only one value. Starting points from docs/backlog.md: unconditional
properties for both values (e.g. --<ramp>-<step>-wide and --<ramp>-<step>-fallback); possibly a
CLI option or a companion output file; on an sRGB display the -wide swatch is clipped by the
browser, so a meaningful comparison needs a P3 display — optionally show a naively clipped swatch
as a third reference; this is a stylesheet for someone else's preview environment (like
Storybook), not a viewer we build, which should fit feature 001's "no preview/display tool"
boundary."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare wide-gamut and fallback values side by side (Priority: P1)

A design-system maintainer has generated ramps with `ramp`. They want to check the fallbacks by
eye: does each sRGB fallback look like a sensibly desaturated version of its wide-gamut color? They
generate a comparison stylesheet for the same colors and load it in their own preview environment
(such as a Storybook story). There, each step's wide-gamut color and its fallback can be painted
next to each other.

**Why this priority**: This is the whole purpose of the feature. The main stylesheet shows only
one value per step on any given display, so this comparison can't be made today.

**Independent Test**: Generate a comparison stylesheet for `5b1414 ad722c 1a6384`, load it in a
plain HTML page on a P3 display, and paint two swatches per step using the wide and fallback
properties. Both should render, unconditionally, with the same values the main stylesheet would
use.

**Acceptance Scenarios**:

1. **Given** any set of colors, **When** the comparison stylesheet is generated, **Then** every
   ramp step has both a wide-gamut property and a fallback property, both always in effect, with
   no media or feature conditions.
2. **Given** the same colors and names, **When** both the main and comparison stylesheets are
   generated, **Then** each step's wide and fallback values in the comparison sheet are identical
   to the `oklch()` and `hsl()` values in the main sheet.
3. **Given** a page that loads both stylesheets, **When** it is rendered, **Then** neither sheet
   changes any property defined by the other.
4. **Given** the comparison stylesheet, **When** a person reads its header, **Then** it explains
   that wide-gamut swatches are only accurate on a wide-gamut (P3 or better) display.

---

### User Story 2 - Show what browser clipping would have done (Priority: P2)

Alongside each step's wide and fallback values, the comparison stylesheet provides a third value:
the wide-gamut color clipped naively into sRGB, channel by channel, the way current browsers
handle out-of-gamut colors. A reviewer can then see what the tool's mapping gained over leaving
the job to the browser.

**Why this priority**: It turns "our fallback looks fine" into "our fallback is better than the
alternative", which is the case for this tool existing. It builds on Story 1.

**Independent Test**: Generate the comparison sheet for a vivid color whose steps fall outside
sRGB, such as `ff0000`. Each clipped value should equal the per-channel clip of its wide value.
Where wide values lie well outside sRGB, the clipped value should visibly differ from the
fallback. For steps already inside sRGB, the clipped value and the fallback should match.

**Acceptance Scenarios**:

1. **Given** a step whose wide-gamut value lies outside sRGB, **When** the comparison sheet is
   generated, **Then** its clipped value is the wide-gamut value with each RGB channel
   independently clamped into sRGB.
2. **Given** a step whose wide-gamut value is already inside sRGB, **When** the comparison sheet is
   generated, **Then** its clipped value and its fallback describe the same color (within
   rounding).
3. **Given** any step, **When** the clipped value is rendered on any display, **Then** it looks the
   same as on an sRGB display, because the value itself is inside sRGB. Reviewers with a P3
   display can therefore see sRGB-clipping artifacts without needing an sRGB display.

---

### Edge Cases

- **Achromatic roots** (`808080`): all three values describe the same neutral color for every
  step.
- **User-supplied and automatic names**: the comparison sheet uses exactly the same ramp names as
  the main sheet would for the same arguments, including `-2` suffixes from clash resolution.
- **Invalid input**: the comparison output follows the same validation, error reporting and exit
  codes as the main output. When any input is invalid, neither stylesheet is written.
- **A ramp name that looks like a suffixed property** (e.g. a user names a ramp `x-500`):
  comparison properties always end in a word suffix (FR-003), and main properties end in a step
  number or `base`. So `--x-500-50` (main) and `--x-500-wide` (comparison, ramp `x`) can never be
  the same property.
- **Comparison output path equals the main output path** (e.g. `-f a.css --compare=a.css`):
  rejected as an input error (FR-001a), rather than overwriting one stylesheet with the other.
- **`--compare` with no value and no `--filename`**: an input error that explains a path is needed
  (FR-001).
- **A filename with several dots** (`brand.v2.css`): `.compare` goes before the final extension
  only (`brand.v2.compare.css`).
- **`--compare <path>` written with a space**: the path is read as a color. A path such as
  `out.css` is then reported as an invalid color, which makes the mistake visible.
- **Without `--compare`**: behavior and output are exactly the same as version 0.1.0.

## Requirements *(mandatory)*

### Functional Requirements

**Producing the stylesheet**

- **FR-001**: A `--compare` option MUST write the comparison stylesheet as a companion file. It is
  written in the same run as the main output, from the same computed ramps. The main output still
  goes where it normally would (to `--filename`, or to stdout).
  - `--compare=<path>` writes the comparison stylesheet to `<path>`.
  - `--compare` with no value derives the path from `--filename` by inserting `.compare` before
    the final extension (`palette.css` → `palette.compare.css`). A filename with no extension gets
    `.compare.css` appended (`palette` → `palette.compare.css`). The directory is unchanged.
  - `--compare` with no value and no `--filename` (main output to stdout) is an input error, since
    there is no name to derive from.
  - An explicit path MUST be attached with `=`. The form `--compare <path>`, with a space, is not
    supported, because the next word would be read as a color.
- **FR-001a**: If the comparison path is the same as the main output path, that is an input error,
  and neither file is written.
- **FR-001b**: The comparison file follows the same overwrite-notice and unwritable-path rules as
  the main file. If either file can't be written, the command exits with the I/O error code.
- **FR-002**: The main stylesheet's content and structure MUST NOT change in any way as a result
  of this feature. Its output for given arguments stays byte-identical to version 0.1.0.

**Content**

- **FR-003**: For every ramp step, the comparison stylesheet MUST define:
  - `--<ramp>-<step>-wide`: the step's wide-gamut `oklch()` value;
  - `--<ramp>-<step>-fallback`: the step's `hsl()` fallback value;
  - `--<ramp>-<step>-clipped`: the naive sRGB clip (FR-005).
- **FR-004**: All comparison properties MUST be declared unconditionally in a single `:root` block,
  with no `@media` or `@supports` conditions.
- **FR-005**: Every step MUST include the `-clipped` reference (User Story 2). It is computed by
  converting the step's wide-gamut value to sRGB and clamping each channel to [0, 1]
  independently. It is output in the same `hsl()` format and precision as the fallback.
- **FR-006**: Wide and fallback values MUST be character-for-character identical to the
  corresponding values in the main stylesheet.
- **FR-007**: The stylesheet MUST begin with a header comment that marks it as a
  comparison/reference file not intended for production use. The comment MUST state that `-wide`
  swatches only show the true color on a P3-or-wider display.
- **FR-008**: The output MUST be deterministic and follow the main stylesheet's formatting
  conventions: ramp order, step order, number precision, LF line endings and a trailing newline.

**Library**

- **FR-009**: Comparison rendering MUST also be available as a library function that takes the
  same ramps as the existing CSS renderer. The ramp data MUST expose each step's clipped value.

### Key Entities

- **Comparison stylesheet**: a CSS file with one unconditional `:root` block. For each ramp step it
  holds `-wide`, `-fallback` and `-clipped` properties.
- **Clipped value**: a step's wide-gamut color, converted to sRGB with each channel clamped. It
  models what a browser shows when an out-of-gamut color reaches an sRGB display.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reviewer can go from a list of colors to a page showing every step's wide and
  fallback swatches next to each other, using only the comparison stylesheet and plain markup,
  with no extra tooling from this project.
- **SC-002**: 100% of wide and fallback values in the comparison sheet match the main sheet exactly
  for the same arguments.
- **SC-003**: The main stylesheet's output is byte-identical before and after this feature, across
  the existing test fixtures.
- **SC-004** *(revised 2026-12-18 during implementation; see research R6)*: for 100% of steps,
  `-clipped` equals the per-channel sRGB clip of the shipped `-wide` value after rounding. For
  every step whose `-wide` value is already inside sRGB, `-clipped` equals `-fallback` within
  rounding (ΔE-OK < 0.002). The *size* of the clipped-versus-fallback gap is a measured finding,
  not a requirement. It ranges from imperceptible (steps just outside sRGB) to clearly visible
  (P3 reds and magentas).
- **SC-005**: The comparison stylesheet loads in current major browsers with zero CSS parse errors.
- **SC-006**: A single command produces both stylesheets. Every path-related mistake (missing name
  to derive from, same path twice) is reported before any file is written.

## Assumptions

- Building a viewer, story, component or HTML page is **out of scope**. This project ships only the
  stylesheet, and the README shows a minimal markup example of how to use it. This keeps feature
  001's "no preview/display tool" boundary.
- The `-base` property is not repeated in the comparison sheet. It isn't part of the mapping being
  compared, and the main sheet already provides it.
- The comparison sheet is designed to be loaded on its own or together with the main sheet. Their
  property names never overlap (see Edge Cases).
- The "naive clip" models per-channel clamping, the strategy described in feature 001's research
  (R7/R8 discussion). It is not meant to reproduce any one browser engine exactly.
- The comparison sheet is a development aid. Its format is documented, and changes to it follow
  the same semantic versioning rules as the main output (constitution Principle IV).
