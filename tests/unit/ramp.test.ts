import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeRoot, buildSteps } from '../../src/ramp.ts';
import { isInGamut, toOklch } from '../../src/color.ts';
import { STEP_LABELS, LIGHTNESS, CHROMA_TAPER } from '../../src/scale.ts';

const oklch = toOklch;
const inP3 = isInGamut.p3;
const ROOTS = ['#5b1414', '#ad722c', '#1a6384', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff'];
const GRAYS = ['#808080', '#000000', '#ffffff'];

test('analyzeRoot reports OKLCH l, c, h of the root', () => {
  const root = analyzeRoot('#5b1414');
  const expected = oklch('#5b1414')!;
  assert.equal(root.hex, '#5b1414');
  assert.equal(root.l, expected.l);
  assert.equal(root.c, expected.c);
  assert.equal(root.h, expected.h);
});

test('analyzeRoot leaves hue undefined for achromatic roots', () => {
  for (const hex of GRAYS) assert.equal(analyzeRoot(hex).h, undefined, hex);
});

test('buildSteps returns 11 steps in label order with strictly decreasing L', () => {
  const steps = buildSteps(analyzeRoot('#1a6384'));
  assert.deepEqual(
    steps.map((s) => s.label),
    [...STEP_LABELS],
  );
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i]!.wide.l < steps[i - 1]!.wide.l);
});

test('every wide value sits exactly on the lightness scale and keeps the root hue', () => {
  for (const hex of ROOTS) {
    const root = analyzeRoot(hex);
    for (const step of buildSteps(root)) {
      assert.equal(step.wide.l, LIGHTNESS[step.label], `${hex} ${step.label} L`);
      assert.ok(Math.abs(step.wide.h - root.h!) <= 0.005, `${hex} ${step.label} H`);
    }
  }
});

test('wide chroma never exceeds root C × taper, and equals it when that is inside P3', () => {
  for (const hex of ROOTS) {
    const root = analyzeRoot(hex);
    for (const step of buildSteps(root)) {
      const target = root.c * CHROMA_TAPER[step.label];
      assert.ok(step.wide.c <= target + 1e-9, `${hex} ${step.label}`);
      const unmapped = { mode: 'oklch' as const, l: LIGHTNESS[step.label], c: target, h: root.h };
      if (inP3(unmapped)) assert.ok(target - step.wide.c < 0.001, `${hex} ${step.label}`);
    }
  }
});

test('every wide value is inside P3', () => {
  for (const hex of ROOTS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      assert.ok(inP3({ mode: 'oklch', ...step.wide }), `${hex} ${step.label}`);
    }
  }
});

test('wide values are rounded: L and C to 3 places, H to 2, H in [0, 360)', () => {
  for (const step of buildSteps(analyzeRoot('#ad722c'))) {
    assert.equal(step.wide.l, Number(step.wide.l.toFixed(3)));
    assert.equal(step.wide.c, Number(step.wide.c.toFixed(3)));
    assert.equal(step.wide.h, Number(step.wide.h.toFixed(2)));
    assert.ok(step.wide.h >= 0 && step.wide.h < 360);
  }
});

test('achromatic roots give C = 0 and H = 0 at every step', () => {
  for (const hex of GRAYS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      assert.equal(step.wide.c, 0, `${hex} ${step.label}`);
      assert.equal(step.wide.h, 0, `${hex} ${step.label}`);
    }
  }
});
