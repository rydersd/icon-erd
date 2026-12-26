import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { applyTokenColors, colorTokens, cssTokenName, missingColorTokens, shownColor } from '../src/color-tokens.js';
import { linkedLibraryProperties, tokenStyle, validateLibraryProperties } from '../src/library-tokens.js';
import { libraryDocument, parseLibraryArchive } from '../src/library-io.js';
import { paintColors, validateOutput } from '../src/library-output.js';
import { gradientSVG } from '../src/app-icon-paint.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { generateSolid } from '../src/solid-variants.js';
import { insetOutline } from '../src/inset-conversion.js';

paper.setup(new paper.Size(24, 24));
const tokens = (blue = '#0055FF') => ({ color: { $type: 'color', brand: { $value: blue }, icon: { active: { $value: '{color.brand}' } }, soft: { $value: { colorSpace: 'srgb', components: [1, 0.5, 0] } } } });
const line = { shape: 'line', x1: 1, y1: 1, x2: 8, y2: 8 };
const glyph = layer => ({ name: 'icon', layers: [{ id: 'a', node: line, ...layer }] });

test('color tokens are read as hex, sRGB and references', () => {
  const { colors, skipped } = colorTokens(tokens());
  assert.deepEqual(colors, { 'color.brand': '#0055ff', 'color.icon.active': '#0055ff', 'color.soft': '#ff8000' });
  assert.equal(skipped, 0);
  assert.deepEqual(colorTokens({ a: { $type: 'color', $value: '#abc' }, b: { $type: 'color', $value: '#112233ff' } }).colors, { a: '#aabbcc', b: '#112233' });
});

test('colors that cannot be used are skipped and counted, never thrown', () => {
  const document = { $type: 'color', gone: { $value: '{nowhere}' }, a: { $value: '{b}' }, b: { $value: '{a}' }, clear: { $value: '#11223380' }, wide: { $value: { colorSpace: 'display-p3', components: [1, 0, 0] } }, backed: { $value: { colorSpace: 'display-p3', components: [1, 0, 0], hex: '#ff0000' } }, broken: { $value: { colorSpace: 'srgb', components: [1, 'x', 0] } } };
  const { colors, skipped } = colorTokens(document);
  assert.deepEqual(colors, { backed: '#ff0000' });
  assert.equal(skipped, 6);
  for (const odd of [null, undefined, [], 'x', { a: null }]) assert.deepEqual(colorTokens(odd), { colors: {}, skipped: 0 });
});

test('a file that linked before still links when its colors cannot be read', () => {
  const document = { icon: { thickness: { $type: 'number', $value: 1.5 } }, bad: { $type: 'color', $value: '{nowhere}' } };
  assert.equal(tokenStyle(linkedLibraryProperties(document, 'design.json')).thickness, 1.5);
});

test('a file with colors only links, picks nothing, and one with neither is refused', () => {
  const properties = linkedLibraryProperties(tokens(), 'colors.json');
  assert.deepEqual(tokenStyle(properties), { thickness: null, rounding: 0, endRounding: 0 });
  assert.deepEqual(Object.values(properties.bindings).filter(Boolean), []);
  assert.throws(() => linkedLibraryProperties({ size: { $type: 'dimension', $value: '4px' } }, 'x.json'), /No number or color tokens/);
});

test('library colors follow their token, and a newer file without it is refused', () => {
  const linked = linkedLibraryProperties(tokens(), 'colors.json');
  const bound = validateLibraryProperties({ ...linked, bindings: { ...linked.bindings, fillColor: 'color.icon.active' } });
  assert.equal(bound.output.fillColor, '#0055ff');
  const newer = linkedLibraryProperties(tokens('#cc0000'), 'colors.json', bound);
  assert.equal(newer.bindings.fillColor, 'color.icon.active'); assert.equal(newer.output.fillColor, '#cc0000');
  assert.throws(() => linkedLibraryProperties({ other: { $type: 'color', $value: '#000000' } }, 'colors.json', bound), /missing color\.icon\.active/);
  assert.throws(() => validateLibraryProperties({ ...linked, bindings: { fillColor: 3 } }), /Invalid token binding/);
});

test('icon colors follow their tokens everywhere they are kept, and stay when the token has gone', () => {
  const own = { op: 'union', boolean: true, children: [{ ...line, ownStyle: { color: '#111111', colorToken: 'color.brand' } }] };
  const icon = { name: 'icon', layers: [
    { id: 'a', node: line, color: '#111111', colorToken: 'color.brand' }, { id: 'b', node: line, color: '#222222' }, { id: 'c', node: own },
    { id: 'd', node: line, fillColor: '#111111', fillToken: 'color.soft', fillGradient: { type: 'linear', x1: 0, y1: 0, x2: 1, y2: 1, stops: [{ offset: 0, color: '#111111', opacity: 1, token: 'color.brand' }, { offset: 1, color: '#333333', opacity: 1 }] } },
    { id: 'e', node: line, color: '#444444', colorToken: 'color.gone' }] };
  const before = structuredClone(icon), { colors } = colorTokens(tokens()), next = applyTokenColors(icon, colors);
  assert.deepEqual(icon, before);
  assert.equal(next.layers[0].color, '#0055ff'); assert.equal(next.layers[1].color, '#222222');
  assert.equal(next.layers[2].node.children[0].ownStyle.color, '#0055ff');
  assert.equal(next.layers[3].fillColor, '#ff8000'); assert.deepEqual(next.layers[3].fillGradient.stops.map(stop => stop.color), ['#0055ff', '#333333']);
  assert.equal(next.layers[4].color, '#444444'); assert.equal(next.layers[4].colorToken, 'color.gone');
  assert.deepEqual(missingColorTokens([next], colors), ['color.gone']);
});

test('token names become CSS custom properties', () => {
  assert.equal(cssTokenName('color.icon.primaryHover'), '--color-icon-primary-hover');
  assert.equal(cssTokenName('Brand Colors.Blue 500'), '--brand-colors-blue-500');
  assert.equal(cssTokenName('500.blue'), '--token-500-blue');
  assert.match(cssTokenName('x'.repeat(300)), /^--x{1,128}$/);
  assert.match(cssTokenName('色.青'), /^--token/);
});

test('exports write a layer\'s own token only when color tokens are on', () => {
  const output = on => validateOutput({ useColorTokens: on }), layer = { role: 'primary', color: '#0055ff', colorToken: 'color.brand' };
  assert.deepEqual(paintColors(layer, { output: output(true) }, { useColorTokens: true }), { fill: 'var(--color-brand, #0055ff)', stroke: 'var(--color-brand, #0055ff)' });
  assert.deepEqual(paintColors(layer, { output: output(false) }, { useColorTokens: true }), { fill: '#0055ff', stroke: '#0055ff' });
  assert.deepEqual(paintColors(layer, { output: output(true) }), { fill: '#0055ff', stroke: '#0055ff' });
  const both = paintColors({ ...layer, fillColor: '#ff8000', fillToken: 'color.soft' }, { output: output(true) }, { useColorTokens: true });
  assert.deepEqual(both, { fill: 'var(--color-soft, #ff8000)', stroke: 'var(--color-brand, #0055ff)' });
  assert.equal(paintColors({ ...layer, fillColor: '#ff8000' }, { output: output(true) }, { useColorTokens: true }).fill, 'var(--icon-fill, #ff8000)');
  assert.equal(paintColors(layer, { output: validateOutput({ useColorTokens: true, colorMode: 'single' }) }, { useColorTokens: true }).stroke, 'var(--icon-fill, #0267e0)');
});

test('gradient stops export their tokens', () => {
  const layer = { d: 'M0 0H10V10H0Z', fillGradient: { type: 'linear', x1: 0, y1: 0, x2: 1, y2: 1, stops: [{ offset: 0, color: '#0055ff', opacity: 1, token: 'color.brand' }, { offset: 1, color: '#333333', opacity: 1 }] } };
  const on = { name: 'i', output: validateOutput({ useColorTokens: true }) };
  assert.match(gradientSVG(layer, on, 'x', false, true).defs, /stop-color="var\(--color-brand, #0055ff\)".*stop-color="#333333"/);
  assert.doesNotMatch(gradientSVG(layer, on, 'x').defs, /var\(/);
  assert.doesNotMatch(gradientSVG(layer, { name: 'i', output: validateOutput({}) }, 'x', false, true).defs, /var\(/);
});

test('token names travel in the library file and bad ones are refused', () => {
  const linked = linkedLibraryProperties(tokens(), 'colors.json'), properties = validateLibraryProperties({ ...linked, bindings: { ...linked.bindings, accentColor: 'color.brand' } });
  const icon = glyph({ color: '#0055ff', colorToken: 'color.brand', fillColor: '#ff8000', fillToken: 'color.soft' });
  const archive = parseLibraryArchive(JSON.stringify(libraryDocument([icon], 'all', null, null, properties)));
  assert.equal(archive.glyphs[0].layers[0].colorToken, 'color.brand'); assert.equal(archive.glyphs[0].layers[0].fillToken, 'color.soft');
  assert.deepEqual(archive.libraryProperties, properties);
  for (const bad of [{ colorToken: 5 }, { fillToken: 'x'.repeat(300) }]) assert.throws(() => parseLibraryArchive(JSON.stringify(glyph(bad))), /color token/);
});

test('a very long chain of references is given up on quickly', () => {
  const document = { $type: 'color' }; const count = 6000;
  for (let i = 0; i < count; i++) document[`c${i}`] = { $value: i ? `{c${i - 1}}` : '#0055ff' };
  const start = performance.now(), { colors, skipped } = colorTokens(document);
  assert.ok(performance.now() - start < 500);
  assert.equal(colors.c20, '#0055ff'); assert.equal(Object.keys(colors).length + skipped, count); assert.ok(skipped > 0);
});

test('a solid, an outline and a centerline made from a filled shape keep the color it is filled with', () => {
  assert.deepEqual(shownColor({ paint: 'fill', color: '#111111', colorToken: 'a', fillColor: '#222222', fillToken: 'b' }), { color: '#222222', colorToken: 'b' });
  assert.deepEqual(shownColor({ paint: 'fill', color: '#111111', colorToken: 'a', fillColor: '#222222' }), { color: '#222222' }, 'the token of another color does not come along');
  assert.deepEqual(shownColor({ paint: 'stroke', color: '#111111', colorToken: 'a', fillColor: '#222222', fillToken: 'b' }), { color: '#111111', colorToken: 'a' }); assert.deepEqual(shownColor({ paint: 'fill' }), {});
  const core = createGlyphCore(paper), disc = { name: 'disc-outline', weight: 1, layers: [{ id: 'a', paint: 'fill', fillColor: '#123456', fillToken: 'color.brand', node: { shape: 'circle', cx: 12, cy: 12, r: 5 } }] };
  for (const made of [generateSolid(disc, core), insetOutline(disc, core)]) assert.deepEqual([made.layers[0].color, made.layers[0].colorToken], ['#123456', 'color.brand']);
});
