# Feature Specification: OKLCH Color Ramp Generator

**Feature Branch**: n/a (no branch created; spec directory `001-oklch-color-ramp`)

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "This is a new project. I want a node script that will take an input
color and create a color ramp in OKLCH space. I'd like HSL fallbacks for displays that don't support
wider gamuts, but I want to specify these in code instead of relying on the browser's own color
clipping strategy -- I understand that the browser algorithms are currently pretty naive, so I'd like
to work around that. I'd like to pass colors in on the command line in a list, I'm imagining
something like "ramp #5b1414 #ad722c #1a6384 --filename starfleet.css". Expect the root colors in
hex. I'm not sure what options there are for naming the colors, a lot of similar services I see seem
to auto-generate plausible color names but I'm not clear how. Out of scope is any sort of preview /
display tool."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate a ramp stylesheet from hex colors (Priority: P1)

A designer-developer has a handful of brand colors as hex values. They run one command listing
those colors and a target filename, and get a stylesheet that defines a full lightness ramp
(light tints through dark shades) for each color, expressed in OKLCH, ready to import into a
project.

**Why this priority**: This is the core value of the tool. Without it nothing else matters.

**Independent Test**: Run `ramp #5b1414 #ad722c #1a6384 --filename starfleet.css`, then confirm
the file exists, parses as valid CSS, and defines one named ramp per input color, each with the
full set of steps.

**Acceptance Scenarios**:

1. **Given** three valid hex colors and `--filename starfleet.css`, **When** the user runs the
   command, **Then** `starfleet.css` is written with three ramps of 11 steps each, plus a `base`
   entry per ramp holding the exact input color, and the command exits successfully.
2. **Given** a single valid hex color and no `--filename`, **When** the user runs the command,
   **Then** the stylesheet is written to standard output so it can be piped or redirected.
3. **Given** any generated ramp, **When** its steps are read in order from lightest to darkest,
   **Then** perceived lightness decreases monotonically with no two steps the same.
4. **Given** two different input colors, **When** the same step number is compared across their
   ramps, **Then** the steps have matching perceived lightness, so step numbers mean the same thing
   in every hue.

---

### User Story 2 - Controlled fallbacks for standard-gamut displays (Priority: P2)

The same stylesheet also carries HSL values that the tool has deliberately mapped into the standard
(sRGB) gamut. Displays and browsers that can't show the wide-gamut color use these values, so the
browser's own clipping is never what decides the final color.

**Why this priority**: This is the main reason the user wants a custom tool instead of writing
OKLCH values by hand. It depends on Story 1 producing ramps first.

**Independent Test**: Generate a ramp from a highly saturated color whose lighter or darker steps
fall outside sRGB. Confirm that every fallback value lies inside sRGB and keeps the lightness and
hue of its wide-gamut counterpart, and that the stylesheet only uses the OKLCH value where wide
gamut is available.

**Acceptance Scenarios**:

1. **Given** any ramp step, **When** the stylesheet is loaded on a standard-gamut display,
   **Then** the color shown is the tool-provided HSL fallback, not a browser-clipped OKLCH value.
2. **Given** any ramp step, **When** the stylesheet is loaded on a wide-gamut display with a
   browser that supports OKLCH, **Then** the OKLCH value is used.
3. **Given** a ramp step whose OKLCH value is outside sRGB, **When** its fallback is produced,
   **Then** the fallback keeps the step's perceived lightness and hue and reduces only
   colorfulness (chroma) until the color fits in sRGB.
4. **Given** a ramp step that is already inside sRGB, **When** its fallback is produced, **Then**
   the fallback is the same color (within rounding).

---

### User Story 3 - Meaningful color names (Priority: P3)

Each ramp gets a readable name, so the generated custom properties are easy to tell apart in code.
The user can name a color directly (`5b1414:crimson`). Any color left unnamed gets a plausible
name automatically, taken from the closest match in a curated list of named colors (such as
"oxblood" or "deep-teal").

**Why this priority**: It's useful for everyday ergonomics, but ramps are still usable with
fallback names, so it can ship after the core output.

**Independent Test**: Run `ramp 5b1414:crimson ad722c 1a6384`. Confirm the first ramp is named
`crimson`, and that the other two get distinct automatic names that are valid CSS identifiers and
that a person would agree describe the input colors.

**Acceptance Scenarios**:

1. **Given** an input color with a user-supplied name (`5b1414:crimson`), **When** the ramp is
   generated, **Then** the ramp is named exactly `crimson`.
2. **Given** an input color without a name, **When** the ramp is generated, **Then** its name is
   the closest perceptual match from the named-color list, converted to a lowercase, hyphenated
   CSS identifier (e.g., "Deep Teal" → `deep-teal`).
3. **Given** two unnamed input colors whose closest matches give the same name, **When** the ramps
   are generated, **Then** the second and any later ones get a numeric suffix (`deep-teal-2`).
4. **Given** the same unnamed input color on two runs, **When** ramps are generated, **Then** it
   gets the same name both times.

---

### Edge Cases

- **Unquoted `#` in the shell**: some shells treat `#` as the start of a comment. Hex values MUST
  also be accepted without the leading `#` (e.g., `ramp 5b1414 ad722c`).
- **Invalid input** (`#12345`, `#gggggg`, `red`): the tool reports which argument is invalid and
  why, writes no output file, and exits with a failure status.
- **Hex with alpha** (`#rrggbbaa`, `#rgba`): rejected with a clear message, because ramps are
  opaque.
- **Achromatic input** (`#000000`, `#ffffff`, `#808080`): produces a neutral gray ramp; hue is
  treated as undefined rather than causing an error.
- **Near-black or near-white input**: still produces a full ramp across the standard lightness
  steps.
- **Duplicate input colors**: each one produces its own ramp with a unique name. The tool doesn't
  silently drop either.
- **Invalid user-supplied name** (`5b1414:Crimson Red`, `5b1414:9lives`, `5b1414:`): rejected with
  an error naming the argument. A name MUST start with a lowercase letter and contain only lowercase
  letters, digits and single hyphens.
- **Two colors given the same user-supplied name**: rejected as an error. Names the user chose
  explicitly are never changed silently.
- **Automatic name clashes with a user-supplied name**: the automatic name gets the numeric
  suffix, and the user's name is kept as given.
- **No colors given**: the tool prints usage help and exits with a failure status.
- **Output file already exists**: it is overwritten and the overwrite is reported on the error
  stream.
- **Output path not writable**: the tool gives a clear error and exits with a failure status.

## Requirements *(mandatory)*

### Functional Requirements

**Input**

- **FR-001**: The tool MUST accept one or more root colors as command-line arguments in the form
  `ramp <color>[:<name>] [<color>[:<name>] ...] [--filename <path>]`, where `<name>` is an
  optional user-supplied ramp name.
- **FR-002**: The tool MUST accept 3-digit and 6-digit hex colors, case-insensitive, with or without
  a leading `#`.
- **FR-003**: The tool MUST reject any other color form with an error that identifies the argument,
  and MUST produce no output when any input is invalid.
- **FR-004**: When `--filename` is given, the tool MUST write the stylesheet to that path. Otherwise
  it MUST write the stylesheet to standard output.
- **FR-005**: Diagnostics (warnings, errors, overwrite notices) MUST go to the error stream, never
  to the stylesheet output.

**Ramp generation**

- **FR-006**: The tool MUST generate one ramp per root color, made of 11 steps labeled 50, 100, 200,
  300, 400, 500, 600, 700, 800, 900, 950, from lightest to darkest.
- **FR-007**: Each step MUST have a fixed target perceived lightness (OKLCH L) that is the same for
  every ramp, and steps MUST keep the root color's hue.
- **FR-008**: Every step MUST follow the fixed lightness scale; the root color sets only hue and
  chroma, and is never pinned to a step. Each ramp MUST also output the exact root color as a
  separate `base` entry (`--<ramp-name>-base`), so the exact input color is always available.
- **FR-009**: Each step's chroma MUST be derived from the root color's chroma and adjusted per step
  so that very light and very dark steps don't become garish or unreachable.

**Gamut handling and output**

- **FR-010**: For every step, the tool MUST produce:
  (a) a wide-gamut OKLCH value that lies within the Display P3 gamut;
  (b) a fallback HSL value that lies within sRGB and was produced by the tool's own gamut mapping.
  That mapping keeps lightness and hue and reduces chroma until the color is in gamut.
- **FR-011**: A ramp MUST use its user-supplied name when one is given. Otherwise its name MUST be
  the entry in a curated, bundled named-color list that is perceptually closest to the root color,
  converted to a lowercase, hyphenated CSS identifier. Name clashes MUST be resolved as described
  in Edge Cases. Naming MUST work offline.
- **FR-012**: The stylesheet MUST define one CSS custom property per step, named
  `--<ramp-name>-<step>` (e.g., `--oxblood-500`), plus `--<ramp-name>-base` for the root color.
- **FR-013**: The stylesheet MUST make the HSL fallback the default value of each property, and MUST
  override it with the OKLCH value only when the user's browser supports OKLCH **and** their display
  reports a wide (P3 or larger) color gamut.
- **FR-014**: The output MUST be deterministic: the same arguments always produce byte-identical
  output.
- **FR-015**: Numeric values in the output MUST be rounded to a fixed precision that changes no
  color by a visible amount (no more than 3 decimal places for OKLCH L and C, 2 for hue, and 1 for
  HSL percentages).
- **FR-016**: The tool MUST exit with status 0 on success and non-zero on any failure.

### Key Entities

- **Root color**: a hex value the user supplies, optionally with a name. Its hue and chroma shape
  the ramp, and its exact value is output as the ramp's `base` entry.
- **Ramp**: the ordered set of 11 steps generated from one root color, plus its `base` entry. It
  has a unique name, either supplied by the user or taken from the named-color list.
- **Named-color list**: a curated, bundled list of human-readable color names and their color
  values, used to name ramps the user didn't name.
- **Step**: one entry in a ramp. It has a numeric label (50–950), a wide-gamut OKLCH value and an
  sRGB HSL fallback value.
- **Stylesheet**: the output, which contains every ramp's steps as custom properties with the
  fallback and override structure from FR-013.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can go from a list of hex colors to an importable stylesheet with a single
  command, and the stylesheet loads in current major browsers with zero CSS parse errors.
- **SC-002**: 100% of fallback values lie inside the sRGB gamut, across a test set that includes
  saturated primaries, near-black, near-white and grays.
- **SC-003**: For every step, the fallback's perceived lightness is within 1% of the wide-gamut
  value's, and its hue is within 2° (for non-gray colors).
- **SC-004**: For the same step label, perceived lightness matches within 1% across all ramps.
- **SC-008**: For unnamed colors, at least 4 of 5 automatic names are judged by a reviewer to
  plausibly describe the input color, in a review of 20 varied input colors.
- **SC-005**: Generating ramps for 10 colors finishes in under 1 second on a typical developer
  laptop.
- **SC-006**: Running the same command twice produces identical output 100% of the time.
- **SC-007**: Every invalid input from the Edge Cases list produces an error message that names
  the bad argument, and no file is written.

## Assumptions

- The user said they want a Node script, so it runs as a local command-line tool in a Node
  environment. Choosing tooling and packaging is left to `/speckit-plan`, which also resolves the
  open tech stack item in the constitution.
- The 11-step 50–950 labeling is widely used in modern design systems and is a reasonable default.
  A configurable step count is out of scope for this version.
- "Displays that don't support wider gamuts" is taken to cover both standard-gamut displays and
  browsers without OKLCH support. The HSL fallback serves both.
- Wide-gamut values are capped at Display P3, since that is the widest gamut commonly available on
  consumer displays today.
- The gamut mapping follows the same perceptual approach as the CSS Color 4 recommendation: keep
  lightness and hue, reduce chroma. Unlike some current browser implementations, it does not
  clamp RGB channels on their own.
- The named-color list will be an existing openly licensed dataset, bundled with the tool. Choosing
  it, and justifying it as a dependency under constitution Principle II, is left to the plan.
- Per the constitution (Principle III), the ramp generation logic will also be usable as a library
  function, not only as a command-line tool.
- Out of scope: any preview or display tool, contrast and accessibility scoring, output formats
  other than CSS custom properties, and input formats other than hex.
