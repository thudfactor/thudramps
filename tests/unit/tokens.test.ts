import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateRamps, parseColorArgs, renderCss, renderTokens } from '../../src/index.ts';

interface ColorValue {
  colorSpace: string;
  components: [number, number, number];
  hex?: string;
}
type Group = Record<string, { $value: ColorValue }> & { $description: string };

const ramps = (...args: string[]) => generateRamps(parseColorArgs(args));
const parsed = (...args: string[]) => JSON.parse(renderTokens(ramps(...args))) as Record<string, Group>;

test("reproduces Thudsystem's token file byte for byte (SC-001)", () => {
  const golden = readFileSync(join(import.meta.dirname, '../fixtures/tokens-0.4.0/thudsystem.tokens.json'), 'utf8');
  const groups = Object.entries(JSON.parse(golden) as Record<string, Group>).filter(([name]) => !name.startsWith('$'));
  const args = groups.map(([name, { $description }]) => `${$description.replace('Base color ', '')}:${name}`);
  assert.equal(args.length, 13);
  assert.equal(renderTokens(ramps(...args)), golden);
});

test('the root declares the color type, and ramps keep input order', () => {
  const tokens = parsed('ad722c:zebra', '5b1414:apple');
  assert.equal(tokens['$type'], 'color');
  assert.deepEqual(Object.keys(tokens), ['$type', '$description', 'zebra', 'apple']);
});

test('each ramp has 11 steps and names its base color', () => {
  const { oxblood } = parsed('5B1414:oxblood');
  assert.equal(oxblood!.$description, 'Base color #5b1414');
  assert.deepEqual(
    Object.keys(oxblood!).filter((key) => key !== '$description'),
    ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'],
  );
});

test('components are the same numbers as the oklch() values in the CSS (FR-003)', () => {
  const args = ['ff0000:red', '1a6384:sciences', '808080:gray'];
  const css = renderCss(ramps(...args));
  const tokens = parsed(...args);
  for (const [, name, step, value] of css.matchAll(/--([a-z]+)-(\d+): oklch\(([^)]*)\)/g)) {
    const { colorSpace, components } = tokens[name!]![step!]!.$value;
    assert.equal(colorSpace, 'oklch');
    assert.deepEqual(components, value!.split(' ').map(Number), `${name}-${step}`);
  }
});

test('only spot steps have a hex fallback, in six lowercase digits (FR-004)', () => {
  const [ramp] = ramps('ff0000:red');
  const { red } = parsed('ff0000:red');
  assert.ok(ramp!.steps.some((step) => step.spot));
  for (const { label, spot } of ramp!.steps) {
    const { hex } = red![label]!.$value;
    if (spot) assert.match(hex!, /^#[0-9a-f]{6}$/, String(label));
    else assert.equal(hex, undefined, String(label));
  }
});

test('gray ramps have zero chroma and hue, and no hex', () => {
  const { gray } = parsed('808080:gray');
  assert.deepEqual(gray!['500']!.$value, { colorSpace: 'oklch', components: [0.62, 0, 0] });
});
