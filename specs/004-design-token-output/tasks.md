# Tasks: Design Token Output

## Phase 1: Design and failing tests

- [X] T001 Copy Thudsystem's `tokens/ramps.tokens.json` to `tests/fixtures/tokens-0.4.0/`.
- [X] T002 Add the `renderTokens` signature, which throws until T005.
- [X] T003 Add `tests/unit/tokens.test.ts`, and the new export to `tests/contract/library-api.test.ts`.
- [X] T004 Add `--format` tests to `tests/contract/cli.test.ts`.

## Phase 2: Implementation (after the design is reviewed)

- [X] T005 Implement `renderTokens` in `src/tokens.ts`. T003 goes green.
- [X] T006 Add `--format` to `src/cli.ts` and the usage text, and the `.css` rule to `src/compare.ts`.
  T004 goes green.

## Phase 3: Docs and release

- [X] T007 Update the README: command line, token output, library.
- [X] T008 Add the 0.4.0 changelog entry and set the version.
- [X] T009 Run `npm test && npm run typecheck`. Regenerate the file in a Thudsystem checkout and confirm
  that `npm test` passes there and `dist/tokens.css` doesn't change.
