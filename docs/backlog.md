# Backlog

Future feature ideas, not yet specified. Promote one to a spec with `/speckit-specify`.

## Threshold override for spot fallbacks

Feature 003 flags a step for a spot fallback when clipping shifts its lightness by more than
0.0075 or its hue by more than 0.025 (fixed internal thresholds). Possible addition: CLI options
such as `--lightness-threshold=<n>` and `--hue-threshold=<n>`, plus matching library options,
with those defaults.

- **Use cases**: tuning the threshold for one palette; setting both to 0 gives every step that
  clipping changes the tool's own fallback, close to the 0.2.0 output.
- **Deferred** under constitution Principle II until there's a concrete need. Adding the option is
  backward-compatible (a minor release); removing a shipped option would be a breaking change.
- **If specified**: validation (a non-negative number; an error for `abc` or negative values),
  attach the value with `=` as `--compare` does, usage text, README, and tests.
