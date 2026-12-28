import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveComparePath, extractCompare, resolveComparePath } from '../../src/compare.ts';
import { InputError } from '../../src/errors.ts';

const reasonOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof InputError);
    assert.equal(error.problems.length, 1);
    assert.equal(error.problems[0]!.argument, '--compare');
    return error.problems[0]!.reason;
  }
  assert.fail('expected InputError');
};

test('extractCompare: no token means off, arguments untouched', () => {
  assert.deepEqual(extractCompare(['5b1414', '-f', 'a.css']), {
    request: { mode: 'off' },
    rest: ['5b1414', '-f', 'a.css'],
  });
});

test('extractCompare: bare --compare means derive; other arguments keep their order', () => {
  assert.deepEqual(extractCompare(['5b1414', '--compare', 'ad722c', '-f', 'a.css']), {
    request: { mode: 'derive' },
    rest: ['5b1414', 'ad722c', '-f', 'a.css'],
  });
});

test('extractCompare: --compare=<path> means explicit', () => {
  assert.deepEqual(extractCompare(['--compare=out/x.css', '5b1414']), {
    request: { mode: 'explicit', path: 'out/x.css' },
    rest: ['5b1414'],
  });
});

test('extractCompare: empty path and repeated flag are input errors', () => {
  assert.equal(reasonOf(() => extractCompare(['5b1414', '--compare='])), 'path is empty');
  assert.equal(reasonOf(() => extractCompare(['--compare', '--compare=x.css'])), 'given more than once');
});

test('extractCompare: tokens after -- are left alone', () => {
  assert.deepEqual(extractCompare(['5b1414', '--', '--compare']), {
    request: { mode: 'off' },
    rest: ['5b1414', '--', '--compare'],
  });
});

test('deriveComparePath inserts .compare before the final extension', () => {
  assert.equal(deriveComparePath('palette.css'), 'palette.compare.css');
  assert.equal(deriveComparePath('out/brand.v2.css'), 'out/brand.v2.compare.css');
  assert.equal(deriveComparePath('palette'), 'palette.compare.css');
});

test('resolveComparePath: off gives no path', () => {
  assert.equal(resolveComparePath({ mode: 'off' }, 'a.css'), undefined);
});

test('resolveComparePath: derive uses the filename, explicit uses the path', () => {
  assert.equal(resolveComparePath({ mode: 'derive' }, 'a.css'), 'a.compare.css');
  assert.equal(resolveComparePath({ mode: 'explicit', path: 'b.css' }, undefined), 'b.css');
});

test('resolveComparePath: derive without a filename is an input error', () => {
  assert.equal(
    reasonOf(() => resolveComparePath({ mode: 'derive' }, undefined)),
    'needs --filename to derive a name, or use --compare=<path>',
  );
});

test('resolveComparePath: a path resolving to the main file is an input error', () => {
  assert.equal(
    reasonOf(() => resolveComparePath({ mode: 'explicit', path: './a.css' }, 'a.css')),
    'same path as --filename (./a.css)',
  );
});

test('a derived path ends in .css when the main output is not CSS', () => {
  assert.equal(deriveComparePath('out/ramps.tokens.json', false), 'out/ramps.tokens.compare.css');
  assert.equal(deriveComparePath('ramps.tokens', false), 'ramps.compare.css');
});
