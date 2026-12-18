# Quickstart & Validation: Side-by-Side Comparison Stylesheet

The prerequisites are the same as [001 quickstart](../001-oklch-color-ramp/quickstart.md).
`npm test` and `npm run typecheck` must pass.

## Manual validation scenarios

| # | Command | Expected | Covers |
|---|---------|----------|--------|
| 1 | `ramp 5b1414:oxblood ad722c -f palette.css --compare` | Exit 0. Writes `palette.css` (identical to the output without `--compare`) and `palette.compare.css` with 2 × 11 × 3 properties. | US1, FR-001/002/003 |
| 2 | `ramp 5b1414 --compare=cmp.css > main.css` | The main CSS goes to stdout and `cmp.css` is written. | FR-001 |
| 3 | `ramp 5b1414 --compare` | Exit 1: "needs --filename…", and nothing is written. | FR-001, SC-006 |
| 4 | `ramp 5b1414 -f a.css --compare=./a.css` | Exit 1: "same path as --filename", and nothing is written. | FR-001a |
| 5 | `ramp 5b1414 -f out/brand.v2.css --compare` | Writes `out/brand.v2.compare.css`. | FR-001 derivation |
| 6 | For each `-wide` and `-fallback` in #1's comparison file, find the same step in `palette.css` | The values are identical. | FR-006, SC-002 |
| 7 | `ramp 00ff00 -f g.css --compare`, then view the three swatches per step on a P3 display | `-clipped` looks visibly different from `-fallback` in the middle steps: a hue shift toward pure green, and lighter. In the light steps they match. | US2, SC-004 |
| 8 | Load #1's comparison file in Chromium with sRGB and then P3 emulation | Every property resolves to the same value in both modes, and all declarations parse. | FR-004, SC-005 |
| 9 | Run 001's quickstart #7 (determinism) and the golden-file regression test | Byte-identical to 0.1.0. | FR-002, SC-003 |
