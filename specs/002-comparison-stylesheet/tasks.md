---

description: "Task list for the Side-by-Side Comparison Stylesheet"
---

# Tasks: Side-by-Side Comparison Stylesheet

**Input**: Design documents from `/specs/002-comparison-stylesheet/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED (constitution Principle I). In each phase, write the tests first and watch
them fail before starting the implementation. The one exception is T002, a characterization test
that must pass immediately: it locks in existing behavior.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 or US2
- All paths are relative to the repository root

---

## Phase 1: Setup (Regression Guard)

**Purpose**: lock in the 0.1.0 main output before touching any code (research R5, FR-002).

- [X] T001 Capture golden files in `tests/fixtures/main-0.1.0/` using the current, unmodified
  `node src/cli.ts`:
  - `named.css` from `'#5b1414:oxblood' ad722c 1a6384`;
  - `vivid.css` from `00ff00 ff0000 0000ff`;
  - `achromatic.css` from `808080 000000 ffffff`.

  Commit them before any other change.
- [X] T002 Write `tests/contract/main-regression.test.ts`. For each golden file, run
  `renderCss(generateRamps(parseColorArgs(args)))` and assert the result is byte-identical to the
  file. Also spawn the command line *with* `--compare=<tmp path>` and assert that stdout is still
  byte-identical (SC-003). The library assertion passes now. The command-line assertion fails
  until T010: today the tool rejects `--compare` as an unknown option.

---

## Phase 2: Foundational

None. Both stories build directly on the 001 modules.

---

## Phase 3: User Story 1 - Compare wide-gamut and fallback values side by side (Priority: P1) 🎯 MVP

**Goal**: `ramp … -f palette.css --compare` writes `palette.compare.css` with unconditional
`-wide` and `-fallback` properties for every step.

**Independent Test**: quickstart.md scenarios 1–6. The comparison file holds 2 properties per step,
with values identical to the main sheet, and every path error is caught before anything is written.

**Interim scope**: `-clipped` arrives in US2. Until then, each step in the comparison sheet has
only `-wide` and `-fallback`.

### Tests for User Story 1 ⚠️ (write first; they must fail)

- [X] T003 [P] [US1] Write `tests/unit/compare.test.ts` for the module that resolves `--compare`
  (`data-model.md` `CompareRequest.mode`, `CompareRequest.path`; contracts/cli.md).
  - `extractCompare(args)`:
    - no token → `off`;
    - a bare `--compare` → `derive`;
    - `--compare=x.css` → `explicit` with path `x.css`;
    - `--compare=` → error "path is empty";
    - two `--compare` tokens → error "given more than once";
    - all other arguments are kept in their original order.
  - `deriveComparePath`: every row of the contracts/cli.md derivation table.
  - `resolveComparePath(request, filename)`:
    - `derive` with no filename → the "needs --filename" error;
    - an explicit path that resolves to the same file as `filename` (e.g. `./a.css` versus
      `a.css`) → the "same path" error;
    - `off` → `undefined`.
- [X] T004 [P] [US1] Extend `tests/unit/css.test.ts` with `renderComparisonCss`, checked against
  contracts/comparison-css.md rules 1–6 (interim: `-wide` and `-fallback` only):
  - exactly one `:root`, and no `@media` or `@supports`;
  - the header text (FR-007);
  - property order per step, and ramp order;
  - no `-base`;
  - `-wide` and `-fallback` values are identical to the corresponding `renderCss` values for the
    same ramps (FR-006);
  - formatting conventions.
- [X] T005 [P] [US1] Update the export assertion in `tests/contract/library-api.test.ts` to the
  set in contracts/library-api.md (adding `renderComparisonCss`). Also add a test that rendering
  is deterministic across repeated calls (FR-008).
- [X] T006 [P] [US1] Extend `tests/contract/cli.test.ts` with every case in contracts/cli.md.
  Successful runs:
  - **Derived path:** `-f palette.css --compare` writes both files, and the main file is
    byte-identical to running without `--compare`.
  - **Explicit path with stdout:** `--compare=cmp.css` sends the main CSS to stdout and writes
    `cmp.css`.
  - **Overwrite notice:** given for an existing comparison file.

  Errors:
  - **Input errors** exit 1 with usage on stderr, and neither file is written. There are four:
    no filename to derive from, empty path, repeated flag, same path.
  - **Space form:** `--compare out.css` reports `ramp: out.css: not a hex color`.
  - **Unwritable comparison path:** exit 2, the message names that path, and the main file is
    still written (R4).

### Implementation for User Story 1

- [X] T007 [P] [US1] Implement `src/compare.ts` with `extractCompare`, `deriveComparePath` and
  `resolveComparePath`, using `node:path` (research R2, R3; `data-model.md`
  `CompareRequest.mode`, `CompareRequest.path`). Errors are thrown as `InputError` with the exact
  contract messages. Satisfies T003.
- [X] T008 [P] [US1] Implement `renderComparisonCss` in `src/css.ts`, reusing `formatOklch` and
  `formatHsl` so the values are character-for-character identical (FR-006). Interim: `-wide` and
  `-fallback` only. Satisfies T004.
- [X] T009 [US1] Export `renderComparisonCss` from `src/index.ts`. Satisfies T005.
- [X] T010 [US1] Wire `--compare` into `src/cli.ts`, in this order:
  1. Run `extractCompare` before `parseArgs`.
  2. Validate the colors.
  3. Resolve the comparison path. Every input error happens before any write.
  4. Render both stylesheets.
  5. Write the main output, then the comparison file, each with the overwrite notice.
  6. Exit 2 if any write fails.

  Satisfies T006 and the command-line half of T002.
- [X] T011 [US1] Update the `USAGE` text in `src/cli.ts` with `--compare[=<path>]`, and say there
  that the path must be attached with `=`.
- [X] T012 [US1] Run quickstart.md scenarios 1–6 (expect 2 properties per step in this interim
  version).

**Checkpoint**: The MVP works. A comparison sheet with wide and fallback values can be generated
alongside the main sheet.

---

## Phase 4: User Story 2 - Show what browser clipping would have done (Priority: P2)

**Goal**: every step also gets `-clipped`, the naive per-channel sRGB clip of the shipped wide
value.

**Independent Test**: run `ramp 00ff00 -f g.css --compare`. Steps outside sRGB should have a
`-clipped` value that is visibly different from `-fallback` (ΔE-OK ≥ 0.02). Steps inside sRGB
should have matching values.

### Tests for User Story 2 ⚠️ (write first; they must fail)

- [X] T013 [P] [US2] Extend `tests/unit/ramp.test.ts` for `data-model.md` `Step.clipped`:
  - **Definition:** for every step of every root in the 001 test sets, it equals
    `round(hsl(clampRgb(rounded wide)))` (research R1).
  - **Steps already inside sRGB:** within ΔE-OK 0.002 of the fallback.
  - ~~**SC-004:** for each of `#ff0000`, `#00ff00`, `#0000ff`, `#ffff00`, `#00ffff` and `#ff00ff`,
    at least one step has ΔE-OK ≥ 0.02 between `clipped` and `fallback`.~~ Removed: SC-004 was
    revised to a correctness criterion (research R6). It is covered by the definition and
    in-sRGB-equality checks above, plus a red-specific check that the comparison is not trivial.
  - **Achromatic roots:** hue 0 and saturation 0.
  - **Rounding:** 1 decimal place, with hue in [0, 360).
- [X] T014 [P] [US2] Extend `tests/unit/css.test.ts`: in the comparison sheet, each step lists
  `-wide`, `-fallback`, `-clipped` in that order, and `-clipped` uses the `hsl()` format
  (contracts/comparison-css.md rules 2 and 4). Update the interim two-property assertions from T004.
- [X] T015 [P] [US2] Extend `tests/contract/library-api.test.ts`: every step returned by
  `generateRamps` has a `clipped` value. Update the property count in the T006 comparison-file
  test to 3 per step.

### Implementation for User Story 2

- [X] T016 [P] [US2] Add `clipped: Hsl` to `Step` in `src/types.ts`. Add a clip helper to
  `src/color.ts` built on culori's `clampRgb` (research R1).
- [X] T017 [US2] Compute `data-model.md` `Step.clipped` in `buildSteps` (`src/ramp.ts`). Start
  from the rounded `wide` value, and reuse the fallback's HSL rounding and achromatic handling.
  Depends on T016. Satisfies T013 and T015.
- [X] T018 [US2] Add `-clipped` to `renderComparisonCss` in `src/css.ts`. Satisfies T014.
- [X] T019 [US2] Run quickstart.md scenario 7 (check the numbers, and on a P3 display if one is
  available) and scenario 8 (the Chromium parse check plus the sRGB and P3 emulation check).

**Checkpoint**: Both stories work. The comparison sheet matches its contract in full.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T020 [P] Add a "Comparison stylesheet" section to `README.md` covering:
  - the `--compare` synopsis and path rules;
  - the minimal markup example from contracts/comparison-css.md;
  - the caveat that the comparison is only accurate on a P3 display;
  - what `-clipped` represents.
- [ ] T021 [P] Add a `0.2.0` entry to `CHANGELOG.md`, and set `package.json` `version` to `0.2.0`.
- [ ] T022 Final gate:
  - `npm test` and `npm run typecheck` are green;
  - the golden regression passes (quickstart #9);
  - the exports match contracts/library-api.md;
  - remove the 002 item from `docs/backlog.md`.

---

## Dependencies & Execution Order

- **Setup (T001 → T002)** comes before everything. The golden files must be captured before any
  change to `src/`.
- **US1 (Phase 3)** depends only on Setup.
- **US2 (Phase 4)** depends on US1, because it extends `renderComparisonCss` and the US1 tests.
- **Polish** comes after US2.

### Parallel Opportunities

- US1 tests: T003–T006. Implementation: T007 and T008.
- US2 tests: T013–T015.
- Polish: T020 and T021.

## Parallel Example: User Story 1

```text
T003 tests/unit/compare.test.ts      T004 tests/unit/css.test.ts
T005 tests/contract/library-api…     T006 tests/contract/cli.test.ts
then T007 src/compare.ts  ∥  T008 src/css.ts
then T009 → T010 → T011 → T012
```

## Implementation Strategy

1. **Guard**: T001–T002. Golden files first, so the main output can't drift unnoticed.
2. **MVP**: T003–T012. A side-by-side comparison of wide and fallback values.
3. **+US2**: T013–T019. The clipped reference.
4. **Polish**: T020–T022, then release 0.2.0.
