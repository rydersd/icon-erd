import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoGridBands } from '../src/canvas-grid.js';
test('Auto grid uses one aligned hierarchy without duplicate or near-colliding lines across zooms', () => {
  for (const ppu of [1, 3, 6, 9, 12, 17, 24, 40, 80, 120, 240]) {
    const bands = autoGridBands(ppu);
    const coordinates = bands.flatMap(b => [...b.d.matchAll(/M([\d.]+) 0V24/g)].map(m => +m[1])).sort((a,b)=>a-b);
    assert.equal(new Set(coordinates).size, coordinates.length, `no overdraw at ${ppu}`);
    for (let i = 1; i < coordinates.length; i++) assert.ok(coordinates[i] - coordinates[i-1] >= bands[0].step - 1e-6);
    assert.ok(bands[0].step * ppu >= 12 || bands[0].step === 8);
    assert.ok(coordinates.includes(0)); assert.ok(coordinates.includes(24));
  }
});
