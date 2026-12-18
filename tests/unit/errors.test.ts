import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InputError } from '../../src/errors.ts';

const problems = [
  { argument: '12345', reason: 'expected 3 or 6 hex digits' },
  { argument: 'gggggg', reason: 'not a hex color' },
];

test('InputError is an Error carrying structured problems', () => {
  const error = new InputError(problems);
  assert.ok(error instanceof Error);
  assert.equal(error.name, 'InputError');
  assert.deepEqual(error.problems, problems);
});

test('message has one "ramp: <argument>: <reason>" line per problem', () => {
  const error = new InputError(problems);
  assert.equal(
    error.message,
    'ramp: 12345: expected 3 or 6 hex digits\nramp: gggggg: not a hex color',
  );
});

test('problems cannot be mutated through the error', () => {
  const error = new InputError(problems);
  assert.ok(Object.isFrozen(error.problems));
});
