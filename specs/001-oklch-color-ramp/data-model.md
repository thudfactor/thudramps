# Data Model: OKLCH Color Ramp Generator

All entities are immutable values. Nothing is stored between runs.

## ColorArg

What one command-line color argument parses into.

| Field | Type | Rules |
|-------|------|-------|
| `hex` | string | Normalized to `#rrggbb` lowercase. Input may be 3 or 6 hex digits, any case, and the leading `#` is optional. 4 or 8 digits (alpha) → `InputError`. |
| `name` | string \| undefined | The part after `:`. It must match `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`. An empty name after `:` → `InputError`. |
| `source` | string | The raw argument text, quoted in error messages. |

## RootColor

| Field | Type | Rules |
|-------|------|-------|
| `hex` | string | From `ColorArg`. |
| `l`, `c` | number | OKLCH lightness (0–1) and chroma (≥ 0). |
| `h` | number \| undefined | Undefined when the color is achromatic (no hue). |

## Step

| Field | Type | Rules |
|-------|------|-------|
| `label` | `50 \| 100 \| … \| 950` | One of 11 fixed labels (FR-006). |
| `wide` | Oklch | Mapped into P3. L equals the scale value for this label. |
| `fallback` | Hsl | Mapped into sRGB from the same unmapped step, keeping L and H (R7). |

## Ramp

| Field | Type | Rules |
|-------|------|-------|
| `name` | string | Unique within one run. It is either user-supplied or comes from the named-color list (R6). |
| `nameSource` | `'user' \| 'auto'` | Used in diagnostics. |
| `root` | RootColor | — |
| `steps` | Step[11] | Ordered lightest to darkest. L strictly decreases. |

## NamedColor (dataset entry, after filtering)

| Field | Type | Rules |
|-------|------|-------|
| `slug` | string | A valid identifier per R6. Unique across the filtered list. |
| `hex` | string | — |

## Relationships and flow

```text
argv ──parse──▶ ColorArg[] ──analyze──▶ RootColor[] ──build──▶ Step[] ─┐
                    │                                                  ├─▶ Ramp[] ──render──▶ CSS text
                    └── name? ──resolveNames (+ NamedColor list) ──────┘
```

Validation is all-or-nothing (FR-003): if any `ColorArg` fails, no ramps are built and nothing is
written.
