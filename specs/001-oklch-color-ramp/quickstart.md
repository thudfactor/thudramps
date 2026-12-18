# Quickstart & Validation: OKLCH Color Ramp Generator

## Prerequisites

- Node ≥ 24 (`node --version`)
- `npm install` in the repo root
- `npm link` once, to put `ramp` on your PATH. Running `node src/cli.ts …` also works.

## Automated checks

```sh
npm test          # node --test: unit, contract and integration suites
npm run typecheck # tsc --noEmit
```

Both must pass before merge (constitution, Development Workflow).

## Manual validation scenarios

| # | Command | Expected | Covers |
|---|---------|----------|--------|
| 1 | `ramp 5b1414 ad722c 1a6384 -f starfleet.css` | Exit 0. The file has 3 ramps × (11 steps + base) in `:root`, and 3 × 11 overrides in the nested block. stderr lists the three auto names. | US1, FR-001/004/006/012 |
| 2 | `ramp 5b1414` | CSS on stdout and nothing on stderr except the name summary. | FR-004/005 |
| 3 | `ramp '#5b1414:crimson' ad722c` | The first ramp is `--crimson-*` and the second has an auto name. | US3, FR-011 |
| 4 | `ramp 5b1414:crimson 1a6384:crimson` | Exit 1, the duplicate name is reported, and no output. | Edge cases |
| 5 | `ramp 12345 gggggg 5b1414cc` | Exit 1, with **three** error lines, one per argument. | FR-003, SC-007 |
| 6 | `ramp 808080` | A gray ramp, with every OKLCH chroma at `0.000`. | Edge cases |
| 7 | Run #1 twice and compare the results with `cmp` | The files are identical. | FR-014, SC-006 |
| 8 | `ramp 00ff00 -f g.css`, then open the file in a browser on a P3 display and on an sRGB display (or emulate the color gamut in DevTools) | P3 shows the `oklch()` values and sRGB shows the `hsl()` fallbacks. The light steps look desaturated, not hue-shifted. | US2, FR-013 |
| 9 | Load the output of #1 in a browser and count the declarations in the CSSOM (or paste it into the W3C CSS Validator) | Every declaration in the source is parsed, with 0 errors. | SC-001 |
| 10 | `time ramp` with 10 colors | Under 1 s. | SC-005 |

## Naming review (SC-008)

Run `ramp` with the 20-color review set in `tests/fixtures/naming-review.txt` and read the stderr
name summary. At least 16 of the 20 names should plausibly describe their color.
