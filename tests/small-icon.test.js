import test from 'node:test';
import assert from 'node:assert/strict';
import { inText, isSmall, smallName } from '../src/small-icon.js';

test('a small icon ends in -sm, and nothing else counts', () => {
  assert.equal(isSmall('Star-sm'), true); assert.equal(isSmall('Star-sm copy'), false); assert.equal(isSmall('Plasm'), false); assert.equal(isSmall(undefined), false);
  assert.equal(smallName('A favorite'), 'A favorite-sm');
});

test('in text the icon stands before a word and between two words', () => {
  assert.match(inText('<svg/>'), /^<p [^>]*aria-hidden="true"><svg\/> \w+ <svg\/> \w+<\/p>$/);
});
