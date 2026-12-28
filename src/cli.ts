#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { extractCompare, resolveComparePath } from './compare.ts';
import { InputError, generateRamps, parseColorArgs, renderComparisonCss, renderCss, renderTokens, type Ramp } from './index.ts';

const USAGE = `Usage: ramp <color>[:<name>] [<color>[:<name>] ...] [--format <css|tokens>]
            [--filename <path>] [--compare[=<path>]]

Generate OKLCH color ramps with sRGB fallbacks, as CSS custom properties or design tokens.

Arguments:
  <color>                Hex color: #rgb, #rrggbb, rgb or rrggbb
  :<name>                Optional ramp name (lowercase letters, digits, hyphens).
                         Unnamed colors get the nearest name from a color list.

Options:
  -f, --filename <path>  Write the output to <path> instead of stdout
  --format <css|tokens>  Write CSS custom properties (the default) or a design
                         token JSON file
  --compare[=<path>]     Also write a side-by-side comparison stylesheet. Without
                         a path, it is named after --filename (palette.css →
                         palette.compare.css). Attach a path with "=", not a space.
  -h, --help             Show this help
`;

const RENDERERS = new Map([
  ['css', renderCss],
  ['tokens', renderTokens],
]);

const EXIT_INPUT = 1;
const EXIT_IO = 2;

function fail(message: string, code: number): never {
  process.stderr.write(`${message}\n`);
  if (code === EXIT_INPUT) process.stderr.write(`\n${USAGE}`);
  process.exit(code);
}

function inputErrors<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof InputError) fail(error.message, EXIT_INPUT);
    throw error;
  }
}

function parseCommandLine(args: string[]) {
  try {
    return parseArgs({
      args,
      allowPositionals: true,
      options: {
        filename: { type: 'string', short: 'f' },
        format: { type: 'string', default: 'css' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    return fail(`ramp: ${(error as Error).message}`, EXIT_INPUT);
  }
}

function writeOutput(path: string, css: string) {
  try {
    if (existsSync(path)) process.stderr.write(`ramp: overwriting ${path}\n`);
    writeFileSync(path, css);
  } catch (error) {
    fail(`ramp: ${path}: ${(error as Error).message}`, EXIT_IO);
  }
}

function main() {
  const { request, rest } = inputErrors(() => extractCompare(process.argv.slice(2)));
  const { values, positionals } = parseCommandLine(rest);

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }
  const render = RENDERERS.get(values.format);
  if (!render) fail('ramp: --format: must be "css" or "tokens"', EXIT_INPUT);
  if (positionals.length === 0) fail('ramp: no colors given', EXIT_INPUT);

  const ramps: Ramp[] = inputErrors(() => generateRamps(parseColorArgs(positionals)));
  const comparePath = inputErrors(() => resolveComparePath(request, values.filename, render === renderCss));

  for (const { base, name, nameSource } of ramps) {
    process.stderr.write(`ramp: ${base} → ${name} (${nameSource})\n`);
  }

  const output = render(ramps);
  if (values.filename === undefined) process.stdout.write(output);
  else writeOutput(values.filename, output);

  if (comparePath !== undefined) writeOutput(comparePath, renderComparisonCss(ramps));
}

main();
