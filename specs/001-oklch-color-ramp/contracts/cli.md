# Contract: `ramp` CLI

## Synopsis

```text
ramp <color>[:<name>] [<color>[:<name>] ...] [--filename <path>]
ramp --help
```

| Argument / option | Meaning |
|-------------------|---------|
| `<color>` | Hex color: `#rgb`, `#rrggbb`, `rgb` or `rrggbb`, any case. |
| `:<name>` | Optional ramp name: lowercase letters, digits and single hyphens, starting with a letter. |
| `--filename <path>`, `-f <path>` | Write the CSS to `<path>`. If omitted, the CSS goes to stdout. |
| `--help`, `-h` | Print usage to stdout and exit 0. |

## Streams

- **stdout**: the CSS only, and only when `--filename` is absent. With `--help`, it gets the usage
  text instead.
- **stderr**: all diagnostics. That includes errors, the notice when an existing file is
  overwritten, and a summary of which name each color was given (e.g.
  `ramp: #ad722c → hamtaro-brown (auto)`), using the same `ramp:` prefix as every other diagnostic.

## Exit codes

| Code | When |
|------|------|
| 0 | CSS was written successfully, or `--help` was used. |
| 1 | Input error: no colors, a bad hex value, a bad name, a user name used twice, or an unknown option. Usage is printed to stderr. |
| 2 | I/O error: the output path can't be written. |

## Error message format

`ramp: <argument>: <reason>`, one line per problem. Every invalid argument is reported, not
only the first one.

## Examples

```sh
ramp 5b1414 ad722c 1a6384 --filename starfleet.css
ramp '#5b1414:crimson' ad722c > palette.css
ramp fff                       # neutral gray ramp to stdout
ramp '#5b1414cc'               # exit 1: "ramp: #5b1414cc: alpha is not supported"
```
