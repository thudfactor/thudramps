import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../../src/index.ts';

const { parseColorArgs, generateRamps, renderCss, renderComparisonCss, InputError } = api;

test('index exports exactly the contract runtime surface', () => {
  assert.deepEqual(Object.keys(api).sort(), [
    'InputError',
    'generateRamps',
    'parseColorArgs',
    'renderComparisonCss',
    'renderCss',
    'renderTokens',
  ]);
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

test('SC-002: every fallback across saturated, near-black, near-white and gray roots is inside sRGB', async () => {
  const { isInGamut } = await import('../../src/color.ts');
  const sweep = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff', '#050505', '#fafafa', '#808080', '#5b1414'];
  for (const ramp of generateRamps(sweep.map((hex) => ({ hex })))) {
    for (const { label, fallback } of ramp.steps) {
      const { h, s, l } = fallback;
      assert.ok(isInGamut.rgb({ mode: 'hsl', h, s: s / 100, l: l / 100 }), `${ramp.base} ${label}`);
    }
  }
});

test('renderComparisonCss output is byte-identical across repeated calls (002 FR-008)', () => {
  const run = () => renderComparisonCss(generateRamps(parseColorArgs(['5b1414', 'ad722c'])));
  assert.equal(run(), run());
});

test('every step returned by generateRamps carries a clipped value (002 FR-009)', () => {
  for (const ramp of generateRamps(parseColorArgs(['00ff00', '5b1414', '808080']))) {
    for (const step of ramp.steps) {
      assert.equal(typeof step.clipped.h, 'number');
      assert.equal(typeof step.clipped.s, 'number');
      assert.equal(typeof step.clipped.l, 'number');
    }
  }
});
