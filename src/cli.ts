#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { InputError, generateRamps, parseColorArgs, renderCss, type Ramp } from './index.ts';

const USAGE = `Usage: ramp <color>[:<name>] [<color>[:<name>] ...] [--filename <path>]

Generate OKLCH color ramps with sRGB fallbacks as CSS custom properties.

Arguments:
  <color>                Hex color: #rgb, #rrggbb, rgb or rrggbb
  :<name>                Optional ramp name (lowercase letters, digits, hyphens).
                         Unnamed colors get the nearest name from a color list.

Options:
  -f, --filename <path>  Write CSS to <path> instead of stdout
  -h, --help             Show this help
`;

const EXIT_INPUT = 1;
const EXIT_IO = 2;

function fail(message: string, code: number): never {
  process.stderr.write(`${message}\n`);
  if (code === EXIT_INPUT) process.stderr.write(`\n${USAGE}`);
  process.exit(code);
}

function parseCommandLine() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        filename: { type: 'string', short: 'f' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    return fail(`ramp: ${(error as Error).message}`, EXIT_INPUT);
  }
}

function main() {
  const { values, positionals } = parseCommandLine();

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }
  if (positionals.length === 0) fail('ramp: no colors given', EXIT_INPUT);

  let ramps: Ramp[];
  try {
    ramps = generateRamps(parseColorArgs(positionals));
  } catch (error) {
    if (error instanceof InputError) fail(error.message, EXIT_INPUT);
    throw error;
  }
  for (const { base, name, nameSource } of ramps) {
    process.stderr.write(`ramp: ${base} → ${name} (${nameSource})\n`);
  }
  const css = renderCss(ramps);

  const { filename } = values;
  if (filename === undefined) {
    process.stdout.write(css);
    return;
  }
  try {
    if (existsSync(filename)) process.stderr.write(`ramp: overwriting ${filename}\n`);
    writeFileSync(filename, css);
  } catch (error) {
    fail(`ramp: ${filename}: ${(error as Error).message}`, EXIT_IO);
  }
}

main();
