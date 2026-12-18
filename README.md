# thudramps

Generate perceptually even color ramps in OKLCH from hex colors. The output is CSS custom
properties, with sRGB fallbacks that this tool maps itself instead of leaving them to the browser's
clipping.

```sh
ramp '#5b1414:oxblood' ad722c 1a6384 --filename starfleet.css
```

## Install

Requires Node 24 or later. The TypeScript source runs directly, with no build step.

```sh
npm install
npm link        # puts `ramp` on your PATH
```

Without linking, run `node src/cli.ts …` from the repository.

> **Not publishable to npm as-is.** Node won't strip TypeScript types from files inside
> `node_modules`, so an installed copy can't run. Publishing will need a compile step first.

## Command line

```text
ramp <color>[:<name>] [<color>[:<name>] ...] [--filename <path>] [--compare[=<path>]]
ramp --help
```

| Argument / option | Meaning |
|-------------------|---------|
| `<color>` | Hex color: `#rgb`, `#rrggbb`, `rgb` or `rrggbb`, any case. Alpha is rejected. |
| `:<name>` | Optional ramp name: lowercase letters, digits and single hyphens, starting with a letter. |
| `-f`, `--filename <path>` | Write the CSS to `<path>` (overwriting it). If omitted, the CSS goes to stdout. |
| `--compare[=<path>]` | Also write a [comparison stylesheet](#comparison-stylesheet). |
| `-h`, `--help` | Show usage. |

**Quoting**: in most shells an unquoted word that starts with `#` begins a comment. Either quote
the color (`'#5b1414'`) or leave out the `#` (`5b1414`).

**Streams and exit codes**: stdout carries only CSS. Errors, overwrite notices and the name
summary go to stderr. The exit code is `0` on success, `1` for invalid input (every problem is
reported, and nothing is written), and `2` if the output file can't be written.

```sh
ramp 5b1414 ad722c > palette.css        # stdout
ramp 'fff'                              # a neutral gray ramp
ramp '5b1414:crimson' '1a6384:crimson'  # exit 1: name used more than once
```

## Naming

- **Named colors** (`5b1414:crimson`) use that name exactly.
- **Unnamed colors** take the perceptually nearest name from the
  [color-name-list](https://github.com/meodai/color-name-list) "best of" set (for example
  `#ad722c` → `hamtaro-brown`). Automatic names can be whimsical, so name important colors
  yourself.
- **Clashes**: your names are reserved first. An automatic name that clashes gets the lowest free
  suffix (`-2`, `-3`, …). Using the same name for two colors is an error.

## Output

Each ramp has 11 steps, from `50` (lightest) to `950` (darkest), plus `-base`, which holds your
exact input color:

```css
:root {
  --oxblood-50: hsl(6.2, 100.0%, 97.1%);
  /* … */
  --oxblood-950: hsl(3.8, 46.2%, 12.7%);
  --oxblood-base: #5b1414;
}

@media (color-gamut: p3) {
  @supports (color: oklch(0 0 0)) {
    :root {
      --oxblood-50: oklch(0.970 0.015 25.34);
      /* … */
    }
  }
}
```

Use them like any custom property: `background: var(--oxblood-500);`.

### How the values are built

- **Fixed lightness**: a given step has the same OKLCH lightness in every ramp, so `-500` means
  the same lightness whatever the hue. The input color sets only the hue and the chroma.
- **Gamut mapping**: the wide-gamut value is limited to Display P3, and the fallback to sRGB. Both
  are found by reducing chroma while holding lightness and hue exactly fixed. The browser never
  has to clip anything, so hue and lightness never shift.
- **Why both a `@media` and a `@supports` check**: a custom property accepts any value, even one
  the browser can't use. Without `@supports`, a browser that doesn't support OKLCH would store the
  `oklch()` value, and every `var()` using it would break. The `color-gamut` query matches P3 *or
  wider* displays (Rec. 2020 included), so standard displays keep the tool-mapped fallback.

## Comparison stylesheet

The main stylesheet chooses a single value per step depending on the display, so a page can never
show the wide-gamut color and its fallback together. `--compare` writes a second, reference-only
stylesheet. It declares three properties per step unconditionally, so you can view them side by
side, for example in a Storybook story:

| Property | What it is |
|----------|------------|
| `--<name>-<step>-wide` | The `oklch()` value from the main stylesheet. |
| `--<name>-<step>-fallback` | The `hsl()` fallback from the main stylesheet. |
| `--<name>-<step>-clipped` | What a browser on an sRGB display would show for `-wide`: each RGB channel clamped separately, with no gamut mapping. |

```sh
ramp 5b1414:oxblood ad722c -f palette.css --compare   # → palette.compare.css
ramp 5b1414:oxblood --compare=review/oxblood.css      # main CSS to stdout
```

- **The path is optional**: without one, `.compare` is inserted before the extension of the
  `--filename` path.
- **Attach the path with `=`**: in `--compare out.css`, `out.css` would be read as a color.
- **Errors**: `--compare` with no path and no `--filename`, or a comparison path that is the same as
  `--filename`, are input errors, and nothing is written.

```html
<link rel="stylesheet" href="palette.compare.css">
<ul class="swatches">
  <li><span style="background: var(--oxblood-500-wide)"></span>wide</li>
  <li><span style="background: var(--oxblood-500-fallback)"></span>fallback</li>
  <li><span style="background: var(--oxblood-500-clipped)"></span>clipped</li>
</ul>
```

**Use a P3 display for this.** On an sRGB display the browser clips `-wide` itself, so it no longer
shows the real color. `-clipped` is already inside sRGB, so it shows the clipping result on any
display. Expect the biggest gaps between `-clipped` and `-fallback` in vivid reds and magentas,
where clipping mostly gets lightness wrong. For many hues the gap is small, because the wide values
are already limited to P3.

## Library

```ts
import { parseColorArgs, generateRamps, renderCss, renderComparisonCss, InputError } from 'thudramps';

const inputs = parseColorArgs(['#5b1414:oxblood', 'ad722c']);
// → [{ hex: '#5b1414', name: 'oxblood' }, { hex: '#ad722c' }]

const ramps = generateRamps(inputs);
// → [{ name: 'oxblood', nameSource: 'user', base: '#5b1414', steps: [ … 11 steps ] }, …]
// each step: { label: 50, wide: { l, c, h }, fallback: { h, s, l }, clipped: { h, s, l } }

const css = renderCss(ramps);
const comparison = renderComparisonCss(ramps);   // see "Comparison stylesheet"

try {
  parseColorArgs(['gggggg', '#12345']);
} catch (error) {
  if (error instanceof InputError) console.log(error.problems);
  // → [{ argument: 'gggggg', reason: 'not a hex color' },
  //    { argument: '#12345', reason: 'expected 3 or 6 hex digits' }]
}
```

`generateRamps`, `renderCss` and `renderComparisonCss` are pure and deterministic: the same input always produces
byte-identical CSS.

## Development

```sh
npm test            # node:test
npm run typecheck   # tsc --noEmit
```

The specification, plan and design notes are in `specs/001-oklch-color-ramp/`. Project principles
are in `.specify/memory/constitution.md`.
