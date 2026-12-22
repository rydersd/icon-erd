import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { libraryDocument, mergeLibrary, normalizeGlyph, parseLibrary } from '../src/library-io.js';
import { createRedrawReferenceResolver, REDRAW_REFERENCE_RUNTIME } from '../src/redraw-reference.js';
import { redrawState } from '../src/redraw-status.js';

new paper.Project();
const core = createGlyphCore(paper);
const artwork = { id: 'art', paint: 'stroke', node: { shape: 'line', x1: 4, y1: 12, x2: 20, y2: 12 } };
const reference = { layers: [{ id: 'old-art', paint: 'stroke', node: { shape: 'circle', cx: 12, cy: 12, r: 8 } }] };
const icon = (name, extra = {}) => ({ name, source: { project: 'illdraw' }, layers: [{ id: 'empty', node: { op: 'union', children: [] } }], ...extra });

test('redraw status distinguishes empty, drawn, published, and non-illdraw icons', () => {
  assert.equal(redrawState(icon('empty')), 'needs-drawing');
  assert.equal(redrawState(icon('drawn', { layers: [artwork] })), 'in-progress');
  assert.equal(redrawState(icon('published', { layers: [artwork], published: { version: 1 } })), 'published');
  assert.equal(redrawState(icon('erased later', { published: { version: 2 } })), 'published');
  for (const published of [false, null, {}, { version: 0 }]) assert.equal(redrawState(icon('no version', { published })), 'needs-drawing');
  assert.equal(redrawState({ ...icon('local'), source: { project: 'other' } }), null);
});

test('redraw references survive document flows and never enter SVG output', () => {
  const source = icon('reference-only', { redrawReference: reference });
  const normalized = normalizeGlyph(source);
  assert.deepEqual(normalized.redrawReference.layers, reference.layers);
  const merged = mergeLibrary([], [normalized]).library[0];
  const document = libraryDocument([merged]);
  assert.deepEqual(parseLibrary(JSON.stringify(document))[0].redrawReference.layers, reference.layers);
  assert.equal(core.toSVG(normalized, { mode: 'baked' }), core.toSVG({ ...normalized, redrawReference: undefined }, { mode: 'baked' }));
});

test('a malformed redraw reference is refused with its icon name', () => {
  assert.throws(() => parseLibrary(JSON.stringify(icon('broken-reference', { redrawReference: { layers: {} } }))), /broken-reference: invalid redraw reference/);
});

test('redraw reference paths stay identical and cache evaluates unchanged art once after drawing style changes', () => {
  let evaluations = 0;
  const resolveReference = createRedrawReferenceResolver((glyph, runtime) => {
    evaluations++;
    return core.resolve(glyph, runtime);
  });
  const unchangedReference = { layers: [{ id: 'old-art', paint: 'stroke', node: { shape: 'line', x1: 3, y1: 5, x2: 17, y2: 11 } }] };
  const firstRender = resolveReference(unchangedReference);
  const firstPaths = firstRender.layers.flatMap(layer => layer.parts.map(part => part.d));
  const drawing = icon('drawing', { symmetry: { mirror: 'x', rotate: 1 }, setStyle: { rounding: 3, endRounding: 3 }, weight: 6 });
  drawing.symmetry = { mirror: 'xy', rotate: 4 };
  drawing.setStyle = { rounding: 5, endRounding: 5 };
  drawing.weight = 8;
  const repeatedRender = resolveReference(unchangedReference);
  const repeatedPaths = repeatedRender.layers.flatMap(layer => layer.parts.map(part => part.d));

  assert.equal(evaluations, 1);
  assert.deepEqual(repeatedPaths, firstPaths);
  assert.deepEqual(firstRender.glyph.symmetry, { mirror: null, rotate: 1 });
  assert.equal(firstRender.glyph.setStyle, undefined);
  assert.equal(firstRender.glyph.weight, REDRAW_REFERENCE_RUNTIME.weight);
});
