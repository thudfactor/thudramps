---

description: "Task list for the OKLCH Color Ramp Generator"
---

# Tasks: OKLCH Color Ramp Generator

**Input**: Design documents from `/specs/001-oklch-color-ramp/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED. Constitution Principle I (Test-First) is non-negotiable. Within each phase,
write the test tasks first and watch them fail before starting the implementation tasks.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- All paths are relative to the repository root (single project, per plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Set up the toolchain described in plan.md Technical Context and research.md R3/R4.

- [X] T001 Create `package.json` with:
  - `"name": "thudramps"`, `"version": "0.0.0"`, `"type": "module"` and
    `"engines": { "node": ">=24" }`.
  - `"bin": { "ramp": "./src/cli.ts" }`.
  - Scripts: `"test": "node --test"` and `"typecheck": "tsc --noEmit"`.
  - Install the runtime dependencies `culori@^4` and `color-name-list@^14`, and the dev
    dependencies `typescript`, `@types/culori` and `@types/node`.
- [X] T002 [P] Create `tsconfig.json` with `strict`, `noEmit`, `erasableSyntaxOnly`,
  `allowImportingTsExtensions`, `verbatimModuleSyntax`, `module`/`moduleResolution` `nodenext`,
  `target` `es2024`, and `include` `["src", "tests"]`.
- [X] T003 [P] Add `node_modules/` to `.gitignore`.
- [X] T004 Add a toolchain smoke test in `tests/unit/smoke.test.ts` that imports `culori/fn` and
  `color-name-list/bestof`. Confirm that `npm test` and `npm run typecheck` both pass.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, constants and errors that every story uses.

**⚠️ CRITICAL**: Complete this phase before starting any user story.

- [X] T005 [P] Write `tests/unit/scale.test.ts`. Cover the step labels (`data-model.md`
  `Step.label`): exactly 11, in the order 50 → 950. Also check that the lightness values match
  the research.md R5 table and strictly decrease, and that the taper values match the R5 table.
- [X] T006 [P] Write `tests/unit/errors.test.ts`. `InputError` should be an `instanceof Error`,
  expose a readonly `problems` array of `{ argument, reason }`, and have a `message` that
  includes one `ramp: <argument>: <reason>` line per problem (contracts/cli.md, "Error message
  format").
- [X] T007 [P] Implement the `STEP_LABELS`, `LIGHTNESS` and `CHROMA_TAPER` constants and the
  `StepLabel` type in `src/scale.ts`, satisfying T005 (`data-model.md` `Step.label`).
- [X] T008 [P] Implement `InputError` in `src/errors.ts`, satisfying T006. Use only erasable
  syntax: no parameter properties.
- [X] T009 Create `src/index.ts` declaring the public types `StepLabel`, `Oklch`, `Hsl`, `Step`,
  `Ramp` and `ColorInput` exactly as listed in contracts/library-api.md, and re-exporting
  `InputError`. Function exports are added in later phases.

**Checkpoint**: The foundation is ready, and `npm test` and `npm run typecheck` pass.

---

## Phase 3: User Story 1 - Generate a ramp stylesheet from hex colors (Priority: P1) 🎯 MVP

**Goal**: `ramp 5b1414 ad722c 1a6384 -f starfleet.css` writes valid CSS containing one 11-step
OKLCH ramp plus a `base` entry for each input color.

**Independent Test**: Run the command above, then check that the file parses as CSS and defines
3 × (11 + 1) custom properties. Also check that step lightness matches across ramps.

**Interim scope**:
- **Names**: until US3, ramps are named `color-1`, `color-2`, … in input order, with
  `nameSource: 'auto'`.
- **Output**: until US2, the CSS is a single `:root` block of `oklch()` values plus `-base`.

### Tests for User Story 1 ⚠️ (write first; they must fail)

- [X] T010 [P] [US1] Write `tests/unit/parse.test.ts` for hex parsing:
  - Normalization (`data-model.md` `ColorArg.hex`): 3 or 6 digits, any case, `#` optional →
    `#rrggbb` lowercase.
  - Rejections: 4 or 8 digits, wrong lengths, and non-hex characters.
  - Every invalid argument is reported, quoted using `data-model.md` `ColorArg.source`.
- [X] T011 [P] [US1] Write `tests/unit/ramp.test.ts` for analyzing the root color and building
  steps:
  - Root color (`data-model.md` `RootColor.l`, `RootColor.c`, `RootColor.h`): `h` is undefined
    for `#808080`, `#000000` and `#ffffff`.
  - Wide values (`data-model.md` `Step.wide`): L equals `LIGHTNESS[label]`, hue equals the root
    hue, and chroma before mapping is root C × taper.
  - P3 gamut: the value lies inside P3, allowing for the rounding tolerance in R7.
  - Achromatic roots give C = 0 and H = 0 at every step.
  - Step order (`data-model.md` `Ramp.steps`): 11 steps, with L strictly decreasing.
- [X] T012 [P] [US1] Write `tests/unit/css.test.ts` for the interim single-block rendering:
  - Property names follow contracts/css-output.md rule 3.
  - Fixed decimals: L and C to 3 places, H to 2, and `-0` printed as `0` (rule 4).
  - `-base` is last within each ramp and printed as hex (research.md R7).
  - LF line endings, a trailing newline, and a header comment without a timestamp (rules 5–6).
- [X] T013 [P] [US1] Write `tests/contract/library-api.test.ts`:
  - `parseColorArgs` → `generateRamps` → `renderCss` keeps input order.
  - Output is byte-identical across repeated calls (FR-014).
  - `generateRamps` throws `InputError` on invalid hex.
  - `src/index.ts` exports exactly the names listed in contracts/library-api.md.
- [X] T014 [P] [US1] Write `tests/contract/cli.test.ts`, which spawns `node src/cli.ts` (a
  temp-file sketch for the file I/O cases follows the task list):
  - Output: CSS goes to stdout when `-f` is absent, and the file is written when `-f` is given.
  - Overwrite: overwriting an existing file prints a notice on stderr.
  - Input errors exit 1 with usage on stderr: no colors, invalid hex (every bad argument
    reported, and no file written), and an unknown option.
  - An unwritable path exits 2.
  - `--help` and `-h` exit 0 and print usage on stdout.
  - Nothing except CSS (or the usage text with `--help`) ever appears on stdout
    (contracts/cli.md).

### Implementation for User Story 1

- [X] T015 [P] [US1] Implement hex parsing in `src/parse.ts` (`parseColorArgs`): normalize and
  validate `data-model.md` `ColorArg.hex`, keep `data-model.md` `ColorArg.source` for messages,
  and collect every problem into one `InputError`. Satisfies T010.
- [X] T016 [P] [US1] Implement `analyzeRoot` and `buildSteps` in `src/ramp.ts`, using
  `culori/fn` converters and the chroma bisection into P3 (research.md R5, R7).
  - Fields: `data-model.md` `RootColor.l`, `RootColor.c`, `RootColor.h`, `Step.label` and
    `Step.wide`.
  - Rounding: round `Step.wide` to the precision in R7 at construction time, so the values the
    library returns match what is rendered.
  - Satisfies T011.
- [X] T017 [US1] Implement `generateRamps` in `src/ramp.ts`. It validates its inputs, builds the
  ramps in input order, normalizes `base` to `#rrggbb` lowercase, and assigns the interim names
  `color-<n>` (`data-model.md` `Ramp.name`, `Ramp.nameSource`, `Ramp.root`, `Ramp.steps`).
  Depends on T015 and T016.
- [X] T018 [P] [US1] Implement `renderCss` and the number formatters in `src/css.ts`, using the
  interim single `:root` block of `oklch()` values plus `-base`. Satisfies T012.
- [X] T019 [US1] Export `parseColorArgs`, `generateRamps` and `renderCss` from `src/index.ts`.
  Satisfies T013.
- [X] T020 [US1] Implement `src/cli.ts` with a `#!/usr/bin/env node` shebang.
  - Parse arguments with `node:util` `parseArgs` (`-f`/`--filename`, `-h`/`--help`,
    `allowPositionals`).
  - Implement the stream rules, overwrite notice and exit codes 0/1/2 from contracts/cli.md.
  - Import only from `src/index.ts`.
  - Satisfies T014.
- [X] T021 [US1] Run `npm link`, then quickstart.md scenarios 1, 2, 5, 6 and 7. Every scenario
  except 3, 4 and 8 should match its expected result with interim names.

**Checkpoint**: The MVP works. You can generate usable OKLCH ramp files from the command line.

---

## Phase 4: User Story 2 - Controlled fallbacks for standard-gamut displays (Priority: P2)

**Goal**: Each step carries an sRGB HSL fallback mapped by the tool itself. The OKLCH value is
used only on P3 displays with a browser that supports OKLCH.

**Independent Test**: Run `ramp 00ff00 -f g.css` (quickstart #8). Every fallback should be inside
sRGB and keep the step's L and H. The output should use the nested
`@media`/`@supports` override structure.

### Tests for User Story 2 ⚠️ (write first; they must fail)

- [X] T022 [P] [US2] Extend `tests/unit/ramp.test.ts` for `data-model.md` `Step.fallback`:
  - It lies inside sRGB.
  - Its OKLCH L is within 1% of `Step.wide`, and its hue within 2° for chromatic roots (SC-003).
  - It equals the unmapped step, within rounding, when that step is already in sRGB.
  - ~~It is mapped from the unmapped step, not from the P3-mapped value (R7).~~ Replaced during
    implementation: with fixed-L/H chroma bisection both paths give the same result (sRGB ⊂ P3),
    so the test can't distinguish them. It now checks that the rounded HSL is within ΔE-OK 0.002
    of the exact sRGB-mapped step.
- [X] T023 [P] [US2] Rewrite the structure assertions in `tests/unit/css.test.ts` to match the
  final contracts/css-output.md:
  - The `:root` block holds the legacy-comma `hsl()` values, with hue, S and L each to 1 decimal
    place.
  - The nested `@media (color-gamut: p3) { @supports (color: oklch(0 0 0)) { :root { … } } }`
    block holds the `oklch()` overrides.
  - `-base` appears only in the fallback block.
  - There is exactly one block of each kind (rules 1–2).
- [X] T024 [P] [US2] Extend `tests/contract/library-api.test.ts` with an SC-002 gamut sweep:
  - Roots: `#ff0000`, `#00ff00`, `#0000ff`, `#ffff00`, `#00ffff`, `#ff00ff`, `#050505`,
    `#fafafa`, `#808080` and `#5b1414`.
  - For every root, every step's fallback must lie inside sRGB.

### Implementation for User Story 2

- [X] T025 [US2] Add the `data-model.md` `Step.fallback` computation to `buildSteps` in
  `src/ramp.ts`:
  - Map the unmapped step into sRGB with the chroma bisection, then convert to HSL and round per R7.
  - Achromatic results get hue 0.
  - Satisfies T022 and T024.
- [X] T026 [US2] Restructure `renderCss` in `src/css.ts` to the final contracts/css-output.md
  format: the fallback `:root` block plus the nested override block. Satisfies T023.
- [X] T027 [US2] Run quickstart.md scenario 8 using DevTools color-gamut emulation, and scenario 9
  with the W3C CSS Validator.
  - Done locally in Chromium instead of the W3C Validator, to keep the output off an outside
    service: all 92 declarations parsed. Emulated sRGB resolves to the `hsl()` fallback and
    emulated P3 to the `oklch()` value.

**Checkpoint**: Stories 1 and 2 both work. The output is the final CSS contract.

---

## Phase 5: User Story 3 - Meaningful color names (Priority: P3)

**Goal**: A ramp uses the name the user gave it (`5b1414:crimson`), or otherwise the nearest
`bestof` color name, with clash resolution.

**Independent Test**: Run `ramp '#5b1414:crimson' ad722c 1a6384`. The first ramp should be
`crimson` and the others should have distinct automatic names. Also run quickstart scenarios 3
and 4.

### Tests for User Story 3 ⚠️ (write first; they must fail)

- [ ] T028 [P] [US3] Extend `tests/unit/parse.test.ts` for the `:<name>` suffix
  (`data-model.md` `ColorArg.name`):
  - `#5b1414:crimson` → name `crimson`.
  - Rejected: `Crimson`, `9lives`, `a--b`, `-a`, and an empty name after `:`. Each is reported
    alongside any hex errors.
- [ ] T029 [P] [US3] Write `tests/unit/naming.test.ts`:
  - **Slug** (R6): NFKD, diacritics stripped, non-alphanumeric runs collapsed to `-`, and
    hyphens trimmed from the ends.
  - **List filtering** (`data-model.md` `NamedColor.slug`, `NamedColor.hex`): entries whose slug
    is empty or starts with a digit are dropped, and duplicate slugs keep the first entry.
  - **Matching**: the nearest match by ΔE-OK is deterministic, with ties broken by list order.
  - **Clashes**: user-supplied names are reserved first, and an automatic name that is already
    taken gets the lowest free `-2`, `-3`, … suffix.
  - **Duplicate user names** throw `InputError`.
  - **Repeatability**: the same input always gets the same name.
- [ ] T030 [P] [US3] Extend `tests/contract/cli.test.ts`:
  - stderr shows the name summary in the form `#ad722c → <name> (auto|user)`.
  - Duplicate user-supplied names exit 1, and no output is written (quickstart #4).
  - A user-supplied name appears in the property names (quickstart #3).
- [ ] T031 [P] [US3] Create `tests/fixtures/naming-review.txt` with 20 varied hex colors, one per
  line. Include reds, oranges, yellows, greens, cyans, blues, purples, pinks, browns, 2 grays, a
  near-black and a near-white.

### Implementation for User Story 3

- [ ] T032 [P] [US3] Add `:<name>` parsing and validation to `src/parse.ts` (`data-model.md`
  `ColorArg.name`). Satisfies T028.
- [ ] T033 [P] [US3] Implement `src/naming.ts`:
  - `slugify`.
  - A lazily built filtered list (`data-model.md` `NamedColor.slug`, `NamedColor.hex`).
  - A nearest-match function built from `culori/fn` `nearest` + `differenceEuclidean('oklab')`.
  - `assignNames`, which handles user-name reservation, automatic suffixes and the error for
    duplicate user names.
  - Satisfies T029.
- [ ] T034 [US3] Replace the interim `color-<n>` naming in `generateRamps` (`src/ramp.ts`) with
  `assignNames` (`data-model.md` `Ramp.name`, `Ramp.nameSource`). Update the US1 tests that
  assumed the interim names. Depends on T032 and T033.
- [ ] T035 [US3] Print the name summary to stderr in `src/cli.ts`. Satisfies T030.
- [ ] T036 [US3] Carry out the SC-008 naming review (quickstart.md, "Naming review"):
  - Run `ramp $(cat tests/fixtures/naming-review.txt)` and record each name and whether it is
    plausible.
  - Write the results to `specs/001-oklch-color-ramp/naming-review.md`.
  - The target is at least 16 of 20.

**Checkpoint**: All three stories work independently and together.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T037 [P] Write `README.md` (Principle III). Cover installation (`npm link`), the command
  synopsis with examples from contracts/cli.md, library usage with examples for each export, the
  output structure and why it is built that way (research.md R8), and the limitation that the
  package can't be published to npm without a build step.
- [ ] T038 [P] Create `CHANGELOG.md` with a `0.1.0` entry, and set `package.json` `version` to
  `0.1.0` (Principle IV).
- [ ] T039 Run quickstart.md scenario 10, the performance check: 10 colors in under 1 s
  (SC-005).
- [ ] T040 Final gate: `npm test` and `npm run typecheck` are green, and `src/index.ts` exports
  match contracts/library-api.md exactly.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1 (Phase 3)**: depends only on Phase 2.
- **US2 (Phase 4)**: depends on US1, because it extends `buildSteps` and `renderCss`.
- **US3 (Phase 5)**: depends on US1 (it replaces the interim naming in `generateRamps`), but is
  **independent of US2**. US2 and US3 can run in either order or in parallel after US1. The one
  shared file is `src/ramp.ts`: T025 and T034 touch different functions, but run them one after
  the other.
- **Polish (Phase 6)**: after all the stories you want to ship.

### Within Each Story

Tests come first and must fail, then the pure modules (`parse`, `ramp`, `naming`, `css`), then
`index.ts`, then `cli.ts`, then manual validation.

### Parallel Opportunities

- Phase 1: T002 and T003.
- Phase 2: T005, T006, T007 and T008 (test and implementation pairs live in separate files).
- US1 tests: T010–T014. Implementation: T015, T016 and T018.
- US2 tests: T022–T024.
- US3 tests: T028–T031. Implementation: T032 and T033.
- Polish: T037 and T038.

## Parallel Example: User Story 1

```text
# All US1 tests at once (all different files):
T010 tests/unit/parse.test.ts
T011 tests/unit/ramp.test.ts
T012 tests/unit/css.test.ts
T013 tests/contract/library-api.test.ts
T014 tests/contract/cli.test.ts

# Then the independent modules:
T015 src/parse.ts   T016 src/ramp.ts (buildSteps)   T018 src/css.ts
# Then, in order: T017 → T019 → T020 → T021
```

## Sketch: CLI contract tests with temporary files (T014)

The file I/O cases in T014 can run each check in a fresh temporary directory:

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (args: string[], cwd: string) =>
  spawnSync(process.execPath, [join(import.meta.dirname, '../../src/cli.ts'), ...args], {
    cwd, encoding: 'utf8',
  });

test('-f writes the file and leaves stdout empty', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ramp-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const r = run(['5b1414', '-f', 'out.css'], dir);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.match(readFileSync(join(dir, 'out.css'), 'utf8'), /--color-1-500:/);
});

test('invalid input exits 1 and writes nothing', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ramp-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const r = run(['gggggg', '-f', 'out.css'], dir);
  assert.equal(r.status, 1);
  assert.equal(existsSync(join(dir, 'out.css')), false);
});
```

## Implementation Strategy

1. **MVP**: Phases 1–3 (T001–T021). Stop and validate US1. This is already useful: wide-gamut
   ramps with consistent lightness.
2. **+US2** (T022–T027): fallbacks and the final CSS contract. This is the tool's core value over
   writing OKLCH by hand.
3. **+US3** (T028–T036): real names.
4. **Polish** (T037–T040), then release 0.1.0.

Commit after each task or logical group. At each checkpoint, `npm test` and `npm run typecheck`
must be green.
