# Implementation Plan: Design Token Output

**Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

A third renderer, `renderTokens`, sits beside `renderCss` and `renderComparisonCss` and reads the same
`Ramp` data. `--format` picks between it and `renderCss`. No color math changes.

## Decisions

- **`--format` replaces the CSS, rather than adding a file as `--compare` does.** Thudsystem builds its
  own CSS from the tokens, so it has no use for a second stylesheet. With an additive `--tokens=<path>`,
  every run without `--filename` would also print CSS to the terminal. The cost is that a project
  wanting both runs `ramp` twice.
- **An option, rather than guessing from a `.json` file name.** Guessing can't work for stdout.
- **`tokens`, rather than `dtcg` or `json`.** It matches the format's `.tokens.json` extension.
  `json` wouldn't say which JSON.
- **Convert `hex` from the rounded `hsl()` fallback.** The token file and the CSS then agree. Culori,
  already a dependency, does the conversion.
- **Gray hue stays `0`.** The format also allows `"none"`, but the CSS writes `0`, and the two should
  match.

## Constitution Check

| Principle | Result |
|-----------|--------|
| I. Test-First | ✅ The tests and the `renderTokens` signature come first and fail. |
| II. Simplicity & YAGNI | ✅ No new dependency. Unneeded options are listed as out of scope. |
| III. Explicit Public Interface | ✅ One new export and one new option, both documented. |
| IV. SemVer | ✅ Additive, so 0.4.0. The CSS output is unchanged. |

## Source code changes

```text
src/
├── tokens.ts     # NEW: renderTokens
├── color.ts      # export culori's formatHex
├── compare.ts    # derived comparison path ends in .css for tokens
├── cli.ts        # --format, usage text
└── index.ts      # export renderTokens

tests/
├── fixtures/tokens-0.4.0/thudsystem.tokens.json   # NEW: copied from thudsystem's main branch
├── unit/tokens.test.ts                            # NEW
└── contract/cli.test.ts, contract/library-api.test.ts   # new cases
```
