import { automaticName, partMatcher, partName, partRecords, plain, sameSet } from './part-names.js';

const words = name => String(name || '').trim().split(/\s+/).filter(Boolean);
const caps = word => /^[A-Z0-9]+$/.test(word) && /[A-Z]/.test(word);
const styleOf = name => {
  const all = words(name).filter(word => !caps(word)); if (!all.length) return [];
  const lower = all.every(word => word === word.toLowerCase()), title = all.every(word => /^[A-Z][a-z0-9]*$/.test(word)), sentence = /^[A-Z][a-z0-9]*$/.test(all[0]) && all.slice(1).every(word => word === word.toLowerCase());
  return [['lower', lower], ['sentence', sentence], ['title', title]].filter(([, yes]) => yes).map(([style]) => style);
};
export function writingStyle(names) {
  const typed = (names || []).filter(name => !automaticName(name)); if (typed.length < 5) return null;
  const count = new Map(); for (const name of typed) for (const style of styleOf(name)) count.set(style, (count.get(style) || 0) + 1);
  const found = [...count].sort((a, b) => b[1] - a[1])[0]; return found && found[1] / typed.length >= .8 ? found[0] : null;
}
const allNames = glyph => partRecords(glyph).map(part => partName(glyph, part));
const typed = glyph => allNames(glyph).filter(name => !automaticName(name));
const unique = values => [...new Set(values)];
export function suggestNames(glyph, node, others) {
  const have = new Set(allNames(glyph)), out = [], same = partMatcher();
  const add = name => { if (name && !automaticName(name) && !have.has(name) && !out.includes(name) && out.length < 3) out.push(name); };
  for (const other of others || []) for (const part of partRecords(other)) if (same(node, part.node)) add(partName(other, part));
  const counts = new Map(); for (const other of others || []) if (other.group === glyph.group) for (const name of typed(other)) counts.set(name, (counts.get(name) || 0) + 1);
  for (const [name] of [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) add(name);
  return out;
}
/** the rows of Layers: every shape of a layer that has several, else the layer */
const rowParts = glyph => partRecords(glyph).filter(part => part.row);
const normalize = name => String(name).replace(/\s+/g, '').toLowerCase();
const oneOff = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, changes = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else if (++changes > 1) return false; else if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return true; };
const styled = (name, style) => {
  const make = word => caps(word) ? word : style === 'lower' ? word.toLowerCase() : style === 'title' ? word[0]?.toUpperCase() + word.slice(1).toLowerCase() : word;
  const list = words(name); if (style === 'sentence') return list.map((word, index) => caps(word) ? word : index ? word.toLowerCase() : word[0]?.toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  return list.map(make).join(' ');
};
export function oddNames(glyph, others, kept = []) {
  const same = partMatcher(), known = (others || []).map(other => ({ names: partRecords(other).map(part => ({ node: part.node, name: partName(other, part) })), set: sameSet(glyph, other) })), all = known.flatMap(({ names }) => names.map(({ name }) => name)).filter(name => !automaticName(name)), uses = new Map(), style = writingStyle(all); for (const name of all) uses.set(name, (uses.get(name) || 0) + 1);
  const skip = new Set(kept), rows = rowParts(glyph).toReversed(), result = [], names = rows.map(part => partName(glyph, part)), duplicate = new Set();
  for (const name of unique(names)) {
    const copies = rows.filter(part => partName(glyph, part) === name); if (copies.length < 2) continue;
    const insideOf = part => (part.node.children || []).map(child => child.name).filter(value => !automaticName(value));
    const chosen = copies.find(part => insideOf(part).length === 1) || copies[0];
    if (!skip.has(name)) { const inside = insideOf(chosen); result.push({ node: chosen.node, layer: glyph.layers[chosen.layer], name, proposal: inside.length === 1 ? inside[0] : null, reason: 'twice' }); }
    duplicate.add(chosen);
  }
  const hasTyped = names.some(name => !automaticName(name));
  for (const part of rows) {
    const name = partName(glyph, part); if (duplicate.has(part) || skip.has(name)) continue;
    if (automaticName(name) && hasTyped) { result.push({ node: part.node, layer: glyph.layers[part.layer], name, proposal: null, reason: 'unnamed' }); continue; }
    if (automaticName(name)) continue;
    const matches = known.flatMap(({ names, set }) => !set && plain(part.node) ? [] : names.filter(candidate => same(part.node, candidate.node)).map(candidate => candidate.name)).filter(value => !automaticName(value));
    const count = values => values.filter(value => value === name).length + (values === matches ? 1 : 0), grouped = new Map(); for (const value of matches) grouped.set(value, (grouped.get(value) || 0) + 1);
    const best = [...grouped].sort((a, b) => b[1] - a[1])[0];
    if (best && best[0] !== name && best[1] > count(matches)) { result.push({ node: part.node, layer: glyph.layers[part.layer], name, proposal: best[0], reason: 'differs' }); continue; }
    const candidates = [...uses.keys()].filter(value => value !== name && (normalize(value) === normalize(name) || name.length >= 6 && value.length >= 6 && oneOff(normalize(value), normalize(name))));
    const spelling = candidates.sort((a, b) => uses.get(b) - uses.get(a))[0];
    if (spelling && uses.get(spelling) > (uses.get(name) || 0)) { result.push({ node: part.node, layer: glyph.layers[part.layer], name, proposal: spelling, reason: 'spelling' }); continue; }
    if (style) { const proposal = styled(name, style); if (proposal !== name) result.push({ node: part.node, layer: glyph.layers[part.layer], name, proposal, reason: 'spelling' }); }
  }
  return result.sort((a, b) => rows.findIndex(part => part.node === a.node) - rows.findIndex(part => part.node === b.node));
}
