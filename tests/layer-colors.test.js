import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { applyTokenColors, missingColorTokens } from '../src/color-tokens.js';
import { colorParts, setColorPart } from '../src/layer-colors.js';

new paper.Project(); const core = createGlyphCore(paper);
const AUTO = {}, ACCENT = { token: 'icon.accent', color: '#ff7900' }, HEAT = { token: 'icon.heat', color: '#ff570a' }, PLAIN = { color: '#3377ff' }, NONE = null;
const layer = (more = {}) => ({ id: 'a', name: 'Drop', paint: 'stroke', node: { op: 'union', children: [{ shape: 'circle', cx: 12, cy: 12, r: 6 }] }, ...more }), icon = (...layers) => ({ name: 'one', group: 'T', weight: 1.6, grid: 24, layers }), set = (from, ...steps) => { const l = layer(from); for (const [part, choice] of steps) setColorPart(l, part, choice); return l; };
const svg = (l, options) => core.toSVG(icon(l), { mode: 'baked', size: 24, ...options }), paints = text => { const path = text.match(/<path [^>]*>/)[0], at = name => path.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? null; return { fill: at('fill'), stroke: at('stroke'), faint: at('fill-opacity') }; };

test('an outline has a line and no fill, a solid has both in one color', () => {
  assert.deepEqual(colorParts(layer()), { line: AUTO, fill: NONE, linked: false }); assert.deepEqual(colorParts(layer({ color: '#ff7900', colorToken: 'icon.accent' })).line, ACCENT);
  const solid = colorParts(layer({ paint: 'both', color: '#3377ff' })); assert.deepEqual([solid.line, solid.fill, solid.linked], [PLAIN, PLAIN, true]); const flat = colorParts(layer({ paint: 'fill' })); assert.deepEqual([flat.line, flat.fill], [NONE, AUTO]);
});
test('every pair of line and fill can be set, in either order, and reads back', () => {
  const choices = [NONE, AUTO, ACCENT, HEAT, PLAIN];
  for (const line of choices) for (const fill of choices) { if (!line && !fill) continue; for (const order of [['line', 'fill'], ['fill', 'line']]) {
    const steps = order.map(part => [part, part === 'line' ? line : fill]); if (steps[0][1] === null) steps.reverse(); const l = set({}, ...steps, ...steps), parts = colorParts(l), note = `${JSON.stringify(line)} ${JSON.stringify(fill)} ${order}`;
    assert.deepEqual([parts.line, parts.fill], [line, fill], note); assert.equal(l.paint, !fill ? 'stroke' : !line ? 'fill' : 'both', note); normalizeGlyph(icon(l));
  } }
});
test('an accent area behind a normal line is drawn in two colors', () => { const AUTO = paints(svg(layer({ paint: 'stroke' }))).stroke; assert.deepEqual(paints(svg(set({}, ['fill', ACCENT]))), { fill: '#ff7900', stroke: AUTO, faint: null }); assert.deepEqual(paints(svg(set({ paint: 'both' }, ['line', ACCENT]))), { fill: AUTO, stroke: '#ff7900', faint: null }); });
test('a solid keeps one color until its line gets a color of its own', () => {
  const l = set({ paint: 'both' }, ['fill', ACCENT]); assert.deepEqual([colorParts(l).line, colorParts(l).fill], [ACCENT, ACCENT]); setColorPart(l, 'line', AUTO); assert.deepEqual([colorParts(l).line, colorParts(l).fill, colorParts(l).linked], [AUTO, ACCENT, false]); setColorPart(l, 'fill', HEAT); assert.deepEqual([colorParts(l).line, colorParts(l).fill], [AUTO, HEAT]);
});
test('a shape never loses both parts', () => { const l = layer(), before = structuredClone(l); setColorPart(l, 'line', NONE); assert.deepEqual(l, before); const flat = layer({ paint: 'fill' }); setColorPart(flat, 'fill', NONE); assert.equal(flat.paint, 'fill'); });
test('a layer from the full editor with its own line and fill colors reads right, and Automatic clears them', () => {
  const l = layer({ paint: 'both', fillColor: '#112233', strokeColor: '#445566' }); assert.deepEqual([colorParts(l).line, colorParts(l).fill], [{ color: '#445566' }, { color: '#112233' }]); setColorPart(l, 'line', AUTO); setColorPart(l, 'fill', AUTO); for (const key of ['color', 'colorToken', 'fillColor', 'fillToken', 'strokeColor', 'strokeToken']) assert.ok(!(key in l), key);
});
test('line and fill follow their tokens, and a missing one is reported', () => {
  const l = set({}, ['fill', ACCENT], ['line', HEAT]), next = applyTokenColors(icon(l), { 'icon.accent': '#00aaff', 'icon.heat': '#aa0000' }).layers[0]; assert.deepEqual([colorParts(next).line.color, colorParts(next).fill.color], ['#aa0000', '#00aaff']);
  const own = set({ paint: 'both' }, ['line', HEAT]); assert.equal(colorParts(applyTokenColors(icon(own), { 'icon.heat': '#aa0000' }).layers[0]).line.color, '#aa0000'); assert.ok(JSON.stringify(missingColorTokens([icon(own)], {})).includes('icon.heat'));
});
test('in one color the area behind a line is lighter, and nothing else is', () => {
  assert.deepEqual(paints(svg(set({}, ['fill', ACCENT]), { mono: true })), { fill: '#000000', stroke: '#000000', faint: '0.35' }); assert.equal(paints(svg(set({}, ['line', ACCENT]), { mono: true })).faint, null); assert.equal(paints(svg(set({ paint: 'both' }, ['fill', ACCENT]), { mono: true })).faint, null, 'a solid in one color'); assert.equal(paints(svg(layer({ paint: 'fill', color: '#ff7900' }), { mono: true })).faint, null); assert.equal(paints(svg(layer({ paint: 'both' }), { mono: true })).faint, null);
});
test('taking the fill or the line from a solid of one color leaves the other in that color', () => {
  for (const color of [{}, ACCENT]) for (const [part, paint] of [['fill', 'stroke'], ['line', 'fill']]) { const solid = layer({ paint: 'both', ...(color.color ? { color: color.color, colorToken: color.token } : {}) }); assert.equal(setColorPart(solid, part, null), true); assert.equal(solid.paint, paint); assert.deepEqual([solid.color, solid.colorToken], [color.color, color.token]); }
});
test('Outline and Solid lose no color and no gradient', async () => {
  const { outlined, filled, twoColors } = await import('../src/layer-colors.js'), fillGradient = { type: 'linear', stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }] };
  for (const layer of [{ paint: 'fill', fillGradient }, { paint: 'fill', color: '#111111' }, { paint: 'both', color: '#111111', fillGradient }, { paint: 'both', strokeColor: '#ff0000', fillColor: '#0000ff' }, { paint: 'both', fillToken: 'icon.accent', fillColor: '#ff7900' }, { paint: 'both', color: '#111111' }]) { const now = structuredClone(layer); outlined(now); assert.equal(now.paint, 'stroke'); assert.equal(colorParts(now).fill, null); filled(now); assert.deepEqual(now, layer); }
  const line = { paint: 'stroke', strokeColor: '#ff0000' }; filled(line); assert.deepEqual(colorParts(line).fill, { color: '#ff0000' });
  assert.equal(twoColors({ paint: 'both', color: '#ff0000', fillColor: '#ff0000' }), false); assert.equal(twoColors({ paint: 'both', color: '#ff0000' }), false); assert.equal(twoColors({ paint: 'both', fillColor: '#ff0000' }), true); assert.equal(twoColors({ paint: 'fill', fillColor: '#ff0000' }), false);
});
