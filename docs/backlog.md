# Backlog

Future feature ideas, not yet specified. Promote one to a spec with `/speckit-specify`.

## Side-by-side comparison stylesheet

**Idea**: an extra CSS output that exposes each step's OKLCH value and its HSL fallback at the
same time, so people can compare the gamut mapping by eye, for example in a Storybook story.

**Why it's separate**: the main stylesheet's `@media (color-gamut: p3)` / `@supports` structure
deliberately picks one value per property (see feature 001, research R8). That switching stays
as it is, but it means a page can never show both values together.

**Starting points**:

- Give both values their own unconditional properties (e.g. `--<ramp>-<step>-wide` and
  `--<ramp>-<step>-fallback`), with no switching. A story can then render two swatch rows.
- Possibly a CLI option or a second output file alongside the main one. Decide during specify.
- **Caveat to address in the spec**: on an sRGB display, the browser will clip the `-wide`
  swatch, so it shows the browser's mapping, not the true P3 color. A meaningful comparison
  needs a P3 display. The story or docs should say so, and could also show a naively clipped
  swatch as a third reference, to make the difference from browser clipping visible.
- **Scope note**: feature 001 rules out any "preview / display tool". This is a stylesheet for
  someone else's preview environment, not a viewer we build, so it fits that boundary. Confirm
  this during specify.
