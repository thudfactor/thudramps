# Implementation Plan: Spot Fallbacks

**Branch**: `003-spot-fallbacks` (spec directory; no git branch created) | **Date**: 2026-12-19 |
**Spec**: [spec.md](./spec.md)

## Summary

The main stylesheet's cascade is inverted:
- **Default**: `oklch()` becomes every step's unconditional value.
- **Browsers without OKLCH**: a full `hsl()` set sits under `@supports not (color: oklch(0 0 0))`.
- **sRGB displays**: `@media not all and (color-gamut: p3)` overrides only the *flagged* steps,
  those where browser clipping would visibly shift hue or lightness.

The design follows from three decisions:
- **The flag**: `Step` gains `spot: boolean`, computed once in `ramp.ts` from
  |ΔL| > 0.0075 or |ΔH| > 0.025 between `wide` and its unrounded sRGB clip (revised
  after visual review, research R2). Both renderers read the flag, so
  the main sheet and the comparison sheet always agree.
- **The comparison sheet**: gains `--<ramp>-<step>-spot: 1` on flagged steps.
- **Values are unchanged**: they still match 0.2.0 exactly. The 0.1.0 golden files are kept as a
  value oracle, and new 0.3.0 golden files guard the structure.

## Technical Context

**Language/Version**: TypeScript on Node ≥ 24 with type stripping, unchanged.

**Primary Dependencies**: no new ones. The existing culori `clampRgb` and `toOklch` are enough.

**Storage**: N/A.

**Testing**: `node:test`, with golden files (`main-0.3.0`) and a value oracle (`main-0.1.0`).

**Target Platform**: browsers consuming the CSS. The main sheet is written to work in browsers
that understand only Media Queries Level 3 grammar (research R3).

**Project Type**: library plus command-line tool, unchanged.

**Performance Goals**: within 001's SC-005. The new work is one extra conversion per step.

**Constraints**:
- `oklch()` and `hsl()` values are byte-identical to 0.2.0 (FR-008).
- No new CLI options.

**Scale/Scope**: about 4 source files changed (`types.ts`, `ramp.ts`, `css.ts`, README and
CHANGELOG), tests, and one new fixture directory.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-design | Post-design |
|-----------|------------|-------------|
| I. Test-First | ✅ The tasks will write the `clippingShift` and `spot` unit tests, the structure tests and the value-oracle test before changing `ramp.ts` and `css.ts`. | ✅ The contracts define the exact block headers, order and indentation to assert. |
| II. Simplicity & YAGNI | ✅ The threshold is a constant. The CLI override is deferred to the backlog. | ✅ The error number isn't exposed, there's no nested `@supports`, and there are no new modules. |
| III. Explicit Public Interface | ✅ The export list is unchanged. `Step.spot` is documented. | ✅ library-api.md documents the field and the requirement for ramps built by hand. |
| IV. SemVer | ✅ A breaking output change in a pre-1.0 project, so 0.3.0, with migration notes (R6). | ✅ The migration notes cover both CSS consumers and callers that build `Step` objects by hand. |

**Result**: PASS, with no violations.

## Project Structure

### Documentation (this feature)

```text
specs/003-spot-fallbacks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── main-css.md
│   ├── comparison-css.md
│   └── library-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not yet created)
```

### Source Code (changes only)

```text
src/
├── types.ts        # Step.spot
├── ramp.ts         # SPOT_LIGHTNESS, SPOT_HUE, clippingShift (R1), set spot in buildSteps
└── css.ts          # renderCss: three-block structure; comparison: -spot and header line

tests/
├── fixtures/main-0.3.0/           # NEW golden files (named, vivid, achromatic)
├── fixtures/main-0.1.0/           # kept as the FR-008 value oracle
├── unit/ramp.test.ts              # + clippingShift (in gamut → 0, near-gray, hue wrap), spot
├── unit/css.test.ts               # rewrite of main-structure tests; + comparison -spot
└── contract/main-regression.test.ts  # 0.3.0 byte identity + 0.1.0 value oracle

README.md           # Output section, "How the values are built", comparison -spot
CHANGELOG.md        # 0.3.0 Changed / Added / Migration
package.json        # version 0.3.0
```

**Structure Decision**: no new modules. The flag sits next to the other per-step color math in
`ramp.ts`, and the renderers stay pure formatters.

## Risks

- **The threshold may be wrong**: there's no natural gap in the error distribution. Quickstart §3
  is a release gate: a person reviews the steps on a P3 display.
- **Media-query compatibility (research R3)**: the claim about Safari 15.4–16.3 and the Level 4
  `not` grammar is unconfirmed. Using the Level 3-safe form makes the claim irrelevant either way.

## Complexity Tracking

No violations to justify.
