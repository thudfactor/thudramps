# Contract: `ramp` CLI changes

This extends [002 cli.md](../../002-comparison-stylesheet/contracts/cli.md). Without `--format`,
behavior is unchanged.

```text
ramp <color>[:<name>] ... [--format <css|tokens>] [--filename <path>] [--compare[=<path>]]
```

```sh
ramp 5b1414:engineering cc0c00:engineering-bright --format=tokens -f tokens/ramps.tokens.json
```

| Option | Meaning |
|--------|---------|
| `--format css` | Write the main stylesheet. The default. |
| `--format tokens` | Write [design tokens](./tokens-output.md) instead of the main stylesheet. |

Both `--format=tokens` and `--format tokens` work. Stdout, `--filename`, the name summary, overwrite
notices and exit codes behave the same for both formats.

## New input error (exit 1, usage on stderr, nothing written)

| Situation | Message |
|-----------|---------|
| Any other format | `ramp: --format: must be "css" or "tokens"` |

## With `--compare`

`--compare` still writes the comparison stylesheet. With `--format tokens`, a derived path always ends
in `.css`: `ramps.tokens.json` → `ramps.tokens.compare.css`.
