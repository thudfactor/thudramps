import { test } from 'node:test';
import assert from 'node:assert/strict';
import { converter } from 'culori/fn';
import { colornames } from 'color-name-list/bestof';

test('toolchain: culori and color-name-list load under type stripping', () => {
  assert.equal(typeof converter, 'function');
  assert.ok(colornames.length > 1000);
});
