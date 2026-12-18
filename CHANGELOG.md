# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/). The public API includes the library exports, the
`ramp` command-line interface, and the generated CSS custom property names.

## [0.2.0] - 2026-12-18

### Added

- `--compare[=<path>]`: writes a companion comparison stylesheet. Each step's `-wide`, `-fallback`
  and `-clipped` values are declared unconditionally, for side-by-side review in tools such as
  Storybook. Without a path, the file name is derived from `--filename`
  (`palette.css` → `palette.compare.css`).
- `-clipped`: a reference value showing naive per-channel clipping of the wide value into sRGB.
- Library: `renderComparisonCss`, and a `clipped` field on each `Step`.

### Unchanged

- The main stylesheet's output is byte-identical to 0.1.0. Golden-file tests guard this.

## [0.1.0] - 2026-12-18

### Added

- `ramp` command-line tool: turns hex colors (`#rgb`/`#rrggbb`, `#` optional) into CSS, written to
  stdout or to `--filename`.
- 11-step ramps (`50`–`950`) on a fixed OKLCH lightness scale, plus a `-base` property with the
  exact input color.
- Wide-gamut `oklch()` values limited to Display P3, and `hsl()` fallbacks mapped into sRGB by
  reducing chroma at fixed lightness and hue.
- CSS structure: the fallbacks are the default in `:root`, and the `oklch()` values override them
  only under `@media (color-gamut: p3)` and `@supports (color: oklch(0 0 0))`.
- Ramp naming: user-supplied `:<name>`, otherwise the nearest color-name-list "best of" name, with
  `-2`, `-3`, … suffixes for clashes.
- Library API: `parseColorArgs`, `generateRamps`, `renderCss` and `InputError`.
