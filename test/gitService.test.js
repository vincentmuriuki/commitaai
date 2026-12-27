import test from 'node:test';
import assert from 'node:assert/strict';
import { globToRegExp } from '../src/utils/glob.js';

test('exclude patterns match paths without matching unrelated files', () => {
  assert.equal(globToRegExp('*.lock').test('yarn.lock'), true);
  assert.equal(globToRegExp('*.lock').test('src/yarn.lock'), false);
  assert.equal(globToRegExp('secrets/**').test('secrets/private/key.txt'), true);
  assert.equal(globToRegExp('src/file?.js').test('src/file1.js'), true);
});
