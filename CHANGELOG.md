# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/). The public API includes the library exports, the
`ramp` command-line interface, and the generated CSS custom property names.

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
