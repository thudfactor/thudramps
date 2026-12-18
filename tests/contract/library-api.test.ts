import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../../src/index.ts';

const { parseColorArgs, generateRamps, renderCss, InputError } = api;

test('index exports exactly the contract runtime surface', () => {
  assert.deepEqual(Object.keys(api).sort(), ['InputError', 'generateRamps', 'parseColorArgs', 'renderCss']);
});

test('parse → generate → render keeps input order', () => {
  const ramps = generateRamps(parseColorArgs(['5b1414', 'ad722c', '1a6384']));
  assert.deepEqual(
    ramps.map((r) => r.base),
    ['#5b1414', '#ad722c', '#1a6384'],
  );
  assert.equal(ramps.every((r) => r.steps.length === 11), true);
});

test('output is byte-identical across repeated calls (FR-014)', () => {
  const run = () => renderCss(generateRamps(parseColorArgs(['5b1414', 'ad722c', '1a6384'])));
  assert.equal(run(), run());
});

test('generateRamps normalizes base hex', () => {
  assert.equal(generateRamps([{ hex: '#ABC' }])[0]!.base, '#aabbcc');
});

test('generateRamps throws InputError for invalid hex', () => {
  assert.throws(() => generateRamps([{ hex: 'nope' }]), InputError);
});

test('steps share lightness across ramps (SC-004)', () => {
  const [a, b] = generateRamps(parseColorArgs(['5b1414', '1a6384']));
  assert.deepEqual(
    a!.steps.map((s) => s.wide.l),
    b!.steps.map((s) => s.wide.l),
  );
});
