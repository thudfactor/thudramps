# Contract: `ramp` CLI changes

This extends [001 cli.md](../../001-oklch-color-ramp/contracts/cli.md). Without `--compare`,
behavior is unchanged.

## Synopsis

```text
ramp <color>[:<name>] ... [--filename <path>] [--compare[=<path>]]
```

| Option | Meaning |
|--------|---------|
| `--compare` | Also write a comparison stylesheet, named after `--filename` with `.compare` inserted before the last extension. Requires `--filename`. |
| `--compare=<path>` | Also write a comparison stylesheet to `<path>`. Works with stdout output. |

## Path derivation

| `--filename` | Derived comparison path |
|--------------|-------------------------|
| `palette.css` | `palette.compare.css` |
| `out/brand.v2.css` | `out/brand.v2.compare.css` |
| `palette` | `palette.compare.css` |

## New input errors (exit 1, usage on stderr, nothing written)

| Situation | Message |
|-----------|---------|
| A bare `--compare` with no `--filename` | `ramp: --compare: needs --filename to derive a name, or use --compare=<path>` |
| `--compare=` (empty) | `ramp: --compare: path is empty` |
| `--compare` given more than once | `ramp: --compare: given more than once` |
| The comparison path resolves to the main path | `ramp: --compare: same path as --filename (<path>)` |

The space form, `--compare out.css`, is not special-cased. `out.css` is read as a color and
reported as `ramp: out.css: not a hex color`.

## Writing

- Order: the main output (file or stdout), then the comparison file.
- Each file that already exists gets the usual `ramp: overwriting <path>` notice on stderr.
- If either write fails: `ramp: <path>: <error>`, exit 2. If the comparison write fails, the main
  file may already have been written.
