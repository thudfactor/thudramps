import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colornames } from 'color-name-list/bestof';
import { slugify, namedColors, nearestName, assignNames } from '../../src/naming.ts';
import { InputError } from '../../src/errors.ts';
import { deltaEOK } from '../../src/color.ts';

test('slugify lowercases, strips diacritics and collapses other characters to single hyphens', () => {
  assert.equal(slugify('Deep Teal'), 'deep-teal');
  assert.equal(slugify('Crème Brûlée'), 'creme-brulee');
  assert.equal(slugify("  Bob's   Blue!! "), 'bobs-blue');
  assert.equal(slugify('Devil’s Grass'), 'devils-grass');
  assert.equal(slugify('---'), '');
});

test('the filtered list only holds valid identifiers starting with a letter, with unique slugs', () => {
  const list = namedColors();
  assert.ok(list.length > 4000);
  const slugs = new Set<string>();
  for (const { slug, hex } of list) {
    assert.match(slug, /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
    assert.match(hex, /^#[0-9a-f]{6}$/);
    assert.ok(!slugs.has(slug), `duplicate ${slug}`);
    slugs.add(slug);
  }
  assert.ok(!list.some((c) => c.slug === '100-mph'));
});

test('duplicate slugs keep the first entry in list order', () => {
  const firstBySlug = new Map<string, string>();
  for (const { name, hex } of colornames) {
    const slug = slugify(name);
    if (/^[a-z]/.test(slug) && !firstBySlug.has(slug)) firstBySlug.set(slug, hex.toLowerCase());
  }
  for (const { slug, hex } of namedColors()) assert.equal(hex, firstBySlug.get(slug));
});

test('nearestName returns the entry with the smallest ΔE-OK', () => {
  for (const hex of ['#5b1414', '#ad722c', '#1a6384']) {
    const name = nearestName(hex);
    const chosen = namedColors().find((c) => c.slug === name)!;
    const best = Math.min(...namedColors().map((c) => deltaEOK(hex, c.hex)));
    assert.equal(deltaEOK(hex, chosen.hex), best, hex);
  }
});

test('nearestName returns an exact list color by its own name', () => {
  const sample = namedColors()[100]!;
  const sameHexFirst = namedColors().find((c) => c.hex === sample.hex)!;
  assert.equal(nearestName(sample.hex), sameHexFirst.slug);
});

test('assignNames keeps user names and fills the rest automatically, in input order', () => {
  assert.deepEqual(assignNames([{ hex: '#5b1414', name: 'crimson' }, { hex: '#1a6384' }]), [
    { name: 'crimson', nameSource: 'user' },
    { name: nearestName('#1a6384'), nameSource: 'auto' },
  ]);
});

test('clashing automatic names get the lowest free numeric suffix', () => {
  const auto = nearestName('#5b1414');
  assert.deepEqual(
    assignNames([{ hex: '#5b1414' }, { hex: '#5b1414' }, { hex: '#5b1414' }]).map((n) => n.name),
    [auto, `${auto}-2`, `${auto}-3`],
  );
});

test('user names are reserved first; a clashing automatic name gets the suffix', () => {
  const auto = nearestName('#1a6384');
  assert.deepEqual(assignNames([{ hex: '#1a6384' }, { hex: '#5b1414', name: auto }]), [
    { name: `${auto}-2`, nameSource: 'auto' },
    { name: auto, nameSource: 'user' },
  ]);
});

test('suffixing skips numbers already taken by user names', () => {
  const auto = nearestName('#1a6384');
  const names = assignNames([
    { hex: '#1a6384' },
    { hex: '#000000', name: auto },
    { hex: '#ffffff', name: `${auto}-2` },
  ]).map((n) => n.name);
  assert.equal(names[0], `${auto}-3`);
});

test('the same user name on two colors is an InputError', () => {
  assert.throws(
    () => assignNames([{ hex: '#5b1414', name: 'crimson' }, { hex: '#1a6384', name: 'crimson' }]),
    (error: unknown) =>
      error instanceof InputError &&
      error.problems.length === 1 &&
      error.problems[0]!.argument === '#1a6384:crimson' &&
      /more than once/.test(error.problems[0]!.reason),
  );
});

test('automatic names are stable across runs', () => {
  assert.deepEqual(assignNames([{ hex: '#ad722c' }]), assignNames([{ hex: '#ad722c' }]));
});
