# Implementation Plan: Side-by-Side Comparison Stylesheet

**Branch**: `002-comparison-stylesheet` (spec directory; no git branch created) | **Date**: 2026-12-18 |
**Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add `--compare[=<path>]` to `ramp`. It writes a companion stylesheet that declares each step's
`-wide` (`oklch()`), `-fallback` (`hsl()`) and `-clipped` (naive per-channel sRGB clip)
properties unconditionally, so a preview environment such as Storybook can show them side by
side.
- The main stylesheet stays byte-identical to 0.1.0, which golden files prove.
- `Step` gains a `clipped` value.
- A new pure `renderComparisonCss` reuses the existing formatters.
- The command line extracts the option with its optional value before handing the rest to
  `parseArgs`, derives the path from `--filename`, and checks every path before writing anything.

## Technical Context

**Language/Version**: TypeScript on Node ≥ 24 with type stripping, unchanged from 001 and the
constitution.

**Primary Dependencies**: no new ones. culori's `clampRgb` provides the per-channel clip (research
R1).

**Storage**: N/A. The output is files.

**Testing**: `node:test` with golden-file fixtures for the main-output regression (R5).

**Target Platform**: unchanged.

**Project Type**: library plus command-line tool, unchanged.

**Performance Goals**: within 001's SC-005 (10 colors in under 1 s). The comparison adds one
`clampRgb` per step.

**Constraints**:
- No change to the main output.
- Every argument and path error is caught before any write.

**Scale/Scope**: about 4 source files touched, plus new tests and fixtures.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-design | Post-design |
|-----------|------------|-------------|
| I. Test-First | ✅ The golden files are captured before any change, and tasks will order tests first. | ✅ Contracts define exact messages, file names and formats to test against. |
| II. Simplicity & YAGNI | ✅ No dependencies. Parsing the optional value takes about 20 lines rather than a parser library. | ✅ Atomic writes and the two-flag alternative were both rejected as unnecessary (R2, R4). |
| III. Explicit Public Interface | ✅ One new export, `renderComparisonCss`. The command-line helpers stay internal. | ✅ library-api.md lists the exact export set. cli.md lists every new error message. |
| IV. SemVer | ✅ Additive only, so 0.1.0 → 0.2.0. | ✅ The main CSS is unchanged (no major bump). The comparison CSS format is documented as public. |

**Result**: PASS, with no violations.

## Project Structure

### Documentation (this feature)

```text
specs/002-comparison-stylesheet/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── cli.md
│   ├── library-api.md
│   └── comparison-css.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not yet created)
```

### Source Code (changes only)

```text
src/
├── types.ts        # Step.clipped
├── color.ts        # re-export clampRgb-based clip helper
├── ramp.ts         # compute clipped per step (R1)
├── css.ts          # renderComparisonCss; shared formatters
├── index.ts        # export renderComparisonCss
├── compare.ts      # NEW: extractCompare, deriveComparePath, resolveComparePath (CLI-internal)
└── cli.ts          # wire --compare, validation order, second write

tests/
├── fixtures/main-0.1.0/   # NEW: golden main-output files (captured first)
├── unit/compare.test.ts   # NEW
├── unit/ramp.test.ts      # + clipped
├── unit/css.test.ts       # + comparison rendering
└── contract/              # + regression, library exports, CLI --compare cases
```

**Structure Decision**: the CLI-only path logic goes in its own pure module (`compare.ts`). That
keeps `cli.ts` limited to I/O and lets the path rules be unit tested without spawning processes.

## Complexity Tracking

No violations to justify.
