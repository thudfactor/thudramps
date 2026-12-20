import { test } from 'node:test';
import assert from 'node:assert/strict';
import { converter } from 'culori/fn';
import { analyzeRoot, buildSteps, clippingShift, fitChroma } from '../../src/ramp.ts';
import { clipToSrgb, deltaEOK, isInGamut, toOklch } from '../../src/color.ts';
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

const hslToOklch = ({ h, s, l }: { h: number; s: number; l: number }) =>
  toOklch({ mode: 'hsl', h, s: s / 100, l: l / 100 })!;

const hueDistance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test('every fallback is inside sRGB', () => {
  for (const hex of [...ROOTS, ...GRAYS]) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      const { h, s, l } = step.fallback;
      assert.ok(isInGamut.rgb({ mode: 'hsl', h, s: s / 100, l: l / 100 }), `${hex} ${step.label}`);
    }
  }
});

test('fallback keeps the step lightness within 1% (SC-003)', () => {
  for (const hex of [...ROOTS, ...GRAYS]) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      const back = hslToOklch(step.fallback);
      assert.ok(Math.abs(back.l - step.wide.l) <= 0.01, `${hex} ${step.label}: ${back.l} vs ${step.wide.l}`);
    }
  }
});

test('fallback keeps the root hue within 2° wherever hue is perceptible (SC-003)', () => {
  for (const hex of ROOTS) {
    const root = analyzeRoot(hex);
    for (const step of buildSteps(root)) {
      const back = hslToOklch(step.fallback);
      if (back.c < 0.03) continue;
      assert.ok(hueDistance(back.h!, root.h!) <= 2, `${hex} ${step.label}: ${back.h} vs ${root.h}`);
    }
  }
});

test('fallback is within an imperceptible ΔE-OK of the exact sRGB-mapped step', () => {
  for (const hex of ROOTS) {
    const root = analyzeRoot(hex);
    for (const step of buildSteps(root)) {
      const l = LIGHTNESS[step.label];
      const c = fitChroma(l, root.c * CHROMA_TAPER[step.label], root.h!, 'rgb');
      assert.ok(deltaEOK({ mode: 'oklch', l, c, h: root.h }, hslToOklch(step.fallback)) < 0.002, `${hex} ${step.label}`);
    }
  }
});

test('fallback equals the unmapped step (within rounding) when it is already in sRGB', () => {
  const root = analyzeRoot('#1a6384');
  for (const step of buildSteps(root)) {
    const unmapped = { mode: 'oklch' as const, l: LIGHTNESS[step.label], c: root.c * CHROMA_TAPER[step.label], h: root.h };
    if (!isInGamut.rgb(unmapped)) continue;
    assert.ok(deltaEOK(unmapped, hslToOklch(step.fallback)) < 0.002, `${step.label}`);
  }
});

test('fallbacks for achromatic roots have hue 0 and saturation 0', () => {
  for (const hex of GRAYS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      assert.equal(step.fallback.h, 0, `${hex} ${step.label}`);
      assert.equal(step.fallback.s, 0, `${hex} ${step.label}`);
    }
  }
});

test('fallback values are rounded to 1 decimal place, hue in [0, 360)', () => {
  for (const step of buildSteps(analyzeRoot('#ad722c'))) {
    for (const v of [step.fallback.h, step.fallback.s, step.fallback.l]) assert.equal(v, Number(v.toFixed(1)));
    assert.ok(step.fallback.h >= 0 && step.fallback.h < 360);
  }
});

const toRgb = converter('rgb');
const toHslColor = converter('hsl');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const r1 = (v: number) => Number(v.toFixed(1));

const expectedClip = (wide: { l: number; c: number; h: number }) => {
  const rgb = toRgb({ mode: 'oklch', ...wide })!;
  const hsl = toHslColor({ mode: 'rgb', r: clamp01(rgb.r), g: clamp01(rgb.g), b: clamp01(rgb.b) })!;
  const s = r1(clamp01(hsl.s) * 100);
  return { h: s === 0 || hsl.h === undefined ? 0 : r1(hsl.h) % 360, s, l: r1(clamp01(hsl.l) * 100) };
};

test('clipped is the per-channel sRGB clamp of the rounded wide value', () => {
  for (const hex of [...ROOTS, ...GRAYS]) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      assert.deepEqual(step.clipped, expectedClip(step.wide), `${hex} ${step.label}`);
    }
  }
});

test('clipped matches the fallback (within rounding) where wide is already in sRGB', () => {
  for (const hex of ROOTS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      if (!isInGamut.rgb({ mode: 'oklch', ...step.wide })) continue;
      assert.ok(deltaEOK(hslToOklch(step.clipped), hslToOklch(step.fallback)) < 0.002, `${hex} ${step.label}`);
    }
  }
});

test('the comparison is not trivial: P3 red shows a visible clipping gap (research R6)', () => {
  const worst = Math.max(
    ...buildSteps(analyzeRoot('#ff0000')).map((s) => deltaEOK(hslToOklch(s.clipped), hslToOklch(s.fallback))),
  );
  assert.ok(worst >= 0.02, `max ΔE-OK ${worst.toFixed(4)}`);
});

test('clipped values for achromatic roots have hue 0 and saturation 0', () => {
  for (const hex of GRAYS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      assert.equal(step.clipped.h, 0, `${hex} ${step.label}`);
      assert.equal(step.clipped.s, 0, `${hex} ${step.label}`);
    }
  }
});

test('clippingShift is 0 for a color already inside sRGB', () => {
  const { dL, dH } = clippingShift({ l: 0.5, c: 0.05, h: 240 });
  assert.ok(dL < 1e-9 && dH < 1e-9);
});

test('clippingShift ignores hue change at near-zero chroma', () => {
  assert.ok(clippingShift({ l: 0.5, c: 0.001, h: 25 }).dH < 0.002);
});

test('clippingShift wraps hue across 0°/360°', () => {
  // the clip of this color lands at hue ≈ 0.17°, a 0.5° change, not 359.5°
  assert.ok(clippingShift({ l: 0.6, c: 0.25, h: 359.7 }).dH < 0.01);
});

test('clippingShift reports lightness and hue as non-negative magnitudes', () => {
  for (const hex of ROOTS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      const { dL, dH } = clippingShift(step.wide);
      assert.ok(dL >= 0 && dH >= 0, `${hex} ${step.label}`);
    }
  }
});

test('clippingShift separates lightness from hue: P3 red is lightness, dark P3 orange is hue', () => {
  const red = buildSteps(analyzeRoot('#ff0000')).find((s) => s.label === 400)!;
  const orange = buildSteps(analyzeRoot('#ff6600')).find((s) => s.label === 600)!;
  const r = clippingShift(red.wide);
  const o = clippingShift(orange.wide);
  assert.ok(r.dL > 0.03 && r.dH < 0.005, `red ${JSON.stringify(r)}`);
  assert.ok(o.dL < 0.005 && o.dH > 0.01, `orange ${JSON.stringify(o)}`);
});

test('spot is false for every step of in-sRGB and gray roots', () => {
  for (const hex of ['#1a6384', ...GRAYS]) {
    for (const step of buildSteps(analyzeRoot(hex))) assert.equal(step.spot, false, `${hex} ${step.label}`);
  }
});

test('spot is false wherever wide is inside sRGB (FR-007)', () => {
  for (const hex of ROOTS) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      if (isInGamut.rgb({ mode: 'oklch', ...step.wide })) assert.equal(step.spot, false, `${hex} ${step.label}`);
    }
  }
});

test('spot means ΔL strictly above 0.0075 or ΔH strictly above 0.025', () => {
  for (const hex of [...ROOTS, '#ff6600', '#00c8ff', '#00ff80']) {
    for (const step of buildSteps(analyzeRoot(hex))) {
      const { dL, dH } = clippingShift(step.wide);
      assert.equal(step.spot, dL > 0.0075 || dH > 0.025, `${hex} ${step.label}`);
    }
  }
});

test('P3 red flags its lightness-shifted steps', () => {
  const flagged = buildSteps(analyzeRoot('#ff0000')).filter((s) => s.spot).map((s) => s.label);
  assert.deepEqual(flagged, [200, 300, 400, 600, 700, 800, 900]);
});

test('dark P3 orange is left to clipping: a small hue shift, no lightness shift', () => {
  const flagged = buildSteps(analyzeRoot('#ff6600')).filter((s) => s.spot).map((s) => s.label);
  assert.deepEqual(flagged, [200, 300]);
});
