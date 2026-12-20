# Contract: Comparison CSS Changes (0.3.0)

This extends [002 comparison-css.md](../../002-comparison-stylesheet/contracts/comparison-css.md).
All of its rules still apply, except where noted below.

## Changes

1. **`-spot` property**: a flagged step gains a fourth property, after `-clipped`:
   `--<ramp>-<step>-spot: 1;`. Unflagged steps don't get one.
2. **Header comment**: the header gains one line explaining the marker:
   ` * -spot: 1 marks steps that get ramp's fallback on sRGB displays; others are left to clipping. */`
   It sits before the closing `*/`, which moves to this line.
3. **No name collisions**: `-spot` is a word suffix, so 002's rule 6 (no collision with main
   property names) still holds.

## Usage (for the README)

```html
<li class="swatch" style="--wide: var(--red-400-wide); --fallback: var(--red-400-fallback)">…</li>
```

A preview can detect the marker with a style query, `@container style(--red-400-spot: 1)`, or by
reading the property with `getComputedStyle`.
