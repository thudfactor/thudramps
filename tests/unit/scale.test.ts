import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP_LABELS, LIGHTNESS, CHROMA_TAPER } from '../../src/scale.ts';

test('there are exactly 11 step labels ordered 50 → 950', () => {
  assert.deepEqual(STEP_LABELS, [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
});

test('lightness matches research R5 and strictly decreases', () => {
  assert.deepEqual(
    STEP_LABELS.map((label) => LIGHTNESS[label]),
    [0.97, 0.93, 0.87, 0.79, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.23],
  );
  for (let i = 1; i < STEP_LABELS.length; i++) {
    assert.ok(LIGHTNESS[STEP_LABELS[i]!] < LIGHTNESS[STEP_LABELS[i - 1]!]);
  }
});

test('chroma taper matches research R5', () => {
  assert.deepEqual(
    STEP_LABELS.map((label) => CHROMA_TAPER[label]),
    [0.15, 0.3, 0.55, 0.8, 0.95, 1, 1, 0.9, 0.75, 0.6, 0.45],
  );
});
