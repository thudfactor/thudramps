import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateRamps, parseColorArgs, renderCss } from '../../src/index.ts';

const FIXTURES = join(import.meta.dirname, '../fixtures/main-0.1.0');
const CLI = join(import.meta.dirname, '../../src/cli.ts');

const CASES = {
  'named.css': ['#5b1414:oxblood', 'ad722c', '1a6384'],
  'vivid.css': ['00ff00', 'ff0000', '0000ff'],
  'achromatic.css': ['808080', '000000', 'ffffff'],
} as const;

for (const [file, args] of Object.entries(CASES)) {
  const golden = readFileSync(join(FIXTURES, file), 'utf8');

  test(`renderCss output is byte-identical to 0.1.0 (${file})`, () => {
    assert.equal(renderCss(generateRamps(parseColorArgs(args))), golden);
  });

  test(`CLI stdout is byte-identical to 0.1.0 with --compare (${file})`, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'ramp-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = spawnSync(process.execPath, [CLI, ...args, `--compare=${join(dir, 'c.css')}`], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, golden);
  });
}
