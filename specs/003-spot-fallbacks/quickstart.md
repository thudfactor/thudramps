# Quickstart: Validating Spot Fallbacks

Prerequisites: Node 24 or later, and `npm install`.

## 1. Automated checks

```sh
npm test && npm run typecheck
```

Expected:
- All tests pass.
- The FR-008 value-oracle test passes: the new sheet's `oklch()` and `hsl()` declarations match
  the 0.1.0 golden files ([research R5](./research.md#r5-fixtures-and-the-value-preservation-check)).

## 2. Inspect the structure

```sh
node src/cli.ts 5b1414:oxblood ff0000 808080
```

Expected ([main-css.md](./contracts/main-css.md)):
- **Unconditional `:root`**: every value is `oklch()`, plus `-base` hex values.
- **`@supports not` block**: every step's `hsl()`, with no `-base`.
- **`@media not all and (color-gamut: p3)` block**: only `--red-200`, `-300`, `-400`, `-600`,
  `-700`, `-800` and `-900`. The oxblood and gray ramps contribute nothing.

## 3. Visual review of the thresholds (SC-002; needs a P3 display)

```sh
node src/cli.ts ff0000:red ff0080:hot-pink ff00ff:magenta 8000ff:violet 0055ff:blue \
  00c8ff:cyan 00ff80:spring 00ff00:green ffd000:yellow ff6600:orange -f review/palette.css --compare
```

1. **Load the sheet**: open `review/palette.compare.css` in a page that shows `-wide`, `-fallback`
   and `-clipped` swatches for each step, and marks the steps that have `-spot`.
2. **Check the unflagged steps**: for each one, `-clipped` should look as close to `-wide` as
   `-fallback` does, or closer.
3. **Check the flagged steps**: for each one, `-fallback` should look closer to `-wide` than
   `-clipped` does.
4. **Pass condition**: no step fails either check. If one does, revise the thresholds and record
   the change in [research R2](./research.md#r2-the-thresholds). The 2026-12-20 review that set
   0.0075 and 0.025 is recorded there.

## 4. Cascade check in a browser (SC-001, SC-005)

1. **Load the main sheet**: open `review/palette.css` in Chrome, Safari and Firefox, and read the
   properties from DevTools.
2. **Check P3 and wider displays**: every step resolves to `oklch()`.
3. **Check sRGB**: on an sRGB display, or with DevTools' color-gamut emulation, only the flagged
   steps resolve to `hsl()`.
4. **Check for parse errors**: there should be no CSS parse errors in the console.
