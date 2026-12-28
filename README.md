# thudramps

Generate perceptually even color ramps in OKLCH from hex colors. The output is CSS custom
properties, or a [design token file](#design-tokens). Where the browser's own clipping on an sRGB display would visibly shift a color, the
tool supplies its own sRGB fallback.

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
ramp <color>[:<name>] [<color>[:<name>] ...] [--format <css|tokens>]
     [--filename <path>] [--compare[=<path>]]
ramp --help
```

| Argument / option | Meaning |
|-------------------|---------|
| `<color>` | Hex color: `#rgb`, `#rrggbb`, `rgb` or `rrggbb`, any case. Alpha is rejected. |
| `:<name>` | Optional ramp name: lowercase letters, digits and single hyphens, starting with a letter. |
| `--format <css\|tokens>` | Write CSS custom properties (the default) or [design tokens](#design-tokens). |
| `-f`, `--filename <path>` | Write the output to `<path>` (overwriting it). If omitted, it goes to stdout. |
| `--compare[=<path>]` | Also write a [comparison stylesheet](#comparison-stylesheet). |
| `-h`, `--help` | Show usage. |

**Quoting**: in most shells an unquoted word that starts with `#` begins a comment. Either quote
the color (`'#5b1414'`) or leave out the `#` (`5b1414`).

**Streams and exit codes**: stdout carries only the CSS or the tokens. Errors, overwrite notices and the name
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
  --red-50: oklch(0.970 0.019 29.23);
  /* … every step … */
  --red-base: #ff0000;
}

@supports not (color: oklch(0 0 0)) {
  :root {
    --red-50: hsl(8.8, 100.0%, 96.9%);
    /* … every step … */
  }
}

@media not all and (color-gamut: p3) {
  :root {
    --red-300: hsl(7.8, 100.0%, 77.6%);
    --red-400: hsl(6.1, 100.0%, 66.3%);
  }
}
```

Use them like any custom property: `background: var(--red-500);`.

### How the values are built

- **Fixed lightness**: a given step has the same OKLCH lightness in every ramp, so `-500` means
  the same lightness whatever the hue. The input color sets only the hue and the chroma.
- **Gamut mapping**: the `oklch()` value is limited to Display P3, and the `hsl()` fallback to
  sRGB. Both are found by reducing chroma while holding lightness and hue exactly fixed.
- **Default**: every step is its `oklch()` value. A P3-or-wider display shows it exactly. A step
  that's already inside sRGB shows exactly everywhere.
- **Spot fallbacks**: on a display narrower than P3, the browser clips an out-of-sRGB color. That
  usually looks fine, so the tool leaves it alone. Only where clipping would visibly shift
  lightness or hue does a step get an `hsl()` override in the `@media` block.
  - **The test**: in OKLab, a lightness shift |ΔL| above 0.0075, or a chroma-weighted hue shift
    |ΔH| above 0.025. Lightness is judged strictly because a step's fixed lightness is the
    point of the ramp. Small hue shifts are tolerated, because the fallback would cost more in
    lost chroma. Chroma loss doesn't count on its own, because no sRGB value can avoid it.
  - **Left out when not needed**: the block is omitted when no step needs an override.
- **Browsers without OKLCH**: a custom property accepts any value, even one the browser can't use,
  and every `var()` reading an unusable value breaks. The `@supports not` block gives those browsers
  the `hsl()` fallback for every step.
- **Why `not all and (…)`**: this form means the same as `not (…)`, but it also parses in browsers
  that only understand the older Media Queries Level 3 grammar.

## Design tokens

`--format=tokens` writes a JSON file in the
[Design Tokens Community Group format](https://www.designtokens.org/tr/2025.10/format/), version
2025.10, in place of the CSS:

```sh
ramp cc0c00:red --format=tokens -f red.tokens.json
```

```json
{
  "$type": "color",
  "$description": "Color ramps generated by …",
  "red": {
    "200": {
      "$value": {
        "colorSpace": "oklch",
        "components": [0.87, 0.09, 29.85],
        "hex": "#ffc4ba"
      }
    },
    "$description": "Base color #cc0c00"
  }
}
```

(Shortened to one step.)

- **`components`** are the same numbers as the step's `oklch()` value in the CSS.
- **`hex`** appears only on steps that get a [spot fallback](#how-the-values-are-built). It is the same
  fallback, converted from `hsl()`.
- **The base color** is in the ramp's `$description`, not a token of its own.

To get both the CSS and the tokens, run `ramp` twice.

## Comparison stylesheet

The main stylesheet chooses a single value per step depending on the display, so a page can never
show the wide-gamut color and its fallback together. `--compare` writes a second, reference-only
stylesheet. It declares three or four properties per step unconditionally, so you can view them
side by side, for example in a Storybook story:

| Property | What it is |
|----------|------------|
| `--<name>-<step>-wide` | The `oklch()` value from the main stylesheet. |
| `--<name>-<step>-fallback` | The `hsl()` fallback from the main stylesheet. |
| `--<name>-<step>-clipped` | What a browser on an sRGB display would show for `-wide`: each RGB channel clamped separately, with no gamut mapping. |
| `--<name>-<step>-spot` | `1`, declared only on steps that get a spot fallback in the main stylesheet. Test for it with `@container style(--red-400-spot: 1)` or `getComputedStyle`. |

```sh
ramp 5b1414:oxblood ad722c -f palette.css --compare   # → palette.compare.css
ramp 5b1414:oxblood --compare=review/oxblood.css      # main CSS to stdout
```

- **The path is optional**: without one, `.compare` is inserted before the extension of the
  `--filename` path. With `--format=tokens`, the name ends in `.css`: `red.tokens.json` gives
  `red.tokens.compare.css`.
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
are already limited to P3. Steps marked `-spot` are the ones where that gap crosses the threshold.

## Library

```ts
import { parseColorArgs, generateRamps, renderCss, renderComparisonCss, renderTokens, InputError } from 'thudramps';

const inputs = parseColorArgs(['#5b1414:oxblood', 'ad722c']);
// → [{ hex: '#5b1414', name: 'oxblood' }, { hex: '#ad722c' }]

const ramps = generateRamps(inputs);
// → [{ name: 'oxblood', nameSource: 'user', base: '#5b1414', steps: [ … 11 steps ] }, …]
// each step: { label: 50, wide: { l, c, h }, fallback: { h, s, l }, clipped: { h, s, l }, spot: false }

const css = renderCss(ramps);
const comparison = renderComparisonCss(ramps);   // see "Comparison stylesheet"
const tokens = renderTokens(ramps);              // JSON text, see "Design tokens"

try {
  parseColorArgs(['gggggg', '#12345']);
} catch (error) {
  if (error instanceof InputError) console.log(error.problems);
  // → [{ argument: 'gggggg', reason: 'not a hex color' },
  //    { argument: '#12345', reason: 'expected 3 or 6 hex digits' }]
}
```

`generateRamps`, `renderCss`, `renderComparisonCss` and `renderTokens` are pure and deterministic: the
same input always produces byte-identical output.

## Development

```sh
npm test            # node:test
npm run typecheck   # tsc --noEmit
```

The specification, plan and design notes are in `specs/001-oklch-color-ramp/`. Project principles
are in `.specify/memory/constitution.md`.
