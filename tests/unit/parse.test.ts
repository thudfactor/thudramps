import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseColorArgs } from '../../src/parse.ts';
import { InputError } from '../../src/errors.ts';

test('normalizes 6-digit hex with and without #, any case', () => {
  assert.deepEqual(parseColorArgs(['#5B1414', 'ad722c', '#1a6384']), [
    { hex: '#5b1414' },
    { hex: '#ad722c' },
    { hex: '#1a6384' },
  ]);
});

test('expands 3-digit hex', () => {
  assert.deepEqual(parseColorArgs(['fff', '#A3c']), [{ hex: '#ffffff' }, { hex: '#aa33cc' }]);
});

test('returns an empty list for no arguments', () => {
  assert.deepEqual(parseColorArgs([]), []);
});

const problemsFor = (args: string[]) => {
  try {
    parseColorArgs(args);
  } catch (error) {
    assert.ok(error instanceof InputError);
    return error.problems;
  }
  assert.fail('expected InputError');
};

test('rejects alpha hex (4 and 8 digits)', () => {
  assert.deepEqual(problemsFor(['#5b1414cc', 'fffa']), [
    { argument: '#5b1414cc', reason: 'alpha is not supported' },
    { argument: 'fffa', reason: 'alpha is not supported' },
  ]);
});

test('rejects wrong lengths and non-hex characters', () => {
  assert.deepEqual(problemsFor(['12345', 'gggggg', '', 'red']), [
    { argument: '12345', reason: 'expected 3 or 6 hex digits' },
    { argument: 'gggggg', reason: 'not a hex color' },
    { argument: '', reason: 'not a hex color' },
    { argument: 'red', reason: 'not a hex color' },
  ]);
});

test('reports every invalid argument, quoting the raw source, and ignores valid ones', () => {
  const problems = problemsFor(['5b1414', '#GG0000', 'ad722c', '#1234567']);
  assert.deepEqual(
    problems.map((p) => p.argument),
    ['#GG0000', '#1234567'],
  );
});

test('a :<name> suffix sets the ramp name', () => {
  assert.deepEqual(parseColorArgs(['#5b1414:crimson', 'ad722c', '1a6384:deep-sea-2']), [
    { hex: '#5b1414', name: 'crimson' },
    { hex: '#ad722c' },
    { hex: '#1a6384', name: 'deep-sea-2' },
  ]);
});

test('rejects invalid names, alongside hex errors in other arguments', () => {
  const reason = 'name must be lowercase letters, digits and single hyphens, starting with a letter';
  assert.deepEqual(problemsFor(['5b1414:Crimson', '5b1414:9lives', '5b1414:a--b', '5b1414:-a', 'gggggg']), [
    { argument: '5b1414:Crimson', reason },
    { argument: '5b1414:9lives', reason },
    { argument: '5b1414:a--b', reason },
    { argument: '5b1414:-a', reason },
    { argument: 'gggggg', reason: 'not a hex color' },
  ]);
});

test('rejects an empty name after the colon', () => {
  assert.deepEqual(problemsFor(['5b1414:']), [{ argument: '5b1414:', reason: 'name is empty' }]);
});

test('reports both a bad hex and a bad name in the same argument', () => {
  assert.deepEqual(
    problemsFor(['zzz:Bad']).map((p) => p.reason),
    ['not a hex color', 'name must be lowercase letters, digits and single hyphens, starting with a letter'],
  );
});
