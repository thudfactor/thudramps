import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateRamps, parseColorArgs, renderCss } from '../../src/index.ts';

const FIXTURES = join(import.meta.dirname, '../fixtures');
const GOLDEN = join(FIXTURES, 'main-0.3.0');
const VALUE_ORACLE = join(FIXTURES, 'main-0.1.0');
const CLI = join(import.meta.dirname, '../../src/cli.ts');

const CASES = {
  'named.css': ['#5b1414:oxblood', 'ad722c', '1a6384'],
  'vivid.css': ['00ff00', 'ff0000', '0000ff'],
  'achromatic.css': ['808080', '000000', 'ffffff'],
} as const;

const SUPPORTS_OPEN = '@supports not (color: oklch(0 0 0)) {';
const MEDIA_OPEN = '@media not all and (color-gamut: p3) {';

const declarations = (text: string, value: RegExp) =>
  [...text.matchAll(new RegExp(`(--[a-z0-9-]+): (${value.source});`, 'g'))].map((m) => `${m[1]}: ${m[2]}`).sort();

const OKLCH = /oklch\([^)]*\)/;
const HSL = /hsl\([^)]*\)/;
const HEX = /#[0-9a-f]{6}/;

for (const [file, args] of Object.entries(CASES)) {
  const golden = readFileSync(join(GOLDEN, file), 'utf8');
  const oracle = readFileSync(join(VALUE_ORACLE, file), 'utf8');

  test(`renderCss output is byte-identical to 0.3.0 (${file})`, () => {
    assert.equal(renderCss(generateRamps(parseColorArgs(args))), golden);
  });

  test(`CLI stdout is byte-identical to 0.3.0 with --compare (${file})`, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'ramp-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = spawnSync(process.execPath, [CLI, ...args, `--compare=${join(dir, 'c.css')}`], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, golden);
  });

  test(`values are unchanged from 0.1.0 (${file}, FR-008)`, () => {
    const css = renderCss(generateRamps(parseColorArgs(args)));
    const supportsAt = css.indexOf(SUPPORTS_OPEN);
    const mediaAt = css.indexOf(MEDIA_OPEN);
    const root = css.slice(0, supportsAt);
    const supports = css.slice(supportsAt, mediaAt === -1 ? undefined : mediaAt);
    const media = mediaAt === -1 ? '' : css.slice(mediaAt);

    assert.deepEqual(declarations(root, OKLCH), declarations(oracle, OKLCH));
    assert.deepEqual(declarations(root, HEX), declarations(oracle, HEX));
    assert.deepEqual(declarations(supports, HSL), declarations(oracle, HSL));
    const oracleHsl = new Set(declarations(oracle, HSL));
    for (const line of declarations(media, HSL)) assert.ok(oracleHsl.has(line), line);
  });
}
