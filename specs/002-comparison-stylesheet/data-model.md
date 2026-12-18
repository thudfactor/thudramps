# Data Model: Side-by-Side Comparison Stylesheet

This builds on [001 data-model.md](../001-oklch-color-ramp/data-model.md). Only the changes are
listed here.

## Step (extended)

| Field | Type | Rules |
|-------|------|-------|
| `label`, `wide`, `fallback` | — | Unchanged from 001. |
| `clipped` | Hsl | New. The rounded `wide` value, converted to sRGB with each channel clamped to [0, 1], then converted to HSL and rounded to 1 decimal place (research R1). Hue is 0 when saturation is 0, and hue lies in [0, 360). It equals `fallback` (within rounding) when `wide` is already inside sRGB. |

## CompareRequest (command line only, not part of the library)

| Field | Type | Rules |
|-------|------|-------|
| `mode` | `'off' \| 'derive' \| 'explicit'` | `off`: no `--compare` token. `derive`: a bare `--compare`. `explicit`: `--compare=<path>`. |
| `path` | string \| undefined | Required and non-empty when `mode` is `explicit`. |

Resolution happens before any file is written:

```text
off       → no comparison file
derive    → filename given ? deriveComparePath(filename) : InputError("--compare needs --filename or --compare=<path>")
explicit  → path
then: resolve(compare) === resolve(filename) → InputError("comparison path is the same as --filename")
```

## Comparison stylesheet

There is one `:root` block. For each ramp (in input order) and each step (50 → 950), it holds
`-wide`, `-fallback` and `-clipped`, in that order. There is no `-base`. The exact format is in
[contracts/comparison-css.md](./contracts/comparison-css.md).
