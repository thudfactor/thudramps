---

description: "Task list for Spot Fallbacks"
---

# Tasks: Spot Fallbacks

**Input**: Design documents from `/specs/003-spot-fallbacks/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED (constitution Principle I). In each phase, write the tests first and watch
them fail before starting the implementation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2 or US3
- All paths are relative to the repository root

---

## Phase 1: Foundational (the flag)

- [X] T001 [US1] In `tests/unit/ramp.test.ts`, add tests for `clippingError`:
  - an in-sRGB color gives about 0;
  - a near-gray color with a large hue change stays tiny;
  - the hue difference wraps correctly across 0°/360°;
  - `#ff0000` at step 400 gives more than 0.02.
- [X] T002 [US1] In `tests/unit/ramp.test.ts`, add tests for `Step.spot`:
  - it's false for every step of an in-sRGB root and for gray roots;
  - it equals `clippingError(wide) > 0.02` for every step of every test root;
  - for `#ff0000`, exactly `300` and `400` are flagged.
- [X] T003 [US1] Add `spot: boolean` to `Step` in `src/types.ts`. Add `SPOT_THRESHOLD` and
  `clippingError` to `src/ramp.ts`, and set `spot` in `buildSteps` (research R1). T001–T002 go
  green.

## Phase 2: US1 + US2, the main stylesheet structure

- [X] T004 [US1] [US2] Rewrite the main-structure tests in `tests/unit/css.test.ts` against
  `contracts/main-css.md`, covering:
  - block order and headers, and indentation;
  - unconditional `oklch()` + `-base`;
  - `@supports not` with every step's `hsl()` and no `-base`;
  - the `@media` block with flagged steps only, a blank line between contributing ramps, and the
    block left out when nothing is flagged.
- [X] T005 [US1] [US2] In `tests/contract/main-regression.test.ts`:
  - assert byte identity against `tests/fixtures/main-0.3.0/`;
  - add the value oracle: the unconditional `oklch()` and `@supports not` `hsl()` declarations
    equal those in `tests/fixtures/main-0.1.0/` (research R5).
- [X] T006 [US1] [US2] Rewrite `renderCss` in `src/css.ts`. T004 goes green.
- [X] T007 [US1] [US2] Capture `tests/fixtures/main-0.3.0/` from the new CLI, review the diff
  by hand, and confirm that T005 is green.

## Phase 3: US3, the comparison marker

- [X] T008 [US3] In `tests/unit/css.test.ts`, add comparison tests:
  - the header has the `-spot` line;
  - `-spot: 1` follows `-clipped` on flagged steps only;
  - the comparison `-spot` set equals the main `@media` set;
  - update the value-identity test for the new main blocks.
- [X] T009 [US3] Update `renderComparisonCss` in `src/css.ts`. T008 goes green.

## Phase 4: Docs and release

- [X] T010 [P] Update the README: the output example, "How the values are built", the
  comparison table with `-spot`, and the library `Step` shape.
- [X] T011 [P] Add the CHANGELOG 0.3.0 entry (Changed / Added / Migration, research R6), and set
  `package.json` to 0.3.0.
- [X] T012 Run `npm test && npm run typecheck`, and quickstart §2.
- [X] T013 Visual threshold review (quickstart §3), done by the user on 2026-12-20. The combined
  0.02 threshold missed visible lightness shifts and would have flagged acceptable hue shifts in
  orange (research R2).

## Phase 5: Revision after review (2026-12-20)

- [X] T014 Replace the `clippingError`/`spot` tests in `tests/unit/ramp.test.ts` with tests for
  `clippingShift`:
  - |ΔL| and |ΔH| reported separately, and never negative;
  - lightness-dominated P3 red against hue-dominated dark orange;
  - `spot` ⇔ |ΔL| > 0.0075 or |ΔH| > 0.025;
  - red flags 200–400 and 600–900; orange flags only 200–300.
- [X] T015 Replace `clippingError` and `SPOT_THRESHOLD` in `src/ramp.ts` with `clippingShift`,
  `SPOT_LIGHTNESS` and `SPOT_HUE`. T014 goes green.
- [X] T016 Regenerate `tests/fixtures/main-0.3.0/`, and review the `@media` diff by hand.
- [X] T017 Revise the spec (clarifications, FR-005, FR-006, SC-002), research R1–R2, the data
  model, contracts, quickstart, README, CHANGELOG and backlog.
- [X] T018 Re-review the regenerated vivid palette on a P3 display (quickstart §3).
