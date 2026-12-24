import test from 'node:test';
import assert from 'node:assert/strict';
import { anchorMarker } from '../src/anchor-marker.js';
import { DEFAULT_SHORTCUTS, formatShortcut, restoreShortcuts, setShortcut, shortcutFromEvent } from '../src/shortcuts.js';
import { parseLibraryArchive, libraryDocument } from '../src/library-io.js';
import { LIBRARY } from '../src/starter-library.js';
test('marker shape distinguishes rounded, sharp and disconnected points independently of selection', () => {
  const node={shape:'pen',pts:[{x:0,y:0},{x:4,y:0},{x:4,y:4,in:[0,-1],out:[1,0]}]};
  assert.equal(anchorMarker(node,0,{rounding:1,endRounding:0}),'square');
  assert.equal(anchorMarker(node,1,{rounding:1,endRounding:0}),'circle');
  assert.equal(anchorMarker(node,2,{rounding:1,endRounding:1}),'diamond');
  node.roundingAnchors=[];assert.equal(anchorMarker(node,1,{rounding:1}),'square');
  node.pts[2].out=[0,1];assert.equal(anchorMarker(node,2),'circle');
});
test('shortcut remapping rejects conflicts and matches platform modifiers', () => {
  assert.equal(DEFAULT_SHORTCUTS.direct,'A');
  const remapped=setShortcut(DEFAULT_SHORTCUTS,'select','x');assert.equal(remapped.select,'X');
  assert.throws(()=>setShortcut(remapped,'pen','X'),/already assigned/);
  assert.equal(shortcutFromEvent({key:'z',metaKey:true,shiftKey:true}),'Mod+Shift+Z');
  assert.equal(shortcutFromEvent({key:'z',ctrlKey:true,shiftKey:true}),'Mod+Shift+Z');
  assert.equal(shortcutFromEvent({key:'Backspace'}),'Delete');
});
test('shortcut display formatting uses platform conventions', () => {
  assert.equal(formatShortcut('Mod+Shift+Z', 'mac'), '⇧⌘Z');
  assert.equal(formatShortcut('Mod+Shift+Z', 'other'), 'Ctrl+Shift+Z');
  assert.equal(formatShortcut('Mod+D', 'mac'), '⌘D');
  assert.equal(formatShortcut('Mod+D', 'other'), 'Ctrl+D');
  assert.equal(formatShortcut('Delete', 'mac'), '⌫');
  assert.equal(formatShortcut('Delete', 'other'), 'Delete');
  assert.equal(formatShortcut('Alt+E', 'mac'), '⌥E');
  assert.equal(formatShortcut('Alt+E', 'other'), 'Alt+E');
  assert.equal(formatShortcut('V', 'mac'), 'V');
});
test('shortcut migration preserves a legacy Mod+L assignment', () => {
  const restored=restoreShortcuts({duplicate:'Mod+L'});
  assert.equal(restored.duplicate,'Mod+L');
  assert.equal(restored.libraryPlace,'Mod+Alt+L');
  // A stored Mod+Alt+L elsewhere keeps its owner; the library place falls back.
  assert.equal(restoreShortcuts({duplicate:'Mod+Alt+L'}).libraryPlace,'Mod+Shift+L');
});
test('library place defaults to Mod+Alt+L and Option combinations read the physical key', () => {
  // Owner ruling 2026-11-03: Cmd+L belongs to the browser address bar; use Cmd+Option+L.
  assert.equal(DEFAULT_SHORTCUTS.libraryPlace,'Mod+Alt+L');
  // On a Mac, Option changes event.key (Option+L types "¬"); the shortcut follows event.code.
  assert.equal(shortcutFromEvent({key:'¬',code:'KeyL',metaKey:true,altKey:true}),'Mod+Alt+L');
  assert.equal(shortcutFromEvent({key:'l',code:'KeyL',ctrlKey:true,altKey:true}),'Mod+Alt+L');
  assert.equal(shortcutFromEvent({key:'º',code:'Digit0',altKey:true}),'Alt+0');
  assert.equal(shortcutFromEvent({key:'z',code:'KeyY',metaKey:true}),'Mod+Z');
});
test('export sheet defaults to Mod+Alt+E, reads the physical key, and keeps other stored shortcuts on conflict', () => {
  assert.equal(DEFAULT_SHORTCUTS.exportSheet,'Mod+Alt+E');
  assert.equal(shortcutFromEvent({key:'´',code:'KeyE',metaKey:true,altKey:true}),'Mod+Alt+E');
  const restored=restoreShortcuts({duplicate:'Mod+Alt+E',direct:'X',exportSheet:'Mod+Alt+E'});
  assert.equal(restored.duplicate,'Mod+Alt+E');
  assert.equal(restored.direct,'X');
  assert.equal(restored.exportSheet,'Mod+Shift+E');
});
test('editable archives carry reset baselines and reject malformed originals atomically', () => {
  const original=structuredClone(LIBRARY[0]),edited=structuredClone(original);edited.weight=3;
  const text=JSON.stringify(libraryDocument([edited],'one',new Map([[original.name,original]])));
  const archive=parseLibraryArchive(text);assert.equal(archive.glyphs[0].weight,3);assert.equal(archive.originals.get(original.name).weight,original.weight);
  const invalid=JSON.parse(text);invalid.originals[0].name='foreign';assert.throws(()=>parseLibraryArchive(JSON.stringify(invalid)),/Invalid original/);
});
