# Data Model: Spot Fallbacks

## Step (changed)

| Field | Type | Notes |
|-------|------|-------|
| `label` | `StepLabel` | Unchanged |
| `wide` | `Oklch` | Unchanged: P3-mapped and rounded |
| `fallback` | `Hsl` | Unchanged: sRGB-mapped at fixed L and h |
| `clipped` | `Hsl` | Unchanged: per-channel sRGB clip of `wide` |
| `spot` | `boolean` | **New**: `true` when clipping `wide` shifts its lightness by more than `SPOT_LIGHTNESS` or its hue by more than `SPOT_HUE` |

**Rules**
- **Never spot when in sRGB**: `spot` is `false` whenever `wide` is inside sRGB (FR-007).
- **Same input, same result**: `spot` is deterministic for a given input (FR-009).
- **Shift definition**: |ΔL| and chroma-weighted |ΔH|, computed from full-precision colors
  ([research R1](./research.md#r1-how-to-compute-the-clipping-shift)).

## Internal constants and helpers (not exported)

| Name | Where | Value / signature |
|------|-------|-------------------|
| `SPOT_LIGHTNESS` | `ramp.ts` | `0.0075` |
| `SPOT_HUE` | `ramp.ts` | `0.025` |
| `clippingShift(wide: Oklch): { dL: number; dH: number }` | `ramp.ts` | Implements R1. It is pure, so it can be unit tested directly. |

## Ramp, ColorInput, Oklch, Hsl

Unchanged.
