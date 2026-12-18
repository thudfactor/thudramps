# Implementation Plan: OKLCH Color Ramp Generator

**Branch**: `001-oklch-color-ramp` (spec directory; no git branch created) | **Date**: 2026-12-18 |
**Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

`ramp` is a command-line tool, backed by a small library, that turns hex colors into 11-step
OKLCH ramps on a fixed lightness scale, plus an exact `base` entry for each color. The output is
a CSS file of custom properties. Each step carries an HSL fallback that the tool maps into sRGB
itself, by reducing chroma while holding lightness and hue fixed (research R7). The OKLCH value
overrides the fallback only when both the display gamut is P3 or wider and the browser supports `oklch()`. A
ramp gets the user's name for it, or otherwise the nearest name from color-name-list's `bestof`
set.

## Technical Context

**Language/Version**: TypeScript, run directly by Node ≥ 24 using native type stripping (no
build). ES modules.

**Primary Dependencies**:
- Runtime: `culori` ^4 and `color-name-list` ^14 (`bestof` export).
- Development: `typescript`, `@types/culori`, `@types/node`.

**Storage**: N/A. The only output is a file at the user-given path, or stdout.

**Testing**: `node:test` + `node:assert/strict` (`node --test`), and `tsc --noEmit` for type
checking.

**Target Platform**: macOS/Linux shells with Node ≥ 24. The generated CSS targets current
evergreen browsers.

**Project Type**: A single-package library plus a command-line tool.

**Performance Goals**: 10 colors in under 1 s end to end (SC-005). The name list is filtered and
indexed once per run.

**Constraints**:
- Works offline.
- Deterministic output.
- Only erasable TypeScript syntax.
- Can't run from inside `node_modules`, so it is not publishable to npm without a build step
  (research R3).

**Scale/Scope**: A handful of colors per run, about 6 source modules.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-design | Post-design |
|-----------|------|------------|-------------|
| I. Test-First | Tests and types come before implementation, and every public export has tests. | ✅ Planned: tasks will order tests first. Contract tests cover each export in `library-api.md` and the command-line contract in `cli.md`. | ✅ Contracts are concrete enough to test (exit codes, stream rules, output format). |
| II. Simplicity & YAGNI | Every runtime dependency is justified, and there are no speculative options. | ✅ There are 2 runtime dependencies, each justified in research R1/R2. Standard-library tools are used for tests and argument parsing (R4). | ✅ There are no configuration options beyond `--filename`. The step count and scale are internal constants, and publishing is deferred. |
| III. Explicit Public Interface | There is a single declared export surface, the command-line tool follows text I/O conventions, errors are typed, and docs have examples. | ✅ `src/index.ts` is the only entry point. | ✅ `library-api.md` lists the exports. `cli.md` defines the stdout/stderr split and exit codes. `InputError` reports structured problems. |
| IV. SemVer | Releases follow semantic versioning and have a changelog. | ✅ The first release will be 0.1.0, with a `CHANGELOG.md`. | ✅ The CSS output format is part of the public contract, so changing property names is a major version change. |

**Result**: PASS. There are no violations, so the Complexity Tracking table is empty.

**Constitution follow-up**: the constitution's Technical Constraints section has a
`TODO(TECH_STACK)` and says the first plan must settle it. Amend it through
`/speckit-constitution` with: Node ≥ 24, TypeScript with type stripping, `node:test`, and ESM.
That is a minor version bump to 1.1.0.

## Project Structure

### Documentation (this feature)

```text
specs/001-oklch-color-ramp/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── cli.md
│   ├── library-api.md
│   └── css-output.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not yet created)
```

### Source Code (repository root)

```text
package.json             # "type": "module", "bin": { "ramp": "./src/cli.ts" }, engines node>=24
tsconfig.json            # noEmit, erasableSyntaxOnly, allowImportingTsExtensions, strict
CHANGELOG.md
README.md                # usage + examples (Principle III)

src/
├── index.ts             # public exports only
├── types.ts             # shared public types
├── errors.ts            # InputError
├── color.ts             # culori mode registration, converters, gamut tests
├── parse.ts             # argv tokens → ColorInput[], hex/name validation, InputError
├── scale.ts             # lightness + chroma-taper constants, step labels
├── ramp.ts              # RootColor analysis, step construction, P3/sRGB gamut mapping
├── naming.ts            # slug, filtered name list, nearest match, clash resolution
├── css.ts               # renderCss + number formatting
└── cli.ts               # #!/usr/bin/env node; parseArgs, streams, exit codes

tests/
├── unit/                # parse, scale, ramp, naming, css formatting
├── contract/            # library-api.md and cli.md behaviors (CLI tests spawn the process)
└── fixtures/
    └── naming-review.txt
```

**Structure Decision**: a single package with a flat `src/`, one module per stage of the data flow
described in `data-model.md`. `cli.ts` is the only module that does I/O. Everything else is pure,
which keeps unit tests free of setup.

## Complexity Tracking

No violations to justify.
