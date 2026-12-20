# Contract: Library API Changes (0.3.0)

This extends [002 library-api.md](../../002-comparison-stylesheet/contracts/library-api.md).

```ts
export interface Step {
  label: StepLabel;
  wide: Oklch;
  fallback: Hsl;
  clipped: Hsl;
  spot: boolean;  // new: true when the main stylesheet gives this step an hsl() override on sRGB displays
}
```

- **Behavior change**: `renderCss` now outputs the structure in [main-css.md](./main-css.md).
  Its signature is unchanged.
- **Comparison output**: `renderComparisonCss` adds `-spot` ([comparison-css.md](./comparison-css.md)).
- **Exports**: the exported runtime names are unchanged. `SPOT_LIGHTNESS`, `SPOT_HUE` and
  `clippingShift` are internal.
- **Ramps built by hand**: a caller who builds `Step` objects directly, rather than through
  `generateRamps`, must now supply `spot`. That's a type-level breaking change, covered by the
  0.3.0 migration notes.
