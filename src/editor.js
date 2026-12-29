import {createFusionDialog} from './fusion-dialog.js';
import {fusionTarget,fusionGroups} from './proximity-fusion.js';
import {createShapeCenterline,centerlineSource} from './shape-centerline.js';
import {actionIcon} from './action-icons.js';
import {componentTarget,createSelectedComponent} from './component-creation.js';
import {cleanImportedLibrary,auditDerivedFills} from './import-cleanup.js';
import {compareMasks,svgMask} from './inset-conversion.js';
import {createGuidedRepair} from './guided-repair.js';
import {exampleState,learnedInset,geometryIdentity,contentHashes} from './reconstruction-records.js';
import {strokeWeight,libraryStyle,layerStyleGlyph,customizedLayer,customizedIcon} from './stroke-weight.js';
import {createInsetReview} from './inset-review.js';
import {gradientSVG,referenceSVG} from './app-icon-paint.js';
import {createAppIconStudio} from './app-icon-studio.js';
import {mountNumericScrub} from './numeric-scrub.js';
import { formsIn, findSharedForms, linkSharedForms, publishSharedForms, remapSharedForms, collectComponents, projectComponents, makeComponent } from './shared-forms.js';
import { mountControlTooltips } from './control-tooltips.js';
import { createGlyphCore } from './glyph-core.js';
import { LIBRARY } from './starter-library.js';
import { uiSVG } from './ui-icons.js';
import { parseLibraryArchive, mergeLibrary, libraryDocument, normalizeGlyph } from './library-io.js';
import { suggestedGroup, iconGroup } from './icon-organization.js';
import { libraryZIP, readLibraryZIP } from './library-zip.js';
import { mountAppearance } from './appearance.js';
import { createStorage } from './storage.js';
import { TWIST_START, VIEW_MOVE_THRESHOLD, createTouchRules, pinchView, turned, twistOf } from './touch-gestures.js';
import { HOLD, TENTH, createDrawLayout, snapDots } from './draw-layout.js';
import { penPath } from './pen-slice.js';
import { between, edgeCount, edgeEnds, edgeLine, extend, makeParallel, makeSquare, pulledWith, pullsAt, slideWith, withoutEdges } from './edges.js';
import { itemsOf, objectPath, ownLayers, pinOrigin, listsItems, locate } from './layer-objects.js';
import { alignMoves } from './align.js';
import { GRAB_REACH, nearestTarget, reversePath } from './pen-target.js';
import { isLinked, isSmooth, makeCorner, makeSmooth, overAnchor, setArm, sidesOf, tenths, turnArm } from './point-kind.js';
import { pointReadout, rotationText } from './point-readout.js';
import { createMirrorLine, lineDirection, lineEnds } from './mirror-line.js';
import { itemMirror, legacySymmetry, localAxis, unevenScale } from './own-mirror.js';
import { LIMITS, addModifier as addStackModifier, bodyOf, copiesIn, isStack, moveModifier as moveStackModifier, removeModifier as removeStackModifier, stackOf, tidyStacks, whyFull } from './modifier-stack.js';
import { canFlatten, createFlattener } from './flatten.js';

import paper from 'paper';
import { downloadBlob, svgToPNG } from './downloads.js';
import { TEMPLATES, DEFAULT_SHAPES, PRIMARY_TOOLS, MORE_TOOLS } from './templates.js';
import { ID, mul, ap, apv, inv } from './affine.js';
import { regularEllipse } from './regular-shape.js';
import { mergeNearbyAnchors, previewNearbyAnchors } from './anchor-merge.js';
import { cleanupDrawingAnchors } from './corner-cleanup.js';
import {TOKEN_FIELDS,numberTokens,tokenStyle,validateLibraryProperties,linkedLibraryProperties} from './library-tokens.js';
import {DEFAULT_OUTPUT,OUTPUT_PROFILES,paintColors,validateOutput} from './library-output.js';
import {atSize,pointSize,validateDesignspace} from './designspace.js';
import {generateSolid,reviewSolid,solidName,sourceSignature} from './solid-variants.js';
import {variantSource,variantGlyphs,iconProblems} from './variant-export.js';
import { mergeAnchorCorners } from './anchor-corner.js';
import { anchorMarker } from './anchor-marker.js';
import { applyTokenColors, colorTokenNames, colorTokens, COLOR_FIELDS, cssTokenName, missingColorTokens } from './color-tokens.js';
import { colorParts, filled, outlined, setColorPart, twoColors } from './layer-colors.js';
import { roundableAnchor, sharpAnchors } from './anchor-rounding.js';
import { clearOwn, cornerLook, cutBack, endLook, exceptionsOf, iconCorner, iconEnds, joinOf, setIconCorner, setIconEnds, setOwn } from './corner-treatment.js';
import { pathEnclosedBy } from './selection-region.js';
import { DEFAULT_SHORTCUTS, SHORTCUT_ACTIONS, formatShortcut, restoreShortcuts, setShortcut, shortcutFromEvent } from './shortcuts.js';
import { inspectGeometry } from './geometry-inspection.js';
import { OPERAND_KEYS, isCutter, isUnion, operationOf, setGroupOperation, setOperation, OPERATIONS } from './boolean-ops.js';
import { arrayMatrices, changeArray, newArray, roomySpacing, ownCopy, placeArray, translateNode as translateRecipe } from './array.js';
import { linkCopies } from './link-copies.js';
import { evenWave, isWave } from './even-wave.js';
import { changePulses, hasPulses, isLine, newPulses, pulsesAt, pulsing } from './pulses.js';
import { closesAt, fitStroke, recognize, smoothJoin } from './freehand.js';
import { reshape } from './reshape.js';
import { createPositioner } from './shape-position.js';
import { RADIUS as ERASER, createEraser } from './erase.js';
import { addEmptyGroup, canDropInto, duplicateRow, removeRow, dropInto, dropOut, booleanOff, booleanOn, canSeparate, groupObjects, layerRows, leafRows, moveRow, renameRow, toggleRow, ungroupLayers } from './layer-groups.js';
import { ensureLayerNames, canMoveTreeItem, moveTreeItem, useAsCutter } from './layer-tree.js';
import { automaticName, partName, partRecords, shareName, takeNames } from './part-names.js';
import { oddNames, suggestNames } from './name-suggestions.js';
import { shapeLayers } from './pasted-picture.js';
import { createRedrawReferenceResolver, REDRAW_REFERENCE_RUNTIME } from './redraw-reference.js';
import { iconOf, knowDrawings, onNewDrawing } from './drawing-store.js';
import { MOST_FRAMES, addFrame, inbetween, keyframes, moveFrame, removeFrame, samePulses, setAnimated, setTiming, showFrame, still, switches, wholeDrawing } from './icon-animation.js';
import { createAppSync } from './app-sync.js';
import { createIconSheet } from './icon-sheet.js';
import { inText, isSmall, smallName } from './small-icon.js';
import { copiedLayers, layersFromOriginal, pastedLayers } from './start-from.js';
import { createKeyframeStrip } from './keyframe-strip.js';
import { carryVariants, keepWork, saveVariant, shownVariants, showVariant, slotCount, withDrawings } from './icon-variants.js';
import { createVariantStrip } from './variant-strip.js';
import { isDrawn, redrawState, redrawStateLabel } from './redraw-status.js';
export function mountEditor(root) {
const project = new paper.Project();
const abort = new AbortController();
let disposed = false;
// Optical size checked with an empty field: wait for a curve without recording a library change.
let opticalPending=false;
let guidedRepair=null,repairContext=null;
const listen = (target, event, handler, options = {}) => target.addEventListener(event, handler, { ...options, signal: abort.signal });
const core = createGlyphCore(paper);
const controlTooltips = mountControlTooltips(root, listen);
mountNumericScrub(root, listen);
const $ = id => root.querySelector(`#${id}`);
const SVGNS = 'http://www.w3.org/2000/svg';
const clone = o => JSON.parse(JSON.stringify(o));
const r4 = v => Math.round(v * 10000) / 10000;

// ---------- independent editor chrome (not part of the user's icon library) ----------
const uiName = name => name;
function uiIcon(name) { const full = uiName(name); return `<span class="ui-icon" data-ui="${full}" aria-hidden="true">${uiSVG(full)}</span>`; }
/** repaint chrome icons — all, or only those drawn from one glyph (live while that glyph is being edited) */
function paintUI(full) { root.querySelectorAll(full ? `.ui-icon[data-ui="${full}"]` : '.ui-icon[data-ui]').forEach(e => { e.innerHTML = uiSVG(e.dataset.ui); }); }
function decorate() {
  root.querySelectorAll('[data-icon-ui]').forEach(b => {
    if (b.querySelector(':scope > .ui-icon')) return;
    const label = b.textContent.trim(); b.textContent = '';
    b.insertAdjacentHTML('beforeend', uiIcon(b.dataset.iconUi));
    if (label) { const sp = document.createElement('span'); sp.textContent = label; b.appendChild(sp); }
  });
}

// ---------- state ----------
const S = {
  // S.lib slots are replaced, never mutated in place, so the library originals in LIBRARY stay pristine (Revert)
  lib: LIBRARY.slice(), cur: 0, glyph: null,
  sel: [], // [{l, p:null|[...]}]
  snap: 0.1, lines: false, view: { x: -1, y: -1, s: 26 },
  components: new Map(), proximityMerge: false,
  libraryProperties: null,
  gridStep: null,
  show: { grid: true, safe: true, artboard: true, guides: true, keylines: true, forms: false, original: false, cutters: false, points: true, anchorNumbers: false, anchorValues: true },
  iso: null, // isolated object {l, p:null|[...]}; everything else dims and stops taking clicks
  sourceAnchor: null,
  selectedAnchors: [],
  anchor: null, // index of the selected anchor on the selected pen path
  tool: 'select', drawShape: 'pen', hmode: 'shape', lockAspect: true,
  areaMode: 'marquee', areaScope: 'anchors',
  rt: { weight: 1.2, cap: 'round', join: 'round', hint: false, rtl: false },
  undo: [], redo: [], iconHistories: {}, resolved: [],
  modifier: null,
};
try {
  const labels = JSON.parse(localStorage.getItem('gw-anchor-labels') || '{}');
  for (const key of ['anchorNumbers', 'anchorValues']) if (typeof labels[key] === 'boolean') S.show[key] = labels[key];
} catch {}
let penDraft = null; // { s } while the pen is placing anchors
let areaPolygon = null;
let appStudio=null;
let editAsDataOpen = false;
let editAsDataFocus = null;
try { const scope=localStorage.getItem('gw-area-scope');if(['anchors','objects'].includes(scope))S.areaScope=scope; }catch{}
try { const mode=localStorage.getItem('gw-area-mode');if(['marquee','lasso','polygon'].includes(mode))S.areaMode=mode; }catch{}
function idx(name) { return S.lib.findIndex(g => g.name === name); }

// ---------- node addressing ----------
const layerOf = s => S.glyph.layers[s.l];
function getNode(s) { if (!s || s.p === null) return null; let n = layerOf(s).node; for (const i of s.p) { if (!n || !n.children) return null; n = n.children[i]; } return n; }
function getParent(s) { if (!s || s.p === null || !s.p.length) return null; return getNode({ l: s.l, p: s.p.slice(0, -1) }); }
function ancestorsOf(s) { const out = []; for (let k = 0; k < s.p.length; k++) out.push(getNode({ l: s.l, p: s.p.slice(0, k) })); return out; }
const same = (a, b) => a.l === b.l && JSON.stringify(a.p) === JSON.stringify(b.p);
/** selected itself, or with its group or layer */
const inSelection = f => S.sel.some(s => s.l === f.l && (s.p === null || prefixOf(s.p, f.p)));
const isSel = s => S.sel.some(x => same(x, s));
const primarySel = () => S.sel[S.sel.length - 1] || null;
const prefixOf = (a, b) => a.length <= b.length && a.every((v, i) => v === b[i]);
/** is node (l, p) inside the isolated object (or is nothing isolated) */
const inIso = (l, p) => !S.iso || (l === S.iso.l && (S.iso.p === null || prefixOf(S.iso.p, p || [])));
/** is node (l, p) the selection or inside it */
const selCovers = (l, p) => S.sel.some(s => s.l === l && (s.p === null || prefixOf(s.p, p)));

// ---------- 2D affine helpers ([a,b,c,d,tx,ty]: x' = a x + c y + tx, y' = b x + d y + ty) ----------
function parentMatrix(s) { let M = ID; for (const a of ancestorsOf(s)) M = mul(M, core.nodeMatrix(a)); return M; }
function fullMatrix(s) { return mul(parentMatrix(s), core.nodeMatrix(getNode(s))); }

// ---------- saving: every committed glyph is autosaved to IndexedDB (only glyphs that differ from the library) ----------
const ORIG = new Map(LIBRARY.map(g => [g.name, clone(g)])); // Shipped and imported baselines; edits never mutate them.
const SHIPPED = new Map(LIBRARY.map(g => [g.name, g]));
const EDITS = new Map(); // name -> { name, glyph, thumb, savedAt } as stored
const savedAt = new Map();
const pathKey = part => `${part.layer}:${part.path.join('.')}`;
const savedJSON = key => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } };
const savedNames = key => { const value = savedJSON(key); return value && typeof value === 'object' ? value : {}; };
const writeNames = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
let carriedNames = savedNames('gw-carried-names'), keptNames = savedNames('gw-kept-names');
const carried = (glyph, name, part) => (carriedNames[glyph?.name] || []).some(entry => entry.name === name && (!part || entry.path === pathKey(part)));
function forgetCarried(glyph, row, name) {
  const key = glyph.name, path = `${row.l}:${(row.p || []).join('.')}`, kept = (carriedNames[key] || []).filter(entry => entry.name !== name || entry.path !== path);
  if (kept.length) carriedNames[key] = kept; else delete carriedNames[key]; writeNames('gw-carried-names', carriedNames);
}
/** the parts that got a name from another icon; `name`: only that one */
function rememberCarried(before, after, name = null) {
  const old = new Map(partRecords(before).map(part => [pathKey(part), partName(before, part)])), records = partRecords(after), list = carriedNames[after.name] || [];
  for (const part of records) { const path = pathKey(part), now = partName(after, part); if (old.get(path) !== now && (name === null || now === name) && !list.some(entry => entry.name === now && entry.path === path)) list.push({ name: now, path }); }
  if (list.length) carriedNames[after.name] = list; writeNames('gw-carried-names', carriedNames);
}
const peerIcons = () => S.lib.filter((_, index) => index !== S.cur).toSorted((a, b) => (savedAt.get(b.name) || 0) - (savedAt.get(a.name) || 0));
let oddOf = null, oddSnapshot = null, oddCache = [], oddTimer = 0;
/** The names to look at. They are worked out a moment after a change, so that no edit waits for them; `now`: at once. */
function currentOddNames(now = false) {
  const snapshot = JSON.stringify(S.glyph); if (oddOf === S.glyph && snapshot === oddSnapshot) return oddCache;
  if (!now) { clearTimeout(oddTimer); oddTimer = setTimeout(() => { if (!S.glyph || !drawLayout?.on) return; const had = oddCache.length; if (currentOddNames(true).length !== had) drawLayout.layers(); }, 120); return oddCache; }
  clearTimeout(oddTimer); oddOf = S.glyph; oddSnapshot = snapshot; return oddCache = oddNames(S.glyph, peerIcons(), new Set(keptNames[S.glyph.name] || []));
}
function forgetOddNames() { oddOf = null; oddCache = []; }
/** an icon with a new name keeps what is known about its names */
function moveNames(from, to) { for (const [key, all] of [['gw-carried-names', carriedNames], ['gw-kept-names', keptNames]]) if (all[from]) { all[to] = all[from]; delete all[from]; writeNames(key, all); } }
const DB = createStorage();
const pendingSave = new Set();
const deletedIcons = new Set();
const librarySelection = new Set();
let librarySelectionAnchor = null;
let libraryTrash = [];
const deletedSelection = new Set();
let reviewingDeleted = false;
let libraryDeleteBusy = false;
let libraryResetBackup = null;
let organizationBackup = null;
const collapsedGroups = new Set();
try { for (const group of JSON.parse(localStorage.getItem('gw-collapsed-groups') || '[]')) collapsedGroups.add(group); } catch {}
let saveTimer = null;
let appSync = null; // only inside the app; see app-sync.js
if (globalThis.iconApp?.name) root.querySelector('h1').firstChild.data = `${globalThis.iconApp.name} `;
let iconSheet = null; // what a hold on an icon offers; see icon-sheet.js
let keyframeStrip = null, playing = null, moment = false; // the keyframes under the variants; see keyframe-strip.js
let variantStrip = null; // the variants under the drawing; see variant-strip.js
let drawLayout = null; // the iPad draw layout; see draw-layout.js
let copiedIcon = null, copyGeneration = 0, copyIgnored = 0;
const copyAnswered = new Map();
function answerCopiedHere() { if (copiedIcon && S.glyph?.name !== copiedIcon.name) copyAnswered.set(S.glyph.name, copyGeneration); }
let gesture = null; // the press that owns the canvas; see beginGesture
function isEdited(g) { const o = ORIG.get(g.name); return !o || JSON.stringify(o) !== JSON.stringify(g); }
function setSaveState(state, detail) {
  if (state === 'saved') appSync?.check();
  const el = $('saveState'); el.dataset.state = state;
  const n = S.lib.filter(isEdited).length, edited = n ? ` · ${n} edited` : '';
  if(guidedRepair?.active && state==='saved')state='draft';
  el.dataset.state=state;
  el.textContent = state === 'draft' ? 'Repair draft · library unchanged' : state === 'saved' ? 'Saved' + edited : state === 'saving' ? 'Saving…' : state === 'unsaved' ? 'Unsaved changes'
    : state === 'nostore' ? 'Not saving: browser storage unavailable — use Export' : 'Save failed — use Export';
  drawLayout?.save(['draft', 'saved', 'saving', 'unsaved'].includes(state) ? '' : 'Not saved');
  el.title = state === 'saved' ? 'Every edit is kept in this browser (IndexedDB) and survives a reload. Export to move them elsewhere.' : (detail ? String(detail.message || detail) : '');
}
function thumbFor(g) {
  g = standing(g);
  try { return core.toSVG(g, g === S.glyph && S.resolved.length ? { size: 24, resolved: S.resolved } : { size: 24 }); } catch (e) { return ''; }
}
function queueSave(name) {
  if (!name) return;
  const alreadyPending = pendingSave.size > 0;
  pendingSave.add(name); if (!alreadyPending) setSaveState('unsaved');
  clearTimeout(saveTimer); saveTimer = setTimeout(flushSaves, 300);
}
async function flushSaves() {
  clearTimeout(saveTimer);
  if (!pendingSave.size) return;
  if (!DB.db) { setSaveState('nostore', DB.failed); return; }
  const names = [...pendingSave]; pendingSave.clear();
  setSaveState('saving');
  const recs = names.map(n => { const g = S.lib[idx(n)]; return g && (!SHIPPED.has(n) || JSON.stringify(ORIG.get(n)) !== JSON.stringify(SHIPPED.get(n)) || isEdited(g)) ? { name: n, glyph: clone(g), original: ORIG.has(n) ? clone(ORIG.get(n)) : null, thumb: thumbFor(g), savedAt: Date.now() } : deletedIcons.has(n) ? { name:n, deleted:true, savedAt:Date.now() } : { name: n, del: true }; });
  try {
    await DB.run('readwrite', st => { let last; for (const r of recs) last = r.del ? st.delete(r.name) : st.put(r); return last; });
    if (disposed) { DB.db?.close(); return; }
  for (const r of recs) { if (r.del) { EDITS.delete(r.name); savedAt.delete(r.name); } else { EDITS.set(r.name, r); savedAt.set(r.name, r.savedAt || Date.now()); } }
    if (!pendingSave.size) { try { localStorage.removeItem('gw-open-pending-glyph'); localStorage.removeItem('gw-open-pending-components'); localStorage.removeItem('gw-open-pending-set-style'); } catch {} }
    setSaveState(pendingSave.size ? 'unsaved' : 'saved');
  } catch (e) { names.forEach(n => pendingSave.add(n)); setSaveState('error', e); }
  names.forEach(updateLibItem); updateGlyphTags();
}
async function loadSaved() {
  DB.db = await Promise.race([DB.open(), new Promise(r => setTimeout(() => r(null), 3000))]);
  if (!DB.db) { setSaveState('nostore', DB.failed); return; }
  if (disposed) { DB.db?.close(); return; }
  let recs = [];
  try { recs = await DB.run('readonly', st => st.getAll()) || []; } catch (e) { setSaveState('error', e); return; }
  if (disposed) { DB.db?.close(); return; }
  try { knowDrawings(await DB.run('readonly', st => st.getAll(IDBKeyRange.bound('variant-', 'variant-\uffff')), 'snapshots') || []); } catch (e) { setSaveState('error', e); }
  if (disposed) { DB.db?.close(); return; }
  for (const r of recs) {
    if (r?.deleted) { deletedIcons.add(r.name); const at = idx(r.name); if(at >= 0)S.lib.splice(at,1); EDITS.set(r.name,r); savedAt.set(r.name, r.savedAt || 0); continue; }
    if (!r || !r.glyph || !Array.isArray(r.glyph.layers)) continue;
    if (r.original) { try { ORIG.set(r.name, normalizeGlyph(r.original)); } catch {} }
    const i = idx(r.name); if (i >= 0) S.lib[i] = r.glyph; else S.lib.push(r.glyph);
    EDITS.set(r.name, r); savedAt.set(r.name, r.savedAt || 0);
  }

  try { const definitions = await DB.run('readonly', store=>store.get('component-definitions'), 'snapshots'); if (definitions?.components) { S.components = new Map(definitions.components.map(c=>[c.id,c])); projectComponents(S.lib,S.components,core); } } catch {}
  try { const saved = await DB.run('readonly', store=>store.get('edit-history'), 'snapshots'); if (saved) { S.undo = saved.undo || []; S.redo = saved.redo || []; S.iconHistories = saved.iconHistories || {}; } } catch {}
  try { libraryTrash = (await DB.run('readonly', store=>store.get('library-trash'), 'snapshots'))?.entries || []; syncLibrarySelection(); } catch {}
  try { organizationBackup = await DB.run('readonly', store=>store.get('library-organization'), 'snapshots'); $('undoOrganizationBtn').disabled = !organizationBackup; } catch {}
  try { libraryResetBackup = await DB.run('readonly', store => store.get('library-reset'), 'snapshots'); $('undoLibraryResetBtn').disabled = !libraryResetBackup; } catch {}
  if (!disposed) setSaveState('saved');
}
listen(window, 'pagehide', () => { if (pendingSave.size) flushSaves(); });
listen(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden' && pendingSave.size) flushSaves(); });

// ---------- history ----------
let lastSnap = null;
let scrubbingIcon = false;
function iconTimeline(name = S.glyph?.name, current = lastSnap || JSON.stringify(S.glyph)) {
  if (!name) return { states: [], position: 0 };
  if (!Object.hasOwn(S.iconHistories,name)) {
    const previous = S.undo.filter(entry => entry.glyph && (entry.name || JSON.parse(entry.glyph).name) === name).map(entry => entry.glyph);
    const later = S.redo.slice().reverse().filter(entry => entry.glyph && (entry.name || JSON.parse(entry.glyph).name) === name).map(entry => entry.glyph);
    const past = [...previous, current].filter((state,i,all) => i === 0 || state !== all[i-1]);
    const states = [...past, ...later].filter((state,i,all) => i === 0 || state !== all[i-1]);
    Object.defineProperty(S.iconHistories,name,{value:{states,position:past.length-1},writable:true,enumerable:true,configurable:true});
  }
  return S.iconHistories[name];
}
function alignIconTimeline() {
  const timeline = iconTimeline();
  if (timeline.states[timeline.position] === lastSnap) return;
  const found = timeline.states.lastIndexOf(lastSnap);
  if (found >= 0) timeline.position = found;
  else {
    timeline.states = timeline.states.slice(0,timeline.position+1);
    timeline.states.push(lastSnap); timeline.position = timeline.states.length-1;
  }
}
function scrubIconHistory(position) {
  const timeline = iconTimeline(), snapshot = timeline.states[position];
  if (!snapshot || position === timeline.position) return;
  scrubbingIcon = true;
  try {
    S.glyph = carryVariants(JSON.parse(snapshot), S.glyph);
    timeline.position = position;
    // A restore is a normal publication: shared geometry propagates, unrelated icons do not revert.
    commit(); if (S.glyph.variants) timeline.states[position] = lastSnap;
    pruneSel(); S.rt.weight = strokeWeight(S.glyph);
    renderAll(); saveHistory(); updateHistoryBtns();
  } finally { scrubbingIcon = false; }
}
function saveHistory() {
  if(guidedRepair?.active)return;
  if (!DB.db) return;
  S.components = collectComponents(S.lib,core); renderComponents();
  const snapshot = { id: 'edit-history', undo: clone(S.undo), redo: clone(S.redo), iconHistories: clone(S.iconHistories) };
  DB.run('readwrite', (store)=>{ store.put({id:'component-definitions',components:[...S.components.values()].map(clone)}); return store.put(snapshot); }, 'snapshots').catch(error=>status(`Undo history could not be saved: ${error.message}`,true));
}
function commit(peerHistory = [], libraryBefore) {
  if (gesture?.deferred && !peerHistory.length && libraryBefore === undefined) { gesture.unpublished = true; return; }
  publish(peerHistory, libraryBefore);
  if (gesture) gesture.start = gestureState();
}
/** The host's colors are a palette only; linked library tokens remain the source of artwork updates. */
let appColors = { colors: {}, skipped: 0 };
const linkedColors = () => colorTokens(S.libraryProperties?.source?.document);
const libraryColors = () => S.libraryProperties?.source ? linkedColors() : appColors;
const tokenColored = glyph => applyTokenColors(glyph, linkedColors().colors);
function publish(peerHistory, libraryBefore) {
  S.glyph = samePulses(S.glyph); tidyStacks(S.glyph);
  if (penDraft) penDraft.turned = false;
  if (S.glyph.symmetry?.oneSided && !S.glyph.symmetry.off && !core.oneSide(S.glyph.symmetry)) core.stopOneSided(S.glyph); // it became another symmetry
  if(guidedRepair?.active){ensureLayerNames(S.glyph);guidedRepair.recordCommit();updateHistoryBtns();return;}
  if(S.libraryProperties)S.glyph.setStyle=libraryStyle(S.glyph,tokenStyle(S.libraryProperties));
  if(S.libraryProperties?.output)S.glyph.output=clone(S.libraryProperties.output);
  if(S.glyph.solidReview)S.glyph.solidReview.stale=S.glyph.solidReview.sourceSignature!==sourceSignature(S.glyph,core);
  ensureLayerNames(S.glyph);
  if (JSON.stringify(S.glyph) === lastSnap && !peerHistory.length && libraryBefore===undefined) return;
  answerCopiedHere();
  const before = lastSnap ? JSON.parse(lastSnap) : clone(S.glyph);
  keepWork(before, S.glyph);
  const timeline = iconTimeline(before.name, lastSnap || JSON.stringify(before));
  if (before.name !== S.glyph.name) {
    Object.defineProperty(S.iconHistories,S.glyph.name,{value:timeline,writable:true,enumerable:true,configurable:true});
    delete S.iconHistories[before.name];
  }
  if (!scrubbingIcon && JSON.stringify(S.glyph)!==lastSnap) {
    timeline.states = timeline.states.slice(0,timeline.position+1);
    timeline.states.push(JSON.stringify(S.glyph));
    if (timeline.states.length > 301) timeline.states.shift();
    timeline.position = timeline.states.length-1;
  }
  // Peers are immutable library slots outside this publication boundary.
  const peers = publishSharedForms(S.glyph, before, S.lib.filter((_,i)=>i!==S.cur), core);
  for(const previous of peers){const peer=S.lib[idx(previous.name)];if(peer?.solidReview)peer.solidReview={...peer.solidReview,stale:peer.solidReview.sourceSignature!==sourceSignature(peer,core)};}
  if(S.glyph.solidReview)S.glyph.solidReview.stale=S.glyph.solidReview.sourceSignature!==sourceSignature(S.glyph,core);
  const history = new Map([...peers,...peerHistory].map(g=>[g.name,g]));
  if (lastSnap) { S.undo.push({name:S.glyph.name,glyph:lastSnap, peers:[...history.values()],...(libraryBefore!==undefined?{libraryProperties:clone(libraryBefore)}:{})}); if (S.undo.length > 300) S.undo.shift(); }
  S.redo = []; lastSnap = JSON.stringify(S.glyph); storeCurrent();
  for(const name of history.keys()){queueSave(name);updateLibItem(name);}
  journalSharedChanges([...history.keys()]);
  updateLibItem(S.glyph.name);applyLibFilter();saveHistory(); updateHistoryBtns();
}
function journalSharedChanges(names) {
  if(!names.length)return;
  try {
    const old=JSON.parse(localStorage.getItem('gw-open-pending-components') || '[]');
    const journal=new Map(old.map(g=>[g.name,g]));
    for(const name of [...names,S.glyph.name]){const g=S.lib[idx(name)];if(g)journal.set(name,g);}
    localStorage.setItem('gw-open-pending-components',JSON.stringify([...journal.values()]));
  } catch {}
}
/** write the working glyph back into its library slot and autosave it (a rename also clears the old name's record) */
function storeCurrent() {
  const prev = S.lib[S.cur] && S.lib[S.cur].name;
  S.lib[S.cur] = clone(S.glyph);
  // A synchronous single-glyph journal protects the last edit if reload beats the IDB debounce.
  try { localStorage.setItem('gw-open-pending-glyph', JSON.stringify(S.glyph)); } catch {}
  if (prev && prev !== S.glyph.name) {
    moveNames(prev, S.glyph.name);
    if (ORIG.has(prev)) { ORIG.set(S.glyph.name, { ...clone(ORIG.get(prev)), name: S.glyph.name }); ORIG.delete(prev); }
    queueSave(prev); renderLibrary(); }
  if (!prev) renderLibrary();
  queueSave(S.glyph.name);
}
function restoreHistory(from,to) {
  if(guidedRepair?.active){guidedRepair.history(from===S.redo);updateHistoryBtns();return;}
  if(!from.length)return;
  if(insetApplyActive)return;
  const choosePoints=keepPoints();penDraft=null;
  const entry=from[from.length-1];
  if(entry.kind==='library-icon'){restoreLibraryIconHistory(from,to).catch(error=>status(error.message,true));return;}
  if(entry.kind==='library-properties') {
    from.pop();to.push({kind:'library-properties',libraryProperties:clone(S.libraryProperties)});
    S.libraryProperties=clone(entry.libraryProperties);saveLibraryProperties();
    const style=S.libraryProperties ? tokenStyle(S.libraryProperties) : {thickness:null,rounding:0,endRounding:0};
    for(const glyph of S.lib){glyph.setStyle=libraryStyle(glyph,style);if(S.libraryProperties?.output)glyph.output=clone(S.libraryProperties.output);else delete glyph.output;queueSave(glyph.name);}
    S.lib=S.lib.map(tokenColored);S.glyph=tokenColored(S.glyph);
    S.glyph.setStyle=libraryStyle(S.glyph,style);if(S.libraryProperties?.output)S.glyph.output=clone(S.libraryProperties.output);else delete S.glyph.output;lastSnap=JSON.stringify(S.glyph);S.rt.weight=strokeWeight(S.glyph);
    renderAll();renderLibrary();saveHistory();updateHistoryBtns();return;
  }
  const target = idx(entry.name || JSON.parse(entry.glyph).name);
  if (target < 0) { status('This edit belongs to an icon outside the current library. Restore its checkpoint first.',true); return; }
  from.pop();
  if (S.cur !== target) loadGlyph(target);
  to.push({name:JSON.parse(entry.glyph).name,glyph:lastSnap,peers:entry.peers.map(g=>S.lib[idx(g.name)]).filter(Boolean).map(clone),...(Object.hasOwn(entry,'libraryProperties')?{libraryProperties:clone(S.libraryProperties)}:{})});
  if(Object.hasOwn(entry,'libraryProperties')){S.libraryProperties=clone(entry.libraryProperties);saveLibraryProperties();}
  for(const peer of entry.peers){const at=idx(peer.name);if(at>=0){S.lib[at]=tokenColored(clone(peer));queueSave(peer.name);updateLibItem(peer.name);}}
  const oldWeight=strokeWeight(S.glyph);
  S.glyph=tokenColored(JSON.parse(entry.glyph));if(S.libraryProperties)S.glyph.setStyle=libraryStyle(S.glyph,tokenStyle(S.libraryProperties));if(S.libraryProperties?.output)S.glyph.output=clone(S.libraryProperties.output);lastSnap=JSON.stringify(S.glyph);storeCurrent();
  if(S.glyph.strokeCap)S.rt.cap=S.glyph.strokeCap;if(S.glyph.strokeJoin)S.rt.join=S.glyph.strokeJoin;
  const restoredWeight=strokeWeight(S.glyph);
  if(oldWeight!==restoredWeight)S.rt.weight=restoredWeight;
  journalSharedChanges(entry.peers.map(g=>g.name));
  alignIconTimeline();pruneSel();choosePoints();renderAll();markCurrent();saveHistory();updateHistoryBtns();
}
function undo() {stepHistory(S.undo,S.redo);}
function redo() {stepHistory(S.redo,S.undo);}
function stepHistory(from,to) {
  if (gesture?.deferred) cancelGesture();
  restoreHistory(from,to);
  if (gesture) gesture.start = gestureState(); // a mouse drag carries on from the restored icon
}
async function restoreLibraryIconHistory(from,to) {
  insetApplyActive=true;
  try {
    const libraryBefore=S.lib,expectedEntry=from.at(-1);
    await flushSaves();if(pendingSave.size)throw Error('Save current edits before restoring an outline variant.');
    if(S.lib!==libraryBefore || (from!==S.undo&&from!==S.redo) || from.at(-1)!==expectedEntry)throw Error('Library changed before the outline history action could finish.');
    const entry=from.at(-1),at=idx(entry.name),current=S.glyph.name;
    const inverse={kind:'library-icon',name:entry.name,sourceName:entry.sourceName,glyph:at>=0?clone(S.lib[at]):null,original:ORIG.has(entry.name)?clone(ORIG.get(entry.name)):null};
    const library=S.lib.filter(g=>g.name!==entry.name);if(entry.glyph)library.splice(at>=0?at:library.length,0,clone(entry.glyph));
    const nextFrom=from.slice(0,-1),nextTo=[...to,inverse];
    await DB.run('readwrite',(store,tx)=>{
      if(entry.glyph)store.put({name:entry.name,glyph:entry.glyph,original:entry.original,savedAt:Date.now()});
      else if(SHIPPED.has(entry.name))store.put({name:entry.name,deleted:true,savedAt:Date.now()});else store.delete(entry.name);
      tx.objectStore('snapshots').put({id:'edit-history',undo:from===S.undo?nextFrom:nextTo,redo:from===S.redo?nextFrom:nextTo,iconHistories:clone(S.iconHistories)});
    },'edits',['snapshots']);
    from.splice(0,from.length,...nextFrom);to.splice(0,to.length,...nextTo);S.lib=library;
    if(entry.original)ORIG.set(entry.name,clone(entry.original));else ORIG.delete(entry.name);
    if(entry.glyph){deletedIcons.delete(entry.name);EDITS.set(entry.name,{glyph:entry.glyph,original:entry.original});}else {deletedIcons.add(entry.name);EDITS.delete(entry.name);}
    renderLibrary();loadGlyph(Math.max(0,idx(entry.glyph?entry.name:current===entry.name?entry.sourceName:current)));saveHistory();setSaveState('saved');
  } finally {insetApplyActive=false;updateHistoryBtns();}
}
async function applyInsetCandidate(candidate,source,correction=null,intent='unspecified') {
  if(insetApplyActive)throw Error('An outline change is already being saved.');
  insetApplyActive=true;
  try {
    const libraryBefore=S.lib,sourceBefore=JSON.stringify(S.lib[idx(source.name)]),targetBefore=idx(candidate.name)>=0?JSON.stringify(S.lib[idx(candidate.name)]):null;
    if(!correction){
      const reference=idx(candidate.name)>=0&&candidate.name!==source.name?clone(S.lib[idx(candidate.name)]):null;
      const preview=g=>core.toSVG(g,{mode:'baked',mono:true,size:192});
      const [a,b]=await Promise.all([svgMask(preview(candidate)),svgMask(preview(reference||source))]);
      const score=compareMasks(a,b,192);
      correction={id:`correction-${crypto.randomUUID()}`,schemaVersion:1,status:'accepted',kind:'automatic-acceptance',acceptedAt:new Date().toISOString(),generator:'boundary-inset-v1',build:process.env.NEXT_PUBLIC_ICONERD_VERSION||'dev',source:clone(source),initial:clone(candidate),accepted:clone(candidate),acceptedIdentity:geometryIdentity(candidate),group:source.group||'Ungrouped',settings:{...candidate.insetConversion,cap:candidate.strokeCap||'round',join:candidate.strokeJoin||'round'},strokeBinding:'override',intent,comparison:reference?'paired-outline':'source-silhouette',before:score,after:score,edits:[]};
      correction.hashes=await contentHashes({...correction,reference});
    }
    if(correction){const keys=await DB.run('readonly',store=>store.getAllKeys(),'snapshots');if(keys.filter(k=>String(k).startsWith('correction-')).length>=500)throw Error('500 correction examples saved. Export and clear examples before accepting another.');}
    await flushSaves();if(pendingSave.size)throw Error('Save current edits before applying an outline.');
    await saveLibraryVersion(`Before applying outline ${candidate.name}`);
    if(S.lib!==libraryBefore || idx(source.name)<0 || JSON.stringify(S.lib[idx(source.name)])!==sourceBefore || (idx(candidate.name)>=0?JSON.stringify(S.lib[idx(candidate.name)]):null)!==targetBefore)throw Error('Source, target or library changed while saving; reopen the review.');
    const at=idx(candidate.name),original=at>=0?clone(ORIG.get(candidate.name)||S.lib[at]):{...clone(source),name:candidate.name};
    const entry=at>=0?{name:candidate.name,glyph:JSON.stringify(S.lib[at]),peers:[]}:{kind:'library-icon',name:candidate.name,sourceName:source.name,glyph:null,original:null};
    const undo=[...S.undo,entry].slice(-300);
    await DB.run('readwrite',(store,tx)=>{
      store.put({name:candidate.name,glyph:clone(candidate),original,savedAt:Date.now()});
      const snapshots=tx.objectStore('snapshots');
      snapshots.put({id:'edit-history',undo,redo:[],iconHistories:clone(S.iconHistories)});
      if(correction)snapshots.put(correction);
    },'edits',['snapshots']);
    if(at>=0)S.lib[at]=clone(candidate);else S.lib.push(clone(candidate));
    ORIG.set(candidate.name,original);deletedIcons.delete(candidate.name);S.undo=undo;S.redo=[];EDITS.set(candidate.name,{glyph:clone(candidate),original});renderLibrary();loadGlyph(idx(candidate.name));
    if(!guidedRepair?.active)saveHistory();setSaveState('saved');
  }finally{insetApplyActive=false;updateHistoryBtns();}
}

function revert() {
  const o = ORIG.get(S.glyph.name);
  if (!o || !isEdited(S.glyph)) return;
  penDraft = null; S.glyph = tokenColored(carryVariants(clone(o), S.glyph)); S.sel = []; S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null;
  commit(); renderAll(); status('Reverted to the imported original. Undo brings your edit back.');
}
function currentLibraryVersion(name) {
  return { id: `version-${crypto.randomUUID()}`, name, createdAt: Date.now(), current: S.glyph.name,
    document: libraryDocument(S.lib,'all',ORIG,collectComponents(S.lib,core),S.libraryProperties) };
}
async function saveLibraryVersion(name) {
  if (!DB.db) throw new Error('Browser storage is unavailable; export a ZIP instead.');
  if (penDraft) finishPen();
  const version = currentLibraryVersion(name);
  await DB.run('readwrite', store=>store.put(version),'snapshots');
  return version;
}
async function showLibraryVersions() {
  const list = $('libraryVersionsList'); list.replaceChildren();
  const versions = await DB.run('readonly', store=>store.getAll(),'snapshots');
  for (const version of versions.filter(v=>v.id.startsWith('version-')).sort((a,b)=>b.createdAt-a.createdAt)) {
    const row = document.createElement('div'); row.className = 'version-row';
    const label = document.createElement('span'); label.textContent = `${version.name} · ${new Date(version.createdAt).toLocaleString()} · ${version.document.glyphs.length} icons`;row.appendChild(label);
    row.appendChild(smallBtn('Restore',async()=>{
      try { await restoreLibraryVersion(version); await showLibraryVersions(); } catch(error) { status(`Restore failed: ${error.message}`,true); }
    },`Restore ${version.name}`));
    row.appendChild(smallBtn('Download ZIP',async()=>{
      try { const bytes = await libraryZIP(version.document,g=>core.toSVG(g,{mode:'baked'}));downloadBlob(`iconerd-${version.name.replace(/[^a-z0-9-]/gi,'-')}.zip`,new Blob([bytes],{type:'application/zip'})); }
      catch(error) { status(`Version export failed: ${error.message}`,true); }
    },`Download ${version.name}`));
    list.appendChild(row);
  }
}
async function restoreLibraryVersion(version, {checkpointName, message, retainedVersions=[], replacesLibrary=true} = {}) {
  if (penDraft) finishPen();
  await flushSaves();
  const archive = version.document.glyphs.length ? parseLibraryArchive(JSON.stringify(version.document)) : {glyphs:[],originals:new Map(),components:new Map(),libraryProperties:validateLibraryProperties(version.document.libraryProperties)};
  projectComponents(archive.glyphs,archive.components,core);
  for (const glyph of archive.glyphs) if (core.resolve(glyph).some(layer=>layer.error)) throw new Error(`Invalid geometry in ${glyph.name}`);
  const safety = currentLibraryVersion(checkpointName || `Before restoring ${version.name}`);
  const names = new Set(archive.glyphs.map(g=>g.name));
  const records = archive.glyphs.map(g=>({name:g.name,glyph:clone(g),original:archive.originals.get(g.name) || clone(g),savedAt:Date.now()}));
  for (const name of SHIPPED.keys()) if (!names.has(name)) records.push({name,deleted:true,savedAt:Date.now()});
  await DB.run('readwrite',(store,tx)=>{
    store.clear();records.forEach(record=>store.put(record));
    const snapshots=tx.objectStore('snapshots');snapshots.put(safety);retainedVersions.forEach(version=>snapshots.put(version));
    snapshots.put({id:'edit-history',undo:[],redo:[]});snapshots.put({id:'component-definitions',components:[...archive.components.values()]});
    snapshots.put({id:'library-trash',entries:[]}); snapshots.delete('library-reset'); snapshots.delete('library-organization');
  },'edits',['snapshots']);
  S.lib = archive.glyphs; S.lib.forEach(core.settleMirror); ORIG.clear();for(const record of records)if(record.original)ORIG.set(record.name,clone(record.original));
  if(replacesLibrary)forgetExportSheetPreference();
  S.libraryProperties=archive.libraryProperties || null;saveLibraryProperties();
  EDITS.clear();records.forEach(record=>EDITS.set(record.name,record));deletedIcons.clear();records.filter(r=>r.deleted).forEach(r=>deletedIcons.add(r.name));
  S.undo=[];S.redo=[];S.iconHistories={};libraryTrash=[];libraryResetBackup=null;organizationBackup=null;librarySelection.clear();
  $('undoLibraryResetBtn').disabled=true;$('undoOrganizationBtn').disabled=true;
  try { localStorage.removeItem('gw-open-pending-glyph');localStorage.removeItem('gw-open-pending-components');localStorage.removeItem('gw-open-pending-set-style'); } catch {}
  $('libSearch').value='';$('libFilter').value='all';
  renderLibrary();loadGlyph(Math.max(0,idx(version.current)));setSaveState('saved');
  status(message || `Restored ${version.name}. The previous library is retained as a safety checkpoint.`);
}
$('newLibraryBtn').onclick = async () => {
  const button=$('newLibraryBtn');button.disabled=true;
  try {
    await restoreLibraryVersion({name:'New library',current:'',document:{glyphs:[],libraryProperties:null}}, {
      checkpointName:'Before starting a new library',message:'New empty library. The previous library is saved in Library versions.'});
  } catch(error) { status(`New library: ${error.message}`,true); }
  finally { button.disabled=false; }
};
$('libraryVersionsBtn').onclick = async()=>{try { await showLibraryVersions();$('libraryVersionsDialog').showModal(); }catch(error){status(error.message,true);} };
$('saveLibraryVersionBtn').onclick = async()=>{
  const name=$('versionName').value.trim();if(!name){$('versionName').focus();return;}
  try { await saveLibraryVersion(name);$('versionName').value='';await showLibraryVersions();status(`Saved checkpoint: ${name}.`); }catch(error){status(error.message,true);}
};
$('closeLibraryVersionsBtn').onclick = ()=>$('libraryVersionsDialog').close();
listen($('libraryVersionsDialog'), 'cancel', event => { event.preventDefault(); $('libraryVersionsDialog').close(); });
async function resetLibrary() {
  if (penDraft) finishPen();
  if (!DB.db) { status('Reset needs browser storage so your edits can be restored.', true); return; }
  try { await saveLibraryVersion('Before reverting library'); } catch(error) { status(error.message,true);return; }
  const current = S.glyph.name;
  const snapshot = { id: 'library-reset', glyphs: clone(S.lib), originals: [...ORIG.values()].map(clone), current };
  try { await DB.run('readwrite', store => store.put(snapshot), 'snapshots'); }
  catch (error) { status(`Could not save reset backup: ${error.message}`, true); return; }
  libraryResetBackup = snapshot;
  S.lib = S.lib.map(glyph => ORIG.has(glyph.name) ? carryVariants(clone(ORIG.get(glyph.name)), glyph) : clone(glyph));
  if(S.libraryProperties)S.lib=S.lib.map(glyph=>tokenColored({...glyph,setStyle:libraryStyle(glyph,tokenStyle(S.libraryProperties))}));
  for (const glyph of S.lib) queueSave(glyph.name);
  await flushSaves(); renderLibrary(); loadGlyph(Math.max(0, idx(current))); $('undoLibraryResetBtn').disabled = false;
  status('Library reverted to imported originals. Undo library revert restores your edits.');
}
async function undoLibraryReset() {
  if (!libraryResetBackup) return;
  const snapshot = libraryResetBackup;
  S.lib = mergeLibrary(S.lib, snapshot.glyphs, 'overwrite').library;
  if(S.libraryProperties)S.lib=S.lib.map(glyph=>tokenColored({...glyph,setStyle:libraryStyle(glyph,tokenStyle(S.libraryProperties))}));
  for (const original of snapshot.originals) ORIG.set(original.name, clone(original));
  for (const glyph of S.lib) queueSave(glyph.name);
  await flushSaves(); renderLibrary(); loadGlyph(Math.max(0, idx(snapshot.current))); status('Edits restored from the library reset backup.');
}
$('resetLibraryBtn').onclick = resetLibrary;
$('undoLibraryResetBtn').onclick = undoLibraryReset;
$('organizeLibraryBtn').onclick = () => {
  const counts = new Map();
  for (const glyph of S.lib.filter(glyph=>!glyph.group?.trim())) { const group=suggestedGroup(glyph.name); counts.set(group,(counts.get(group)||0)+1); }
  const summary=$('organizeSummary'); summary.textContent='';
  for(const [group,count] of [...counts].sort(([a],[b])=>a.localeCompare(b))){const row=document.createElement('p');row.textContent=`${group}: ${count}`;summary.appendChild(row);}
  $('applyOrganizeBtn').disabled=!counts.size;$('organizeDialog').showModal();
};
$('cancelOrganizeBtn').onclick=()=>$('organizeDialog').close();
$('applyOrganizeBtn').onclick=async()=>{
  if(!DB.db){status('Grouping needs storage for an undo backup.',true);return;}
  const snapshot={id:'library-organization',groups:S.lib.map(glyph=>({name:glyph.name,group:glyph.group,groupSource:glyph.groupSource}))};
  try{await DB.run('readwrite',store=>store.put(snapshot),'snapshots');}catch(error){status(`Could not save grouping backup: ${error.message}`,true);return;}
  organizationBackup=snapshot;const current=S.glyph.name;
  S.lib=S.lib.map(glyph=>glyph.group?.trim()?glyph:{...glyph,group:suggestedGroup(glyph.name),groupSource:'name-based-suggestion'});
  for(const glyph of S.lib)queueSave(glyph.name);await flushSaves();$('organizeDialog').close();renderLibrary();loadGlyph(Math.max(0,idx(current)));$('undoOrganizationBtn').disabled=false;
  status('Name-based groups applied. These are suggestions, not verified usage categories.');
};
$('undoOrganizationBtn').onclick=async()=>{
  if(!organizationBackup)return;const previous=new Map(organizationBackup.groups.map(item=>[item.name,item]));const current=S.glyph.name;
  S.lib=S.lib.map(glyph=>{const before=previous.get(glyph.name);if(!before)return glyph;const copy={...glyph};for(const key of ['group','groupSource']){if(before[key]==null)delete copy[key];else copy[key]=before[key];}return copy;});
  for(const glyph of S.lib)queueSave(glyph.name);await flushSaves();renderLibrary();loadGlyph(Math.max(0,idx(current)));status('Previous grouping restored; artwork edits retained.');
};
function updateHistoryBtns() {
  if(guidedRepair?.active){$('undoBtn').disabled=!guidedRepair.canUndo;$('redoBtn').disabled=!guidedRepair.canRedo;return;}
  $('undoBtn').disabled = insetApplyActive || !S.undo.length; $('redoBtn').disabled = insetApplyActive || !S.redo.length;
  const timeline = iconTimeline();
  const total = Math.max(0,timeline.states.length-1), position = timeline.position;
  const slider = $('historyScrubber');
  slider.max = total; slider.value = position; slider.disabled = !total;
  const description = `${position} of ${total} · ${S.glyph?.name || ''}${position === total ? ' · latest' : ''}`;
  slider.setAttribute('aria-valuetext', description); $('historyPosition').textContent = description;
  drawLayout?.sync();
}
let pointsGone = null; // the selection whose points Undo or Redo took away: the arrows leave the shape alone until something is chosen
/** remembers the chosen points while a step is undone or redone; the result, called after it, chooses those that are still there */
function keepPoints() {
  const shape = s => { const node = getNodeOrNull(s); return node?.pts && JSON.stringify([S.glyph.name, S.glyph.layers[s.l].id, node.name, node.pts.length]); };
  const chosen = chosenPoints(), was = chosen.map(({ s }) => shape(s)), { anchor, selectedAnchors } = S, drafted = penDraft && chosen.length === 1 ? chosen[0] : null;
  return () => {
    if (!chosen.length) return; if (!chosen.every(({ s }, k) => shape(s) === was[k])) { pointsGone = selectionKey(); return; }
    S.anchor = drafted ? drafted.i : anchor; S.selectedAnchors = selectedAnchors; if (drafted) S.sel = [drafted.s];
  };
}
function pruneSel() {
  S.sel = S.sel.filter(s => { try { return s.l < S.glyph.layers.length && (s.p === null || getNode(s)); } catch (e) { return false; } });
  if (S.iso && !(S.iso.l < S.glyph.layers.length && (S.iso.p === null || getNode(S.iso)))) S.iso = null;
  S.anchor = null; S.selectedAnchors = [];
}
function status(msg, err) { const el = $('status'); el.textContent = msg || ''; el.className = 'status'; if (err) { if (drawLayout?.on) void el.offsetWidth; el.className = 'status err'; } } // the read starts the draw layout's timed notice again
function notice(msg) { status(msg, !!drawLayout?.on); }

// ---------- load ----------
function loadGlyph(i) {
  if (gesture?.deferred) cancelGesture(); else gesture = null;
  if(guidedRepair?.active&&!insetApplyActive){status('Save or discard the repair draft before switching icons.',true);return;}
  areaPolygon=null;drag=null;$('anchorMarquee')?.remove();
  closeGroupReview();
  S.cur = i; S.glyph = tokenColored(clone(S.lib[i] || TEMPLATES.blank())); S.sel = []; penDraft = null;penHover=null;penCloseHover=null;grabHover=null; S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null;
  if(S.libraryProperties)S.glyph.setStyle=libraryStyle(S.glyph,tokenStyle(S.libraryProperties));
  if(S.libraryProperties?.output)S.glyph.output=clone(S.libraryProperties.output);
  ensureLayerNames(S.glyph); if (takeNames(S.glyph, peerIcons())) { const had = clone(S.lib[i]); ensureLayerNames(had); rememberCarried(had, S.glyph); } lastSnap = JSON.stringify(S.glyph); forgetOddNames(); alignIconTimeline();
  S.components = collectComponents(S.lib,core); renderComponents();
  S.rt.weight = strokeWeight(S.glyph);if(S.glyph.strokeCap)S.rt.cap=S.glyph.strokeCap;if(S.glyph.strokeJoin)S.rt.join=S.glyph.strokeJoin;
  renderAll(); markCurrent(); updateHistoryBtns(); updateGlyphTags(); status('');
  try { localStorage.setItem('gw-current', S.glyph.name); } catch (e) {}
}

// The shell is always mounted. This is the one owner of its Icon / Library place state.
const LIBRARY_SECTIONS = ['tokens', 'output', 'colors', 'components', 'organize', 'versions', 'shortcuts'];
let librarySection = 'tokens';
try { const saved = localStorage.getItem('gw-library-section'); if (LIBRARY_SECTIONS.includes(saved)) librarySection = saved; } catch {}
function showLibrarySection(section) {
  if (!LIBRARY_SECTIONS.includes(section)) return;
  librarySection = section;
  root.querySelectorAll('#libraryPlace [data-library-section]').forEach(el => {
    const selected = el.dataset.librarySection === section;
    if (el.matches('button')) el.setAttribute('aria-current', String(selected));
    else el.hidden = !selected;
  });
  try { localStorage.setItem('gw-library-section', section); } catch {}
}
function setPlace(place) {
  if (place !== 'icon' && place !== 'library') return;
  const main = root.querySelector('main.app'), library = $('libraryPlace');
  if (!main || !library || ((guidedRepair?.active || guidedRepair?.busy) && place === 'library')) return;
  main.dataset.place = place;
  library.hidden = place !== 'library';
  $('placeIcon').setAttribute('aria-pressed', String(place === 'icon'));
  $('placeLibrary').setAttribute('aria-pressed', String(place === 'library'));
  if (place === 'library') showLibrarySection(librarySection);
  // Keep keyboard focus on a visible control: the section nav in the Library place, the canvas in the Icon place.
  const active = document.activeElement;
  if (!active || active === document.body || !active.checkVisibility?.()) {
    if (place === 'library') library.querySelector('nav [aria-current="true"]')?.focus({ preventScroll: true });
    else $('canvas')?.focus({ preventScroll: true });
  }
  document.dispatchEvent(new CustomEvent('gw:place-change', {detail: place}));
}
// These controls are rendered by React. Its responsive-pane rerenders replace
// DOM `onclick` properties, so keep the editor bindings as event listeners.
listen($('placeIcon'), 'click', () => setPlace('icon'));
listen($('placeLibrary'), 'click', () => setPlace('library'));
listen(document, 'gw:set-place', event => setPlace(event.detail));
root.querySelectorAll('#libraryPlace nav [data-library-section]').forEach(button => {
  listen(button, 'click', () => showLibrarySection(button.dataset.librarySection));
});
showLibrarySection(librarySection);
setPlace('icon');

// Export is one surface, but its last choice belongs to the current library rather
// than to the editor chrome. The browser holds one library, so one stored choice is
// that library's; restoreLibraryVersion forgets it whenever the whole library is replaced.
const EXPORT_FORMATS = { icon: ['zip', 'svg-live', 'svg-fixed', 'png', 'json', 'text'], edited: ['zip'], library: ['zip', 'tokens'] };
const exportSheet = $('exportSheet');
let exportSheetOpener = null;
function readExportSheetPreference() {
  try { return JSON.parse(localStorage.getItem('gw-export-sheet') || 'null'); } catch { return null; }
}
function saveExportSheetPreference(scope, format) {
  try { localStorage.setItem('gw-export-sheet', JSON.stringify({ scope, format })); } catch {}
}
function forgetExportSheetPreference() {
  try { localStorage.removeItem('gw-export-sheet'); } catch {}
}
function syncExportSheet(scope, requestedFormat, persist = true) {
  const formats = EXPORT_FORMATS[scope];
  const format = formats.includes(requestedFormat) ? requestedFormat : 'zip';
  exportSheet.querySelector(`input[name="exportScope"][value="${scope}"]`).checked = true;
  exportSheet.querySelectorAll('[data-export-scope]').forEach(label => { label.hidden = !label.dataset.exportScope.split(' ').includes(scope); });
  exportSheet.querySelector(`input[name="exportFormat"][value="${format}"]`).checked = true;
  exportSheet.querySelectorAll('[data-export-formats]').forEach(section => { section.hidden = !section.dataset.exportFormats.split(' ').includes(format); });
  exportSheet.querySelectorAll('[data-export-scope-action]').forEach(button => { button.hidden = button.dataset.exportScopeAction !== scope; });
  if (persist) saveExportSheetPreference(scope, format);
}
function currentExportSheetChoice() {
  return {
    scope: exportSheet.querySelector('input[name="exportScope"]:checked').value,
    format: exportSheet.querySelector('input[name="exportFormat"]:checked').value,
  };
}
function closeExportSheet({ returnFocus = true } = {}) {
  if (!exportSheet.open) return;
  exportSheet.close();
  if (returnFocus) exportSheetOpener?.focus?.({ preventScroll: true });
}
function openExportSheet() {
  if (exportSheet.open || root.inert || guidedRepair?.active || guidedRepair?.busy) return;
  exportSheetOpener = document.activeElement;
  const preference = readExportSheetPreference();
  const scope = preference && EXPORT_FORMATS[preference.scope]?.includes(preference.format) ? preference.scope : (!$('libraryPlace').hidden ? 'library' : 'icon');
  syncExportSheet(scope, preference?.format || 'zip', false);
  exportSheet.showModal();
  exportSheet.querySelector(`input[name="exportScope"][value="${scope}"]`).focus({ preventScroll: true });
}
listen($('exportSheetBtn'), 'click', openExportSheet);
listen($('cancelExportSheetBtn'), 'click', () => closeExportSheet());
listen(exportSheet, 'cancel', event => { event.preventDefault(); closeExportSheet(); });
listen(exportSheet, 'change', event => {
  const input = event.target;
  if (!input.matches('input[type="radio"]')) return;
  const choice = currentExportSheetChoice();
  syncExportSheet(input.name === 'exportScope' ? input.value : choice.scope, input.name === 'exportFormat' ? input.value : choice.format);
});
listen($('exportTokensFromSheet'), 'click', () => {
  $('exportTokensBtn').click();
  closeExportSheet();
});
syncExportSheet('icon', 'zip', false);

// ---------- geometry helpers ----------
const snapV = v => S.snap ? r4(Math.round(v / S.snap) * S.snap) : r4(Math.round(v * 1000) / 1000);
/** grid snap, then pull onto a guide within 6px */
function snapPt(p) {
  const out = { x: snapV(p.x), y: snapV(p.y) };
  if (S.show.guides) {
    const tol = 6 / pxPerUnit();
    for (const g of S.glyph.guides || []) {
      if (g.axis === 'x' && Math.abs(p.x - g.pos) <= tol) out.x = g.pos;
      if (g.axis === 'y' && Math.abs(p.y - g.pos) <= tol) out.y = g.pos;
    }
  }
  return out;
}
/** The nearest item mirror that applies to a selected leaf, in its raw-shape space. */
function ownMirrorContext(s) {
  if (!s?.p) return null;
  for (let k = s.p.length; k >= 0; k--) {
    const target = { l: s.l, p: s.p.slice(0, k) }, node = getNode(target), own = itemMirror(node);
    if (own && !own.legacy) return { target, node, sym: own.sym, M: fullMatrix(target) };
  }
  return null;
}
/** snapPt for a point of form s: a close point lands on the mirror line that applies to it */
const drawPt = (p, s) => landed(snapPt(p), s);
function landed(out, s) {
  const layer = S.glyph.layers[s ? s.l : S.glyph.layers.length - 1], own = ownMirrorContext(s);
  if (own?.sym.half && own.sym.join !== false) return ap(own.M, mirrorLine.land(own.sym, ap(inv(own.M), out), mirrorReach(layer)));
  const sym = S.glyph.symmetry;
  if (!core.oneSide(sym) || sym.join === false || layer?.symmetry === false || (s?.p ? leftAlone(s.l, s.p) : sym.only)) return out;
  return mirrorLine.land(sym, out, mirrorReach(layer));
}
/** the shape that holds this one is left out of the icon's mirror */
const leftAlone = (l, p) => { const layer = S.glyph.layers[l]; return core.leftAlone(listsItems(layer) ? layer.node.children[p?.[0]] : layer?.node, S.glyph.symmetry); };
const mirrorLine = createMirrorLine(core, paper), flattener = createFlattener(core, paper);
/** how close to the mirror line a point lands on it: as set, otherwise where the line's thickness would touch its reflection */
let mirrorSnap = null; try { const kept = JSON.parse(localStorage.getItem('gw-mirror-snap')); if (kept >= 0 && kept <= 3 && typeof kept === 'number') mirrorSnap = kept; } catch {}
const mirrorReach = layer => mirrorSnap ?? (layer?.strokeWidth ?? strokeWeight(S.glyph)) / 2;
/** for a shape of the icon: how far a point is into the part that its mirror cuts away, or null */
function cutOf(s) {
  const own = ownMirrorContext(s);
  if (own?.sym.half) return mirrorLine.itemCut(own.node, own.sym, own.M);
  return s?.p && S.glyph.symmetry?.oneSided && S.glyph.layers[s.l] ? mirrorLine.cutOff(S.glyph, S.glyph.layers[s.l], getNodeOrNull(s)) : null;
}
/** cuts the ends of a path that were drawn or dragged past the mirror line */
function trimAtMirror(s) {
  const node = getNodeOrNull(s), count = node?.pts?.length, cut = count && cutOf(s); if (!cut) return false;
  const M = fullMatrix(s); for (const own of [...ancestorsOf(s), node]) pinOrigin(own, core.rawBounds);
  if (!mirrorLine.trim(node, cut, M)) return false;
  S.anchor = null; S.selectedAnchors = []; return true;
}
const translateNode = (node, dx, dy) => translateRecipe(node, dx, dy, core.translateD, core.axisOf);
/** move a node by a display-space delta, accounting for transformed ancestors; one shape moves toward or away from
    the middle of its own Around array, several shapes together take that middle along */
function translateSel(s, dx, dy, together = false) {
  const v = apv(inv(parentMatrix(s)), { x: dx, y: dy }), node = getNode(s), by = { dx: r4(v.x), dy: r4(v.y) };
  if (together && node) placeArray(node, by);
  translateNode(node, by.dx, by.dy);
}
const deg = (x, y, cx, cy) => { const a = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90; return r4(Math.round(a * 10) / 10); };
const norm = (x, y) => { const l = Math.hypot(x, y); return l > 1e-9 ? { x: x / l, y: y / l, l } : { x: 0, y: 0, l: 0 }; };
const atDeg = (cx, cy, r, d) => { const a = (d - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
function getTaper(n) { return (n.deform || []).find(d => d.type === 'taper'); }
function ensureTaper(n) { let t = getTaper(n); if (!t) { n.deform = n.deform || []; t = { type: 'taper' }; n.deform.push(t); } return t; }

// ---------- transforms ----------
function ensureT(n) {
  if (!n.transform) n.transform = {};
  const t = n.transform;
  if (!Array.isArray(t.origin)) { const b = core.rawBounds(n); t.origin = b ? [r4(b[0] + b[2] / 2), r4(b[1] + b[3] / 2)] : [12, 12]; }
  if (t.rotate == null) t.rotate = 0; if (t.scaleX == null) t.scaleX = 1; if (t.scaleY == null) t.scaleY = 1;
  if (t.flipX == null) t.flipX = false; if (t.flipY == null) t.flipY = false;
  return t;
}
/** move the anchor point to q (node's parent space) without moving the drawn result */
function setOrigin(n, q) {
  const t = ensureT(n);
  const M = core.nodeMatrix(n);
  const o = { x: t.origin[0], y: t.origin[1] };
  const A = [M[0], M[1], M[2], M[3], 0, 0];
  // d = A^-1 (I - A)(o - q)
  const w = { x: o.x - q.x, y: o.y - q.y };
  const Aw = apv(A, w);
  const d = apv(inv(A), { x: w.x - Aw.x, y: w.y - Aw.y });
  if (Math.abs(d.x) > 1e-6 || Math.abs(d.y) > 1e-6) translateNode(n, d.x, d.y);
  t.origin = [r4(q.x), r4(q.y)];
}

// handle descriptors in the node's RAW space: {x, y, kind, set(node, start, pos, ev)}
function handlesFor(n, px) {
  const H = [];
  if (!n || !n.shape) return H;
  const off = 14 * px;
  const pt = (x, y, set, kind = 'pt') => H.push({ x, y, kind, set });
  switch (n.shape) {
    case 'rect': case 'triangle': {
      const { x, y, w, h } = n;
      pt(x, y, (m, s, p) => { m.x = p.x; m.y = p.y; m.w = r4(s.x + s.w - p.x); m.h = r4(s.y + s.h - p.y); });
      pt(x + w, y, (m, s, p) => { m.y = p.y; m.w = r4(p.x - s.x); m.h = r4(s.y + s.h - p.y); });
      pt(x + w, y + h, (m, s, p) => { m.w = r4(p.x - s.x); m.h = r4(p.y - s.y); });
      pt(x, y + h, (m, s, p) => { m.x = p.x; m.w = r4(s.x + s.w - p.x); m.h = r4(p.y - s.y); });
      pt(x + w / 2, y, (m, s, p) => { m.y = p.y; m.h = r4(s.y + s.h - p.y); });
      pt(x + w / 2, y + h, (m, s, p) => { m.h = r4(p.y - s.y); });
      pt(x, y + h / 2, (m, s, p) => { m.x = p.x; m.w = r4(s.x + s.w - p.x); });
      pt(x + w, y + h / 2, (m, s, p) => { m.w = r4(p.x - s.x); });
      if (n.shape === 'triangle') {
        const d = Math.max(n.r || 0, 10 * px);
        pt(x + w / 2, y + d * 1.6, (m, s, p) => { m.r = Math.max(0, snapV((p.y - s.y) / 1.6)); }, 'radius');
        break;
      }
      const rr = Array.isArray(n.r) ? n.r : [n.r || 0, n.r || 0, n.r || 0, n.r || 0];
      [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]].forEach(([cx, cy, sx, sy], i) => {
        const d = Math.max(rr[i] || 0, 10 * px);
        pt(cx + sx * d, cy + sy * d, (m, s, p, ev) => {
          const v = Math.max(0, Math.min(Math.min(Math.abs(s.w), Math.abs(s.h)), snapV(((p.x - cx) * sx + (p.y - cy) * sy) / 2)));
          const cur = Array.isArray(m.r) ? m.r.slice() : [m.r || 0, m.r || 0, m.r || 0, m.r || 0];
          if (ev.shiftKey) m.r = [v, v, v, v]; else { cur[i] = v; m.r = cur; }
        }, 'radius');
      });
      const t = getTaper(n) || {};
      pt(x + w - (t.top || 0), y - off, (m, s, p) => { ensureTaper(m).top = r4(Math.max(-s.w / 2, Math.min(s.w / 2, s.x + s.w - p.x))); }, 'taper');
      pt(x + w - (t.bottom || 0), y + h + off, (m, s, p) => { ensureTaper(m).bottom = r4(Math.max(-s.w / 2, Math.min(s.w / 2, s.x + s.w - p.x))); }, 'taper');
      break;
    }
    case 'circle':
      pt(n.cx + n.r, n.cy, (m, s, p) => { m.r = r4(Math.max(0.1, Math.hypot(p.x - s.cx, p.y - s.cy))); });
      pt(n.cx, n.cy + n.r, (m, s, p) => { m.r = r4(Math.max(0.1, Math.hypot(p.x - s.cx, p.y - s.cy))); });
      break;
    case 'ellipse':
      pt(n.cx + n.rx, n.cy, (m, s, p, ev) => { m.rx = r4(Math.abs(p.x - s.cx)); if (ev.shiftKey) m.ry = m.rx; });
      pt(n.cx, n.cy + n.ry, (m, s, p, ev) => { m.ry = r4(Math.abs(p.y - s.cy)); if (ev.shiftKey) m.rx = m.ry; });
      pt(n.cx + n.rx, n.cy + n.ry, (m, s, p, ev) => { m.rx = r4(Math.abs(p.x - s.cx)); m.ry = ev.shiftKey ? m.rx : r4(Math.abs(p.y - s.cy)); });
      break;
    case 'line':
      pt(n.x1, n.y1, (m, s, p) => { m.x1 = p.x; m.y1 = p.y; });
      pt(n.x2, n.y2, (m, s, p) => { m.x2 = p.x; m.y2 = p.y; });
      break;
    case 'polyline':
      n.pts.forEach((q, i) => pt(q[0], q[1], (m, s, p) => { m.pts[i] = [p.x, p.y].concat(q.length > 2 ? [q[2]] : []); }));
      break;
    case 'pen':
      n.pts.forEach((q, i) => {
        H.push({ x: q.x, y: q.y, kind: 'pt', ai: i, set: (m, s, p) => { m.pts[i].x = p.x; m.pts[i].y = p.y; } });
        // Radius control follows the actual incoming/outgoing curve tangents.
        if (i === S.anchor) {
          const geometry = roundableAnchor(n,i,core);
          if (geometry) {
            const b = geometry.bisector, k = geometry.k;
            const look = cornerLook(S.glyph,n,i), size = S.glyph.corner?.all ? cutBack(look) : q.r || 0, d = Math.max(size*k,10*px);
            H.push({x:q.x+b.x*d,y:q.y+b.y*d,kind:'radius',cornerIndex:i,corner:{x:q.x,y:q.y},rounded:size>0,set:(m,st,p)=>{
              const r = Math.max(0,snapV(((p.x-q.x)*b.x+(p.y-q.y)*b.y)/k));
              if(S.glyph.corner?.all){delete m.pts[i].r;m.pts[i].corner={style:look.style==='sharp'?'round':look.style,size:r4(Math.min(8,r))};return;}
              if(r>0)m.pts[i].r=r;else delete m.pts[i].r;
            }});
          }
        }
        for (const side of ['in', 'out']) {
          if (!Array.isArray(q[side])) continue;
          H.push({ x: q.x + q[side][0], y: q.y + q[side][1], kind: 'ctrl', of: i, side, anchor: [q.x, q.y], apart: Array.isArray(q.in) && Array.isArray(q.out) && !isLinked(q) });
        }
      });
      break;
    case 'polygon': {
      const v0 = atDeg(n.cx, n.cy, n.r, n.rotation || 0);
      pt(v0[0], v0[1], (m, s, p, ev) => { m.r = r4(Math.hypot(p.x - s.cx, p.y - s.cy)); if (!ev.shiftKey) m.rotation = deg(p.x, p.y, s.cx, s.cy); });
      if (n.star) { const cnt = n.sides * 2; const v1 = atDeg(n.cx, n.cy, n.star.inner, (n.rotation || 0) + 360 / cnt); pt(v1[0], v1[1], (m, s, p) => { m.star = { inner: r4(Math.hypot(p.x - s.cx, p.y - s.cy)) }; }, 'radius'); }
      break;
    }
    case 'arc': {
      const a = atDeg(n.cx, n.cy, n.r, n.start), b = atDeg(n.cx, n.cy, n.r, n.end);
      pt(a[0], a[1], (m, s, p) => { m.start = deg(p.x, p.y, s.cx, s.cy); });
      pt(b[0], b[1], (m, s, p) => { m.end = deg(p.x, p.y, s.cx, s.cy); });
      let e = n.end; if (e < n.start) e += 360; const mid = atDeg(n.cx, n.cy, n.r, (n.start + e) / 2);
      pt(mid[0], mid[1], (m, s, p) => { m.r = snapV(Math.hypot(p.x - s.cx, p.y - s.cy)); }, 'radius');
      break;
    }
  }
  return H;
}

// ---------- canvas ----------
const cv = $('canvas');
const resolveRedrawReference = createRedrawReferenceResolver((glyph, runtime) => core.resolve(glyph, runtime));
/** the width before the canvas is turned, with its fraction of a pixel */
function pxPerUnit() { return ((S.view.r ? parseFloat(getComputedStyle(cv).width) : cv.getBoundingClientRect().width) || 600) / S.view.s; }
function applyView() { cv.setAttribute('viewBox', `${S.view.x} ${S.view.y} ${S.view.s} ${S.view.s}`); cv.style.rotate = S.view.r ? `${S.view.r}deg` : ''; $('zoomLbl').textContent = Math.round(26 / S.view.s * 100) + '%'; renderRulers(); drawLayout?.view(); }
/** the full editor has rulers, and a picture is placed on whole pixels: both need an upright canvas */
function uprightCanvas() { if (S.view.r) { delete S.view.r; applyView(); } }
function el(tag, attrs, parent) { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function gridPath(step, from = 0, to = 24, skip) {
  let d = '';
  for (let k = 0; ; k++) { const v = r4(from + k * step); if (v > to + 1e-6) break; if (skip && skip(v)) continue; d += `M${v} ${from}V${to}M${from} ${v}H${to}`; }
  return d;
}
const NS = { 'vector-effect': 'non-scaling-stroke' };
function renderGrid() {
  const g = $('gGrid'); g.innerHTML = ''; const k = $('gKey'); k.innerHTML = '';
  if (drawLayout?.on) { // no lines: only the points that Snap puts anchors on
    if (S.snap) el('path', { ...snapDots(S.snap), fill: 'none', stroke: 'var(--text-3)', 'stroke-width': Math.min(2.2 / pxPerUnit(), S.snap * .4), 'data-snap-dots': S.snap }, g);
  } else if (S.show.grid) {
    const ppu = pxPerUnit();
    const mk = (d, c, w) => el('path', Object.assign({ d, fill: 'none', stroke: c, 'stroke-width': w * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--grid-line-scale')) || 1), 'shape-rendering': 'crispEdges' }, NS), g);
    if (S.gridStep === null) {
      if (ppu * 0.1 >= 6) mk(gridPath(0.1, 0, 24, v => Math.abs(v / 0.3 - Math.round(v / 0.3)) < 1e-6), 'var(--grid-minor)', 1);
      if (ppu * 0.3 >= 5) mk(gridPath(0.3), 'var(--grid-lattice)', 1);
      if (ppu * 0.5 >= 6) mk(gridPath(0.5, 0, 24, v => Number.isInteger(v)), 'var(--grid-major)', 0.6);
      mk(gridPath(1, 0, 24, v => v % 2 === 0), 'var(--grid-major)', 1);
      mk(gridPath(2), 'var(--grid-unit2)', 1);
    } else mk(gridPath(S.gridStep), 'var(--grid-major)', 1);
  }
  const kl = Object.assign({ fill: 'none', stroke: 'var(--keyline)', 'stroke-width': 1 }, NS);
  if (S.show.keylines) {
    el('rect', Object.assign({ x: 3, y: 3, width: 18, height: 18, 'stroke-dasharray': '3 3' }, kl), k);
    el('circle', Object.assign({ cx: 12, cy: 12, r: 9.6 }, kl), k);
    el('rect', Object.assign({ x: 3.3, y: 3.3, width: 17.4, height: 17.4, rx: 1.2 }, kl), k);
    el('rect', Object.assign({ x: 4.2, y: 2.4, width: 15.6, height: 19.2, rx: 1.2, 'stroke-opacity': .5 }, kl), k);
    el('rect', Object.assign({ x: 2.4, y: 4.2, width: 19.2, height: 15.6, rx: 1.2, 'stroke-opacity': .5 }, kl), k);
    el('path', Object.assign({ d: 'M12 0V24M0 12H24M0 0L24 24M24 0L0 24', 'stroke-opacity': .45 }, kl), k);
  }
  if (S.show.safe) el('rect', Object.assign({ x: 2.4, y: 2.4, width: 19.2, height: 19.2, fill: 'none', stroke: 'var(--safe)', 'stroke-width': 1.5, 'stroke-dasharray': '6 3' }, NS), k);
  if (S.show.artboard) el('rect', Object.assign({ x: 0, y: 0, width: 24, height: 24, fill: 'none', stroke: 'var(--text-3)', 'stroke-width': 1.5 }, NS), k);
}
// ---------- symmetry scopes: the glyph's own, plus any group with symmetry {mirror, rotate, axis, half} ----------
const symOn = sym => !!(sym && !sym.off && (sym.mirror || (sym.rotate || 1) > 1));
function symScopes() {
  const out = [];
  if (symOn(S.glyph.symmetry)) out.push({ key: 'glyph', sym: S.glyph.symmetry, M: ID, covers: (l, p) => S.glyph.layers[l].symmetry !== false && !leftAlone(l, p) });
  S.glyph.layers.forEach((L, l) => {
    const walk = (n, p) => {
      if (!n) return;
      if (symOn(n.symmetry)) out.push({ key: l + ':' + p.join('.'), s: { l, p }, sym: n.symmetry, M: fullMatrix({ l, p }), covers: (ll, pp) => ll === l && pp.length > p.length && prefixOf(p, pp) });
      (n.children || []).forEach((c, i) => walk(c, p.concat(i)));
    };
    walk(L.node, []);
  });
  return out;
}
const symObj = sc => (sc.key === 'glyph' ? S.glyph.symmetry : getNode(sc.s).symmetry);
/** every symmetry image of leaf (l, p) other than itself, as glyph-space matrices (inner scopes first) */
function ghostMatrices(scopes, l, p) {
  let imgs = [ID];
  // One-sided mirroring shows both halves in the artwork itself; an outline of the whole form would show parts that are cut.
  const mine = scopes.filter(sc => sc.covers(l, p) && !(sc.key === 'glyph' && core.oneSide(sc.sym))).sort((a, b) => (b.s ? b.s.p.length : -1) - (a.s ? a.s.p.length : -1));
  for (const sc of mine) {
    const Mi = inv(sc.M);
    const Ts = core.symmetryMatrices(sc.sym).map(T => mul(sc.M, mul(T, Mi)));
    imgs = Ts.flatMap(T => imgs.map(I => mul(T, I)));
  }
  return imgs.slice(1);
}
function tfD(d, m) { const cp = new paper.CompoundPath(d); cp.transform(new paper.Matrix(m[0], m[1], m[2], m[3], m[4], m[5])); return core.itemD(cp); }
/** which scope axes are drawn: the glyph's always; a group's while it, something in it, or its isolation is selected */
function scopeShown(sc) {
  if (sc.key === 'glyph') return !S.iso || S.glyph.layers[S.iso.l].symmetry !== false;
  const { l, p } = sc.s;
  if (S.iso && S.iso.l === l && S.iso.p && (prefixOf(S.iso.p, p) || prefixOf(p, S.iso.p))) return true;
  return S.sel.some(s => s.l === l && s.p !== null && (prefixOf(p, s.p) || prefixOf(s.p, p)));
}
let axisHandles = [];
const AXIS_LEN = 10.5;
function renderAxes(scopes) {
  const g = $('gSym'); g.innerHTML = ''; axisHandles = [];
  const px = 1 / pxPerUnit(), sz = 4.5 * px;
  for (const sc of scopes) {
    if (!scopeShown(sc)) continue;
    const a = core.axisOf(sc.sym), rad = a.angle * Math.PI / 180, m = sc.sym.mirror;
    const dx = { x: -Math.sin(rad), y: Math.cos(rad) }, dy = { x: Math.cos(rad), y: Math.sin(rad) };
    const P = (x, y) => ap(sc.M, { x, y });
    const c = P(a.x, a.y);
    const st = Object.assign({ stroke: 'var(--accent)', 'stroke-width': 1, 'stroke-dasharray': '6 4', opacity: .8, 'data-axis': sc.key }, NS);
    if (drawLayout?.on && drawLayout.mirrorOpen === 'own' && sc.s && mirrorTargets()[0] && !same(mirrorTargets()[0].s, sc.s) && same(topOf(mirrorTargets()[0].s), topOf(sc.s))) st.opacity = .35; // another mirror of the same shape
    const line = dir => { const p0 = P(a.x - dir.x * AXIS_LEN, a.y - dir.y * AXIS_LEN), p1 = P(a.x + dir.x * AXIS_LEN, a.y + dir.y * AXIS_LEN); el('path', Object.assign({ d: `M${p0.x} ${p0.y}L${p1.x} ${p1.y}` }, st), g); };
    if (m === 'x' || m === 'xy') line(dx);
    if (m === 'y' || m === 'xy') line(dy);
    if (drawLayout?.on) {
      if (sc.key === 'glyph' && drawLayout.mirrorOpen === 'icon' && m) mirrorHandles(g, a, lineDirection(m === 'y' ? 'y' : 'x', a.angle), px, ends => axisHandles.push(...ends.map((at, i) => ({ ...at, kind: i ? 'axis-move' : 'axis-rot', sc }))));
      else if (sc.key === 'glyph' && drawLayout.mirrorOpen === 'own' && mirrorState('own')?.inherited && m) {
        const shown = lineDirection(m === 'y' ? 'y' : 'x', a.angle);
        mirrorHandles(g, a, shown, px, ([turn, move]) => axisHandles.push(
          { ...turn, kind: 'own-axis', turns: true, s: mirrorTargets()[0].s, Mi: ID, set(node, start, p, ev) { materializeOwnMirrors(); changeOwnAxes(a, axisAngle({ x: p.x - a.x, y: p.y - a.y }, m, ev)); } },
          { ...move, kind: 'own-axis', s: mirrorTargets()[0].s, Mi: ID, set(node, start, p) { materializeOwnMirrors(); const next = slideLine(a, shown, p); changeOwnAxes(next, a.angle); } }));
      }
      else if (drawLayout.mirrorOpen === 'own' && sc.s && mirrorTargets()[0]?.node === getNode(sc.s) && m) {
        const along = apv(sc.M, lineDirection(m, a.angle)), size = Math.hypot(along.x, along.y) || 1, shown = { x: along.x / size, y: along.y / size };
        mirrorHandles(g, c, shown, px, ([turn, move]) => axisHandles.push(
          { ...turn, kind: 'own-axis', turns: true, s: sc.s, Mi: inv(sc.M), set(node, start, p, ev) { changeOwnAxes(c, axisAngle({ x: ap(sc.M, p).x - c.x, y: ap(sc.M, p).y - c.y }, m, ev)); } },
          { ...move, kind: 'own-axis', s: sc.s, Mi: inv(sc.M), set(node, start, p) { const next = slideLine(c, shown, ap(sc.M, p)); changeOwnAxes(next, canvasAxisAngle(m, shown)); } }));
      }
      continue;
    }
    el('circle', Object.assign({ cx: c.x, cy: c.y, r: sz * .6, fill: 'var(--accent)', 'data-axis-centre': sc.key }, NS), g);
    if (!m) { axisHandles.push({ x: c.x, y: c.y, kind: 'axis-move', sc }); continue; }
    const prim = m === 'y' ? dy : dx;
    const rot = P(a.x - prim.x * AXIS_LEN, a.y - prim.y * AXIS_LEN), mov = P(a.x + prim.x * AXIS_LEN, a.y + prim.y * AXIS_LEN);
    axisHandles.push({ x: rot.x, y: rot.y, kind: 'axis-rot', sc }, { x: mov.x, y: mov.y, kind: 'axis-move', sc });
    el('circle', Object.assign({ cx: rot.x, cy: rot.y, r: sz, fill: 'var(--canvas-bg)', stroke: 'var(--accent)', 'stroke-width': 1.5, 'data-axis-handle': 'rot', 'data-scope': sc.key }, NS), g);
    el('rect', Object.assign({ x: mov.x - sz, y: mov.y - sz, width: sz * 2, height: sz * 2, fill: 'var(--accent)', stroke: 'var(--accent)', 'stroke-width': 1, 'data-axis-handle': 'move', 'data-scope': sc.key }, NS), g);
  }
}
/** the two ends of a mirror line for a finger: the first turns the line, the other moves it */
function mirrorHandles(parent, at, dir, px, add) {
  const [turn, move] = lineEnds(at, dir), r = 9 * px; add([turn, move]);
  el('circle', { cx: turn.x, cy: turn.y, r, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 3, 'data-mirror-handle': 'turn', ...NS }, parent);
  el('rect', { x: move.x - r, y: move.y - r, width: r * 2, height: r * 2, rx: 3 * px, fill: 'var(--sel)', stroke: 'var(--canvas-bg)', 'stroke-width': 2, 'data-mirror-handle': 'move', ...NS }, parent);
}
/** an axis angle from a pointer vector (scope-local), snapped to 0 / 45 / 90 within 8 degrees (shift: 15 degree steps) */
function axisAngle(v, mirror, ev) {
  let a = Math.atan2(v.x, -v.y) * 180 / Math.PI + (mirror === 'y' ? 90 : 0);
  a = ((a + 90) % 180 + 180) % 180 - 90; // the axis is a line: keep it in [-90, 90)
  if (ev && ev.shiftKey) a = Math.round(a / 15) * 15;
  else { const k = Math.round(a / 45) * 45; a = Math.abs(a - k) <= 8 ? k : Math.round(a); }
  return a === -90 ? 90 : a;
}
const canvasAxisAngle = (mirror, vector) => axisAngle(vector, mirror);
function changeOwnAxes(point, angle) { for (const { s, node } of mirrorTargets()) { const own = itemMirror(node); if (own && !own.legacy) own.sym.axis = localAxis(own.sym.mirror, fullMatrix(s), point, angle); } }
// ---------- isolation ----------
function isoLabel(t) {
  const L = S.glyph.layers[t.l]; const parts = [L.name || L.id];
  if (t.p) for (let k = 0; k <= t.p.length; k++) parts.push(nodeLabel(getNode({ l: t.l, p: t.p.slice(0, k) })));
  return parts;
}
function isoEnter(t) {
  S.iso = t; S.anchor = null;
  S.sel = S.sel.filter(s => s.l === t.l && (t.p === null || (s.p !== null && prefixOf(t.p, s.p))));
  refresh(true); status('Isolated ' + isoLabel(t).join(' › ') + ' — everything else is dimmed and locked. Esc clears selection; Esc again or Exit returns.');
}
function isoExit() { if (!S.iso) return false; S.iso = null; refresh(true); status('Isolation ended.'); return true; }
function renderIsoBar() {
  const bar = $('isoBar'); bar.hidden = !S.iso;
  if (!S.iso) return;
  const parts = isoLabel(S.iso);
  $('isoCrumbs').innerHTML = parts.map((t, i) => (i === parts.length - 1 ? '<b></b>' : '<span></span>')).join(' › ');
  $('isoCrumbs').querySelectorAll('b, span').forEach((e, i) => { e.textContent = parts[i]; });
}
/** double-click target: a selected group holding the hit, else the outermost group below the current scope */
function isoTargetFor(f) {
  const grp = S.sel.find(s => s.p !== null && s.l === f.l && f.p.length > s.p.length && prefixOf(s.p, f.p) && getNode(s).children);
  if (grp && !(S.iso && same(grp, S.iso))) return grp;
  const base = S.iso && S.iso.l === f.l && S.iso.p ? S.iso.p.length + 1 : 0;
  for (let k = base; k < f.p.length; k++) { const q = f.p.slice(0, k); const n = getNode({ l: f.l, p: q }); if (n && n.children) return { l: f.l, p: q }; }
  return null;
}
const ROLE_CANVAS = { primary: 'var(--text)', secondary: 'var(--icon-color-secondary)', accent: 'var(--icon-color-accent)' };
let formCache = [];
function leafList() {
  const out = [];
  S.glyph.layers.forEach((L, l) => {
    // cut = path of the nearest enclosing cutter (a child after the first of a subtract group), if any
    const walk = (n, p, anc, cut) => { if (!n || n.hidden) return; if (n.shape) out.push({ l, p, n, anc, cut }); else (n.children || []).forEach((c, i) => walk(c, p.concat(i), anc.concat([n]), isCutter(n, i) ? p.concat(i) : cut)); };
    walk(L.node, [], [], null);
  });
  return out;
}
function renderCanvas() {
  applyView();
  renderRedrawReference();
  guidedRepair?.drawGuide();
  const gL = $('gLayers'); gL.innerHTML = '';
  gL.setAttribute('opacity', S.show.original && ORIG.has(S.glyph.name) ? 0.45 : 1);
  const W = S.rt.weight;
  S.resolved.forEach((L, li) => {
    if (!L.visible) return;
    const col = L.color || ROLE_CANVAS[L.role] || 'var(--text)';
    const paint=paintColors(L,S.glyph,{colors:ROLE_CANVAS,fallback:col});
    const gradient=gradientSVG(L,S.glyph,`canvas-fill-${li}`);
    if(gradient){gL.insertAdjacentHTML('beforeend',`<defs>${gradient.defs}</defs>`);paint.fill=gradient.fill;}
    const layerWidth=L.strokeWidth ?? W,styled=layerStyleGlyph(S.glyph,L);
    const dim = S.iso && !(S.iso.l === li && S.iso.p === null) ? 0.15 : 1;
    for (const part of L.parts) {
      const a = { d: part.d, fill: 'none', 'fill-rule': 'nonzero', opacity: L.opacity * dim };
      if (part.fusion || L.paint !== 'stroke') a.fill = part.fusion ? paint.stroke : paint.fill;
      const style = core.strokeStyle(styled, S.rt, part);
      if (!part.fusion && L.paint !== 'fill') Object.assign(a, { stroke: paint.stroke, 'stroke-width': layerWidth, 'stroke-linecap': style.cap, 'stroke-linejoin': style.join });
      el('path', a, gL);
      if (!part.fusion && L.paint !== 'fill') gL.insertAdjacentHTML('beforeend', core.strokeTipsSVG(styled, part.d, { mode: 'baked', weight: layerWidth, color: paint.stroke, opacity: L.opacity * dim, layerIndex: li, part }));
    }
  });
  // isolated object: drawn on its own at full strength over the dimmed glyph
  const gI = $('gIso'); gI.innerHTML = '';
  if (S.iso && S.iso.p !== null) {
    const L = S.glyph.layers[S.iso.l], styled=layerStyleGlyph(S.glyph,L), layerWidth=L.strokeWidth ?? W, n = getNode(S.iso); let fm = null;
    try { fm = core.form(n, ancestorsOf(S.iso), styled.setStyle?.rounding || 0, S.glyph.corner?.all ? S.glyph.corner : null); } catch (e) {}
    if (fm) {
      const col = L.color || ROLE_CANVAS[L.role || 'primary'] || 'var(--text)', paint = L.paint || 'stroke';
      const colors=paintColors(L,S.glyph,{colors:ROLE_CANVAS,fallback:col});
      const gradient=gradientSVG(S.resolved[S.iso.l],S.glyph,`canvas-fill-${S.iso.l}`);if(gradient)colors.fill=gradient.fill;
      let items = [].concat(fm.closed ? [{ d: core.itemD(fm.closed) }] : [], fm.open.map(o => ({ d: core.itemD(o), cap: o.data && o.data.cap })));
      const fused=S.resolved[S.iso.l].parts.filter(part=>part.fusion && JSON.stringify(part.fusion.path)===JSON.stringify(S.iso.p));
      if(fused.length)items=fused;
      for (const it of items) {
        const a = { d: it.d, fill: it.fusion ? colors.stroke : paint !== 'stroke' ? colors.fill : 'none', 'data-iso': '1' };
        const style = core.strokeStyle(styled, S.rt, it);
        if (!it.fusion && paint !== 'fill') Object.assign(a, { stroke: colors.stroke, 'stroke-width': layerWidth, 'stroke-linecap': style.cap, 'stroke-linejoin': style.join });
        el('path', a, gI);
        if (!it.fusion && paint !== 'fill') gI.insertAdjacentHTML('beforeend', core.strokeTipsSVG(styled, it.d, { mode: 'baked', weight: layerWidth, color: colors.stroke, layerIndex: S.iso.l }));
      }
    }
  }
  const gO = $('gOrig'); gO.innerHTML = '';
  const original = ORIG.get(S.glyph.name);
  if (S.show.original && original) {
    for (const layer of core.resolve(original)) {
      for (const path of layer.parts || []) el('path', { d: path.d, fill: layer.paint === 'fill' ? 'var(--orig)' : 'none', stroke: 'var(--orig)', 'stroke-width': original.weight || 1.2 }, gO);
    }
  }
  $('origBtn').disabled = !original;
  $('origBtn').title = original ? 'Show the starter icon before edits' : 'No starter reference for this icon';
  const gF = $('gForms'); gF.innerHTML = '';
  formCache = leafList().map(f => { let fm = null; try { const own = itemMirror(f.n); fm = core.form(own && !own.legacy ? { ...f.n, symmetry: undefined } : f.n, f.anc); } catch (e) {} return Object.assign(f, { fm }); });
  renderGuides();
  renderSelection();
}
function renderRedrawReference() {
  const group = $('gReference');
  // This group also carries the older bitmap reference, which remains independent of redraw art.
  group.innerHTML = referenceSVG(S.glyph, true);
  const reference = S.glyph.redrawReference;
  if (reference && !reference.hidden) drawRedrawReference(group, reference);
}
function drawRedrawReference(group, reference) {
  const cached = resolveRedrawReference(reference);
  for (const layer of cached.layers) {
    if (!layer.visible || !layer.d) continue;
    const styled = layerStyleGlyph(cached.glyph, layer), weight = layer.strokeWidth ?? REDRAW_REFERENCE_RUNTIME.weight;
    for (const part of layer.parts) {
      const stroke = !part.fusion && layer.paint !== 'fill', fill = !!part.fusion || layer.paint !== 'stroke';
      const attrs = { d: part.d, fill: fill ? 'var(--redraw-reference)' : 'none', opacity: layer.opacity ?? 1, 'pointer-events': 'none' };
      if (stroke) {
        const style = core.strokeStyle(styled, REDRAW_REFERENCE_RUNTIME, part);
        Object.assign(attrs, { stroke: 'var(--redraw-reference)', 'stroke-width': weight, 'stroke-linecap': style.cap, 'stroke-linejoin': style.join });
      }
      el('path', attrs, group);
      if (stroke) group.insertAdjacentHTML('beforeend', core.strokeTipsSVG(styled, part.d, { mode: 'baked', weight, fixedWidth: true, color: 'var(--redraw-reference)', opacity: layer.opacity, part }));
    }
  }
}
// ---------- cutters: the later children of a subtract group, drawn dashed when their group or they are selected ----------
function cutterActive(l, opPath) {
  return S.sel.some(s => s.l === l && (s.p === null || prefixOf(s.p, opPath) || prefixOf(opPath, s.p)));
}
function cutterVisible(l, cutPath) { return S.iso ? inIso(l, cutPath) : (S.show.cutters || cutterActive(l, cutPath.slice(0, -1))); }
function renderCutters() {
  const g = $('gCut'); g.innerHTML = '';
  S.glyph.layers.forEach((L, l) => {
    if (L.visible === false) return;
    const walk = (n, p, anc) => {
      if (!n || n.hidden || !n.children) return;
      const cuts = n.children.some((c, i) => isCutter(n, i)), shapes = drawLayout?.on && n.op !== 'compound' && (n.boolean || !isUnion(n)); // the draw layout shows every shape of a Boolean group
      if (cuts || shapes) {
        const active = cutterActive(l, p);
        n.children.forEach((c, i) => {
          const cut = isCutter(n, i); if (i === 0 || c.hidden || !cut && !shapes || !cutterVisible(l, p.concat(i))) return;
          let fm = null; try { fm = core.form(c, anc.concat([n])); } catch (e) {}
          if (!fm || !fm.d) return;
          el('path', Object.assign({ d: fm.d, fill: active && cut && c.edge !== 'open' ? 'var(--cutter-fill)' : 'none', stroke: cut ? 'var(--cutter)' : 'var(--sel)', 'stroke-width': active ? 1.6 : 1, 'stroke-dasharray': c.edge === 'open' ? '2 3' : '6 3', opacity: active ? 1 : 0.6, [cut ? 'data-cutter' : 'data-shape']: l + ':' + p.concat(i).join('.'), 'data-edge': c.edge || 'drawn' }, NS), g);
        });
      }
      n.children.forEach((c, i) => walk(c, p.concat(i), anc.concat([n])));
    };
    walk(L.node, [], []);
  });
}
function renderGuides() {
  const g = $('gGuides'); g.innerHTML = '';
  if (!S.show.guides) return;
  const v = S.view;
  for (const gd of S.glyph.guides || []) {
    const d = gd.axis === 'x' ? `M${gd.pos} ${v.y - 1}V${v.y + v.s + 1}` : `M${v.x - 1} ${gd.pos}H${v.x + v.s + 1}`;
    el('path', Object.assign({ d, stroke: 'var(--guide)', 'stroke-width': 1 }, NS), g);
  }
}
let activeHandles = [];
let handlePointer = null;
function handleAt(pos, ev) {
  const pulseWay = activeHandles.find(h => { const away = Math.hypot(h.x - pos.x, h.y - pos.y); return h.kind === 'pulse-way' && away <= 22 / pxPerUnit() && away <= Math.hypot(h.end.x - pos.x, h.end.y - pos.y); }); // nearer to the arrow than to the end of the line
  if (pulseWay) return pulseWay;
  if (drawLayout?.on && ev && ev.pointerType !== 'mouse') return nearestTarget(axisHandles, pos, grabReach(ev)) || nearestTarget(activeHandles, pos, handleReach(ev));
  const tolerance = 8 / pxPerUnit();
  return activeHandles.find(h => Math.hypot(h.x-pos.x, h.y-pos.y) <= tolerance)
    || axisHandles.find(h => Math.hypot(h.x-pos.x, h.y-pos.y) <= tolerance);
}
/** as far as an anchor's reach, but never so far that a small shape is all handles */
function handleReach(ev) {
  const corners = activeHandles.filter(h => h.kind === 'tscale'), reach = grabReach(ev);
  if (!corners.length) return reach;
  const side = axis => Math.max(...corners.map(h => h[axis])) - Math.min(...corners.map(h => h[axis]));
  return Math.min(reach, Math.max(8 / pxPerUnit(), Math.min(side('x'), side('y')) / 3));
}
function renderHandleHover() {
  let overlay = $('gHandleHover');
  if (!overlay) overlay = el('g', { id: 'gHandleHover', 'pointer-events': 'none', 'aria-hidden': 'true' }, cv);
  overlay.replaceChildren();
  const hit = handlePointer && !drag && !penDraft ? handleAt(handlePointer) : null;
  cv.removeAttribute('data-handle-hover');
  if (!hit) return;
  cv.setAttribute('data-handle-hover', hit.kind);
  const attrs = { cx: hit.x, cy: hit.y, r: 9 / pxPerUnit(), fill: 'none', ...NS };
  el('circle', { ...attrs, stroke: 'var(--canvas-bg)', 'stroke-width': 5 }, overlay);
  el('circle', { ...attrs, stroke: 'var(--sel)', 'stroke-width': 2 }, overlay);
}
let penHover = null;
let penCloseHover = null;
const grabReach = ev => (GRAB_REACH[ev?.pointerType] || GRAB_REACH.mouse) / pxPerUnit();
/** the anchor a Pen press takes hold of instead of adding another: {s, i, x, y, action: 'continue' | 'move'} */
function penGrab(pos, ev, only = null) {
  const draft = penDraft && getNode(penDraft.s);
  const forms = draft ? [{ s: penDraft.s, n: draft }] : formCache.filter(f => f.n.shape === 'pen' && !f.n.deform?.length && !f.n.hidden && S.glyph.layers[f.l].visible !== false && inIso(f.l, f.p) && (!f.cut || cutterVisible(f.l, f.cut)) && (!only || only(f))).map(f => ({ s: { l: f.l, p: f.p }, n: f.n }));
  const anchors = forms.flatMap(({ s, n }) => {
    const M = fullMatrix(s), last = n.pts.length - 1, cut = draft ? null : cutOf(s);
    return n.pts.map((q, i) => ({ s, i, ...ap(M, q), action: !n.closed && (i === last || i === 0 && !draft) ? 'continue' : 'move' })).filter(q => !(cut?.(q) > 1e-3));
  });
  const best = nearestTarget(anchors, pos, grabReach(ev));
  if (!best || draft && best.i === 0 && draft.pts.length > 1) return null; // the first anchor of the path in progress closes it
  // A curve handle of the selection that is nearer than the anchor keeps its own press; a corner's rounding handle does not.
  const away = q => Math.hypot(q.x - pos.x, q.y - pos.y);
  return !draft && activeHandles.some(h => h.kind === 'ctrl' && away(h) < away(best)) ? null : best;
}
const capture = ev => { try { cv.setPointerCapture(ev.pointerId); } catch {} };
function startPenGrab(target, pos, ev) {
  grabHover = insertHover = penHover = null;
  const { s, i } = target, n = getNode(s);
  if (target.action === 'move') {
    if (!penDraft) S.sel = [s];
    S.anchor = i; drag = { kind: 'anchor', s, i, Mi: inv(fullMatrix(s)), from: pos, moved: false };
    status(`Anchor ${i + 1}: drag to move it.`);
  } else {
    const turned = i === 0 && n.pts.length > 1;
    if (turned) reversePath(n);
    S.sel = [s]; S.anchor = null; penDraft = { s, turned }; // finishPen turns it back unless something was drawn
    drag = { kind: 'continue', from: pos, moved: false };
    status('Continuing this path. Drag away, or tap where the next anchor goes.');
  }
  capture(ev); refresh(true);
}
/** drawing away from an end point: the next anchor follows until the lift */
function continueDrag(pos, ev) {
  const n = getNode(penDraft?.s); if (!n) return;
  if (!drag.moved && Math.hypot(pos.x - drag.from.x, pos.y - drag.from.y) <= grabReach(ev)) return;
  const q = ap(inv(fullMatrix(penDraft.s)), drawPt(pos, penDraft.s)), next = { x: r4(q.x), y: r4(q.y) };
  if (drag.moved) n.pts[n.pts.length - 1] = next; else n.pts.push(next);
  drag.moved = true; refresh(false);
}
function penClosingPoint(pos, ev) {
  const node=penDraft && getNode(penDraft.s);
  if(!node?.pts || node.pts.length<2)return null;
  const first=ap(fullMatrix(penDraft.s),node.pts[0]);
  return Math.hypot(first.x-pos.x,first.y-pos.y)<=grabReach(ev) ? first : null;
}
let grabHover = null; // pen tool near an anchor: what a press would take hold of
let insertHover = null; // pen tool over an outline: where a click would add an anchor
/** selection-dependent overlays: forms, symmetry ghosts, axes, isolation bar */
function renderOverlays() {
  const gF = $('gForms'); gF.innerHTML = '';
  for(const f of formsIn(S.glyph)) {
    if(!f.node.component || f.node.hidden || f.ancestors.some(n=>n.hidden) || S.glyph.layers[f.l].visible===false || S.iso && !inIso(f.l,f.p))continue;
    const selection={l:f.l,p:f.p};
    try {const fm=core.form(f.node,ancestorsOf(selection));if(fm.d)el('path',Object.assign({d:fm.d,fill:'none',stroke:'var(--component)','stroke-width':1.5,'stroke-dasharray':'10 4','data-component':f.node.component.id},NS),gF);}catch {}
  }
  // noise control: outside isolation only the selected object's forms are outlined (Forms toggle = show all);
  // inside isolation, every form of the isolated object and nothing else
  const gG = $('gGhost'); gG.innerHTML = '';
  const scopes = symScopes();
  for (const f of formCache) {
    if (!f.fm || !f.fm.d || f.n.hidden || S.glyph.layers[f.l].visible === false) continue;
    if (!(S.iso ? inIso(f.l, f.p) : (S.show.forms || selCovers(f.l, f.p)))) continue;
    if(!f.n.component) el('path', Object.assign({ d: f.fm.d, ...shownSide(f), fill: 'none', stroke: 'var(--form)', 'stroke-width': 1, 'stroke-dasharray': '4 3', 'data-form': f.l + ':' + f.p.join('.') }, NS), gF);
    // the mirrored / rotated images: live, dashed, never hit-tested (pointer-events: none on the group)
    for (const m of ghostMatrices(scopes, f.l, f.p)) el('path', Object.assign({ d: tfD(f.fm.d, m), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1, 'stroke-dasharray': '1.5 2.5', opacity: .65, 'data-ghost': f.l + ':' + f.p.join('.') }, NS), gG);
  }
  renderAxes(scopes);
  renderGeometryInspection();
  renderMeasurements();
  appStudio?.render();
  $('cleanupSelectedBtn').disabled=!S.selectedAnchors.length && S.anchor==null;
  $('cleanupSelectionHint').textContent=S.selectedAnchors.length ? `${S.selectedAnchors.length} selected anchors. Undo restores the original.` : 'Select anchors to simplify. Undo restores the original.';
  renderIsoBar();
}
// Editable anchors are independent of evaluated rounding and boolean output.
// Convert primitives only when their anchors are actually selected.
function anchorPointsForNode(node, selection) {
  const points = [];
  const owner = selection;
  const converted = node.shape === 'pen' ? null : core.toPen(node);
  const walk = (current, currentSelection, parent) => {
    const matrix = mul(parent, core.nodeMatrix(current));
    if (current.shape === 'pen') current.pts.forEach((q, index) => points.push({ ...ap(matrix, q), index, selection: currentSelection, owner, converted, node: current, key: treeKey(currentSelection), name: current.name || node.name || node.shape }));
    else (current.children || []).forEach((child, i) => walk(child, {l:currentSelection.l,p:currentSelection.p.concat(i)}, matrix));
  };
  if (converted || node.shape === 'pen') walk(converted || node, selection, parentMatrix(selection));
  return points;
}
function sourceAnchorPoints() {
  const points = [];
  for (const form of leafList()) {
    if (S.glyph.layers[form.l].visible === false || !inIso(form.l, form.p)) continue;
    const cut = cutOf(form); points.push(...anchorPointsForNode(form.n, { l: form.l, p: form.p }).filter(point => !(cut?.(point) > 1e-3)));
  }
  return points;
}
function materializeAnchorPoints(points, save = true) {
  const owners = new Set();
  for (const point of points) {
    if (!point.converted || owners.has(treeKey(point.owner))) continue;
    owners.add(treeKey(point.owner));
    const s = point.owner;
    if (s.p.length) getParent(s).children[s.p.at(-1)] = clone(point.converted);
    else layerOf(s).node = clone(point.converted);
  }
  if (owners.size && save) commit();
}
function renderGeometryInspection() {
  const forms = formCache.filter(f => f.fm && !f.n.hidden && S.glyph.layers[f.l].visible !== false);
  const report = inspectGeometry(forms);
  const selected = forms.filter(f => selCovers(f.l, f.p));
  const shown = (S.iso ? forms.filter(f => inIso(f.l, f.p)) : selected.length ? selected : forms);
  const keys = new Set(shown.map(f => `${f.l}:${f.p.join('.')}`));
  const sourcePoints = sourceAnchorPoints();
  const points = sourcePoints.filter(point => keys.has(treeKey(point.owner)));
  const listedPoints = S.selectedAnchors.length ? points.filter(point=>anchorSelected(point.selection,point.index)) : points;
  const rows = $('pointRows'); rows.replaceChildren();
  for (const point of listedPoints) {
    const row = rows.insertRow();
    const active = anchorSelected(point.selection, point.index);
    row.dataset.sourcePoint = `${point.key}:${point.index}`;
    row.classList.toggle('selected', active); row.setAttribute('aria-selected', String(active));
    row.tabIndex = 0;
    const selectPoint = (event = {}) => {
      materializeAnchorPoints([point]);
      if (!event.shiftKey) S.selectedAnchors = [];
      S.sel = [point.selection]; S.sourceAnchor = { key: point.key, index: point.index }; S.anchor = null; S.hmode = 'shape';
      const node = getNode(point.selection);
      if (node?.shape === 'pen') {
        const index = point.index;
        if (index >= 0) { selectAnchor(point.selection, index, event.shiftKey); setTool('direct'); }
      }
      refresh(true);
    };
    row.onclick = selectPoint;
    row.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectPoint(event); } };
    for (const value of [`${point.name} [${point.key}]`, point.index + 1, r4(point.x), r4(point.y)]) row.insertCell().textContent = String(value);
    const tag = document.createElement('input'); tag.type = 'checkbox';
    const node = point.converted ? null : getNode(point.selection);
    const whole = !!S.glyph.corner?.all; tag.checked = whole ? node?.shape !== 'pen' || cutBack(cornerLook(S.glyph, node, point.index)) > 0 : !Array.isArray(node?.roundingAnchors) || node.roundingAnchors.includes(point.index);
    tag.setAttribute('aria-label', `Round ${point.name} anchor ${point.index + 1}`);
    tag.onclick = event => event.stopPropagation();
    tag.onkeydown = event => event.stopPropagation();
    tag.onchange = () => {
      materializeAnchorPoints([point]);
      const target = getNode(point.selection);
      if (whole) { const at = [{ node: target, index: point.index }]; if (tag.checked) clearOwn(S.glyph, core, at); else setOwn(S.glyph, core, at, { style: 'sharp' }); commit(); refresh(true); return; }
      if (!Array.isArray(target.roundingAnchors)) target.roundingAnchors = points.filter(p => p.key === point.key).map(p => p.index);
      target.roundingAnchors = tag.checked ? [...new Set([...target.roundingAnchors, point.index])] : target.roundingAnchors.filter(i => i !== point.index);
      commit(); refresh(true);
    };
    row.insertCell().appendChild(tag);
  }
  const overlay = $('gPoints'); overlay.replaceChildren();
  if (S.show.points || S.sourceAnchor) {
    const px = 1 / pxPerUnit();
    const unique = new Map(points.map(point => [`${r4(point.x)},${r4(point.y)}`, point]));
    for (const point of unique.values()) {
      const active = anchorSelected(point.selection, point.index);
      if (!S.show.points && !active) continue;
      if (active) el('circle', { cx: point.x, cy: point.y, r: 7 * px, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 2 * px, 'data-selected-source-point': 'true' }, overlay);
      pointMarker(point, 2.5*px, anchorMarker(point.node, point.index, layerStyleGlyph(S.glyph,layerOf(point.selection)).setStyle, S.glyph.corner), active, overlay, px);
      const parts = [];
      if (S.show.anchorNumbers) parts.push(`#${point.index + 1}`);
      if (S.show.anchorValues) parts.push(`${r4(point.x)}, ${r4(point.y)}`);
      if (parts.length) {
        const label = el('text', { x: point.x + 5 * px, y: point.y - 5 * px, class: 'point-coordinate', 'font-size': 10 * px }, overlay);
        label.textContent = parts.join(' · ');
      }
    }
  }
  $('geometrySummary').textContent = `${sourcePoints.length} source points · ${report.overlaps.length ? `${report.overlaps.length} coincident segment(s) to inspect` : 'No coincident source segments detected'}. ${selected.length ? 'Showing selected objects.' : 'Showing all objects.'}`;
  const list = $('overlapList'); list.replaceChildren();
  for (const overlap of report.overlaps) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'overlap-item';
    button.textContent = `${overlap.a.name} / ${overlap.b.name}: ${overlap.partial ? 'partially overlapping line' : 'coincident segment'}`;
    button.onclick = () => { S.sel = [overlap.a.selection, overlap.b.selection]; renderTree(); renderInspector(); renderSelection(); };
    list.appendChild(button);
  }
}
let measurementCache = { key: null, bounds: null };
function measurementAnchors() {
  return S.selectedAnchors.map(anchor => {
    const point = getNode(anchor.selection)?.pts?.[anchor.index];
    if (!point) return null;
    const matrix = fullMatrix(anchor.selection);
    return { ...anchor, point, matrix, world: ap(matrix, point) };
  }).filter(Boolean);
}
function measurementExportSize() {
  const output = S.libraryProperties?.output;
  return output ? (output.profile === 'custom' ? output.sizes.at(-1) : OUTPUT_PROFILES[output.profile].size) : S.glyph.exportSize || (S.glyph.kind === 'app-icon' ? 1024 : 24);
}
function measurementObjectBounds() {
  const opts = { mode: 'baked', weight: S.rt.weight, cap: S.rt.cap, join: S.rt.join };
  const key = JSON.stringify([S.glyph, S.sel, opts]);
  if (measurementCache.key === key) return measurementCache.bounds;
  const selections = S.sel.filter(s => !S.sel.some(other => other !== s && other.l === s.l && (other.p === null || s.p !== null && prefixOf(other.p, s.p))));
  const layers = selections.map(selection => {
    const layer = layerOf(selection);
    if (selection.p === null) return layer;
    let node = getNode(selection);
    for (const ancestor of ancestorsOf(selection).slice().reverse()) {
      let transform = ancestor.transform;
      // An implicit pivot belongs to the complete ancestor, not just this selected child.
      if (transform && !transform.origin) {
        const geometry = core.evalNode({ ...ancestor, transform: undefined, array: undefined, pulses: undefined });
        const items = [...(geometry.closed ? [geometry.closed] : []), ...geometry.open];
        const bounds = items.reduce((bounds, item) => bounds ? bounds.unite(item.bounds) : item.bounds.clone(), null);
        if (bounds) transform = { ...transform, origin: [bounds.center.x, bounds.center.y] };
      }
      node = { op: 'union', children: [node], transform, symmetry: ancestor.symmetry, array: ancestor.array, pulses: ancestor.pulses, deform: ancestor.deform, hidden: ancestor.hidden };
    }
    return { ...layer, node };
  });
  const glyph = { ...S.glyph, layers };
  let bounds = null;
  let markup;try{markup=core.toSVG(glyph,opts);}catch{return null;}
  const svg = new DOMParser().parseFromString(markup, 'image/svg+xml');
  for (const path of svg.querySelectorAll('path')) {
    if (!path.getAttribute('d') || path.getAttribute('opacity') === '0') continue;
    const item = new paper.CompoundPath({ pathData: path.getAttribute('d'), insert: false });
    const stroke = path.getAttribute('stroke');
    if (stroke && stroke !== 'none') {
      item.strokeColor = '#000'; item.strokeWidth = +path.getAttribute('stroke-width');
      item.strokeCap = path.getAttribute('stroke-linecap') || 'butt'; item.strokeJoin = path.getAttribute('stroke-linejoin') || 'miter'; item.miterLimit = 4;
    }
    const b = stroke && stroke !== 'none' ? item.strokeBounds : item.bounds;
    bounds = bounds ? bounds.unite(b) : b.clone(); item.remove();
  }
  measurementCache = { key, bounds };
  return bounds;
}
function renderMeasurements() {
  const details = $('measurementDetails'); details.replaceChildren();
  const anchors = measurementAnchors();
  const row = (name, value) => {
    const label = document.createElement('span'); label.textContent = name;
    const output = document.createElement('output'); output.textContent = `${r4(value)} units`; output.dataset.measurement = name;
    details.append(label, output);
  };
  let distance = 0;
  if (anchors.length) {
    const xs = anchors.map(a => a.world.x), ys = anchors.map(a => a.world.y);
    row('Width', Math.max(...xs) - Math.min(...xs)); row('Height', Math.max(...ys) - Math.min(...ys));
    if (anchors.length >= 2) {
      const start = anchors[0].world, end = anchors.at(-1).world;
      row('ΔX', end.x - start.x); row('ΔY', end.y - start.y);
      distance = Math.hypot(end.x - start.x, end.y - start.y); row('Distance', distance);
    }
  } else if (S.sel.length) {
    try { const bounds = measurementObjectBounds(); if (bounds) { row('Width', bounds.width); row('Height', bounds.height); } } catch { /* Invalid geometry is already reported by refresh. */ }
  }
  $('measurementActions').hidden = anchors.length < 2;
  $('roundDistancePixel').disabled = !distance;
  $('roundDistancePixel').title = `Nearest positive pixel distance at ${measurementExportSize()} px output; keeps the first anchor fixed.`;
  $('roundDistanceSnap').disabled = !distance || !S.snap;
  $('roundDistanceSnap').title = S.snap ? `Nearest positive multiple of ${S.snap} units; keeps the first anchor fixed.` : 'Choose a Snap spacing first.';
  $('measurementHint').textContent = anchors.length >= 2 ? `${anchors.length} anchors · first-to-last straight-line distance in selection order. Rounding keeps the first fixed and scales the selected points and handles. Pixel = 24 / ${measurementExportSize()} units.` : anchors.length ? 'Select another anchor to measure distance.' : S.sel.length ? 'Visible bounds, including stroke. Values use drawing-plane units.' : 'Select an object or two or more anchors.';
}
function roundMeasuredDistance(step) {
  const anchors = measurementAnchors(); if (anchors.length < 2 || !step) return;
  if (anchors.some(a => Math.abs(a.matrix[0] * a.matrix[3] - a.matrix[1] * a.matrix[2]) < 1e-9)) { status('Cannot resize anchors in an object with zero scale.', true); return; }
  const start = anchors[0].world, end = anchors.at(-1).world, distance = Math.hypot(end.x - start.x, end.y - start.y);
  if (!distance) return;
  const target = Math.max(step, Math.round(distance / step) * step), scale = target / distance;
  for (const { point, matrix, world } of anchors) {
    const local = ap(inv(matrix), { x: start.x + (world.x - start.x) * scale, y: start.y + (world.y - start.y) * scale });
    point.x = r4(local.x); point.y = r4(local.y);
    for (const handle of ['in', 'out']) if (point[handle]) point[handle] = point[handle].map(v => r4(v * scale));
  }
  commit(); refresh(true); status(`Rounded selected distance from ${r4(distance)} to ${r4(target)} units. First anchor retained. Undo restores the original.`);
}
$('roundDistancePixel').onclick = () => roundMeasuredDistance(24 / measurementExportSize());
$('roundDistanceSnap').onclick = () => roundMeasuredDistance(S.snap);
function anchorSelected(selection, index) { return S.selectedAnchors.some(anchor => same(anchor.selection, selection) && anchor.index === index); }
function selectAnchor(selection, index, extend = false) {
  if (!extend) S.selectedAnchors = [];
  const existing = S.selectedAnchors.findIndex(anchor => same(anchor.selection, selection) && anchor.index === index);
  if (extend && existing >= 0) S.selectedAnchors.splice(existing, 1);
  else if (existing < 0) S.selectedAnchors.push({ selection: clone(selection), index });
  S.sel = S.selectedAnchors.length ? S.selectedAnchors.map(anchor => anchor.selection).filter((selection, i, all) => all.findIndex(other => same(other, selection)) === i) : [selection];
  S.anchor = S.selectedAnchors.find(anchor => same(anchor.selection, primarySel()))?.index ?? null;
}
const areaLabels={marquee:'Marquee',lasso:'Lasso',polygon:'Polygon lasso'};
function areaBase(event, scope) { return {scope,combine:event.altKey?'subtract':event.shiftKey?'add':'replace',base:clone(scope==='anchors'?S.selectedAnchors:S.sel)}; }
function renderArea(points) {
  $('anchorMarquee')?.remove();if(!points.length)return;
  el('path',{id:'anchorMarquee',d:points.map((p,i)=>`${i?'L':'M'}${p.x},${p.y}`).join('')+(points.length>2?'Z':''),fill:'var(--sel)','fill-opacity':0.12,stroke:'var(--sel)','stroke-width':1/pxPerUnit(),'stroke-dasharray':`${4/pxPerUnit()} ${3/pxPerUnit()}`,'pointer-events':'none'},cv);
}
function applyAreaSelection(points, state) {
  $('anchorMarquee')?.remove();if(points.length<3)return;
  const region=new paper.Path({insert:false,closed:true,segments:points.map(p=>[p.x,p.y])}), hits=[];
  if(state.scope==='anchors') {
    const enclosed = sourceAnchorPoints().filter(point => region.contains([point.x,point.y]));
    if (state.combine !== 'subtract') materializeAnchorPoints(enclosed);
    for (const {selection,index} of enclosed) hits.push({selection,index});
  } else {
    const candidates = new Map();
    for(const form of formCache) {
      if(form.n.hidden || S.glyph.layers[form.l].visible===false || !inIso(form.l,form.p) || !form.fm)continue;
      const paths=[...(form.fm.closed?[form.fm.closed]:[]),...form.fm.open];
      const selection=isoTargetFor(form)||{l:form.l,p:form.p};
      const key=treeKey(selection);
      if(!candidates.has(key))candidates.set(key,{selection,paths:[]});
      candidates.get(key).paths.push(...paths);
    }
    for(const candidate of candidates.values()) {
      if(candidate.paths.length && candidate.paths.every(path=>pathEnclosedBy(region,path)))hits.push(candidate.selection);
    }
  }
  region.remove();
  const equal=state.scope==='anchors'?(a,b)=>same(a.selection,b.selection)&&a.index===b.index:same;
  const values=(state.combine==='subtract'?state.base.filter(a=>!hits.some(b=>equal(a,b))):state.combine==='add'?[...state.base,...hits]:hits).filter((a,i,all)=>all.findIndex(b=>equal(a,b))===i);
  if(state.scope==='anchors'){S.selectedAnchors=values;S.sel=values.map(a=>a.selection).filter((s,i,all)=>all.findIndex(other=>same(other,s))===i);S.hmode='shape';}
  else {S.sel=values;S.selectedAnchors=[];}
  S.anchor=S.selectedAnchors.find(a=>same(a.selection,primarySel()))?.index ?? null;S.sourceAnchor=null;refresh(true);
  status(`Selected ${values.length} ${state.scope}. Shift adds; Option/Alt subtracts.`);
}
/** the area tool of the draw layout takes whole shapes, or points when it is chosen from Element; a second tap changes its shape */
let areaOf='objects'; // what is selected, by the last of Object, Edge and Anchor: it stays while another tool is used
const LEVELS={select:'objects',edge:'edges',direct:'anchors'},areaShape=()=>S.areaMode==='marquee'?'marquee':'lasso';
function chooseArea() {
  if(S.tool==='area'){S.areaMode=areaShape()==='lasso'?'marquee':'lasso';try{localStorage.setItem('gw-area-mode',S.areaMode);}catch{}updateAreaTool();drawLayout.sync();return;}
  setTool('area');
}
function finishAreaPolygon() {
  if(!areaPolygon)return;
  const pending=areaPolygon;areaPolygon=null;
  const points=[...pending.points],last=points.at(-1);
  if(pending.cursor && last && Math.hypot(pending.cursor.x-last.x,pending.cursor.y-last.y)>1e-7)points.push(pending.cursor);
  applyAreaSelection(points,{...pending,mode:'polygon'});
}
function pointMarker(point, size, kind, selected, parent, px, attrs = {}) {
  const common = { fill: selected ? 'var(--sel)' : 'var(--canvas-bg)', stroke: selected ? 'var(--sel)' : 'var(--anchor-idle)', 'stroke-width': 1.5 * px, 'data-point-kind': kind, 'data-selected': String(selected), ...attrs };
  if (kind === 'circle') return el('circle', { ...common, cx: point.x, cy: point.y, r: size }, parent);
  if (kind === 'diamond') return el('path', { ...common, d: `M${point.x} ${point.y-size*1.3}L${point.x+size*1.3} ${point.y}L${point.x} ${point.y+size*1.3}L${point.x-size*1.3} ${point.y}Z` }, parent);
  return el('rect', { ...common, x: point.x-size, y: point.y-size, width: size*2, height: size*2 }, parent);
}
function startAnchorDrag(position, pointerId, anchors = S.selectedAnchors) {
  drag = { kind: 'anchors', from: position, starts: anchors.map(anchor => ({ ...clone(anchor), point: clone(getNode(anchor.selection).pts[anchor.index]), Mi: inv(fullMatrix(anchor.selection)) })), moved: false };
  cv.setPointerCapture(pointerId);
}
function renderSelection() {
  renderCutters(); // cutter visibility follows the selection
  renderOverlays();
  const gS = $('gSel'); gS.innerHTML = '';
  const px = 1 / pxPerUnit();
  activeHandles = [];
  for (const s of S.sel) {
    if (s.p === null) continue;
    const n = getNode(s); if (!n) continue;
    let fm = null; try { const own = itemMirror(n); fm = core.form(own && !own.legacy ? { ...n, symmetry: undefined } : n, ancestorsOf(s)); } catch (e) {}
    if (fm && fm.d) el('path', Object.assign({ d: fm.d, ...shownSide(s), fill: 'none', stroke: n.component ? 'var(--component)' : 'var(--sel)', 'stroke-width': 1.5, ...(n.component ? {'stroke-dasharray':'10 4','data-component':n.component.id} : {}) }, NS), gS);
  }
  renderCopies(gS, px);
  const ps = primarySel(); const n = ps && ps.p !== null && getNode(ps);
  const sz = 4.5 * px;
  const square = h => el('rect', Object.assign({ x: h.x - sz, y: h.y - sz, width: sz * 2, height: sz * 2, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 1.5 }, NS), gS);
  const anchorMode=S.tool==='direct' || S.tool==='area' && S.areaScope==='anchors';
  const shapeSelections = anchorMode ? S.sel : S.sel.length === 1 && (S.tool === 'select' || (S.tool === 'pen' && !penDraft)) && S.hmode === 'shape' ? [ps] : [];
  for (const selection of shapeSelections) {
    if (selection.p === null) continue;
    const node = getNode(selection); if (!node?.shape || S.tool === 'direct' && node.shape !== 'pen') continue;
    const M = fullMatrix(selection), Mi = inv(M);
    let raw = handlesFor(node, px / Math.max(1e-3, Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]))));
    // While drawing, only the anchors and the curve handles of the chosen one: the others would take the next stroke.
    if (drawLayout?.on && S.tool === 'pen') raw = raw.filter(h => h.kind === 'pt' && h.ai != null || h.kind === 'ctrl' && h.of === S.anchor);
    // What the mirror cuts away has no points either; the path that is being drawn or dragged keeps all of its own.
    const cut = drag || penDraft && same(penDraft.s, selection) ? null : cutOf(selection), gone = i => cut && node.pts?.[i] && cut(ap(M, node.pts[i])) > 1e-3;
    if (cut) raw = raw.filter(h => !gone(h.ai ?? h.of ?? h.cornerIndex));
    for (const h of raw) {
      const d = ap(M, h), H = { ...h, x: d.x, y: d.y, M, Mi, s: selection };
      activeHandles.push(H);
      if (h.kind === 'ctrl') { const a = ap(M, { x: h.anchor[0], y: h.anchor[1] }); el('path', Object.assign({ d: `M${a.x} ${a.y}L${d.x} ${d.y}`, stroke: 'var(--sel)', 'stroke-width': 1 }, NS), gS); }
      if (H.kind === 'pt') pointMarker(H, sz, H.ai != null ? anchorMarker(node, H.ai, layerStyleGlyph(S.glyph,layerOf(selection)).setStyle, S.glyph.corner) : 'square', H.ai != null && (anchorSelected(selection, H.ai) || (!S.selectedAnchors.length && same(selection, ps) && H.ai === S.anchor)), gS, px, { 'data-anchor': H.ai ?? '', 'data-anchor-object': treeKey(selection) });
      else if (H.kind === 'radius' || H.kind === 'ctrl') el('circle', Object.assign({ cx: H.x, cy: H.y, r: sz*.85, fill: H.kind === 'ctrl' && !H.apart ? 'var(--canvas-bg)' : 'var(--sel)', stroke: 'var(--sel)', 'stroke-width': 1.2, ...(H.apart ? { 'data-broken': 'true' } : {}), ...(H.cornerIndex!=null ? {'data-radius-anchor':H.cornerIndex} : {}) }, NS), gS);
      else el('path', Object.assign({ d: `M${H.x} ${H.y-sz*1.2}L${H.x+sz*1.2} ${H.y}L${H.x} ${H.y+sz*1.2}L${H.x-sz*1.2} ${H.y}Z`, fill: 'var(--sel)', stroke: 'var(--sel)', 'stroke-width': 1 }, NS), gS);
      if (H.kind === 'radius' && H.rounded && H.corner) {
        const corner = ap(M,H.corner), b = norm(H.x-corner.x,H.y-corner.y), t = {x:-b.y,y:b.x};
        const arcPoint = (out,side) => ({x:H.x+(b.x*out+t.x*side)*px,y:H.y+(b.y*out+t.y*side)*px});
        const a=arcPoint(3,-5), c=arcPoint(10,0), e=arcPoint(3,5);
        el('path',{d:`M${a.x} ${a.y}Q${c.x} ${c.y} ${e.x} ${e.y}`,fill:'none',stroke:'var(--sel)','stroke-width':1.5,'data-rounding-handle-arc':H.cornerIndex,...NS},gS);
      }
    }
  }
  if (n && S.sel.length === 1 && !anchorMode) {
    if (S.hmode === 'transform') {
      const b = core.rawBounds(n);
      if (b) {
        const M = fullMatrix(ps), Mp = parentMatrix(ps);
        const corners = [[b[0], b[1]], [b[0] + b[2], b[1]], [b[0] + b[2], b[1] + b[3]], [b[0], b[1] + b[3]]].map(c => ap(M, { x: c[0], y: c[1] }));
        el('path', Object.assign({ d: 'M' + corners.map(c => c.x + ' ' + c.y).join('L') + 'Z', fill: 'none', stroke: 'var(--sel)', 'stroke-width': 1, 'stroke-dasharray': '3 2' }, NS), gS);
        corners.forEach(c => activeHandles.push({ x: c.x, y: c.y, kind: 'tscale' }));
        const top = ap(M, { x: b[0] + b[2] / 2, y: b[1] }), ctr = ap(M, { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 });
        const dv = { x: top.x - ctr.x, y: top.y - ctr.y }, dl = Math.hypot(dv.x, dv.y) || 1;
        const knob = { x: top.x + dv.x / dl * 22 * px, y: top.y + dv.y / dl * 22 * px, kind: 'trotate' };
        el('path', Object.assign({ d: `M${top.x} ${top.y}L${knob.x} ${knob.y}`, stroke: 'var(--sel)', 'stroke-width': 1 }, NS), gS);
        activeHandles.push(knob);
        const t = n.transform && Array.isArray(n.transform.origin) ? n.transform.origin : [b[0] + b[2] / 2, b[1] + b[3] / 2];
        const o = ap(Mp, { x: t[0], y: t[1] });
        if (!drawLayout?.on) activeHandles.push({ x: o.x, y: o.y, kind: 'torigin' }); // it would take the press that moves the shape
        for (const H of activeHandles) {
          if (H.kind === 'tscale') square(H);
          if (H.kind === 'trotate') el('circle', Object.assign({ cx: H.x, cy: H.y, r: sz, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 1.5 }, NS), gS);
          if (H.kind === 'torigin') { el('circle', Object.assign({ cx: H.x, cy: H.y, r: sz * 1.1, fill: 'none', stroke: 'var(--guide)', 'stroke-width': 1.5 }, NS), gS); el('path', Object.assign({ d: `M${H.x - sz * 1.8} ${H.y}H${H.x + sz * 1.8}M${H.x} ${H.y - sz * 1.8}V${H.y + sz * 1.8}`, stroke: 'var(--guide)', 'stroke-width': 1.2 }, NS), gS); }
        }
        if (drag?.kind === 'trotate') renderRotationLabel(gS, knob, ctr, px);
      }
    }
  }
  if (insertHover && S.tool === 'pen' && !penDraft) {
    if (insertHover.f) el('path', { d: insertHover.f.fm.d, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 4, 'stroke-opacity': .45, 'data-lit': 'true', ...NS }, gS);
    el('circle', Object.assign({ cx: insertHover.x, cy: insertHover.y, r: sz * 1.1, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 1.5, 'data-insert': '1' }, NS), gS);
    el('path', Object.assign({ d: `M${insertHover.x - sz * .6} ${insertHover.y}H${insertHover.x + sz * .6}M${insertHover.x} ${insertHover.y - sz * .6}V${insertHover.y + sz * .6}`, stroke: 'var(--sel)', 'stroke-width': 1.2 }, NS), gS);
  }
  if (grabHover && S.tool === 'pen') {
    el('circle', Object.assign({ cx: grabHover.x, cy: grabHover.y, r: sz * 2.5, fill: 'var(--sel)', 'fill-opacity': 0.2, stroke: 'var(--sel)', 'stroke-width': 2, 'data-grab': grabHover.action }, NS), gS);
    if (grabHover.action === 'continue') el('circle', Object.assign({ cx: grabHover.x, cy: grabHover.y, r: sz, fill: 'var(--sel)' }, NS), gS);
  }
  // pen draft feedback
  if (penDraft && S.tool === 'pen') {
    const pn = getNode(penDraft.s);
    if (pn && pn.pts && pn.pts.length) {
      const M = fullMatrix(penDraft.s);
      pn.pts.forEach((q, i) => { const d = ap(M, q); el('rect', Object.assign({ x: d.x - sz, y: d.y - sz, width: sz * 2, height: sz * 2, fill: i === 0 ? 'var(--sel)' : 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 1.5 }, NS), gS); });
      if (penHover) { const last = ap(M, pn.pts[pn.pts.length - 1]); el('path', Object.assign({ d: `M${last.x} ${last.y}L${penHover.x} ${penHover.y}`, stroke: 'var(--sel)', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, NS), gS); }
      if (penCloseHover) el('circle',Object.assign({cx:penCloseHover.x,cy:penCloseHover.y,r:sz*2.5,fill:'none',stroke:'var(--sel)','stroke-width':2,'data-close-preview':'true'},NS),gS);
    }
  }
  renderEdges(gS, px); renderGuide(gS, px);
  renderExceptions(gS, px);
  if (drag?.kind === 'handle' && drag.h.kind === 'ctrl' && !getNodeOrNull(drag.s)?.pts?.[drag.h.of]?.[drag.h.side]) { // the handle is about to go
    const at = ap(drag.h.M, drag.start.pts[drag.h.of]); el('circle', { cx: at.x, cy: at.y, r: sz * 2.5, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 2, 'data-snap-in': 'true', ...NS }, gS);
  }
  if (held?.remove) {
    const at = ap(fullMatrix(held.remove.s), getNode(held.remove.s).pts[held.remove.i]);
    el('circle', { cx: at.x, cy: at.y, r: sz * 3, fill: 'var(--danger)', 'fill-opacity': .2, stroke: 'var(--danger)', 'stroke-width': 2, 'data-remove': 'true', ...NS }, gS);
    el('path', { d: `M${at.x - sz} ${at.y - sz}L${at.x + sz} ${at.y + sz}M${at.x + sz} ${at.y - sz}L${at.x - sz} ${at.y + sz}`, stroke: 'var(--danger)', 'stroke-width': 2, ...NS }, gS);
  }
  renderHandleHover(); renderMergePreview(); renderReadout();
}
function renderRotationLabel(parent, knob, center, px) {
  const n = getNodeOrNull(drag.s), angle = n?.transform?.rotate; if (angle == null) return;
  const dx = knob.x - center.x, dy = knob.y - center.y, length = Math.hypot(dx, dy) || 1, step = 48 * px, width = 56 * px, height = 24 * px, inset = 4 * px;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  let x = clamp(knob.x + dx / length * step, S.view.x + width / 2 + inset, S.view.x + S.view.s - width / 2 - inset), y = clamp(knob.y + dy / length * step, S.view.y + height / 2 + inset, S.view.y + S.view.s - height / 2 - inset);
  if (Math.hypot(x - knob.x, y - knob.y) < 36 * px) {
    const corners = [[S.view.x + width / 2 + inset, S.view.y + height / 2 + inset], [S.view.x + S.view.s - width / 2 - inset, S.view.y + height / 2 + inset], [S.view.x + width / 2 + inset, S.view.y + S.view.s - height / 2 - inset], [S.view.x + S.view.s - width / 2 - inset, S.view.y + S.view.s - height / 2 - inset]];
    [x, y] = corners.sort((a, b) => Math.hypot(b[0] - knob.x, b[1] - knob.y) - Math.hypot(a[0] - knob.x, a[1] - knob.y))[0];
  }
  const label = el('g', { 'data-rotation': '', 'pointer-events': 'none', transform: S.view.r ? `rotate(${-S.view.r} ${x} ${y})` : '' }, parent);
  el('rect', { x: x - width / 2, y: y - height / 2, width, height, rx: height / 2, fill: 'var(--panel)', stroke: 'var(--sel)', 'stroke-width': 1 * px, ...NS }, label);
  const text = el('text', { x, y: y + 4 * px, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 12 * px, 'font-family': 'inherit', ...NS }, label); text.textContent = rotationText(angle);
}
/** a ring with a dot marks each point with a corner or line end of its own: on the selected shapes, or everywhere while the Corners strip is open */
function renderExceptions(gS, px) {
  if (!drawLayout?.on || ['stroke', 'erase'].includes(drag?.kind)) return;
  const own = exceptionsOf(S.glyph, core); if (!own.length) return; const wide = drawLayout.cornersOpen, sz = 4.5 * px;
  for (const { l, p, n } of leafList()) {
    const mine = own.filter(({ node }) => node === n); if (!mine.length || S.glyph.layers[l].visible === false || !wide && !(S.tool !== 'select' && S.sel.some(s => s.l === l && s.p && same(s.p, p)))) continue;
    const M = fullMatrix({ l, p }), cut = cutOf({ l, p });
    for (const { index } of mine) {
      const at = ap(M, n.pts[index]); if (cut?.(at) > 1e-3) continue;
      el('circle', { cx: at.x, cy: at.y, r: sz * 2.2, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.8, 'data-exception': String(index), ...NS }, gS); el('circle', { cx: at.x, cy: at.y, r: 2 * px, fill: 'var(--accent)', stroke: 'var(--canvas-bg)', 'stroke-width': .8, ...NS }, gS);
    }
  }
}
// ---------- the numbers of the point or handle being adjusted, at the top of the view ----------
let lastHandle = null; // { on, s, i, side }: the curve handle dragged last, shown until something else is selected
const selectionKey = () => JSON.stringify([S.glyph.name, S.sel, S.anchor, S.selectedAnchors]);
function readoutState() {
  if (held?.remove) return { note: 'Lift to remove this point' };
  if (drag?.broke) return { note: 'Handles apart: each moves alone' };
  if (touchView?.turnedFrom != null) return { note: `Canvas ${Math.round(S.view.r || 0)}°` };
  const world = ({ s, i }) => {
    const point = getNodeOrNull(s)?.pts?.[i]; if (!point) return null;
    const M = fullMatrix(s), arm = side => Array.isArray(point[side]) ? { [side]: apv(M, { x: point[side][0], y: point[side][1] }) } : {};
    return { ...ap(M, point), ...arm('in'), ...arm('out') };
  };
  const kind = drag?.kind, h = kind === 'handle' ? drag.h : null, last = () => ({ s: penDraft.s, i: getNode(penDraft.s).pts.length - 1 });
  if (kind === 'stroke' || kind === 'erase') return {};
  if (kind === 'trotate') return { rotation: getNodeOrNull(drag.s)?.transform?.rotate ?? 0 };
  if (kind?.startsWith('axis-')) { const a = core.axisOf(drag.sym); return { note: kind === 'axis-rot' ? `Mirror line ${a.angle}°` : `Mirror line at ${r4(a.x)}, ${r4(a.y)}` }; }
  if (kind === 'handle' && drag.h.turns) return { note: `Mirror line ${itemMirror(getNode(drag.s))?.sym?.axis?.angle ?? getNode(drag.s).array?.angle ?? 0}°` };
  if (h?.kind === 'ctrl') lastHandle = { on: selectionKey(), s: drag.s, i: h.of, side: h.side };
  else if (drag && kind !== 'move' || lastHandle && lastHandle.on !== selectionKey()) lastHandle = null;
  if (lastHandle) { const point = world(lastHandle); if (point) return { points: [point], side: lastHandle.side, chosen: [{ s: lastHandle.s, i: lastHandle.i }] }; }
  if (h?.kind === 'radius' && h.cornerIndex != null) return { radius: cutBack(cornerLook(S.glyph, getNode(drag.s), h.cornerIndex)) };
  if (h?.kind === 'pt' && h.ai == null) { const at = activeHandles[drag.index]; return at ? { points: [{ x: at.x, y: at.y }] } : {}; }
  if (kind === 'pen' && penDraft) { const point = world(last()); return { points: point ? [point] : [], side: point?.out ? 'out' : null, chosen: point ? [last()] : [] }; }
  const chosen = kind === 'anchor' ? [{ s: drag.s, i: drag.i }] : kind === 'continue' && drag.moved && penDraft ? [last()] : h?.ai != null ? [{ s: drag.s, i: h.ai }]
    : S.selectedAnchors.length ? S.selectedAnchors.map(({ selection, index }) => ({ s: selection, i: index })) : S.anchor != null && primarySel()?.p ? [{ s: primarySel(), i: S.anchor }] : penDraft && getNodeOrNull(penDraft.s)?.pts?.length ? [last()] : [];
  const points = chosen.map(world).filter(Boolean); if (!points.length) return {}; const edges = chosenEdges().map(edgeNow);
  const pulled = ['anchor', 'anchors'].includes(kind) || h; if (pulled && !drag.began) drag.began = points[0];
  return { points, chosen, ...(edges.length ? { edges: { count: edges.length, ...(edges.length === 1 ? edgeLine(edges[0]) : edges.length === 2 ? { between: between(...edges) } : {}), ...(kind === 'extend' && drag.guide ? { by: drag.guide.by } : {}) } } : {}), moved: pulled && drag.moved ? { x: points[0].x - drag.began.x, y: points[0].y - drag.began.y } : null };
}
function renderReadout() {
  const state = readoutState(); if (drawLayout?.on) { drawLayout.point(state); return; }
  const parts = pointReadout(state), key = JSON.stringify(parts);
  for (const line of root.querySelectorAll('.canvas-wrap > .point-readout')) {
    if (line.dataset.key === key) continue;
    line.dataset.key = key; line.hidden = !parts.length;
    line.replaceChildren(...parts.map(([name, value]) => { const part = document.createElement('span'), label = document.createElement('small'); label.textContent = name; part.append(label, value && ` ${value}`); return part; }));
  }
}
// ---------- what the info bar and a point's options change ----------
const chosenPoints = () => (readoutState().chosen || []).filter(({ s, i }) => getNodeOrNull(s)?.pts?.[i]);
/** runs change(node, i, to, back) for each chosen point of a path, as one undo step; `to` and `back` turn a handle into what the canvas shows, and back */
function changePoints(change) {
  const list = chosenPoints().filter(({ s }) => getNode(s).shape === 'pen'); if (!list.length) return;
  for (const { s, i } of list) {
    const node = getNode(s); for (const own of [...ancestorsOf(s), node]) pinOrigin(own, core.rawBounds);
    const M = fullMatrix(s), Mi = inv(M), by = m => v => { const q = apv(m, { x: v[0], y: v[1] }); return [q.x, q.y]; }; change(node, i, by(M), by(Mi), { M, Mi, s });
  }
  commit(); refresh(true);
}
const movePoint = (node, i, { M, Mi }, change) => { const q = ap(Mi, change(ap(M, node.pts[i]))); node.pts[i].x = r4(q.x); node.pts[i].y = r4(q.y); };
const pointActions = {
  kind(list) {
    const own = list.map(({ s, i }) => ({ node: getNodeOrNull(s), i })).filter(({ node, i }) => node?.shape === 'pen' && node.pts[i]), smooth = own.map(({ node, i }) => isSmooth(node, i));
    return { smooth: smooth.length > 0 && smooth.every(Boolean), corner: smooth.length > 0 && !smooth.some(Boolean), sides: own.length === 1 ? sidesOf(own[0].node, own[0].i) : [], handles: own.some(({ node, i }) => node.pts[i].in || node.pts[i].out) };
  },
  set(name, value) {
    const [side, key] = name.split('.');
    changePoints((node, i, to, back, at) => {
      if (key) { setArm(node, i, side, { [key]: value }, to, back); return; }
      movePoint(node, i, at, p => ({ ...p, [name]: value })); if (!penDraft && !S.proximityMerge) trimAtMirror(at.s);
    });
  },
  setKind: smooth => changePoints((node, i) => { if (isSmooth(node, i) !== smooth) (smooth ? makeSmooth : makeCorner)(node, i); }),
  round: () => changePoints((node, i, to, back, at) => { const tenth = v => Math.round(v * 10) / 10; for (const side of ['in', 'out']) if (node.pts[i][side]) node.pts[i][side] = back(tenths(to(node.pts[i][side]))).map(r4); movePoint(node, i, at, p => ({ x: tenth(p.x), y: tenth(p.y) })); }),
  remove() { deleteAnchor(); },
};
const pointAnchors = () => chosenPoints().map(({ s, i }) => ({ selection: s, index: i }));

// ---------- edges: the lines between two points ----------
S.edges = []; let edgeHover = null, edgesDone = false, edgeNote = ''; // edgesDone: they were just aligned, so the next tap starts a new selection
const sameEdge = (a, b) => a.index === b.index && same(a.selection, b.selection);
/** the selected edges; they count only while their points are selected, so whatever changes the selection lets go of them too */
const chosenEdges = () => S.tool !== 'edge' ? [] : S.edges.filter(({ selection, index }) => { const node = getNodeOrNull(selection); return node?.shape === 'pen' && index < edgeCount(node) && edgeEnds(node, index).every(i => anchorSelected(selection, i)); });
const edgeNow = ({ selection, index }) => ({ node: getNode(selection), index, M: fullMatrix(selection) });
const endsOf = edges => edges.flatMap(({ selection, index }) => edgeEnds(getNode(selection), index).map(i => ({ selection: clone(selection), index: i }))).filter((a, i, all) => all.findIndex(b => sameEdge(a, b)) === i);
function pickEdges(edges) {
  S.edges = edges; S.selectedAnchors = endsOf(edges); S.sel = edges.map(edge => clone(edge.selection)).filter((s, i, all) => all.findIndex(other => same(other, s)) === i);
  S.anchor = null; S.sourceAnchor = null; S.iso = null; edgesDone = false; edgeNote = ''; edgeHover = null; renderTree(); renderInspector(); renderSelection(); syncToggles();
}
/** the edge under the pointer, as { l, p, index }; index is null for a shape that is not a path yet */
function edgeAt(pos, reach) {
  const pt = new paper.Point(pos.x, pos.y); let best = null;
  for (const f of formCache) {
    if (!f.fm || !f.n.shape || f.n.hidden || S.glyph.layers[f.l].visible === false || !inIso(f.l, f.p)) continue;
    const pen = f.n.shape === 'pen' && !f.n.deform?.length, path = pen && f.n.pts.length > 1 ? penPath(paper, f.n) : null; if (path) path.transform(new paper.Matrix(...fullMatrix(f))); if (pen && !path) continue;
    for (const it of path ? [path] : [...(f.fm.closed ? [f.fm.closed] : []), ...f.fm.open]) {
      const near = it.getNearestLocation(pt); if (!near || near.distance > reach || best && near.distance >= best.distance - (isSel(f) ? 1e-6 : 0) || cutOf(f)?.(near.point) > 1e-3) continue;
      best = { l: f.l, p: f.p, index: path ? near.curve.index : null, distance: near.distance };
    }
  }
  return best;
}
/** the same, once that shape is a path */
function takeEdge(pos, reach) {
  let hit = edgeAt(pos, reach); if (hit && hit.index == null) { const pen = penAt({ l: hit.l, p: hit.p }, pos); if (pen) { commit(); refresh(true); hit = edgeAt(pos, reach); } else hit = null; }
  return hit?.index == null ? null : { selection: { l: hit.l, p: clone(hit.p) }, index: hit.index };
}
/** the ends of selected edges under the pointer, the nearest point first; toward its middle a short edge keeps two thirds for itself */
function gripsAt(pos, reach) {
  const found = chosenEdges().flatMap(edge => { const { a, b, length } = edgeLine(edgeNow(edge)); return [a, b].flatMap((p, end) => {
    const q = end ? a : b, inward = length > 1e-6 ? ((pos.x - p.x) * (q.x - p.x) + (pos.y - p.y) * (q.y - p.y)) / length : 0, distance = Math.hypot(pos.x - p.x, pos.y - p.y); return distance <= reach && inward <= length / 3 ? [{ edge, end, at: p, distance }] : [];
  }); }).sort((a, b) => a.distance - b.distance);
  return found.filter(({ at }) => Math.hypot(at.x - found[0].at.x, at.y - found[0].at.y) < 1e-3);
}
/** a tap on a grip is a tap on the edge there */
function tapEdge(pos, reach) {
  const edge = takeEdge(pos, reach); if (!edge) return; const before = edgesDone ? [] : chosenEdges(), left = before.filter(other => !sameEdge(other, edge)); pickEdges(left.length < before.length ? left : [...before, edge]);
}
/** the lines of all other shapes as they are shown, reflected halves and copies too: { items, map, back, cut }, where `map` takes the shape to that place */
function otherLines(selections) {
  const mirror = symOn(S.glyph.symmetry) && core.symmetryMatrices(S.glyph.symmetry);
  return formCache.flatMap(f => {
    const layer = S.glyph.layers[f.l]; if (!f.fm || f.n.hidden || layer.visible === false || f.cut && !cutterVisible(f.l, f.cut) || selections.some(s => same({ l: f.l, p: f.p }, s))) return [];
    const maps = copyMaps(f), items = [...(f.fm.closed ? [f.fm.closed] : []), ...f.fm.open], cut = cutOf(f);
    return (mirror && layer.symmetry !== false && !leftAlone(f.l, f.p) ? mirror.flatMap(own => maps.map(map => mul(own, map))) : maps).map(map => ({ items, map, back: inv(map), cut }));
  });
}
/** where the line of a pulled end crosses them: distances from where the end began */
function crossingsOf({ from, way }, lines) {
  const ends = [-60, 60].map(by => ({ x: from.x + way.x * by, y: from.y + way.y * by }));
  return lines.flatMap(({ items, map, back, cut }) => { const line = new paper.Path.Line({ from: ap(back, ends[0]), to: ap(back, ends[1]), insert: false }); return items.flatMap(item => line.getIntersections(item)).filter(({ point }) => !(cut?.(point) > 1e-3)).map(({ point }) => { const p = ap(map, point); return (p.x - from.x) * way.x + (p.y - from.y) * way.y; }); });
}
/** the nearest place on them within reach, or null */
function placeOn(lines, pos, reach) {
  let best = null; for (const { items, map, back, cut } of lines) for (const item of items) { const near = item.getNearestPoint(new paper.Point(ap(back, pos))); if (!near || cut?.(near) > 1e-3) continue; const p = ap(map, near), distance = Math.hypot(p.x - pos.x, p.y - pos.y); if (distance <= reach && !(best?.distance <= distance)) best = { ...p, distance }; }
  return best;
}
const HOLDS = 8, ALONG = .36; // how close a stop holds, in screen pixels; and a drag within 20 degrees of a line goes along it
/** moves pulled ends as far as the pointer went along the first; crossings hold it first, then the grid */
function goAlong(pulled, crossings, go) {
  const { from, way } = pulled[0], by = go.x * way.x + go.y * way.y, [stop] = crossings.filter(at => Math.abs(at - by) * pxPerUnit() <= HOLDS).sort((a, b) => Math.abs(a - by) - Math.abs(b - by)), axis = Math.abs(way.x) > Math.abs(way.y) ? 'x' : 'y';
  const went = extend(pulled, stop ?? (S.snap ? (snapV(from[axis] + way[axis] * by) - from[axis]) / way[axis] : by)); drag.guide = { from, way, by: went, stop: stop != null && Math.abs(went - stop) < 1e-6 };
}
/** Snap lines: dragged points stay on the lines beside them, or one point lands on the line of another shape. False when the drag is free. */
function followLines(go, starts, whole) {
  drag.guide = null; if (!S.lines || !drawLayout?.on) return false;
  if (!drag.slide) {
    for (const { selection } of starts) for (const own of [...ancestorsOf(selection), getNode(selection)]) pinOrigin(own, core.rawBounds);
    const away = p => Math.hypot(p.x - drag.from.x, p.y - drag.from.y), points = starts.map(({ selection, index }) => { const node = getNode(selection), M = fullMatrix(selection); return { node, index, M, from: ap(M, node.pts[index]), pulls: pullsAt(node, index, M, i => !starts.some(other => other.index === i && same(other.selection, selection))) }; }).sort((a, b) => away(a.from) - away(b.from));
    drag.slide = { points, lines: otherLines(starts.map(start => start.selection)), crossings: new Map() };
  }
  const { points, lines, crossings } = drag.slide, first = points.flatMap(({ pulls }) => pulls).find(({ way }) => { const by = Math.abs(go.x * way.x + go.y * way.y), off = Math.abs(go.x * way.y - go.y * way.x); return off <= by * ALONG; });
  if (first) { if (!crossings.has(first)) crossings.set(first, crossingsOf(first, lines)); goAlong(slideWith(points, first), crossings.get(first), go); return true; }
  const at = points[0].from, place = !whole && placeOn(lines, { x: at.x + go.x, y: at.y + go.y }, HOLDS / pxPerUnit()); if (!place) return false;
  for (const { node, index, M, from } of points) { const q = ap(inv(M), { x: from.x + place.x - at.x, y: from.y + place.y - at.y }); node.pts[index].x = r4(q.x); node.pts[index].y = r4(q.y); }
  drag.guide = { from: place, by: 0, stop: true }; return true;
}
/** one point under the pointer, in Draw and with the Pen */
function dragAnchor(pos) {
  const { s, i, Mi } = drag, point = getNode(s).pts[i], start = drag.start ||= ap(fullMatrix(s), point);
  if (!followLines({ x: pos.x - start.x, y: pos.y - start.y }, [{ selection: s, index: i }])) { const q = ap(Mi, drawPt(pos, s)); point.x = r4(q.x); point.y = r4(q.y); }
  drag.moved = true; refresh(false);
}
/** pulls an end along its edge; of two selected edges that meet there, the one the pull follows */
function pullEdge(pos) {
  const go = { x: pos.x - drag.from.x, y: pos.y - drag.from.y };
  if (!drag.pulled) {
    for (const { selection } of chosenEdges()) for (const own of [...ancestorsOf(selection), getNode(selection)]) pinOrigin(own, core.rawBounds);
    const edges = chosenEdges(), now = edges.map(edgeNow), pulls = drag.grips.map(({ edge, end }) => ({ edge, pulled: pulledWith({ ...now[edges.findIndex(other => sameEdge(other, edge))], end }, now) })).filter(({ pulled }) => pulled.length), along = ({ pulled: [{ way }] }) => Math.abs(go.x * way.x + go.y * way.y);
    const best = pulls.sort((a, b) => along(b) - along(a))[0]; if (!best) return; drag.pulled = best.pulled; drag.crossings = S.lines ? crossingsOf(best.pulled[0], otherLines([best.edge.selection])) : [];
  }
  goAlong(drag.pulled, drag.crossings, go); drag.moved = true; refresh(false);
}
/** a tap adds an edge or takes it back, a drag moves it; an end of a selected edge is pulled along it */
function pressEdge(pos, ev) {
  const reach = grabReach(ev), grips = gripsAt(pos, reach);
  if (grips.length) { drag = { kind: 'extend', from: pos, grips, reach, moved: false, rest: { x: ev.clientX, y: ev.clientY } }; cv.setPointerCapture(ev.pointerId); return; }
  const edge = takeEdge(pos, reach);
  if (!edge) { if (!ev.shiftKey) pickEdges([]); drag = { kind: 'area-selection', mode: 'marquee', edges: true, from: pos, to: pos }; cv.setPointerCapture(ev.pointerId); return; }
  const before = edgesDone ? [] : chosenEdges(), was = before.some(other => sameEdge(other, edge));
  if (!was) pickEdges([...before, edge]);
  startAnchorDrag(pos, ev.pointerId, was ? S.selectedAnchors : endsOf([edge])); Object.assign(drag, { edge, was, rest: { x: ev.clientX, y: ev.clientY } });
}
function touchEdges(points) {
  $('anchorMarquee')?.remove(); const box = new paper.Path({ segments: points.map(p => [p.x, p.y]), closed: true, insert: false }), found = [];
  if (Math.hypot(box.bounds.width, box.bounds.height) * pxPerUnit() > 6) for (const f of formCache) {
    if (!f.fm || f.n.shape !== 'pen' || f.n.deform?.length || f.n.hidden || f.cut && !cutterVisible(f.l, f.cut) || S.glyph.layers[f.l].visible === false || f.n.pts.length < 2) continue;
    const path = penPath(paper, f.n); path.transform(new paper.Matrix(...fullMatrix(f)));
    for (const curve of path.curves) { const line = new paper.Path({ insert: false, segments: [new paper.Segment(curve.point1, null, curve.handle1), new paper.Segment(curve.point2, curve.handle2, null)] }); if (box.contains(curve.point1) || line.intersects(box)) found.push({ selection: { l: f.l, p: clone(f.p) }, index: curve.index }); }
  }
  if (S.tool === 'area') { if (!found.length) return; setTool('edge'); } pickEdges(found);
}
function alignEdges(align) {
  const edges = chosenEdges(); if (!edges.length) return;
  for (const { selection } of edges) for (const own of [...ancestorsOf(selection), getNode(selection)]) pinOrigin(own, core.rawBounds);
  const result = align(edges.map(edgeNow)), { changed, ends, of } = align === makeParallel ? { changed: result } : result;
  edgesDone = true; edgeNote = ends === 0 ? 'There is no line beside this edge. Select a second one.' : ends < of ? 'Square at one end: the sides are not parallel.' : changed ? '' : align === makeParallel ? 'They were parallel already.' : 'It was square already.';
  if (changed) commit(); refresh(true); renderTree(); syncToggles();
}
function deleteEdges() {
  const paths = new Map(); for (const { selection, index } of chosenEdges()) { const key = treeKey(selection); if (!paths.has(key)) paths.set(key, { selection, indexes: [] }); paths.get(key).indexes.push(index); }
  const own = [...paths.values()].map(({ selection, indexes }) => ({ node: getNode(selection), parent: selection.p.length ? getParent(selection) : null, layer: layerOf(selection), indexes }));
  if (own.some(({ node, layer }) => node.closed && (layer.paint || 'stroke') !== 'stroke')) { edgeNote = 'A solid needs all its edges. Make it an outline first.'; syncToggles(); return; }
  if (own.some(({ parent }) => parent && (parent.boolean || parent.op && parent.op !== 'union'))) { edgeNote = 'Turn Boolean off for this group first.'; syncToggles(); return; }
  for (const { node, parent, layer, indexes } of own) {
    pinOrigin(node, core.rawBounds); const left = withoutEdges(node, indexes);
    if (parent) { pinOrigin(parent, core.rawBounds); parent.children.splice(parent.children.indexOf(node), 1, ...left); } else layer.node = left.length === 1 ? left[0] : { op: 'union', children: left };
  }
  pickEdges([]); commit(); refresh(true);
}
/** the edge under the Pencil, and the selected ones; a ring at both ends marks the one that stays while others turn */
function renderEdges(gS, px) {
  if (S.tool !== 'edge') return; const edges = chosenEdges(), draw = (edge, look) => { const { a, b, out, in: into } = edgeLine(edgeNow(edge)); el('path', { d: `M${a.x} ${a.y}C${out.x} ${out.y} ${into.x} ${into.y} ${b.x} ${b.y}`, fill: 'none', stroke: 'var(--sel)', 'stroke-linecap': 'round', ...look, ...NS }, gS); return [a, b]; };
  for (const selection of S.sel) { const node = selection.p && getNodeOrNull(selection); if (node?.shape === 'pen') for (const point of node.pts) { const { x, y } = ap(fullMatrix(selection), point); el('circle', { cx: x, cy: y, r: 3 * px, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 1.2, ...NS }, gS); } }
  if (edgeHover?.index != null && getNodeOrNull(edgeHover)?.pts && !drag) draw({ selection: { l: edgeHover.l, p: edgeHover.p }, index: edgeHover.index }, { 'stroke-width': 5, 'stroke-opacity': .35, 'data-edge-hover': 'true' });
  edges.forEach((edge, i) => { const ends = draw(edge, { 'stroke-width': 5, 'data-edge': edge.index }); if (!i && edges.length > 1) for (const { x, y } of ends) el('circle', { cx: x, cy: y, r: 6 * px, fill: 'var(--canvas-bg)', stroke: 'var(--sel)', 'stroke-width': 3, 'data-edge-stays': 'true', ...NS }, gS); });
  for (const edge of edges) { const { a, b } = edgeLine(edgeNow(edge)); [a, b].forEach((p, end) => el('circle', { cx: p.x, cy: p.y, r: (edgeHover?.grip && !drag && Math.hypot(edgeHover.grip.x - p.x, edgeHover.grip.y - p.y) < 1e-3 ? 6 : 4) * px, fill: 'var(--sel)', stroke: 'var(--canvas-bg)', 'stroke-width': 1.2, 'data-edge-end': end, ...NS }, gS)); }
}
/** while points go along a line: that line, and a ring where they are held */
function renderGuide(gS, px) {
  if (!drag?.guide) return; const { from, way, by, stop } = drag.guide, on = by => way ? { x: from.x + way.x * by, y: from.y + way.y * by } : from, [p, q, end] = [on(-60), on(60), on(by)];
  if (way) el('path', { d: `M${p.x} ${p.y}L${q.x} ${q.y}`, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 1.2, 'stroke-dasharray': '5 5', 'data-extend': 'true', ...NS }, gS); if (stop) el('circle', { cx: end.x, cy: end.y, r: 9 * px, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 2, 'data-extend-stop': 'true', ...NS }, gS);
}

/** a curve handle follows the pointer; close to its point it goes, and that side becomes a corner */
const SNAP_IN = 12;
function pullArm(node, { h, start }, pos, ev) {
  const at = start.pts[h.of], point = ap(h.M, at), local = q => { const p = ap(h.Mi, q); return [r4(p.x - at.x), r4(p.y - at.y)]; };
  const arm = S.snap === TENTH && tenths([pos.x - point.x, pos.y - point.y]), to = arm ? { x: point.x + arm[0], y: point.y + arm[1] } : snapPt(pos), scale = Math.sqrt(Math.abs(h.M[0] * h.M[3] - h.M[1] * h.M[2])) || 1;
  const next = turnArm(ev.altKey ? { ...at, broken: true } : at, h.side, local(to), SNAP_IN / pxPerUnit() / scale, local(pos)); if (!at.broken) delete next.broken;
  node.pts[h.of] = next;
}
/** a second tap on the same point retracts or restores its handles when it lifts, so a tap followed by a drag still moves the point */
let tapped = null; // { s, i, turned, t, x, y }: the point tapped last
const retractedHandles = new Map();
const TAP_AGAIN = 400;
const retractedKey = (s, i, node) => `${S.glyph.name}:${treeKey(s)}:${node.name}:${i}:${node.pts.length}`;
/** still the same shape: one of the other points is where it was, on the canvas or as seen from this one */
const samePlace = (was, now, i) => was.some((p, k) => k !== i && (Math.hypot(p.x - now[k].x, p.y - now[k].y) < 1e-3 || Math.hypot(p.x - was[i].x - now[k].x + now[i].x, p.y - was[i].y - now[k].y + now[i].y) < 1e-3));
const places = node => node.pts.map(({ x, y }) => ({ x, y }));
function togglePointHandles() {
  changePoints((node, i, to, back, { s }) => {
    const point = node.pts[i], key = retractedKey(s, i, node);
    if (point.in || point.out) { retractedHandles.set(key, { ...(point.in ? { in: clone(point.in) } : {}), ...(point.out ? { out: clone(point.out) } : {}), ...(point.broken ? { broken: true } : {}), places: places(node) }); makeCorner(node, i); return; }
    const saved = retractedHandles.get(key); if (saved && samePlace(saved.places, places(node), i)) { const { places, ...handles } = clone(saved); Object.assign(point, handles); return; }
    const { corner, r } = point, tagged = node.roundingAnchors && [...node.roundingAnchors]; makeSmooth(node, i); if (corner) point.corner = corner; if (r != null) point.r = r; if (tagged) node.roundingAnchors = tagged; // the corner setting stays
  });
}
function noteTap(own, ev) {
  const before = tapped, { start, press } = own, now = performance.now(); tapped = null;
  if (!drawLayout?.on || !['pen', 'direct'].includes(S.tool) || now - press.t > TAP_AGAIN || !restsAt(press, ev)) return;
  if (S.tool === 'pen' && !penDraft?.turned && JSON.stringify(S.glyph) !== JSON.stringify(start.glyph)) return; // the tap added something
  const [at, more] = chosenPoints(); if (!at || more) return;
  const seen = toUnits(ev), pos = own.map ? ap(own.map, seen) : seen, point = ap(fullMatrix(at.s), getNode(at.s).pts[at.i]);
  if (Math.hypot(point.x - pos.x, point.y - pos.y) > grabReach(ev)) return;
  const again = before && press.t - before.t <= TAP_AGAIN && same(before.s, at.s) && (penDraft?.turned && !before.turned ? getNode(at.s).pts.length - 1 - before.i : before.i) === at.i && Math.hypot(ev.clientX - before.x, ev.clientY - before.y) <= (ev.pointerType === 'touch' ? 24 : 14);
  if (!again) { tapped = { ...clone(at), turned: !!penDraft?.turned, t: now, x: ev.clientX, y: ev.clientY }; return; }
  let { s, i } = at; if (penDraft) { penDraft.turned ||= before.turned; if (penDraft.turned) i = 0; finishPen(); } // the first tap had begun to continue this path
  S.sel = [clone(s)]; S.anchor = i; S.selectedAnchors = S.tool === 'direct' ? [{ selection: clone(s), index: i }] : []; renderTree(); renderInspector(); renderSelection(); togglePointHandles();
}
function toUnits(ev) { const pt = cv.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(cv.getScreenCTM().inverse()); return { x: q.x, y: q.y }; }
/** a point of a shape that its mirror does not show */
const cutAway = (f, point) => cutOf(f)?.(point) > 1e-3;
function hitForm(pos, tol = 6 / pxPerUnit()) {
  const pt = new paper.Point(pos.x, pos.y);
  let best = null;
  let bestCut = null;
  for (let i = formCache.length - 1; i >= 0; i--) {
    const f = formCache[i]; if (!f.fm || f.n.hidden || S.glyph.layers[f.l].visible === false) continue;
    if (!inIso(f.l, f.p)) continue; // isolation: the rest of the glyph does not take clicks
    // a cutter is only grabbable while it is drawn (show-cutters on, or its group selected)
    const edgeOnly = f.cut && !cutterVisible(f.l, f.cut); if (edgeOnly && !(drawLayout?.on && ['direct', 'edge'].includes(S.tool))) continue; // Edge and Anchor take the edge a cut leaves
    for (const it of [].concat(f.fm.closed ? [f.fm.closed] : [], f.fm.open)) {
      const near = it.getNearestPoint(pt); const dist = near ? near.getDistance(pt) : Infinity;
      if (dist <= tol && !cutAway(f, near)) return f;
      if (!edgeOnly && it.closed !== false && it.contains && it.contains(pt) && !cutAway(f, pt)) { if (f.cut) { if (!bestCut && cutterActive(f.l, f.cut.slice(0, -1))) bestCut = f; } else if (!best) best = f; }
    }
  }
  if(best || bestCut)return best || bestCut;
  for(let l=S.resolved.length-1;l>=0;l--)if(S.resolved[l].visible)for(const part of S.resolved[l].parts){
    if(!part.fusion || !inIso(l,part.fusion.path))continue;
    const ink=new paper.CompoundPath({pathData:part.d,insert:false});let inside;try{inside=ink.contains(pt);}finally{ink.remove();}
    if(inside){const p=part.fusion.path,sel={l,p};return {l,p,n:getNode(sel),anc:ancestorsOf(sel)};}
  }
  return null;
}
/** pen tool: the outline under the pointer (selected form first), with the nearest point on it */
function hitOutline(pos, tol = 6 / pxPerUnit(), only = null) {
  const pt = new paper.Point(pos.x, pos.y);
  const ps = primarySel();
  const order = formCache.slice().reverse().sort((a, b) => (ps && same(b, ps) ? 1 : 0) - (ps && same(a, ps) ? 1 : 0));
  for (const f of order) {
    if (!f.fm || f.n.hidden || S.glyph.layers[f.l].visible === false || !inIso(f.l, f.p)) continue;
    if (f.cut && !cutterVisible(f.l, f.cut) || only && !only(f)) continue;
    for (const it of [].concat(f.fm.closed ? [f.fm.closed] : [], f.fm.open)) {
      const near = it.getNearestPoint(pt);
      if (near && near.getDistance(pt) <= tol && !cutAway(f, near)) return { f, x: near.x, y: near.y };
    }
  }
  return null;
}
/** add an anchor where (pos) meets the form's outline; a primitive first becomes a pen path in place */
/** turns a shape into Pen paths in its place and gives the one nearest to pos, as { target, node } */
function penAt(target, pos) {
  const converted = core.toPen(getNode(target)); if (!converted) return null;
  if (target.p.length) getParent(target).children[target.p.at(-1)] = converted; else layerOf(target).node = converted;
  if (!converted.children) return { target, node: converted };
  let best = null;
  for (const leaf of leafList()) {
    if (leaf.l !== target.l || !prefixOf(target.p, leaf.p)) continue;
    const fm = core.form(leaf.n, leaf.anc), paths = [...(fm.closed ? fm.closed.children || [fm.closed] : []), ...fm.open], distance = Math.min(...paths.map(path => path.getNearestPoint([pos.x, pos.y])?.getDistance([pos.x, pos.y]) ?? Infinity));
    if (!best || distance < best.distance) best = { leaf, distance };
  }
  return best && { target: { l: best.leaf.l, p: best.leaf.p }, node: getNode(best.leaf) };
}
function insertAnchor(hit, ev) {
  let s = { l: hit.f.l, p: hit.f.p };
  let n = getNode(s);
  const originalMatrix = fullMatrix(s);
  const q = ap(inv(originalMatrix), { x: hit.x, y: hit.y });
  let converted = false;
  if (n.shape !== 'pen' || n.deform?.length || (n.pts || []).some(point => point.r > 0)) {
    const vector = core.toPen(n); if (!vector) return false;
    if (s.p.length) getParent(s).children[s.p.at(-1)] = vector; else layerOf(s).node = vector;
    n = vector; converted = true;
    if (n.children) {
      let nearest = [], distance = Infinity;
      const visit = (child, pathIndices) => {
        if (child.children) { child.children.forEach((nested, index) => visit(nested, pathIndices.concat(index))); return; }
        for (const path of core.shapeItems(child)) {
          const value = path.getNearestPoint(new paper.Point(q.x, q.y)).getDistance(new paper.Point(q.x, q.y));
          if (value < distance) { distance = value; nearest = pathIndices; }
        }
      };
      n.children.forEach((child, index) => visit(child, [index]));
      s = { l: s.l, p: s.p.concat(nearest) }; n = getNode(s);
    }
  }
  const Mi = inv(fullMatrix(s)), local = ap(Mi, { x: hit.x, y: hit.y });
  const nearAnchor = n.pts.findIndex(point => {
    const world = ap(fullMatrix(s), point);
    return Math.hypot(world.x - hit.x, world.y - hit.y) <= 6 / pxPerUnit();
  });
  if (ev.altKey || nearAnchor >= 0) {
    S.sel = [s]; S.anchor = nearAnchor >= 0 ? nearAnchor : null;
    if (converted) commit();
    if (ev.altKey && S.anchor != null) deleteAnchor();
    refresh(true); return true;
  }
  const result = core.insertPoint(n, local.x, local.y);
  if (!result) { if (converted) { commit(); refresh(true); } return false; }
  n.pts = result.node.pts;
  if (result.node.roundingAnchors) n.roundingAnchors = result.node.roundingAnchors;
  S.sel = [s]; S.anchor = result.index; insertHover = null;
  drag = { kind: 'anchor', s, i: result.index, Mi, from: { x: hit.x, y: hit.y }, moved: false };
  capture(ev);
  refresh(true);
  status(`${converted ? 'Converted to editable vectors · ' : ''}Point ${result.index + 1} added. Alt-click a point or press Delete to remove it.`);
  return true;
}
function toggleSmooth(s, i) {
  const n = getNode(s); if (!n || n.shape !== 'pen') return;
  const q = n.pts[i], N = n.pts.length;
  if (q.in || q.out) { delete q.in; delete q.out; status(`Anchor ${i + 1}: corner.`); }
  else {
    const pv = n.pts[(i - 1 + N) % N], nx = n.pts[(i + 1) % N];
    const first = !n.closed && i === 0, last = !n.closed && i === N - 1;
    const a = first ? q : pv, b = last ? q : nx;
    const t = norm(b.x - a.x, b.y - a.y); if (!t.l) return;
    const li = Math.hypot(q.x - pv.x, q.y - pv.y) / 3, lo = Math.hypot(nx.x - q.x, nx.y - q.y) / 3;
    if (!first) q.in = [r4(-t.x * li), r4(-t.y * li)];
    if (!last) q.out = [r4(t.x * lo), r4(t.y * lo)];
    delete q.r; status(`Anchor ${i + 1}: smooth.`);
  }
  S.anchor = i; commit(); refresh(true);
}
function deleteSelectedAnchors() {
  if (!(S.tool==='direct' || S.tool==='area' && S.areaScope==='anchors') || S.selectedAnchors.length < 2) return false;
  const groups = new Map();
  for (const anchor of S.selectedAnchors) { const key = treeKey(anchor.selection); if (!groups.has(key)) groups.set(key, { selection: anchor.selection, indices: [] }); groups.get(key).indices.push(anchor.index); }
  for (const { selection, indices } of groups.values()) { const node = getNode(selection); if (node.pts.length-indices.length < (node.closed ? 3 : 2)) { status('Keep at least three points on a closed path or two on an open path.', true); return true; } }
  for (const { selection, indices } of groups.values()) {
    const node = getNode(selection), removed = new Set(indices);
    node.pts = node.pts.filter((point,index) => !removed.has(index));
    if (Array.isArray(node.roundingAnchors)) node.roundingAnchors = node.roundingAnchors.filter(index => !removed.has(index)).map(index => index-indices.filter(other=>other<index).length);
  }
  S.selectedAnchors=[]; S.anchor=null; commit(); refresh(true); status('Selected anchors deleted.'); return true;
}
function deleteAnchor() {
  if (deleteSelectedAnchors()) return true;
  const s = primarySel(); const n = s && s.p !== null && getNode(s);
  if (!n || n.shape !== 'pen' || S.anchor == null || !n.pts[S.anchor]) return false;
  if (n.pts.length <= (n.closed ? 3 : 2)) { status('A path keeps at least ' + (n.closed ? 3 : 2) + ' anchors.', true); return true; }
  n.pts.splice(S.anchor, 1);
  if (Array.isArray(n.roundingAnchors)) n.roundingAnchors = n.roundingAnchors.filter(index => index !== S.anchor).map(index => index > S.anchor ? index - 1 : index);
  S.anchor = null; commit(); refresh(true); status('Anchor deleted.');
  return true;
}
/** the form under a press in the draw layout: exactly there, or within a finger's or the Pencil's reach */
const hitNear = (pos, ev) => hitForm(pos) || (drawLayout?.on && ev.pointerType !== 'mouse' ? hitForm(pos, grabReach(ev)) : null);
/** the point that a left/right or up/down mirror of the whole icon shows at pos */
function reflected(pos) {
  const sym = S.glyph.symmetry;
  if (!sym || sym.off || !['x', 'y'].includes(sym.mirror) || (sym.rotate || 1) > 1) return null;
  return ap(core.symmetryMatrices(sym)[1], pos);
}
/** where a press or move acts: a gesture that began on the reflected half or on a copy acts on the original */
const pointAt = ev => { const pos = toUnits(ev); return gesture?.map ? ap(gesture.map, pos) : pos; };
/**
 * From the original to every place an array or its own mirror shows it, on the canvas; the original comes first. With `moved`, the
 * path of an object that is dragged, what moves along with it counts as staying in place: its mirror line, and all inside it.
 */
function copyMaps(s, moved = null) {
  let maps = [ID];
  for (let k = 0; k <= s.p.length; k++) {
    const own = { l: s.l, p: s.p.slice(0, k) }, node = getNode(own), mirror = itemMirror(node), local = [ID];
    if (mirror && !mirror.legacy) { const from = fullMatrix(own), back = inv(from), places = core.symmetryMatrices(mirror.sym); local.splice(0, 1, ...places.map(place => moved && k >= moved.length ? ID : mul(mul(from, place), back))); }
    const places = arrayMatrices(node?.array);
    if (places) { const from = parentMatrix(own), back = inv(from), arrays = places.map(place => moved && k > moved.length ? ID : mul(mul(from, place), back)), before = local.slice(); local.splice(0, local.length, ...arrays.flatMap(array => before.map(symmetry => mul(array, symmetry)))); }
    if (pulsing(node)) { const from = parentMatrix(own), back = inv(from), pulses = core.pulsesOf(node).map(place => moved && k > moved.length ? ID : mul(mul(from, place), back)), before = local.slice(); local.splice(0, local.length, ...pulses.flatMap(pulse => before.map(inner => mul(pulse, inner)))); }
    maps = maps.flatMap(outer => local.map(inner => mul(outer, inner)));
  }
  return maps;
}
/** the form whose copy is under a press, and the map from there to the original; also in the reflected half */
function hitCopy(pos, ev) {
  const reach = ev.pointerType === 'mouse' ? 6 / pxPerUnit() : grabReach(ev), sym = S.glyph.symmetry, mirror = reflected(pos) && core.symmetryMatrices(sym)[1];
  for (const f of formCache.slice().reverse()) {
    if (!f.fm || f.n.hidden || f.cut || S.glyph.layers[f.l].visible === false) continue;
    const maps = copyMaps(f); if (maps.length < 2) continue;
    const reflects = mirror && S.glyph.layers[f.l].symmetry !== false && !leftAlone(f.l, f.p), withMirror = all => reflects ? [...all, ...all.map(own => mul(mirror, own))] : all;
    for (const [i, map] of withMirror(maps).entries()) {
      const back = inv(map), at = new paper.Point(ap(back, pos));
      for (const item of [...(f.fm.closed ? [f.fm.closed] : []), ...f.fm.open]) if (item.bounds.expand(reach * 2).contains(at) && (item.getNearestPoint(at).getDistance(at) <= reach && !cutAway(f, item.getNearestPoint(at)) || f.fm.closed === item && item.contains(at) && !cutAway(f, at))) return { f, map: back, moving: path => inv(withMirror(copyMaps(f, path))[i]) };
    }
  }
  return null;
}
function hitGuide(pos) {
  if (!S.show.guides) return -1;
  const tol = 5 / pxPerUnit();
  return (S.glyph.guides || []).findIndex(g => Math.abs((g.axis === 'x' ? pos.x : pos.y) - g.pos) <= tol);
}
function overRuler(ev, axis) { const r = cv.getBoundingClientRect(); return axis === 'x' ? ev.clientX < r.left + 2 : ev.clientY < r.top + 2; }

// ---------- press and hold in the draw layout: on a line it adds a point; on a point it marks it, and the lift removes it ----------
const ownOnly = () => drawLayout?.on ? inSelection : null;
/** Draw changes only what is selected; Anchor any shape */
const holdable = () => S.tool === 'pen' ? inSelection : null;
let held = null; // { id, x, y, pos, drag, timer, remove }: a press on a line or a point that has not moved yet
const restsAt = (from, ev) => Math.hypot(ev.clientX - from.x, ev.clientY - from.y) <= (ev.pointerType === 'touch' ? VIEW_MOVE_THRESHOLD : SLOP);
function releaseHold() { if (!held) return; const { timer, remove } = held; clearTimeout(timer); held = null; if (remove) renderSelection(); }
function watchHold(ev) {
  releaseHold();
  if (!drawLayout?.on || gesture?.id !== ev.pointerId || ev.altKey || ev.shiftKey || guidedRepair?.active) return;
  if (S.tool === 'pen' && drawLayout.shape !== 'pen') return;
  const bends = drag?.kind === 'handle' && drag.h.kind === 'ctrl' && getNodeOrNull(drag.s)?.pts?.[drag.h.of];
  if (bends) { if (isLinked(bends)) held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, drag, timer: setTimeout(breakHandle, HOLD) }; return; }
  const pos = pointAt(ev), points = drag && ['pen', 'direct'].includes(S.tool) && (['stroke', 'move', 'anchor', 'anchors'].includes(drag.kind) || drag.kind === 'handle' && drag.h.kind === 'pt' && drag.h.ai != null), at = points && litAt(pos, ev, holdable());
  if (!at || at.action === 'close') {
    if (ev.pointerType === 'touch' && !penDraft && !handleAt(toUnits(ev), ev)) held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, pos, drag, timer: setTimeout(() => { cancelGesture(); iconSheet.show(S.glyph.name, ev.clientX, ev.clientY); }, HOLD) };
    return;
  }
  held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, pos, drag, timer: setTimeout(() => pressHeld(ev), HOLD) };
}
function breakHandle() {
  if (!held || drag !== held.drag) { releaseHold(); return; }
  releaseHold(); const node = getNode(drag.s); node.pts[drag.h.of].broken = true; drag.start = clone(node); drag.moved = drag.broke = true; refresh(false); status('The handles are apart: each moves alone. Smooth joins them again.');
}
function pressHeld(ev) {
  const at = held && drag === held.drag && gesture?.id === held.id && litAt(held.pos, ev, holdable()); if (!at) { releaseHold(); return; }
  if (at.action !== 'reshape') {
    const node = getNode(at.s), least = node.closed ? 3 : 2;
    if (node.pts.length <= least) { releaseHold(); status(`A path keeps at least ${least} anchors.`, true); return; }
    held.remove = { s: at.s, i: at.i }; renderSelection(); return;
  }
  const rest = { x: held.x, y: held.y }; releaseHold(); drag = { kind: 'held' }; grabHover = insertHover = null;
  if (!insertAnchor(at, ev)) { status('A point cannot be added here.', true); return; }
  if (S.tool === 'direct' && S.anchor != null) { S.selectedAnchors = [{ selection: clone(S.sel[0]), index: S.anchor }]; renderSelection(); }
  drag.rest = rest; // the new point stays on the line until the press clearly moves
}
function removeHeld({ s, i }) { drag = null; grabHover = insertHover = null; S.sel = [s]; S.selectedAnchors = []; S.anchor = i; deleteAnchor(); }

// ---------- pointer interaction ----------
let drag = null;
const touchRules = createTouchRules();
const rotationHelpers = new Set();
function rotateDrag(pos, ev, moved = true) {
  const n = getNodeOrNull(drag?.s); if (!n || drag?.kind !== 'trotate') return;
  restore(n, drag.start);
  const t = n.transform, Mpi = inv(drag.Mp), P = ap(Mpi, pos), P0 = ap(Mpi, drag.from), o = { x: t.origin[0], y: t.origin[1] }, was = t.rotate || 0;
  if (!drag.helpers?.size && drag.snapRelease && Math.hypot(ev.clientX - drag.snapRelease.x, ev.clientY - drag.snapRelease.y) > VIEW_MOVE_THRESHOLD) drag.snapRelease = null;
  let angle = (Math.atan2(P.y - o.y, P.x - o.x) - Math.atan2(P0.y - o.y, P0.x - o.x)) * 180 / Math.PI + was;
  const step = ev.shiftKey ? 15 : drag.helpers?.size || drag.snapRelease ? 5 : .1;
  angle = Math.round(angle / step) * step;
  t.rotate = r4(((angle + 540) % 360) - 180);
  if (moved) { drag.last = pos; drag.lastClient = { x: ev.clientX, y: ev.clientY }; } drag.moved ||= moved || t.rotate !== was;
  refresh(false); renderInspectorTransformOnly();
}
/** what a press can change before it is published */
function gestureState() {
  return clone({ glyph: S.glyph, sel: S.sel, anchor: S.anchor, selectedAnchors: S.selectedAnchors, sourceAnchor: S.sourceAnchor, iso: S.iso, hmode: S.hmode,
    rt: S.rt, guides: S.show.guides, penDraft, penHover, penCloseHover, grabHover, insertHover, areaPolygon, lastDown });
}
/**
 * One pointer owns a gesture until it lifts. Finger and Pencil edits show at once, but commit() waits for the lift, so
 * a cancelled gesture has nothing to unsave. A mouse publishes as it goes and only loses what it had not published.
 */
function beginGesture(ev, target) {
  const deferred = ev.pointerType === 'touch' || ev.pointerType === 'pen';
  const line = $('status');
  gesture = { status: [line.textContent, line.classList.contains('err')], id: ev.pointerId, touch: ev.pointerType === 'touch', deferred, unpublished: false, start: gestureState(), press: { x: ev.clientX, y: ev.clientY, t: performance.now() } };
  if (deferred) target.setPointerCapture(ev.pointerId);
}
function finishGesture(ev) {
  const own = gesture, unpublished = gesture?.unpublished, remove = held?.remove;
  releaseHold(); gesture = null;
  if (remove) removeHeld(remove); else endDrag(ev);
  if (unpublished) { commit(); refresh(true); }
  if (own) noteTap(own, ev); renderReadout();
}
function cancelGesture() {
  if (!gesture) return;
  const { start, status: line } = gesture, changed = JSON.stringify(S.glyph) !== JSON.stringify(start.glyph);
  releaseHold(); gesture = null; drag = null; handlePointer = null;
  S.glyph = start.glyph; S.sel = start.sel; S.anchor = start.anchor; S.selectedAnchors = start.selectedAnchors; S.sourceAnchor = start.sourceAnchor;
  S.iso = start.iso; S.hmode = start.hmode; S.rt = start.rt; S.show.guides = start.guides;
  ({ penDraft, penHover, penCloseHover, grabHover, insertHover, areaPolygon, lastDown } = start);
  cv.classList.remove('panning'); $('anchorMarquee')?.remove(); renderErase(); renderStroke(null);
  syncToggles(); refresh(true); renderGuides(); renderRulers(); renderMergePreview();
  if (areaPolygon) renderArea(areaPolygon.points);
  if (changed) status('Gesture cancelled. Nothing changed.'); else status(...line);
}
/** true when this press may edit; otherwise it moves the view or is ignored */
function claimPress(ev, target) {
  if (ev.pointerType === 'touch') {
    if (gesture?.deferred && drag?.kind === 'trotate') {
      drag.helpers ||= new Set(); drag.helpers.add(ev.pointerId); rotationHelpers.add(ev.pointerId); target.setPointerCapture(ev.pointerId);
      rotateDrag(drag.last, ev, false);
      return false;
    }
    if (gesture && !gesture.deferred && drag) return false;
    const role = touchRules.down(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    target.setPointerCapture(ev.pointerId); // redrawing removes the pressed element, which would lose the finger
    if (role === 'view') { cancelGesture(); touchView = clone(S.view); }
    if (role !== 'edit') return false;
  } else if (ev.pointerType === 'pen') {
    cancelGesture(); touchRules.pencilDown(ev.pointerId); syncPencilOnly();
  } else if (gesture?.deferred) return false;
  beginGesture(ev, target);
  return true;
}
let touchView = null; // the view when the second finger landed
/** true when the move belongs to a view move or to a pointer that owns nothing */
function claimMove(ev) {
  if (rotationHelpers.has(ev.pointerId)) return true;
  if (ev.pointerType === 'touch') {
    const fingers = touchRules.move(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (fingers) {
      const box = cv.getBoundingClientRect(), size = cv.clientWidth, twist = twistOf(fingers.from, fingers.to);
      if (drawLayout?.on && touchView.turnedFrom == null && Math.abs(twist) >= TWIST_START) touchView.turnedFrom = Math.sign(twist) * TWIST_START; // the canvas starts turning from where it is
      const turns = touchView.turnedFrom != null;
      S.view = pinchView(fingers.from, fingers.to, touchView, { left: box.left + (box.width - size) / 2, top: box.top + (box.height - size) / 2, size }, turns ? twist - touchView.turnedFrom : 0);
      renderGrid(); renderCanvas(); if (turns) renderReadout();
    }
    return gesture?.id !== ev.pointerId;
  }
  return !!gesture && gesture.id !== ev.pointerId;
}
/** true when the pointer that lifted, was cancelled or lost its capture owned the gesture */
function endPress(ev, cancelled) {
  if (rotationHelpers.has(ev.pointerId)) {
    rotationHelpers.delete(ev.pointerId);
    if (drag?.kind === 'trotate') { drag.helpers?.delete(ev.pointerId); if (!drag.helpers?.size) drag.snapRelease = { ...drag.lastClient }; }
    return false;
  }
  if (ev.pointerType === 'touch') { const fingers = touchRules.up(ev.pointerId, cancelled); if (fingers && drawLayout?.on && !drawLayout.pasting) { (fingers === 2 ? undo : redo)(); drawLayout.flash(fingers === 2 ? 'undo' : 'redo'); } if (touchView?.turnedFrom != null) { touchView = null; renderReadout(); } }
  else if (ev.pointerType === 'pen') touchRules.pencilUp(ev.pointerId);
  if (gesture?.id !== ev.pointerId) return false;
  if (cancelled) cancelGesture(); else finishGesture(ev);
  return true;
}
function syncPencilOnly() {
  $('pencilOnlyBtn').hidden = !touchRules.pencilSeen;
  $('pencilOnlyBtn').setAttribute('aria-pressed', String(touchRules.pencilOnly));
}
$('pencilOnlyBtn').onclick = () => { touchRules.pencilOnly = !touchRules.pencilOnly; syncPencilOnly(); };
function restore(n, snap) { Object.keys(n).forEach(k => delete n[k]); Object.assign(n, clone(snap)); }
listen(cv, 'pointerdown', ev => {
  if(ev.button === 2 || !claimPress(ev, cv))return;
  handlePointer = null; renderHandleHover();
  if (ev.button === 1 || ev.altKey && S.tool === 'select' && !activeHandles.length) { drag = { pan: true, x: ev.clientX, y: ev.clientY, v: Object.assign({}, S.view) }; cv.classList.add('panning'); cv.setPointerCapture(ev.pointerId); return; }
  let pos = toUnits(ev); const px = 1 / pxPerUnit();
  // In the draw layout a finger never draws: with the Draw tool it selects and moves, and leaves a path in progress alone.
  const tool = drawLayout?.on && ['pen', 'erase'].includes(S.tool) && ev.pointerType === 'touch' ? 'select' : S.tool, reach = drawLayout?.on ? grabReach(ev) : 8 * px;
  if (tool !== S.tool && penDraft) return;
  if (tool === 'erase') { S.sel = []; S.anchor = null; S.selectedAnchors = []; drag = { kind: 'erase', eraser: createEraser(S.glyph, core, paper) }; eraseTo(pos, ev); cv.setPointerCapture(ev.pointerId); return; }
  let copy = null;
  if (drawLayout?.on && tool !== 'pen' && tool !== 'area' && !handleAt(pos, ev) && !hitNear(pos, ev)) {
    const other = reflected(pos);
    const there = other && !handleAt(other, ev) && hitNear(other, ev); if (other && (there ? !leftAlone(there.l, there.p) : handleAt(other, ev))) { pos = other; gesture.map = core.symmetryMatrices(S.glyph.symmetry)[1]; }
    else if ((copy = hitCopy(pos, ev))) { pos = ap(copy.map, pos); gesture.map = copy.map; gesture.copy = copy; }
  }
  cv.focus({ preventScroll: true });
  if(S.tool==='area' && drawLayout?.on) {
    drag={kind:'area-selection',mode:areaShape(),...areaBase(ev,areaOf),touched:areaOf!=='anchors',edges:areaOf==='edges',from:pos,to:pos,points:[pos]};cv.setPointerCapture(ev.pointerId);return;
  }
  if(S.tool==='area') {
    if(S.areaMode==='polygon') {
      // SVG targets can differ between clicks; native dblclick is insufficient.
      const previous=areaPolygon?.lastDown,now=performance.now();
      if(previous && now-previous.t<500 && Math.hypot(ev.clientX-previous.x,ev.clientY-previous.y)<5){
        areaPolygon.cursor=pos;finishAreaPolygon();return;
      }
      if(areaPolygon?.points.length>=3 && Math.hypot(pos.x-areaPolygon.points[0].x,pos.y-areaPolygon.points[0].y)<8/pxPerUnit()){finishAreaPolygon();return;}
      if(!areaPolygon)areaPolygon={...areaBase(ev,S.areaScope),points:[]};
      areaPolygon.points.push(pos);areaPolygon.cursor=pos;
      areaPolygon.lastDown={t:now,x:ev.clientX,y:ev.clientY};
      renderArea(areaPolygon.points);return;
    }
    drag={kind:'area-selection',mode:S.areaMode,...areaBase(ev,S.areaScope),from:pos,to:pos,points:[pos]};cv.setPointerCapture(ev.pointerId);return;
  }
  const now = performance.now();
  if (!drawLayout?.on && S.tool === 'select' && ev.button === 0 && !ev.altKey && lastDown && now - lastDown.t < 400 && Math.hypot(ev.clientX - lastDown.x, ev.clientY - lastDown.y) < 5) { lastDown = null; drag = null; onDoubleClick(ev); return; }
  lastDown = { t: now, x: ev.clientX, y: ev.clientY };
  const candidate = handleAt(pos, ev);
  const hit = candidate && activeHandles.includes(candidate) ? candidate : null;
  if (hit?.kind === 'pulse-way') {
    const node = getNode(hit.s); if (!node?.pulses) return;
    if (node.pulses.reverse) delete node.pulses.reverse; else node.pulses.reverse = true;
    commit(); refresh(true); return;
  }
  const axh = !hit && candidate;
  if (axh) {
    if (axh.kind === 'own-axis') {
      const n = getNode(axh.s); drag = { kind: 'handle', h: axh, s: axh.s, start: clone(n), from: pos, moved: false };
      cv.setPointerCapture(ev.pointerId); return;
    }
    const sym = symObj(axh.sc); const a = core.axisOf(sym);
    drag = { kind: axh.kind, sc: axh.sc, sym, start: a, Mi: inv(axh.sc.M), from: pos, moved: false };
    cv.setPointerCapture(ev.pointerId); return;
  }
  const freehand = drawLayout?.on && tool === 'pen' && !guidedRepair?.active, shapeDraw = freehand && drawLayout.shape !== 'pen', grab = tool === 'pen' && !ev.altKey && penGrab(pos, ev, freehand ? inSelection : null);
  if (freehand && (shapeDraw || grab || penDraft || !hit)) { strokeDown(pos, ev); return; }
  if (grab) { startPenGrab(grab, pos, ev); return; }
  if (tool === 'pen' && (penDraft || !hit)) {
    if (!penDraft) { const o = hitOutline(pos); if (o) { insertAnchor(o, ev); return; } }
    penDown(pos, ev); return;
  }
  if (hit && tool === 'pen' && ev.altKey && hit.ai != null) { S.anchor = hit.ai; deleteAnchor(); return; }
  if (hit) {
    const s = hit.s || primarySel(); const n = getNode(s);
    if (S.tool === 'direct' && hit.ai != null && hit.kind === 'pt') {
      if(ev.altKey) { selectAnchor(s,hit.ai);retractSelectedHandles();return; }
      if (ev.shiftKey || !anchorSelected(s, hit.ai)) selectAnchor(s, hit.ai, ev.shiftKey);
      renderTree(); renderInspector(); renderSelection();
      if (anchorSelected(s, hit.ai)) startAnchorDrag(pos, ev.pointerId);
      return;
    }
    if (hit.ai != null && S.anchor !== hit.ai) { S.anchor = hit.ai; renderInspector(); renderSelection(); }
    if (hit.kind === 'tscale' || hit.kind === 'trotate' || hit.kind === 'torigin') ensureT(n);
    drag = { kind: hit.kind.startsWith('t') ? hit.kind : 'handle', h: hit, s, start: clone(n), from: pos, Mp: parentMatrix(s), index: activeHandles.indexOf(hit), moved: false, ...(hit.kind === 'trotate' ? { last: pos, lastClient: { x: ev.clientX, y: ev.clientY } } : {}) };
    cv.setPointerCapture(ev.pointerId); if (drag.kind === 'trotate') renderSelection(); return;
  }
  if (tool === 'edge') { pressEdge(pos, ev); return; }
  if (S.tool === 'direct') {
    const point = sourceAnchorPoints().map(point => ({...point, distance:Math.hypot(point.x-pos.x,point.y-pos.y)})).filter(point => point.distance <= reach).sort((a,b)=>a.distance-b.distance)[0];
    if (point) {
      materializeAnchorPoints([point],!ev.altKey);
      if (ev.altKey) { selectAnchor(point.selection,point.index);retractSelectedHandles(!!point.converted);return; }
      if (ev.shiftKey || !anchorSelected(point.selection,point.index)) selectAnchor(point.selection,point.index,ev.shiftKey);
      S.sourceAnchor=null;S.hmode='shape';refresh(true);
      if (anchorSelected(point.selection,point.index)) startAnchorDrag(pos,ev.pointerId);
      return;
    }
  }
  const gi = hitGuide(pos);
  if (gi >= 0) { drag = { kind: 'guide', i: gi, moved: false }; cv.setPointerCapture(ev.pointerId); return; }
  const f = copy?.f || hitNear(pos, ev);
  if (!f) {
    if(S.tool==='direct') { drag={kind:'area-selection',mode:'marquee',...areaBase(ev,'anchors'),from:pos,to:pos,points:[pos]};cv.setPointerCapture(ev.pointerId);return; }
    if (!ev.shiftKey) { S.sel = []; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null; renderTree(); renderSelection(); renderInspector(); drawLayout?.sync(); }
    if (drawLayout?.on) { drag = { kind: 'area-selection', mode: 'marquee', touched: true, from: pos, to: pos }; cv.setPointerCapture(ev.pointerId); }
    return;
  }
  S.anchor = null;
  if (S.tool === 'direct') {
    let target = { l: f.l, p: f.p }, node = getNode(target);
    if (node.shape !== 'pen') { const pen = penAt(target, pos); commit(); refresh(true); if (!pen) return; ({ target, node } = pen); }
    if (!ev.shiftKey && !ev.altKey) S.selectedAnchors = [];
    S.sel = [target]; S.hmode = 'shape';
    const index = node.pts.findIndex(q => { const world = ap(fullMatrix(target), q); return Math.hypot(world.x - pos.x, world.y - pos.y) <= reach; });
    if (index >= 0) { if(ev.altKey)S.selectedAnchors=S.selectedAnchors.filter(a=>!same(a.selection,target)||a.index!==index);else selectAnchor(target, index, ev.shiftKey); } else S.anchor = null;
    renderTree(); renderInspector(); renderSelection();
    if (index >= 0) {
      const handle = activeHandles.find(handle => handle.ai === index && handle.kind === 'pt');
      if (handle && anchorSelected(target, index)) startAnchorDrag(pos, ev.pointerId);
    } else if (drawLayout?.on) startMove(pos, ev);
    return;
  }
  S.selectedAnchors = [];
  if (drawLayout?.on) {
    const picked = { l: f.l, p: S.tool !== 'direct' ? objectPath(S.glyph.layers[f.l], f.p) : f.p };
    if (!isSel(picked)) S.sel = S.tool === 'direct' ? [picked] : withGroups([picked]);
    renderTree(); renderInspector(); renderSelection(); syncToggles(); startMove(pos, ev); return;
  }
  let target = isoTargetFor(f) || { l: f.l, p: f.p };
  const grp = S.sel.find(s => s.p !== null && s.l === f.l && f.p.length > s.p.length && JSON.stringify(f.p.slice(0, s.p.length)) === JSON.stringify(s.p));
  if (grp && !ev.shiftKey && !ev.metaKey) target = grp;
  // a cutter inside the selected group is picked directly, so it can be dragged and resized on its own
  if (grp && f.cut && f.cut.length > grp.p.length && prefixOf(grp.p, f.cut)) target = { l: f.l, p: f.cut };
  if (ev.shiftKey || ev.metaKey) { if (isSel(target)) S.sel = S.sel.filter(s => !same(s, target)); else S.sel.push(target); }
  else if (!isSel(target)) S.sel = [target];
  renderTree(); renderInspector(); renderSelection();
  startMove(pos, ev);
});
function startMove(pos, ev) {
  const copy = gesture?.copy, of = copy && S.sel.find(s => s.p !== null && s.l === copy.f.l && prefixOf(s.p, copy.f.p)), map = of ? copy.moving(of.p) : null;
  drag = { kind: 'move', from: map ? ap(map, toUnits(ev)) : pos, map, starts: S.sel.filter(s => s.p !== null).map(s => ({ s, n: clone(getNode(s)) })), moved: false };
  cv.setPointerCapture(ev.pointerId);
}
listen(cv, 'pointerdown', watchHold);
listen(cv, 'pointermove', ev => {
  if (claimMove(ev)) return;
  if (held?.id === ev.pointerId) { if (restsAt(held, ev)) return; releaseHold(); }
  if (drag?.rest) { if (restsAt(drag.rest, ev)) return; delete drag.rest; }
  const pos = pointAt(ev);
  handlePointer = pos; renderHandleHover();
  if (S.tool === 'erase' && !drag && ev.pointerType !== 'touch') { renderErase(null, pos); return; }
  if (drag?.kind === 'stroke') { strokeMove(ev); return; }
  if (drag?.kind === 'erase') { for (const each of ev.getCoalescedEvents?.() || []) drag.eraser.add(toUnits(each)); eraseTo(pos, ev); return; }
  if (!drag) {
    if (S.tool === 'edge') { const reach = grabReach(ev), touch = ev.pointerType === 'touch', [grip] = touch ? [] : gripsAt(pos, reach), lit = touch ? null : grip ? { grip: grip.at } : edgeAt(pos, reach), key = lit && JSON.stringify([lit.grip, lit.l, lit.p, lit.index]); if (key !== (edgeHover && edgeHover.key)) { edgeHover = lit && { ...lit, key }; renderSelection(); } return; }
    if(areaPolygon){areaPolygon.cursor=pos;renderArea([...areaPolygon.points,pos]);return;}
    if (S.tool === 'pen' && (!drawLayout?.on || drawLayout.shape === 'pen')) {
      const lit = penGrab(pos, ev, ownOnly()), changed = lit?.x !== grabHover?.x || lit?.y !== grabHover?.y;
      grabHover = lit; if (changed && lit) status(lit.action === 'continue' ? 'End point: press to continue this path.' : `Anchor ${lit.i + 1}: press and drag to move it.`);
      if (lit) { penHover = penCloseHover = insertHover = null; cv.classList.remove('insert'); if (changed) renderSelection(); return; }
      if (changed) renderSelection();
    }
    if (S.tool === 'pen' && (!drawLayout?.on || drawLayout.shape === 'pen') && penDraft) { const next=penClosingPoint(pos, ev);if(!!next!==!!penCloseHover)status(next?'Click the highlighted endpoint to close this path.':'Pen: click to add anchors; return to the first endpoint to close.');penCloseHover=next;penHover=next || drawPt(pos, penDraft.s);renderSelection(); }
    else if (S.tool === 'pen' && (!drawLayout?.on || drawLayout.shape === 'pen')) { const o = drawLayout?.on ? hitOutline(pos, grabReach(ev), inSelection) : hitOutline(pos); const had = !!insertHover; insertHover = o ? { x: o.x, y: o.y, ...(drawLayout?.on ? { f: o.f } : {}) } : null; cv.classList.toggle('insert', !!o); if (o || had) renderSelection(); }
    return;
  }
  if(drag.kind==='area-selection') {
    drag.to=pos;if(drag.mode==='lasso')drag.points.push(pos);
    renderArea(drag.mode==='lasso'?drag.points:[drag.from,{x:pos.x,y:drag.from.y},pos,{x:drag.from.x,y:pos.y}]);return;
  }
  if (drag.kind === 'extend') { pullEdge(pos); return; }
  if (drag.kind === 'anchors') {
    if (followLines({ x: pos.x - drag.from.x, y: pos.y - drag.from.y }, drag.starts, !!drag.edge)) { drag.moved = true; refresh(false); return; }
    const dx = snapV(pos.x-drag.from.x), dy = snapV(pos.y-drag.from.y);
    if (!dx && !dy && !drag.moved) return;
    for (const anchor of drag.starts) {
      const point = getNode(anchor.selection)?.pts?.[anchor.index]; if (!point) continue;
      const delta = apv(anchor.Mi, { x: dx, y: dy }); point.x = r4(anchor.point.x+delta.x); point.y = r4(anchor.point.y+delta.y);
      if (drag.starts.length === 1 && drawLayout?.on) { const at = ap(anchor.Mi, landed(ap(inv(anchor.Mi), point), anchor.selection)); point.x = r4(at.x); point.y = r4(at.y); }
    }
    drag.moved = true; refresh(false); return;
  }
  if (drag.kind === 'axis-move' || drag.kind === 'axis-rot') {
    const q = ap(drag.Mi, pos), a = drag.start;
    if (drag.kind === 'axis-move' && drawLayout?.on) drag.sym.axis = { ...slideLine(a, lineDirection(drag.sym.mirror === 'y' ? 'y' : 'x', a.angle), q), angle: a.angle };
    else if (drag.kind === 'axis-move') { const q0 = ap(drag.Mi, drag.from); drag.sym.axis = { x: snapV(a.x + q.x - q0.x), y: snapV(a.y + q.y - q0.y), angle: a.angle }; }
    else drag.sym.axis = { x: a.x, y: a.y, angle: axisAngle({ x: q.x - a.x, y: q.y - a.y }, drag.sym.mirror, ev) };
    drag.moved = true; refresh(false); renderInspectorAxisOnly(); renderReadout(); return;
  }
  if (drag.kind === 'anchor') {
    dragAnchor(pos); return;
  }
  if (drag.pan) { const by = turned({ x: ev.clientX - drag.x, y: ev.clientY - drag.y }, -(S.view.r || 0)), k = 1 / pxPerUnit(); S.view.x = drag.v.x - by.x * k; S.view.y = drag.v.y - by.y * k; applyView(); renderGuides(); return; }
  if (drag.kind === 'pen') { penDrag(pos, ev); return; }
  if (drag.kind === 'continue') { continueDrag(pos, ev); return; }
  if (drag.kind === 'guide' || drag.kind === 'newGuide') { const g = S.glyph.guides[drag.i]; g.pos = snapV(g.axis === 'x' ? pos.x : pos.y); drag.moved = true; drag.ev = ev; renderGuides(); renderRulers(); return; }
  const n = drag.s ? getNode(drag.s) : null;
  if (drag.kind === 'handle' && drag.h.kind === 'ctrl') { restore(n, drag.start); pullArm(n, drag, pos, ev); drag.moved = true; drag.broke = false; refresh(false); }
  else if (drag.kind === 'handle') {
    if (drag.h.kind !== 'own-axis') restore(n, drag.start);
    const sp = drag.h.kind === 'pt' ? drawPt(pos, drag.s) : snapPt(pos); const raw = ap(drag.h.Mi, sp);
    drag.h.set(n, drag.start, { x: r4(raw.x), y: r4(raw.y) }, ev);
    drag.moved = true; refresh(false); if (drag.h.kind === 'array') drawLayout.array(); else if (drag.h.kind === 'pulses') drawLayout.pulses();
  } else if (drag.kind === 'trotate') {
    rotateDrag(pos, ev);
  } else if (drag.kind === 'tscale' || drag.kind === 'torigin') {
    restore(n, drag.start);
    const t = n.transform; const Mpi = inv(drag.Mp);
    const P = ap(Mpi, pos), P0 = ap(Mpi, drag.from), o = { x: t.origin[0], y: t.origin[1] };
    if (drag.kind === 'torigin') { setOrigin(n, ap(Mpi, snapPt(pos))); }
    else {
      const rad = -(t.rotate || 0) * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
      const loc = q => ({ x: cs * (q.x - o.x) - sn * (q.y - o.y), y: sn * (q.x - o.x) + cs * (q.y - o.y) });
      const v = loc(P), v0 = loc(P0);
      let fx = Math.abs(v0.x) > 1e-3 ? v.x / v0.x : 1, fy = Math.abs(v0.y) > 1e-3 ? v.y / v0.y : 1;
      if (S.lockAspect !== ev.shiftKey) { const f = (v.x * v0.x + v.y * v0.y) / ((v0.x * v0.x + v0.y * v0.y) || 1); fx = fy = f; }
      const q = x => Math.max(0.01, Math.round(Math.abs(x) * 100) / 100);
      t.scaleX = q((drag.start.transform.scaleX || 1) * fx); t.scaleY = q((drag.start.transform.scaleY || 1) * fy);
    }
    drag.moved = true; refresh(false); renderInspectorTransformOnly();
  } else if (drag.kind === 'move') {
    const at = drag.map ? ap(drag.map, toUnits(ev)) : pos, dx = snapV(at.x - drag.from.x), dy = snapV(at.y - drag.from.y);
    if (!dx && !dy && !drag.moved) return;
    for (const st of drag.starts) { const m = getNode(st.s); restore(m, st.n); translateSel(st.s, dx, dy, drag.starts.length > 1); }
    drag.moved = true; refresh(false);
  }
});
/** what the eraser is about to take, in red, and how wide it is */
function renderErase(eraser, at) {
  const layer = $('gErase'); layer.replaceChildren(); if (!at) return;
  for (const { width, points } of eraser?.marks() || []) el('path', { d: 'M' + points.map(p => `${r4(p.x)} ${r4(p.y)}`).join('L'), fill: 'none', stroke: 'var(--danger)', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-erase': 'line' }, layer);
  const areas = eraser?.areas() || [];
  if (areas.length) {
    el('path', { d: areas.join('') }, el('clipPath', { id: 'eraseClip' }, layer)); const trail = eraser.stroke;
    el('path', { d: `M${trail.map(p => `${r4(p.x)} ${r4(p.y)}`).join('L')}${trail.length < 2 ? 'h.001' : ''}`, fill: 'none', stroke: 'var(--danger)', 'stroke-width': 2 * ERASER, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'clip-path': 'url(#eraseClip)', 'data-erase': 'area' }, layer);
  }
  el('circle', { cx: at.x, cy: at.y, r: ERASER, fill: 'none', stroke: 'var(--danger)', 'stroke-width': 1.5, 'data-erase': 'size', ...NS }, layer);
}
function eraseTo(pos) { drag.eraser.add(pos); renderErase(drag.eraser, pos); }
function finishErase(ev) {
  const { eraser } = drag; drag = null; renderErase();
  if (ev?.type === 'pointercancel') return;
  if (eraser.apply()) { S.sel = []; S.iso = null; commit(); refresh(true); }
  else { refresh(true); if (eraser.fused) status('Shapes that are fused cannot be erased. Turn fusion off in All tools first.', true); }
}
function draggedAnchors() {
  if (!drag) return [];
  return drag.kind === 'anchors' ? drag.starts.map(a => ({ selection: a.selection, index: a.index }))
    : drag.kind === 'anchor' ? [{ selection: drag.s, index: drag.i }]
    : drag.kind === 'handle' && drag.h.kind === 'pt' && drag.h.ai != null ? [{ selection: drag.s, index: drag.h.ai }] : [];
}
function renderMergePreview() {
  let overlay = $('gMergePreview');
  if (!overlay) overlay = el('g', {id:'gMergePreview','pointer-events':'none','aria-hidden':'true'},cv);
  const previousCount = Number(cv.getAttribute('data-merge-preview') || 0);
  overlay.replaceChildren(); cv.removeAttribute('data-merge-preview');
  if (!S.proximityMerge) return;
  const anchors = draggedAnchors();
  if (drag?.kind === 'pen' && penDraft) anchors.push({selection:penDraft.s,index:getNode(penDraft.s).pts.length-1});
  const selections = anchors.map(a=>a.selection).filter((s,i,all)=>all.findIndex(other=>same(s,other))===i);
  let count = 0;
  const px = 1/pxPerUnit();
  for (const selection of selections) {
    const node = getNode(selection);
    for (const candidate of previewNearbyAnchors(node,anchors.filter(a=>same(a.selection,selection)).map(a=>a.index),fullMatrix(selection),mergeDistance*px,drag?.kind==='pen'?1:undefined)) {
      count++;
      for (const point of candidate.points) {
        el('circle',{cx:point.x,cy:point.y,r:10*px,fill:'none',stroke:'var(--canvas-bg)','stroke-width':5,...NS},overlay);
        el('circle',{cx:point.x,cy:point.y,r:10*px,fill:'none',stroke:'var(--guide)','stroke-width':2,'stroke-dasharray':'3 2','data-merge-target':'true',...NS},overlay);
      }
      const {x,y} = candidate.point;
      el('path',{d:`M${x-4*px} ${y}H${x+4*px}M${x} ${y-4*px}V${y+4*px}`,stroke:'var(--guide)','stroke-width':2,'data-merge-result':'true',...NS},overlay);
    }
  }
  if(count) { cv.setAttribute('data-merge-preview',String(count)); if(count!==previousCount)status(`Release to merge ${count} highlighted anchor pair${count===1?'':'s'}. Outer handles retained.`); }
  else if(previousCount && drag)status(`No eligible merge pair. Move within ${mergeDistance} screen pixels of a neighboring anchor.`);
}
function mergeDraggedAnchors() {
  if (!S.proximityMerge || !drag.moved) return 0;
  const anchors = draggedAnchors();
  let merged = 0;
  const selections = anchors.map(a => a.selection).filter((s,i,all) => all.findIndex(other => same(s,other)) === i);
  for (const selection of selections) {
    const node = getNode(selection);
    const result = mergeNearbyAnchors(node, anchors.filter(a => same(a.selection,selection)).map(a => a.index), fullMatrix(selection), mergeDistance/pxPerUnit());
    if (!result.merged) continue;
    merged += result.merged;
    S.selectedAnchors = S.selectedAnchors.map(a => same(a.selection,selection) ? { ...a, index: result.indexMap[a.index] } : a)
      .filter((a,i,all) => all.findIndex(other => same(a.selection,other.selection) && a.index === other.index) === i);
    if (same(primarySel(),selection) && S.anchor != null) S.anchor = result.indexMap[S.anchor];
    S.sourceAnchor = null;
  }
  return merged;
}
function endDrag(ev) {
  pointsGone = null; if (drag?.kind) readoutState(); // a tap chooses the handle or point under it, like a drag
  if (!drag) return; cv.classList.remove('panning');
  if (drag.kind === 'erase') { finishErase(ev); return; }
  if (drag.kind === 'stroke') { strokeUp(ev); return; }
  if(drag.kind==='area-selection') {
    $('anchorMarquee')?.remove();
    if(ev?.type!=='pointercancel') {
      const {from,to}=drag;
      const points=drag.mode==='lasso'?drag.points:[from,{x:to.x,y:from.y},to,{x:from.x,y:to.y}],state=drag;
      if(drag.edges){drag=null;touchEdges(points);return;}
      if(drag.touched){drag=null;selectTouched(points);if(S.tool==='area'&&S.sel.length)setTool('select');return;}
      applyAreaSelection(points,drag);
      if(drawLayout?.on&&S.tool==='area'&&state.scope==='anchors'&&S.selectedAnchors.length){drag=null;setTool('direct');return;}
    }
    drag=null;refresh(true);return;
  }
  if (drag.kind === 'pen') { penUp(); drag = null; renderMergePreview(); return; }
  if (drag.kind === 'continue') { if (drag.moved) commit(); drag = null; refresh(true); return; }
  if (drag.kind === 'axis-move' || drag.kind === 'axis-rot') { commit(); refresh(true); drag = null; return; }
  if (drag.kind === 'guide' || drag.kind === 'newGuide') {
    const g = S.glyph.guides[drag.i];
    if (ev && overRuler(ev, g.axis) || !drag.moved && drag.kind === 'newGuide') { S.glyph.guides.splice(drag.i, 1); status('Guide removed.'); }
    if (!S.glyph.guides.length) delete S.glyph.guides;
    commit(); renderGuides(); renderRulers(); drag = null; return;
  }
  if (drag.kind === 'extend') {
    const { pulled, moved, from, reach } = drag, selections = chosenEdges().map(edge => edge.selection); drag = null;
    if (moved) { if (!S.proximityMerge) for (const s of selections.filter(s => pulled.some(({ node }) => node === getNode(s)))) trimAtMirror(s); commit(); refresh(true); } else if (ev?.type !== 'pointercancel') tapEdge(from, reach); return;
  }
  if (drag.kind === 'trotate') { const { moved } = drag; drag = null; if (moved) commit(); refresh(true); return; }
  drag.guide = null;
  if (drag.edge) { const { edge, was, moved } = drag; if (moved ? !was : was && ev?.type !== 'pointercancel') pickEdges(moved ? [edge] : chosenEdges().filter(other => !sameEdge(other, edge))); }
  if (drag.moved && (drag.kind === 'anchor' || drag.kind === 'anchors' || drag.kind === 'handle' && drag.h.ai != null)) for (const s of drag.kind === 'anchors' ? drag.starts.map(a => a.selection).filter((s, i, all) => all.findIndex(other => same(other, s)) === i) : [drag.s]) if (!S.proximityMerge) trimAtMirror(s);
  if (drag.moved || drag.kind === 'anchor') { const merged = mergeDraggedAnchors(); commit(); refresh(true); if (merged) status(`Merged ${merged} neighboring anchor pair${merged === 1 ? '' : 's'} at their average position.`); }
  drag = null; renderMergePreview();
}
listen(cv, 'pointerup', ev => { if (!endPress(ev)) return; handlePointer = ev.pointerType === 'touch' ? null : toUnits(ev); renderHandleHover(); });
listen(cv, 'pointercancel', ev => { if (endPress(ev, true)) renderHandleHover(); });
listen(cv, 'lostpointercapture', ev => { if (ev.target === cv) endPress(ev, true); });
listen(cv, 'pointerleave', () => { handlePointer = null; renderHandleHover(); if (penHover || insertHover || grabHover) { penHover = null;penCloseHover=null; grabHover = insertHover = null; renderSelection(); } });
listen(cv,'dblclick',()=>{if(S.tool==='area' && S.areaMode==='polygon')finishAreaPolygon();});
// double-click is detected from pointerdowns: the canvas re-renders between the two clicks, so the native
// dblclick (which needs both clicks on the same element) is unreliable here
let lastDown = null;
function onDoubleClick(ev) {
  if (S.tool !== 'select') return;
  const pos = toUnits(ev), px = 1 / pxPerUnit();
  const ah = activeHandles.find(h => h.ai != null && Math.hypot(h.x - pos.x, h.y - pos.y) <= 8 * px);
  if (ah) { toggleSmooth(primarySel(), ah.ai); return; }
  const f = hitForm(pos);
  if (!f) { isoExit(); return; }
  const t = isoTargetFor(f);
  if (t) isoEnter(t);
}
listen(cv, 'wheel', ev => {
  ev.preventDefault();
  if (!S.glyph) return;
  const k = 1 / pxPerUnit(), by = turned({ x: ev.deltaX, y: ev.deltaY }, -(S.view.r || 0));
  if (ev.ctrlKey || ev.metaKey) zoomAt(toUnits(ev), Math.exp(ev.deltaY * 0.01));
  else { S.view.x += by.x * k; S.view.y += by.y * k; applyView(); renderGuides(); }
}, { passive: false });
function zoomAt(pos, f) {
  const ns = Math.max(1.2, Math.min(40, S.view.s * f)); const k = ns / S.view.s;
  S.view.x = pos.x - (pos.x - S.view.x) * k; S.view.y = pos.y - (pos.y - S.view.y) * k; S.view.s = ns; renderGrid(); renderCanvas();
}
$('zoomIn').onclick = () => zoomAt({ x: S.view.x + S.view.s / 2, y: S.view.y + S.view.s / 2 }, 1 / 1.5);
$('zoomOut').onclick = () => zoomAt({ x: S.view.x + S.view.s / 2, y: S.view.y + S.view.s / 2 }, 1.5);
$('zoomFit').onclick = () => { S.view = { x: -1, y: -1, s: 26 }; renderGrid(); renderCanvas(); };

// ---------- pen tool ----------
function penDown(pos, ev) {
  const added = drawLayout?.on && !penDraft && !guidedRepair?.active ? drawInOutline() : null;
  const p = drawPt(pos, penDraft?.s || primarySel()); // the form a new path is inserted beside
  if (penDraft) {
    const n = getNode(penDraft.s);
    if (!n) { penDraft = null; return penDown(pos, ev); }
    const M = fullMatrix(penDraft.s);
    if (penClosingPoint(pos, ev)) {
      n.closed = true; if (drawLayout?.on) positionShape(n); commit(); finishPen('Path closed.'); return;
    }
    const raw = ap(inv(M), p); n.pts.push({ x: r4(raw.x), y: r4(raw.y) });
  } else {
    penHover=null;penCloseHover=null;
    const n = { shape: 'pen', pts: [], closed: false };
    // Compound fill groups close open children; redraw strokes need an independent layer.
    if(guidedRepair?.active)addLayer(false);
    insertNode(n);
    penDraft = { s: primarySel(), layer: added };
    const raw = ap(inv(fullMatrix(penDraft.s)), p); n.pts.push({ x: r4(raw.x), y: r4(raw.y) });
    status('Pen: click to add anchors, drag to pull curve handles, click the first anchor to close, Enter or Esc to finish.');
  }
  drag = { kind: 'pen', from: p, moved: false };
  capture(ev);
  refresh(true);
}
function penDrag(pos) {
  const n = getNode(penDraft.s); if (!n) return;
  const M = fullMatrix(penDraft.s), Mi = inv(M);
  const a = n.pts[n.pts.length - 1];
  const raw = ap(Mi, snapPt(pos));
  const v = [r4(raw.x - a.x), r4(raw.y - a.y)];
  if (Math.hypot(v[0], v[1]) < 0.15) { delete a.out; delete a.in; } else { a.out = v; a.in = [-v[0], -v[1]]; }
  drag.moved = true; refresh(false);
}
function penUp() {
  const node = penDraft && getNode(penDraft.s);
  if (S.proximityMerge && node) mergeNearbyAnchors(node, [node.pts.length-1], fullMatrix(penDraft.s), mergeDistance/pxPerUnit(), 1);
  commit(); refresh(true);
}
function finishPen(msg) {
  if (!penDraft) return;
  const n = getNode(penDraft.s);
  if (n && penDraft.turned) reversePath(n);
  if (n?.pts.length > 1 && trimAtMirror(penDraft.s)) commit();
  if (n && n.pts.length < 2) { if (penDraft.layer && layerOf(penDraft.s)?.id === penDraft.layer && S.glyph.layers.length > 1) S.sel = [{ l: penDraft.s.l, p: null }]; del(); status('Pen path needs two anchors — removed.'); }
  else status(msg || 'Path finished — switch to Select to edit anchors and handles.');
  penDraft = null; penHover = null;penCloseHover=null;grabHover=null; refresh(true);
}

// ---------- drawing by hand (draw layout) ----------
const SLOP = 5, STILL = 4; // screen pixels: a press that moves less is a tap; a Pencil that moves less is held still
const positioner = createPositioner(core, paper);
let chip = null; // { node, item }: a shape just drawn on a solid, and that solid
/** what a stroke that starts here would take hold of: an anchor, the first point of the path in progress, or a line */
function litAt(pos, ev, only = null) {
  const grab = penGrab(pos, ev, only); if (grab) return grab;
  if (penDraft) return penClosingPoint(pos, ev) ? { action: 'close' } : null;
  const line = hitOutline(pos, grabReach(ev), only); return line && { action: 'reshape', ...line };
}
/** the same for a press, also on the reflected half or a copy: { lit, at, map }, where `map` takes the press to the original */
function strokeLit(pos, ev, only) {
  const lit = litAt(pos, ev, only); if (lit || penDraft) return { lit, at: pos };
  const other = reflected(pos), copy = hitCopy(pos, ev), maps = [...(other ? [core.symmetryMatrices(S.glyph.symmetry)[1]] : []), ...(copy ? [copy.map] : [])];
  for (const map of maps) { const at = ap(map, pos), found = litAt(at, ev, only), s = found?.s || found?.f; if (found && !(other && map === maps[0] && s && leftAlone(s.l, s.p))) return { lit: found, at, map }; }
  return { lit: null, at: pos };
}
/** A stroke takes hold only of what is selected; anywhere else it is a new object. Nothing changes until the Pencil lifts, except that a grabbed anchor follows it. */
function shapeStroke(shape, from, to) {
  const a = drawPt(from, null), b = drawPt(to, null), rawW = Math.abs(to.x - from.x), rawH = Math.abs(to.y - from.y);
  let dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(rawW - rawH) <= .6 && Math.abs(rawW - rawH) <= Math.max(rawW, rawH) * .08) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = (dx || to.x - from.x) < 0 ? -side : side; dy = (dy || to.y - from.y) < 0 ? -side : side;
  }
  if (shape === 'ellipse') return { shape, cx: r4(a.x + dx / 2), cy: r4(a.y + dy / 2), rx: r4(Math.abs(dx) / 2), ry: r4(Math.abs(dy) / 2) };
  return { shape, x: r4(Math.min(a.x, a.x + dx)), y: r4(Math.min(a.y, a.y + dy)), w: r4(Math.abs(dx)), h: r4(Math.abs(dy)), r: shape === 'rect' ? [0, 0, 0, 0] : 0 };
}
function strokeDown(pos, ev) {
  answerCopiedHere(); drawLayout?.sync();
  const shape = drawLayout?.shape;
  if (shape && shape !== 'pen') {
    const from = drawPt(pos, null);
    drag = { kind: 'stroke', shape, from, rawFrom: pos, points: [from], node: shapeStroke(shape, pos, pos), selection: { sel: clone(S.sel), anchor: S.anchor, anchors: clone(S.selectedAnchors) }, begun: false, mode: 'new', press: { x: ev.clientX, y: ev.clientY }, reach: grabReach(ev) };
    capture(ev); renderSelection(); return;
  }
  const { lit, at, map } = strokeLit(pos, ev, inSelection), other = lit || penDraft ? null : strokeLit(pos, ev).lit; if (map) gesture.map = map;
  drag = { kind: 'stroke', lit, other, from: at, points: [at], begun: false, mode: 'new', press: { x: ev.clientX, y: ev.clientY }, still: { x: ev.clientX, y: ev.clientY }, reach: grabReach(ev), held: null };
  insertHover = lit?.action === 'reshape' ? { x: lit.x, y: lit.y, f: lit.f } : null; grabHover = lit && ['move', 'continue'].includes(lit.action) ? lit : null; penHover = null;
  capture(ev); renderSelection();
}
const strokePoint = ev => { const pos = toUnits(ev); return gesture?.map ? ap(gesture.map, pos) : pos; };
function strokeMove(ev) {
  const d = drag, pos = strokePoint(ev);
  if (!d.begun) {
    if (Math.hypot(ev.clientX - d.press.x, ev.clientY - d.press.y) <= SLOP) return;
    if (d.lit?.action === 'move') { startPenGrab(d.lit, d.from, ev); dragAnchor(pos); return; }
    d.begun = true;
    if (d.lit?.action === 'close') d.lit = { s: penDraft.s, i: 0, action: 'continue' };
    if (penDraft) { const drawn = getNode(penDraft.s)?.pts.length > 1, own = drag; if (d.lit?.i && penDraft.turned) d.lit.i = 0; finishPen(); drag = own; if (!drawn) d.lit = null; }
    if (d.lit) d.mode = d.lit.action;
    S.anchor = null; S.selectedAnchors = []; if (d.mode === 'new') S.sel = []; grabHover = null; renderSelection();
  }
  if (d.shape) { d.node = shapeStroke(d.shape, d.rawFrom, pos); renderStroke(d); return; }
  if (d.held) { d.node = d.held.shape.node(d.held.from, pos) || d.node; renderStroke(d); return; }
  for (const each of ev.getCoalescedEvents?.() || []) d.points.push(strokePoint(each));
  d.points.push(pos);
  if (!d.timer || Math.hypot(ev.clientX - d.still.x, ev.clientY - d.still.y) > STILL) { d.still = { x: ev.clientX, y: ev.clientY }; clearTimeout(d.timer); d.timer = setTimeout(() => holdStroke(d), HOLD); }
  renderStroke(d);
}
/** the Pencil rests at the end of a stroke: it becomes the clean shape it is closest to, and can be dragged to size */
function holdStroke(d) {
  if (drag !== d || d.held || d.shape) return;
  const shape = recognize(paper, d.points, { snap: p => drawPt(p, d.lit?.s || (d.lit?.f && { l: d.lit.f.l })), step: S.snap, open: d.mode !== 'new' }); if (!shape) return;
  const from = d.points.at(-1), node = shape.node(from, from); if (!node) return;
  d.held = { shape, from }; d.node = node; renderStroke(d);
}
function renderStroke(d) {
  const layer = $('gStroke'); layer.replaceChildren(); if (!d) return;
  const d0 = d.node ? core.form(d.node, []).d : 'M' + d.points.map(p => `${r4(p.x)} ${r4(p.y)}`).join('L'), width = strokeWeight(S.glyph), style = { d: d0, fill: 'none', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const sym = S.glyph.symmetry, of = d.mode !== 'new' && (d.lit?.s || d.lit?.f); if (sym?.mirror && (d.node || (of?.p ? !leftAlone(of.l, of.p) : !sym.only))) for (const m of core.symmetryMatrices(sym).slice(1)) el('path', { ...style, transform: `matrix(${m.join(' ')})`, stroke: 'currentColor', 'stroke-opacity': .3 }, layer);
  el('path', { ...style, stroke: d.node ? 'var(--sel)' : 'currentColor', 'stroke-opacity': .8, 'data-stroke': d.held?.shape.kind || 'hand' }, layer);
  if (d.mode === 'new' && !d.node && closesAt(d.points, Math.max(.8, d.reach)) > 0) el('circle', { cx: d.from.x, cy: d.from.y, r: 10 / pxPerUnit(), fill: 'none', stroke: 'var(--sel)', 'stroke-width': 2, 'data-close-preview': 'true', ...NS }, layer);
}
const mapPts = (pts, M) => pts.map(p => { const q = ap(M, p), next = { ...p, x: r4(q.x), y: r4(q.y) }; for (const key of ['in', 'out']) if (p[key]) { const h = apv(M, { x: p[key][0], y: p[key][1] }); next[key] = [r4(h.x), r4(h.y)]; } return next; });
function strokeUp(ev) {
  const d = drag; clearTimeout(d.timer); renderStroke(null); insertHover = grabHover = null; drag = null;
  if (ev?.type === 'pointercancel') { renderSelection(); return; }
  if (!d.begun) { if (!d.shape) strokeTap(d, ev); else renderSelection(); return; }
  const before = clone(S.glyph), done = { new: newStroke, continue: continueStroke, reshape: reshapeStroke }[d.mode](d);
  if (done) { if (S.sel.length === 1) trimAtMirror(S.sel[0]); commit(); refresh(true); } else { S.glyph = before; if (d.shape) { S.sel = d.selection.sel; S.anchor = d.selection.anchor; S.selectedAnchors = d.selection.anchors; } else S.sel = S.sel.filter(s => s.p === null ? S.glyph.layers[s.l] : getNodeOrNull(s)); refresh(true); }
}
const getNodeOrNull = s => { try { return getNode(s); } catch { return null; } };
/** a tap selects the shape under it; on the selected shape it takes hold of an anchor or adds one to the line; elsewhere it places the next point */
function strokeTap(d, ev) {
  if (d.other) { const { l, p } = d.other.s || d.other.f; S.sel = [{ l, p }]; S.anchor = d.other.i ?? null; S.selectedAnchors = []; renderTree(); renderInspector(); renderSelection(); syncToggles(); return; }
  if (d.lit?.action === 'reshape') { insertAnchor(d.lit, ev); endDrag(ev); return; }
  if (d.lit && d.lit.action !== 'close') startPenGrab(d.lit, d.from, ev); else penDown(d.from, ev);
  endDrag(ev);
}
function newStroke(d) {
  let node = d.node;
  if (d.shape && (node.shape === 'ellipse' ? node.rx * 2 < .2 || node.ry * 2 < .2 : node.w < .2 || node.h < .2)) return false;
  if (!node) {
    const end = closesAt(d.points, Math.max(.8, d.reach)), closed = end > 0, last = d.points.at(-1), meet = closed ? null : nearestTarget(formCache.filter(f => f.n.shape === 'pen' && !f.n.closed && !f.n.hidden && S.glyph.layers[f.l].visible !== false).flatMap(f => [f.n.pts[0], f.n.pts.at(-1)].map(q => ap(fullMatrix(f), q))), last, d.reach);
    const pts = fitStroke([...(closed ? d.points.slice(0, end + 1) : d.points.slice(0, -1)), ...(closed ? [] : [meet || last])], { closed, snap: p => meet && Math.hypot(p.x - meet.x, p.y - meet.y) < 1e-3 ? meet : drawPt(p, null) }); if (!pts) return false;
    node = { shape: 'pen', closed, pts };
  }
  drawInOutline(); insertNode(node); const s = primarySel(), M = parentMatrix(s);
  if (M.some((v, i) => Math.abs(v - ID[i]) > 1e-9)) { const pen = core.toPen(node); pen.pts = mapPts(pen.pts, inv(M)); if (s.p.length) getParent(s).children[s.p.at(-1)] = pen; else layerOf(s).node = pen; node = pen; }
  if (node.shape !== 'pen' || node.closed) positionShape(node);
  return true;
}
/** a closed shape on a solid cuts it or joins it, by where it was drawn */
function positionShape(node) {
  chip = null; const found = positioner.under(S.glyph, node); if (!found) return;
  const own = positioner.attach(S.glyph, node, found.item, found.does); if (!own) return;
  chip = { node: own, item: found.item }; S.sel = [locate(S.glyph, own)]; S.anchor = null; S.selectedAnchors = [];
}
function continueStroke(d) {
  const { s, i } = d.lit, node = getNode(s); if (!node) return false;
  if (i === 0 && node.pts.length > 1) reversePath(node);
  const M = fullMatrix(s), back = inv(M), first = ap(M, node.pts[0]), end = ap(M, node.pts.at(-1)), last = d.points.at(-1), closes = node.pts.length > 1 && !d.node && Math.hypot(last.x - first.x, last.y - first.y) <= Math.max(.8, d.reach);
  const exact = p => [end, ...(closes ? [first] : [])].find(q => Math.hypot(p.x - q.x, p.y - q.y) < 1e-3) || drawPt(p, s);
  const drawn = d.node ? [{ ...d.node.pts[0], ...end }, ...d.node.pts.slice(1)] : fitStroke([end, ...d.points.slice(1, closes ? -1 : undefined), ...(closes ? [first] : [])], { snap: exact }); if (!drawn) return false;
  const fresh = mapPts(drawn, back), joint = node.pts.at(-1); if (fresh[0].out) joint.out = fresh[0].out; Object.assign(joint, smoothJoin(joint.in, joint.out) || {});
  node.pts.push(...fresh.slice(1));
  if (closes) { const over = node.pts.pop(); if (over.in) node.pts[0].in = over.in; Object.assign(node.pts[0], smoothJoin(node.pts[0].in, node.pts[0].out) || {}); node.closed = true; }
  S.sel = [s]; if (closes) positionShape(node); return true;
}
function reshapeStroke(d) {
  let target = { l: d.lit.f.l, p: d.lit.f.p }, node = getNode(target);
  if (node.shape !== 'pen' || node.deform?.length || node.pts.some(p => p.r > 0)) { const pen = penAt(target, d.from); if (!pen) return false; ({ target, node } = pen); }
  const M = fullMatrix(target), back = inv(M), local = p => ap(back, p), scale = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1;
  const done = reshape(paper, node, d.points.map(local), { reach: d.reach / scale, snap: p => local(drawPt(ap(M, p), target)), pts: d.node ? mapPts(d.node.pts, back) : null });
  if (!done) { if (node.closed) status('End the stroke on the line to reshape a closed shape.', true); return false; }
  S.sel = [target]; return true;
}
/** the chip beside a shape that was just drawn on a solid: what it does there, and where the chip goes */
function chipState() {
  const at = chip && locate(S.glyph, chip.node); if (!at || S.sel.length !== 1 || !same(S.sel[0], at) || !locate(S.glyph, chip.item)) { return null; }
  const parent = at.p.length ? getParent(at) : null, form = core.form(chip.node, ancestorsOf(at)), item = form.closed || form.open[0]; if (!item) return null;
  const m = cv.getScreenCTM(), stage = $('drawChip').offsetParent?.getBoundingClientRect() || { left: 0, top: 0 }, { bounds } = item, corner = new DOMPoint(bounds.right, bounds.bottom).matrixTransform(m);
  return { operation: parent?.boolean ? operationOf(parent, at.p.at(-1)) : 'apart', x: corner.x - stage.left, y: corner.y - stage.top };
}
function changeChip(operation) {
  const { item } = chip; changeLayers(glyph => {
    const at = locate(glyph, chip.node), parent = at.p.length ? getParent(at) : null, within = !!parent?.boolean && at.p.at(-1) > 0; let node = chip.node;
    if (operation === 'apart') { if (!within) return null; node = positioner.detach(glyph, node, own => { if (own) { addLayer(false); return S.glyph.layers.length - 1; } drawInOutline(); return S.sel[0].l; }); }
    else if (within) { if (operationOf(parent, at.p.at(-1)) === operation) return null; setOperation(parent, at.p.at(-1), operation); }
    else node = positioner.attach(glyph, node, item, operation);
    if (!node) return null; chip = { node, item }; return [node];
  });
}

// ---------- rulers & guides ----------
function renderRulers() {
  const top = $('rulerTop'), left = $('rulerLeft');
  const W = cv.getBoundingClientRect().width || 600;
  const k = W / S.view.s; // px per unit
  const step = k >= 60 ? 1 : k >= 24 ? 2 : 4;
  const minor = k >= 30 ? 0.5 : step / 2;
  let dt = '', dl = '', tt = '', tl = '';
  const start = Math.floor(S.view.x / minor) * minor, startY = Math.floor(S.view.y / minor) * minor;
  for (let u = start; u <= S.view.x + S.view.s; u = r4(u + minor)) { const x = (u - S.view.x) * k; const major = Math.abs(u / step - Math.round(u / step)) < 1e-6; dt += `M${x.toFixed(1)} 20V${major ? 8 : 14}`; if (major) tt += `<text x="${(x + 2).toFixed(1)}" y="9">${u}</text>`; }
  for (let u = startY; u <= S.view.y + S.view.s; u = r4(u + minor)) { const y = (u - S.view.y) * k; const major = Math.abs(u / step - Math.round(u / step)) < 1e-6; dl += `M20 ${y.toFixed(1)}H${major ? 8 : 14}`; if (major) tl += `<text x="9" y="${(y - 2).toFixed(1)}" transform="rotate(-90 9 ${(y - 2).toFixed(1)})">${u}</text>`; }
  // guide markers
  let gt = '', gl = '';
  for (const g of (S.glyph && S.glyph.guides) || []) {
    if (g.axis === 'x') gt += `<path d="M${((g.pos - S.view.x) * k).toFixed(1)} 20V0" stroke="var(--guide)"/>`;
    else gl += `<path d="M20 ${((g.pos - S.view.y) * k).toFixed(1)}H0" stroke="var(--guide)"/>`;
  }
  top.setAttribute('viewBox', `0 0 ${W} 20`); left.setAttribute('viewBox', `0 0 20 ${W}`);
  top.innerHTML = `<path d="${dt}" stroke="var(--ruler-tick)" stroke-width="var(--ruler-tick-width)" shape-rendering="crispEdges"/>${tt}${gt}`;
  left.innerHTML = `<path d="${dl}" stroke="var(--ruler-tick)" stroke-width="var(--ruler-tick-width)" shape-rendering="crispEdges"/>${tl}${gl}`;
}
function rulerDown(axis) {
  return ev => {
    ev.preventDefault();
    if (!claimPress(ev, ev.currentTarget)) return;
    S.glyph.guides = S.glyph.guides || [];
    const pos = toUnits(ev);
    S.glyph.guides.push({ axis, pos: snapV(axis === 'x' ? pos.x : pos.y) });
    S.show.guides = true; syncToggles();
    drag = { kind: 'newGuide', i: S.glyph.guides.length - 1, moved: false };
    ev.currentTarget.setPointerCapture(ev.pointerId);
    renderGuides(); renderRulers();
  };
}
for (const [id, axis] of [['rulerTop', 'y'], ['rulerLeft', 'x']]) {
  const r = $(id);
  listen(r, 'pointerdown', rulerDown(axis));
  listen(r, 'pointermove', ev => { if (claimMove(ev)) return; if (drag && drag.kind === 'newGuide') { const g = S.glyph.guides[drag.i]; const pos = toUnits(ev); g.pos = snapV(axis === 'x' ? pos.x : pos.y); drag.moved = true; renderGuides(); renderRulers(); } });
  listen(r, 'pointerup', ev => endPress(ev));
  for (const type of ['pointercancel', 'lostpointercapture']) listen(r, type, ev => endPress(ev, true));
}

// Input elsewhere must not leave a gesture open or be swallowed by it.
listen(window, 'pointerup', ev => endPress(ev));
listen(window, 'pointercancel', ev => endPress(ev, true));
const palmOnPanel = target => !!gesture?.deferred && !gesture.touch && !target.closest?.('#canvas, .ruler');
listen(document, 'pointerdown', ev => {
  if (!gesture?.deferred || ev.target.closest?.('#canvas, .ruler')) return;
  if (ev.pointerType === 'touch' && palmOnPanel(ev.target)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
  else cancelGesture();
}, { capture: true });
// Preventing the touch is what stops a resting palm from becoming a click on the panel under it.
listen(document, 'touchstart', ev => { if (ev.cancelable && palmOnPanel(ev.target)) ev.preventDefault(); }, { capture: true, passive: false });
listen(document, 'keydown', ev => {
  if (!gesture?.deferred || ['Shift', 'Alt', 'Meta', 'Control'].includes(ev.key)) return;
  cancelGesture();
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); }
}, { capture: true });

// ---------- floating view palette and item menus ----------
let popup = null;
const itemMenu = document.createElement('div');
itemMenu.id = 'itemMenu'; itemMenu.className = 'floating-panel item-menu';
itemMenu.setAttribute('role', 'menu'); itemMenu.hidden = true; root.appendChild(itemMenu);
cv.setAttribute('aria-haspopup','menu');cv.setAttribute('aria-controls','itemMenu');cv.setAttribute('aria-expanded','false');
function closePopup(restoreFocus = false) {
  if (!popup) return;
  const current = popup; popup = null; current.panel.hidden = true;
  current.trigger?.setAttribute('aria-expanded', 'false');
  if(current.panel===itemMenu)closeActionsMenu();
  if (restoreFocus) current.focus?.()?.focus();
}
function openPopup(panel, trigger, x, y, focus) {
  closePopup(); panel.hidden = false; trigger?.setAttribute('aria-expanded', 'true');
  const bounds = panel.getBoundingClientRect();
  panel.style.left = Math.max(8, Math.min(x, window.innerWidth - bounds.width - 8)) + 'px';
  panel.style.top = Math.max(8, Math.min(y, window.innerHeight - bounds.height - 8)) + 'px';
  popup = { panel, trigger, focus };
  panel.querySelector('button:not(:disabled), input:not(:disabled), select')?.focus();
}
$('hdrEdited').onclick = () => {
  if (popup?.panel === $('historyPalette')) { closePopup(true); return; }
  if (penDraft) finishPen();
  updateHistoryBtns();
  const button = $('hdrEdited'), bounds = button.getBoundingClientRect();
  openPopup($('historyPalette'), button, bounds.left, bounds.bottom + 6, () => button);
};
listen($('historyScrubber'), 'input', event => {
  scrubIconHistory(Number(event.target.value));
});
listen(document, 'pointerdown', event => {
  if (popup && !popup.panel.contains(event.target) && !popup.trigger?.contains(event.target)) closePopup();
}, { capture: true });
listen(window, 'resize', () => closePopup());
listen(document, 'wheel', event => { if (popup && !popup.panel.contains(event.target)) closePopup(); }, { passive: true });
listen(document, 'keydown', event => {
  if (!popup) return;
  const submenu=itemMenu.querySelector('#selectionActions');
  if(popup.panel===itemMenu && submenu && !submenu.hidden && (event.key==='Escape'||event.key==='ArrowLeft')){event.preventDefault();event.stopImmediatePropagation();closeActionsMenu(true);return;}
  if(event.key==='ArrowRight' && document.activeElement?.id==='selectionActionsToggle'){event.preventDefault();event.stopImmediatePropagation();document.activeElement.click();return;}
  if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closePopup(true); return; }
  if (event.key === 'Tab') {
    const controls = [...popup.panel.querySelectorAll('button:not(:disabled), select, input:not(:disabled)')];
    const index = controls.indexOf(document.activeElement);
    if (popup.panel.getAttribute('role') === 'dialog' && (event.shiftKey ? index > 0 : index < controls.length - 1)) return;
    closePopup(true); return;
  }
  if (!popup.panel.contains(event.target)) return;
  if (event.target.matches('select, input')) return;
  const scope=event.target.closest('[role="menu"]') || popup.panel;
  const buttons = [...scope.querySelectorAll('button:not(:disabled), select, input:not(:disabled)')].filter(button=>!button.closest('[hidden]') && (scope===popup.panel || button.closest('[role="menu"]')===scope));
  const index = buttons.indexOf(document.activeElement);
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (step || event.key === 'Home' || event.key === 'End') {
    event.preventDefault(); event.stopImmediatePropagation();
    buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + step + buttons.length) % buttons.length]?.focus();
  } else if (!(event.metaKey || event.ctrlKey)) event.stopImmediatePropagation();
}, { capture: true });
$('showToggle').onclick = () => {
  if (popup?.panel === $('showPalette')) { closePopup(true); return; }
  const button = $('showToggle'), bounds = button.getBoundingClientRect();
  openPopup($('showPalette'), button, bounds.left, bounds.bottom + 6, () => button);
};
const gridSteps = ['auto', '0.1', '0.3', '0.5', '1', '2'];
try {
  const saved = localStorage.getItem('gw-grid-spacing');
  if (gridSteps.includes(saved)) { $('gridDensity').value = saved; S.gridStep = saved === 'auto' ? null : +saved; }
} catch {}
$('gridDensity').onchange = () => {
  const value = $('gridDensity').value;
  if (!gridSteps.includes(value)) return;
  S.gridStep = value === 'auto' ? null : +value;
  try { localStorage.setItem('gw-grid-spacing', value); } catch {}
  renderGrid();
};
function menuHeading(text) {
  const heading = document.createElement('div'); heading.className = 'item-menu-heading'; heading.textContent = text; itemMenu.appendChild(heading);
}
function menuAction(label, icon, action, checked = null, disabled = false) {
  const button = document.createElement('button'); button.type = 'button'; button.disabled = disabled;
  button.setAttribute('aria-label', label);
  button.setAttribute('role', checked === null ? 'menuitem' : 'menuitemcheckbox');
  if (checked !== null) button.setAttribute('aria-checked', String(checked));
  button.innerHTML = actionIcon(label.replace('Convert to rounded','Round corner').replace('Convert to circle/ellipse (4 anchors)','Convert to circle').replace('Merge to corner','Merge points')) || uiIcon(icon); const text = document.createElement('span'); text.textContent = label; button.appendChild(text);
  button.onclick = () => { const focus = popup?.focus; closePopup(); focus?.()?.focus(); action(); };
  itemMenu.appendChild(button);
}
function closeActionsMenu(focus=false) {
  const submenu=itemMenu.querySelector('#selectionActions'),toggle=itemMenu.querySelector('#selectionActionsToggle');
  if(submenu)submenu.hidden=true;
  toggle?.setAttribute('aria-expanded','false');if(focus)toggle?.focus();
}
function organizeActionsMenu() {
  const basic=/^(Undo|Redo|Duplicate|Delete selected|Select all|Follow library)/;
  const actions=[...itemMenu.children].filter((child,i)=>i>0 && (child.dataset.menuSection!=='library' && (child.tagName!=='BUTTON'||!basic.test(child.getAttribute('aria-label')))));
  if(!actions.some(child=>child.tagName==='BUTTON'))return;
  const toggle=document.createElement('button');toggle.type='button';toggle.id='selectionActionsToggle';toggle.setAttribute('role','menuitem');toggle.setAttribute('aria-label','Actions');toggle.setAttribute('aria-haspopup','menu');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','selectionActions');toggle.innerHTML=`${uiIcon('shapes')}<span>Actions</span><span class="action-chevron">›</span>`;
  const submenu=document.createElement('div');submenu.id='selectionActions';submenu.className='selection-actions';submenu.setAttribute('role','menu');submenu.setAttribute('aria-label','Actions');submenu.hidden=true;
  const legend=document.createElement('div');legend.className='action-legend';legend.textContent='Gray: source → Blue: result';submenu.appendChild(legend);
  for(const child of actions){if(child.tagName==='BUTTON')child.classList.add('visual-action');submenu.appendChild(child);}
  toggle.onclick=()=>{const open=submenu.hidden;submenu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){const bounds=itemMenu.getBoundingClientRect();itemMenu.style.top=Math.max(8,Math.min(bounds.top,window.innerHeight-bounds.height-8))+'px';submenu.querySelector('button:not(:disabled)')?.focus();}};
  itemMenu.insertBefore(toggle,itemMenu.firstElementChild.nextSibling);
  itemMenu.insertBefore(submenu,toggle.nextSibling);
}
const treeKey = selection => `${selection.l}:${selection.p === null ? 'layer' : selection.p.join('.')}`;
const treeRow = selection => root.querySelector(`[data-tree-key="${treeKey(selection)}"]`);
function cutterAction() {
  const current = primarySel();
  const wasCutter = current?.p?.length && isCutter(getParent(current), current.p.at(-1));
  const selection = useAsCutter(S.glyph, current);
  if (!selection) { status('A cutter needs another object in the same group to cut.', true); return; }
  S.sel = [selection]; S.iso = null; S.anchor = null; commit(); refresh(true);
  status(wasCutter ? 'Object is now normal geometry.' : 'Object is now an editable cutter.');
}
function groupMenu(selection, node) {
  menuHeading('Group type');
  for (const type of ['union', 'subtract', 'intersect', 'exclude', 'compound']) {
    menuAction(type.charAt(0).toUpperCase() + type.slice(1), type === 'compound' ? 'path' : type, () => {
      setGroupOperation(node, type); commit(); refresh(true);
    }, !node.boolean && (node.op || 'union') === type);
  }
  menuHeading('Group symmetry');
  menuAction(symOn(node.symmetry) ? 'Turn symmetry off' : 'Turn symmetry on', 'flip-h', () => {
    node.symmetry = symOn(node.symmetry) ? { ...node.symmetry, mirror: null, rotate: 1 } : { ...node.symmetry, mirror: 'x', rotate: 1 };
    $('symScope').value = 'group'; S.sel = [selection]; commit(); refresh(true);
  }, symOn(node.symmetry));
  for (const axis of ['x', 'y', 'xy']) menuAction(`Mirror ${axis.toUpperCase()}`, axis === 'y' ? 'flip-v' : 'flip-h', () => {
    node.symmetry = { ...node.symmetry, mirror: axis, rotate: node.symmetry?.rotate || 1 };
    $('symScope').value = 'group'; S.sel = [selection]; commit(); refresh(true);
  }, node.symmetry?.mirror === axis);
  menuAction('Six radial copies', 'rotate', () => {
    node.symmetry = { ...node.symmetry, mirror: null, rotate: 6 };
    $('symScope').value = 'group'; S.sel = [selection]; commit(); refresh(true);
  }, node.symmetry?.rotate === 6 && !node.symmetry?.mirror);
}
function regularizeSelections(selections = S.sel) {
  const replacements = selections.filter(s=>s.p!==null).map(selection=>({selection,node:regularEllipse(getNode(selection),core)})).filter(item=>item.node);
  if (!replacements.length) return;
  for (const {selection,node} of replacements) {
    if(selection.p.length)getParent(selection).children[selection.p.at(-1)]=node;else layerOf(selection).node=node;
  }
  S.anchor=null;S.selectedAnchors=[];S.sourceAnchor=null;
  commit();refresh(true);status(`Converted ${replacements.length} object${replacements.length===1?'':'s'} to regular circle/ellipse shapes with four anchors. Undo restores the original contours.`);
}
function snapSelectedAnchors() {
  if(!S.snap)return;
  const selected=S.selectedAnchors.length ? S.selectedAnchors : S.anchor!=null && primarySel()?.p!==null ? [{selection:primarySel(),index:S.anchor}] : [];
  for(const anchor of selected) {
    const point=getNode(anchor.selection)?.pts?.[anchor.index];if(!point)continue;
    const matrix=fullMatrix(anchor.selection), world=ap(matrix,point);
    const local=ap(inv(matrix),{x:snapV(world.x),y:snapV(world.y)});
    point.x=r4(local.x);point.y=r4(local.y);
  }
  commit();refresh(true);status(`Snapped ${selected.length} anchor${selected.length===1?'':'s'} to the nearest ${S.snap}-unit grid intersection.`);
}
function selectedAnchorAlignment() {
  if (S.selectedAnchors.length < 2) return null;
  const points = S.selectedAnchors.map(anchor => {
    const point = getNode(anchor.selection)?.pts?.[anchor.index];
    if (!point) return null;
    const matrix = fullMatrix(anchor.selection);
    if (Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]) < 1e-9) return null;
    return { point, matrix, world: ap(matrix, point) };
  });
  if (points.some(point => !point)) return null;
  const mean = points.reduce((sum, { world }) => ({ x: sum.x + world.x / points.length, y: sum.y + world.y / points.length }), { x: 0, y: 0 });
  const movement = points.reduce((sum, { world }) => ({ x: sum.x + (world.x - mean.x) ** 2, y: sum.y + (world.y - mean.y) ** 2 }), { x: 0, y: 0 });
  return { points, mean, axis: movement.x <= movement.y ? 'x' : 'y' };
}
function alignSelectedAnchors() {
  const alignment = selectedAnchorAlignment();
  if (!alignment) return;
  const { points, mean, axis } = alignment;
  for (const { point, matrix, world } of points) {
    const local = ap(inv(matrix), { ...world, [axis]: mean[axis] });
    point.x = r4(local.x); point.y = r4(local.y);
  }
  commit(); refresh(true);
  status(`Aligned ${points.length} anchors ${axis === 'x' ? 'vertically' : 'horizontally'} at ${axis.toUpperCase()} = ${r4(mean[axis])}. Undo restores their positions.`);
}
function retractSelectedHandles(converted = false) {
  const anchors=S.selectedAnchors.length ? S.selectedAnchors : S.anchor!=null && primarySel()?.p!==null ? [{selection:primarySel(),index:S.anchor}] : [];
  let changed=0;
  for(const anchor of anchors) {
    const point=getNode(anchor.selection)?.pts?.[anchor.index];if(!point)continue;
    if(point.in || point.out){delete point.in;delete point.out;changed++;}
  }
  S.sourceAnchor=null;
  if(changed || converted)commit();
  refresh(true);status(`Retracted handles on ${changed} anchor${changed===1?'':'s'}. Procedural corner radii retained. Undo restores the handles.`);
}
let mergeDistance=8;
try {const saved=Number(localStorage.getItem('gw-merge-distance'));if(saved>=1 && saved<=64)mergeDistance=saved;}catch{}
$('mergeDistance').value=mergeDistance;
$('mergeDistance').onchange=()=>{
  const value=$('mergeDistance').valueAsNumber;
  if(!Number.isFinite(value) || value<1 || value>64){$('mergeDistance').reportValidity();$('mergeDistance').value=mergeDistance;return;}
  mergeDistance=value;try{localStorage.setItem('gw-merge-distance',String(value));}catch{}
  $('proximityMergeBtn').dataset.controlTooltip=`Proximity merge: merge neighboring anchors within ${mergeDistance} screen pixels on release; retain outer handle directions and lengths`;
};
$('mergeDistance').onchange();
let cleanupTolerance=0.03;
try {const saved=Number(localStorage.getItem('gw-cleanup-tolerance'));if(Number.isFinite(saved) && saved>=0.001)cleanupTolerance=saved;}catch{}
$('cleanupTolerance').value=cleanupTolerance;
function setCleanupTolerance(value) {
  if(!Number.isFinite(value) || value<0.001)return false;
  cleanupTolerance=value;$('cleanupTolerance').value=value;
  try {localStorage.setItem('gw-cleanup-tolerance',String(value));}catch{}
  return true;
}
$('cleanupTolerance').onchange=()=>{if(!setCleanupTolerance($('cleanupTolerance').valueAsNumber)){$('cleanupTolerance').reportValidity();$('cleanupTolerance').value=cleanupTolerance;}};
root.querySelectorAll('[data-cleanup-tolerance]').forEach(button=>button.onclick=()=>setCleanupTolerance(Number(button.dataset.cleanupTolerance)));
$('cleanupSelectedBtn').onclick=()=>cleanupSelectedAnchors();
try {
  if(localStorage.getItem('gw-layout-version')!=='ux01') {
    for(let i=localStorage.length-1;i>=0;i--) {
      const key=localStorage.key(i);
      if(key?.startsWith('gw-panel-'))localStorage.removeItem(key);
    }
    localStorage.setItem('gw-layout-version','ux01');
  }
}catch{}
root.querySelectorAll('details[data-collapse]').forEach(panel=>{
  const key=`gw-panel-${panel.dataset.collapse}`;
  try {const saved=localStorage.getItem(key);if(saved!==null)panel.open=saved==='open';}catch{}
  // Native toggle is queued; capture summary activation before an immediate reload.
  panel.querySelector(':scope > summary').addEventListener('click',()=>{try {localStorage.setItem(key,panel.open?'closed':'open');}catch{}});
  panel.addEventListener('toggle',()=>{try {localStorage.setItem(key,panel.open?'open':'closed');}catch{}});
});
function cleanupSelectedAnchors() {
  const anchors=S.selectedAnchors.length ? S.selectedAnchors : S.anchor!=null && primarySel()?.p!==null ? [{selection:primarySel(),index:S.anchor}] : [];
  const groups=new Map();let removed=0,rounded=0,sharp=0;
  for(const anchor of anchors) { const key=treeKey(anchor.selection);if(!groups.has(key))groups.set(key,{selection:anchor.selection,indices:[]});groups.get(key).indices.push(anchor.index); }
  for(const {selection,indices} of groups.values()) {
    const node=getNode(selection);if(!node || node.deform?.length)continue;
    const result=cleanupDrawingAnchors(node,indices,fullMatrix(selection),core,cleanupTolerance);removed+=result.removed;rounded+=result.rounded;sharp+=result.sharp;
    S.selectedAnchors=S.selectedAnchors.map(anchor=>same(anchor.selection,selection)?{...anchor,index:result.indexMap[anchor.index]}:anchor).filter(anchor=>anchor.index>=0);
  }
  S.selectedAnchors=S.selectedAnchors.filter((anchor,i,all)=>all.findIndex(other=>same(other.selection,anchor.selection)&&other.index===anchor.index)===i);
  S.anchor=S.selectedAnchors.find(anchor=>same(anchor.selection,primarySel()))?.index ?? null;S.sourceAnchor=null;
  if(removed){commit();refresh(true);}
  status(removed ? `Simplify removed ${removed} redundant anchor${removed===1?'':'s'}; reconstructed ${rounded} rounded and ${sharp} sharp corners (${cleanupTolerance}-unit outline tolerance). Undo restores the original.` : `Simplify found no safe reconstruction within ${cleanupTolerance} units. Sharp corners and unselected anchors retained.`);
}
function selectAllAnchors() {
  const points=sourceAnchorPoints().filter(point=>!S.sel.length || selCovers(point.owner.l,point.owner.p));
  materializeAnchorPoints(points);
  S.selectedAnchors=points.map(({selection,index})=>({selection,index}));
  S.sel=points.map(point=>point.selection).filter((s,i,all)=>all.findIndex(other=>same(other,s))===i);S.anchor=S.selectedAnchors.find(anchor=>same(anchor.selection,primarySel()))?.index ?? null;
  S.hmode='shape';refresh(true);status(`Selected ${S.selectedAnchors.length} anchors. Right-click for Cleanup.`);
}
function mergeSelectedCorners() {
  const groups=new Map();let merged=0;
  for(const anchor of S.selectedAnchors) { const key=treeKey(anchor.selection);if(!groups.has(key))groups.set(key,{selection:anchor.selection,indices:[]});groups.get(key).indices.push(anchor.index); }
  for(const {selection,indices} of groups.values()) {
    const node=getNode(selection);if(!node || node.deform?.length)continue;
    const result=mergeAnchorCorners(node,indices);merged+=result.merged;
    S.selectedAnchors=S.selectedAnchors.map(anchor=>same(anchor.selection,selection)?{...anchor,index:result.indexMap[anchor.index]}:anchor);
  }
  S.selectedAnchors=S.selectedAnchors.filter((anchor,i,all)=>all.findIndex(other=>same(anchor.selection,other.selection) && anchor.index===other.index)===i);
  S.anchor=S.selectedAnchors.find(anchor=>same(anchor.selection,primarySel()))?.index ?? null;S.sourceAnchor=null;
  if(merged){commit();refresh(true);}
  status(merged ? `Merged ${merged} redundant anchors into sharp corners. Exterior controls retained; apply procedural rounding to the new corners. Undo restores the original.` : 'Select two or more consecutive anchors at each corner. Whole paths, open endpoints and distant tangent intersections are retained.');
}
function convertAnchorToRounded(selection,index) {
  const node=getNode(selection);
  if(!roundableAnchor(node,index,core))return;
  node.pts[index].r = node.pts[index].r || S.glyph.setStyle?.rounding || 0.5;
  S.anchor=index;S.hmode='shape';commit();refresh(true);
  status('Corner rounded. Drag the arc-marked radius handle to adjust; Undo restores the corner.');
}
function openCanvasMenu(event) {
  if(gesture?.deferred)cancelGesture();
  event.preventDefault();drag=null;lastDown=null;areaPolygon=null;$('anchorMarquee')?.remove();
  const keyboard=event.type==='keydown';
  if(!keyboard) {
    const pos=toUnits(event), tolerance=8/pxPerUnit();
    let anchorHit=null;
    for(const form of formCache) {
      if(form.n.shape!=='pen' || form.n.hidden || S.glyph.layers[form.l].visible===false || !inIso(form.l,form.p))continue;
      const selection={l:form.l,p:form.p}, matrix=fullMatrix(selection);
      form.n.pts.forEach((point,index)=>{const world=ap(matrix,point),distance=Math.hypot(world.x-pos.x,world.y-pos.y);if(distance<=tolerance && (!anchorHit || distance<anchorHit.distance))anchorHit={selection,index,distance};});
    }
    if(anchorHit){if(!anchorSelected(anchorHit.selection,anchorHit.index))selectAnchor(anchorHit.selection,anchorHit.index);S.hmode='shape';}
    else {
      const form=hitForm(pos);
      if(form && !selCovers(form.l,form.p)){S.sel=[isoTargetFor(form)||{l:form.l,p:form.p}];S.anchor=null;S.selectedAnchors=[];}
    }
    refresh(true);
  }
  itemMenu.replaceChildren();
  const selection=primarySel(), node=selection?.p!==null && selection ? getNode(selection) : null;
  const anchors=S.selectedAnchors.length || (node?.shape==='pen' && S.anchor!=null ? 1 : 0);
  itemMenu.setAttribute('aria-label', anchors ? 'Anchor options' : S.sel.length ? 'Selection options' : 'Canvas options');
  menuHeading(anchors ? `${anchors} selected anchor${anchors===1?'':'s'}` : S.sel.length ? `${S.sel.length} selected object${S.sel.length===1?'':'s'}` : 'Canvas');
  menuAction('Undo','undo',undo,null,!S.undo.length);menuAction('Redo','redo',redo,null,!S.redo.length);
  if(anchors) {
    menuHeading(S.snap ? `Snap spacing: ${S.snap}` : 'Snap is off');
    menuAction('Snap to nearest','grid',snapSelectedAnchors,null,!S.snap);
    const alignment = selectedAnchorAlignment();
    if (alignment) menuAction(`Align ${alignment.axis.toUpperCase()}`, 'anchor', alignSelectedAnchors);
    menuAction('Simplify','anchor',cleanupSelectedAnchors);
    menuAction('Retract handles','anchor',()=>retractSelectedHandles());
    menuAction('Merge to corner','anchor',mergeSelectedCorners,null,anchors<2);
    menuAction('Select all anchors','select',selectAllAnchors);
    if(anchors===1 && node?.shape==='pen') {
      const index=S.selectedAnchors[0]?.index ?? S.anchor;
      if(roundableAnchor(node,index,core)) {
        if(node.pts[index].r>0)menuAction('Remove corner rounding','anchor',()=>{delete node.pts[index].r;commit();refresh(true);});
        else menuAction('Convert to rounded','anchor',()=>convertAnchorToRounded(selection,index));
      }
      menuAction('Toggle corner / smooth','anchor',()=>toggleSmooth(selection,index));
    }
    menuAction('Delete selected anchors','delete',()=>{if(!deleteSelectedAnchors())deleteAnchor();});
  } else if(S.sel.length) {
    if(flattenTargets().length)menuAction('Flatten','path',flattenSelection);
    menuAction('Duplicate','duplicate',duplicate);menuAction('Delete selected objects','delete',del);
    if(node?.children)groupMenu(selection,node);
    else if(node && node.shape!=='pen')menuAction('Convert to editable path','pen',()=>{const converted=core.toPen(node);if(!converted)return;if(selection.p.length)getParent(selection).children[selection.p.at(-1)]=converted;else layerOf(selection).node=converted;commit();refresh(true);});
    if(node)menuAction('Use as cutter','cutter',cutterAction,!!selection.p.length && isCutter(getParent(selection), selection.p.at(-1)),!selection.p.length || getParent(selection)?.children.length<2);
    if(S.sel.length>1)for(const op of ['union','subtract','intersect','exclude'])menuAction(op[0].toUpperCase()+op.slice(1),op,()=>group(op));
    if(node?.component)menuAction('Detach shared instance','ungroup',()=>{delete node.component;commit();refresh(true);});
  } else menuAction('Select all objects','select',()=>{S.sel=S.glyph.layers.map((_,l)=>({l,p:[]}));refresh(true);});
  if(S.sel.length){componentMenuAction(selection);centerlineMenuAction(selection);fusionMenuAction(selection);libraryLayerMenu(selection);}
  const wholeContours=!anchors || S.sel.every(s=>s.p!==null && getNode(s)?.shape==='pen' && getNode(s).pts.every((_,i)=>anchorSelected(s,i)));
  if(wholeContours && S.sel.length && S.sel.every(s=>s.p!==null && regularEllipse(getNode(s),core)))menuAction('Convert to circle/ellipse (4 anchors)','circle',()=>regularizeSelections());
  organizeActionsMenu();
  const bounds=cv.getBoundingClientRect();
  openPopup(itemMenu,cv,keyboard?bounds.left+bounds.width/2:event.clientX,keyboard?bounds.top+bounds.height/2:event.clientY,()=>cv);
}
listen(cv,'contextmenu',openCanvasMenu);
listen(cv,'keydown',event=>{if(event.key==='ContextMenu' || event.key==='F10' && event.shiftKey){event.stopPropagation();openCanvasMenu(event);}});
function openTreeMenu(selection, event) {
  event.preventDefault(); selectRow(selection);
  itemMenu.replaceChildren();
  const layer = layerOf(selection), node = selection.p === null ? null : getNode(selection);
  menuHeading(node ? nodeLabel(node) : layer.name);
  if (node?.children) groupMenu(selection, node);
  else if (node) menuAction('Convert to editable path', 'pen', () => {
    const converted = core.toPen(node); converted.name = node.name;
    if (selection.p.length) getParent(selection).children[selection.p.at(-1)] = converted;
    else layer.node = converted;
    commit(); refresh(true);
  });
  else {
    menuHeading('Layer paint');
    for (const paint of ['stroke', 'fill', 'both']) menuAction(paint.charAt(0).toUpperCase() + paint.slice(1), 'layers', () => {
      layer.paint = paint; commit(); refresh(true);
    }, (layer.paint || 'stroke') === paint);
  }
  if (node && regularEllipse(node,core)) menuAction('Convert to circle/ellipse (4 anchors)','circle',()=>regularizeSelections([selection]));
  if (node) menuAction('Use as cutter', 'cutter', cutterAction, !!selection.p.length && isCutter(getParent(selection), selection.p.at(-1)), !selection.p.length || getParent(selection).children.length < 2);
  componentMenuAction(selection);centerlineMenuAction(selection);fusionMenuAction(selection);libraryLayerMenu(selection);organizeActionsMenu();
  const row = treeRow(selection), bounds = row.getBoundingClientRect();
  openPopup(itemMenu, row, event.type === 'contextmenu' ? event.clientX : bounds.left, event.type === 'contextmenu' ? event.clientY : bounds.bottom, () => treeRow(selection));
}
function wireTreeMenu(row, selection) {
  row.setAttribute('aria-haspopup', 'menu'); row.dataset.treeKey = treeKey(selection);
  row.oncontextmenu = event => openTreeMenu(selection, event);
  const keydown = row.onkeydown;
  row.onkeydown = event => {
    if (event.key === 'ContextMenu' || event.key === 'F10' && event.shiftKey) { event.stopPropagation(); openTreeMenu(selection, event); }
    else keydown?.(event);
  };
}
function wireLibraryMenu(button, name) {
  const open = event => {
    event.preventDefault(); event.stopPropagation();
    const index = idx(name); if (index < 0) return;
    if(!librarySelection.has(name)){librarySelection.clear();librarySelection.add(name);librarySelectionAnchor=name;}syncLibrarySelection();
    if (S.cur !== index) loadGlyph(index);
    itemMenu.replaceChildren(); menuHeading(name); menuHeading('Icon type');
    for (const [kind, label] of [['interface', 'Interface icon'], ['app-icon', 'App icon']]) menuAction(label, kind === 'app-icon' ? 'rect' : 'layers', () => {
      S.glyph.kind = kind; S.glyph.exportSize = kind === 'app-icon' ? 1024 : 24; commit(); refresh(true);
    }, (S.glyph.kind || 'interface') === kind);
    if (S.glyph.layers.length === 1 && S.glyph.layers[0].node.children) {
      const selection = { l: 0, p: [] }; S.sel = [selection];
      renderTree(); renderInspector(); renderSelection();
      groupMenu(selection, S.glyph.layers[0].node);
    }
    menuAction(`Delete ${librarySelection.size === 1 ? 'icon' : librarySelection.size+' selected icons'}`, 'delete', deleteLibraryIcons);
    const bounds = button.getBoundingClientRect();
    openPopup(itemMenu, button, event.type === 'contextmenu' ? event.clientX : bounds.left, event.type === 'contextmenu' ? event.clientY : bounds.bottom, () => LIBEL.get(name));
  };
  button.setAttribute('aria-haspopup', 'menu'); button.oncontextmenu = open;
  button.onkeydown = event => { if (event.key === 'ContextMenu' || event.key === 'F10' && event.shiftKey) open(event); };
}
let treeDrag = null;
function clearTreeDrop() { root.querySelectorAll('[data-drop]').forEach(row => delete row.dataset.drop); }
function wireTreeDrag(row, selection) {
  row.draggable = true;
  row.ondragstart = event => {
    if (event.target.closest('button, input')) { event.preventDefault(); return; }
    closePopup(); treeDrag = { selection, glyph: S.glyph };
    event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-glyph-workbench-object', treeKey(selection));
    S.sel = [selection]; S.anchor = null;
    root.querySelectorAll('[data-tree-key]').forEach(item => item.setAttribute('aria-selected', String(item === row)));
    renderInspector(); renderSelection();
  };
  const destination = event => {
    if (!treeDrag || treeDrag.glyph !== S.glyph) return null;
    const bounds = row.getBoundingClientRect(), fraction = (event.clientY - bounds.top) / bounds.height;
    const group = selection.p === null || !!getNode(selection)?.children;
    const position = treeDrag.selection.p === null ? (fraction < 0.5 ? 'before' : 'after')
      : selection.p === null ? 'inside' : group && fraction >= 0.25 && fraction <= 0.75 ? 'inside' : fraction < 0.5 ? 'before' : 'after';
    return canMoveTreeItem(S.glyph, treeDrag.selection, selection, position) ? position : null;
  };
  row.ondragover = event => {
    clearTreeDrop(); const position = destination(event);
    if (!position) return;
    event.preventDefault(); event.dataTransfer.dropEffect = 'move'; row.dataset.drop = position;
  };
  row.ondragleave = () => { delete row.dataset.drop; };
  row.ondrop = event => {
    const position = destination(event); clearTreeDrop();
    if (!position) return;
    event.preventDefault();
    const moved = moveTreeItem(S.glyph, treeDrag.selection, selection, position); treeDrag = null;
    if (!moved) return;
    S.sel = [moved]; S.iso = null; S.anchor = null; commit(); refresh(true);
    status('Object moved. Destination group effects apply to its contents.');
  };
  row.ondragend = () => { treeDrag = null; clearTreeDrop(); };
}

// ---------- tree ----------
const kindIcon = n => uiIcon(n.shape ? (n.shape === 'polygon' && n.star ? 'star' : n.shape) : n.op === 'compound' ? 'exclude' : (n.op || 'union'));
function nodeLabel(n) { if(n.component)return '◇ ' + (n.name || n.component.name); if (n.shape) return (n.name || (n.shape === 'polygon' && n.star ? 'star' : n.shape)); return n.name || n.op || 'union'; }
function nodeMeta(n) {
  let m = '';
  if (n.shape === 'rect' || n.shape === 'triangle') m = `${n.w}×${n.h}`; else if (n.shape === 'ellipse') m = `r ${n.rx}${n.ry !== n.rx ? '/' + n.ry : ''}`;
  else if (n.shape === 'circle') m = `r ${n.r}`; else if (n.shape === 'polyline' || n.shape === 'pen') m = `${(n.pts || []).length} pts`; else if (n.children) m = `${n.children.length}`;
  if (n.transform && core.hasTransform(n.transform)) m = uiIcon('rotate') + ' ' + m;
  return m;
}
function renderTree() {
  drawLayout?.layers();
  const t = $('tree'); t.innerHTML = '';
  S.glyph.layers.forEach((L, l) => {
    const sL = { l, p: null };
    const row = document.createElement('div'); row.className = 'tree-row'; row.setAttribute('role', 'treeitem'); row.tabIndex = 0;
    row.setAttribute('aria-selected', isSel(sL)); row.style.paddingLeft = '6px';
    const dotCol = { primary: 'var(--text)', secondary: 'var(--icon-color-secondary)', accent: 'var(--icon-color-accent)' }[L.role || 'primary'];
    row.innerHTML = `<button class="eye" aria-pressed="${L.visible !== false}" aria-label="Toggle layer visibility" title="Visibility">${uiIcon(L.visible !== false ? 'eye' : 'eye-off')}</button><span class="kind">${uiIcon('layers')}</span><span class="role-dot" style="background:${dotCol}"></span><span class="name layer"></span><span class="meta">${L.paint || 'stroke'}</span>${isoBtnHTML(sL)}`;
    if (S.iso && S.iso.l !== l) row.classList.add('dim');
    if(customizedLayer(L)){const badge=document.createElement('span');badge.className='customized-mark';badge.textContent='◇';badge.title='Customized library settings';badge.setAttribute('aria-label','Customized library settings');row.appendChild(badge);}
    wireIso(row, sL);
    row.querySelector('.name').textContent = L.name || L.id;
    row.querySelector('.eye').onclick = e => { e.stopPropagation(); L.visible = L.visible === false; commit(); refresh(true); };
    row.onclick = e => selectRow(sL, e); row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectRow(sL, e); } };
    row.ondblclick = () => renameInline(row.querySelector('.name'), L.name || L.id, v => { L.name = v; commit(); refresh(true); });
    wireTreeMenu(row, sL); wireTreeDrag(row, sL);
    t.appendChild(row);
    const walk = (n, p, depth, asCutter) => {
      if (!n) return;
      const s = { l, p };
      const r = document.createElement('div'); r.className = 'tree-row' + (asCutter ? ' cutter' : ''); r.setAttribute('role', 'treeitem'); r.tabIndex = 0;
      r.setAttribute('aria-selected', isSel(s)); r.style.paddingLeft = (6 + depth * 14) + 'px';
      const cutTag = asCutter && n.edge === 'open' ? 'clear · ' : '';
      r.innerHTML = `<button class="eye" aria-pressed="${!n.hidden}" aria-label="Toggle node visibility" title="Visibility">${uiIcon(n.hidden ? 'eye-off' : 'eye')}</button><span class="kind" title="${asCutter ? 'cutter' : n.shape || n.op || 'union'}">${asCutter ? uiIcon('cutter') : kindIcon(n)}</span><span class="name"></span><span class="meta mono">${cutTag + (symOn(n.symmetry) ? 'mirror · ' : '') + (n.from ? 'converted · ' : '') + (n.deform && n.deform.length ? '~' + n.deform.length + ' ' : '') + nodeMeta(n)}</span>${n.children ? isoBtnHTML(s) : ''}`;
      if (!inIso(l, p)) r.classList.add('dim');
      if (n.children) wireIso(r, s);
      r.querySelector('.name').textContent = nodeLabel(n);
      r.querySelector('.eye').onclick = e => { e.stopPropagation(); if (n.hidden) delete n.hidden; else n.hidden = true; commit(); refresh(true); };
      r.onclick = e => selectRow(s, e); r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectRow(s, e); } };
      r.ondblclick = () => renameInline(r.querySelector('.name'), nodeLabel(n), v => { n.name = v; commit(); refresh(true); });
      wireTreeMenu(r, s); wireTreeDrag(r, s);
      t.appendChild(r);
      if (n.children) n.children.forEach((c, i) => walk(c, p.concat(i), depth + 1, isCutter(n, i)));
    };
    walk(L.node, [], 1, false);
  });
}
function isoBtnHTML(s) { const on = !!(S.iso && same(S.iso, s)); return `<button class="iso" aria-pressed="${on}" aria-label="${on ? 'Exit isolation' : 'Isolate'}" title="${on ? 'Exit isolation (Esc)' : 'Isolate: dim everything else'}" data-isolate="${s.l}:${s.p === null ? 'layer' : s.p.join('.')}">${uiIcon('fit')}</button>`; }
function wireIso(row, s) { const b = row.querySelector('.iso'); if (b) b.onclick = e => { e.stopPropagation(); if (S.iso && same(S.iso, s)) isoExit(); else isoEnter(s); }; }
function selectRow(s, e) {
  if (S.iso && !(s.p === null ? (S.iso.l === s.l && S.iso.p === null) : inIso(s.l, s.p))) S.iso = null; // picking outside the isolated object leaves isolation
  S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null;
  if (e && (e.shiftKey || e.metaKey || e.ctrlKey)) { if (isSel(s)) S.sel = S.sel.filter(x => !same(x, s)); else S.sel.push(s); }
  else S.sel = [s];
  renderTree(); renderInspector(); renderSelection();
}
function renameInline(span, value, done) {
  const inp = document.createElement('input'); inp.type = 'text'; inp.value = value; inp.style.width = '100%'; inp.setAttribute('aria-label', 'Name');
  span.replaceWith(inp); inp.focus(); inp.select();
  let fin = false; const finish = ok => { if (fin) return; fin = true; if (ok && inp.value.trim()) done(inp.value.trim()); else renderTree(); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); };
  inp.onblur = () => finish(true);
}

// ---------- structural edits ----------
function insertNode(n) {
  const ps = primarySel();
  let target;
  if (!S.glyph.layers.length) addLayer(false);
  if (ps && ps.p !== null && getNode(ps)) {
    const sel = getNode(ps);
    if (sel.children) { sel.children.push(n); target = { l: ps.l, p: ps.p.concat(sel.children.length - 1) }; }
    else if (ps.p.length) { const par = getParent(ps); const i = ps.p[ps.p.length - 1] + 1; par.children.splice(i, 0, n); target = { l: ps.l, p: ps.p.slice(0, -1).concat(i) }; }
    else { layerOf(ps).node = { op: 'union', children: [sel, n] }; target = { l: ps.l, p: [1] }; }
  } else {
    const l = ps ? ps.l : S.glyph.layers.length - 1; const L = S.glyph.layers[l];
    if (!L.node) { L.node = n; target = { l, p: [] }; }
    else if (L.node.children) { L.node.children.push(n); target = { l, p: [L.node.children.length - 1] }; }
    else { L.node = { op: 'union', children: [L.node, n] }; target = { l, p: [1] }; }
  }
  S.sel = [target];
}
function addShape(type) {
  if (type === 'pen') { setTool('pen'); return; }
  insertNode(DEFAULT_SHAPES[type]());
  commit(); refresh(true); status(`Added ${type}. Drag it, or type exact values in the inspector.`);
}
function addLayer(doCommit = true) {
  const id = 'l' + Math.random().toString(36).slice(2, 6);
  S.glyph.layers.push({ id, name: 'Layer ' + (S.glyph.layers.length + 1), role: 'primary', paint: 'stroke', node: { op: 'union', children: [] } });
  S.sel = [{ l: S.glyph.layers.length - 1, p: null }];
  if (doCommit) { commit(); refresh(true); }
}
function combineBlocker(nodes) {
  const l = nodes[0].l, parentKey = JSON.stringify(nodes[0].p.slice(0, -1));
  return nodes.some(s => s.l !== l || JSON.stringify(s.p.slice(0, -1)) !== parentKey || (s.p.length === 0 && nodes.length > 1)) ? 'Booleans need siblings in the same layer and group.' : null;
}
/** a group; a single shape with Pulses hands them to it, so that they still fade */
function holding(op, children) { const node = { op, children }, [only] = children; if (children.length === 1 && only.pulses) { node.pulses = only.pulses; delete only.pulses; } return node; }
function group(op) {
  const nodes = S.sel.filter(s => s.p !== null);
  if (!nodes.length) { status('Select one or more forms first (⇧-click to add to the selection).', true); return; }
  if (nodes.length === 1 && getNode(nodes[0]).children) { setGroupOperation(getNode(nodes[0]), op); commit(); refresh(true); status(`Group set to ${op}.`); return; }
  const l = nodes[0].l, blocked = combineBlocker(nodes);
  if (blocked) { status(blocked, true); return; }
  if (nodes.length === 1 && nodes[0].p.length === 0) {
    const L = S.glyph.layers[l]; L.node = holding(op, [L.node]); S.sel = [{ l, p: [] }];
  } else {
    const par = getParent(nodes[0]); const idxs = nodes.map(s => s.p[s.p.length - 1]).sort((a, b) => a - b);
    const kids = idxs.map(i => par.children[i]);
    for (let k = idxs.length - 1; k >= 0; k--) par.children.splice(idxs[k], 1);
    par.children.splice(idxs[0], 0, holding(op, kids));
    S.sel = [{ l, p: nodes[0].p.slice(0, -1).concat(idxs[0]) }];
  }
  commit(); refresh(true); status(`Grouped into ${op}.`);
}
function ungroup() {
  const s = primarySel(); const n = s && getNode(s);
  if (!n || !n.children) { status('Select a boolean group to ungroup.', true); return; }
  if (!s.p.length) {
    if (n.children.length === 1) { if (n.pulses) n.children[0].pulses ||= n.pulses; layerOf(s).node = n.children[0]; commit(); refresh(true); return; }
    if (isUnion(n)) { status('This is already the layer root union.', true); return; }
    setGroupOperation(n, 'union'); commit(); refresh(true); status('Root changed to union (a layer keeps one root).'); return;
  }
  const par = getParent(s); const i = s.p[s.p.length - 1];
  if (n.pulses) for (const child of n.children) child.pulses ||= clone(n.pulses);
  par.children.splice(i, 1, ...n.children);
  S.sel = n.children.map((c, k) => ({ l: s.l, p: s.p.slice(0, -1).concat(i + k) }));
  commit(); refresh(true);
}
function move(dir) {
  const s = primarySel(); if (!s) return;
  if (s.p === null || s.p.length === 0) {
    const j = s.l + dir; if (j < 0 || j >= S.glyph.layers.length) return;
    const L = S.glyph.layers; [L[s.l], L[j]] = [L[j], L[s.l]]; S.sel = [{ l: j, p: s.p }];
  } else {
    const par = getParent(s); const i = s.p[s.p.length - 1], j = i + dir; if (j < 0 || j >= par.children.length) return;
    [par.children[i], par.children[j]] = [par.children[j], par.children[i]]; S.sel = [{ l: s.l, p: s.p.slice(0, -1).concat(j) }];
  }
  commit(); refresh(true);
}
function libraryLayerMenu(selection) {
  if(!selection || S.sel.length!==1 || guidedRepair?.active)return;
  const layer=layerOf(selection);menuHeading('Layer library settings');itemMenu.lastChild.dataset.menuSection='library';
  menuAction('Follow library thickness','layers',()=>{if(layer.strokeWidth==null)layer.strokeWidth=strokeWeight(S.glyph);else delete layer.strokeWidth;commit();refresh(true);},layer.strokeWidth==null);
  menuAction('Follow library rounding','layers',()=>{if(layer.rounding==null&&layer.endRounding==null){layer.rounding=S.glyph.setStyle?.rounding??0;layer.endRounding=S.glyph.setStyle?.endRounding??layer.rounding;}else{delete layer.rounding;delete layer.endRounding;}commit();refresh(true);},layer.rounding==null&&layer.endRounding==null);
  if(layer.paint!=='fill')menuAction('Follow library end rounding','layers',()=>{if(layer.endRounding==null)layer.endRounding=S.glyph.setStyle?.endRounding??S.glyph.setStyle?.rounding??0;else delete layer.endRounding;commit();refresh(true);},layer.endRounding==null);
}
function fusionMenuAction(selection) {
  if(guidedRepair?.active || S.sel.length!==1)return;
  const selected=selection.p===null?layerOf(selection).node:getNode(selection);
  if(fusionGroups(selected).length)menuAction('Disable proximity fusion','union',()=>{for(const {node}of fusionGroups(selected))node.fusion.enabled=false;commit();refresh(true);renderLibrary();});
  if(!fusionTarget(S.glyph,selection))return;
  menuAction('Fuse nearby strokes','union',()=>{try{fusionDialog.open(selection);}catch(error){status(error.message,true);}});
}
function centerlineMenuAction(selection) {
  if(guidedRepair?.active || S.sel.length!==1 || !centerlineSource(S.glyph,selection,core))return;
  menuAction('Create centerline','path',()=>{try{shapeCenterline.open(selection);}catch(error){status(error.message,true);}});
}
function componentMenuAction(selection) {
  if(guidedRepair?.active || S.sel.length!==1)return;
  const target=componentTarget(S.glyph,selection,core);if(!target)return;
  menuAction('Create component','duplicate',()=>{
    const suggested=target.node.name || layerOf(target.selection).name || S.glyph.name;
    const name=prompt(target.expanded?'Component name — includes the complete symmetry / transform group':'Component name',suggested);
    if(!name?.trim())return;
    try{S.sel=[createSelectedComponent(S.glyph,selection,name,core,crypto.randomUUID())];S.anchor=null;S.selectedAnchors=[];commit();refresh(true);status(`Created component ${name.trim()}. Insert it from Library › Components.`);}catch(error){status(error.message,true);}
  });
}
function duplicate() {
  const s = primarySel(); if (!s) return;
  const node = s.p === null ? layerOf(s).node : getNode(s);
  const enclosing = formsIn(S.glyph).some(f=>f.node.component && f.l===s.l && f.p.length < (s.p?.length || 0) && prefixOf(f.p,s.p));
  if (!enclosing && !formsIn({layers:[{node}]}).some(f=>f.p.length && f.node.component)) makeComponent(node,node.name || node.shape || 'Component',core,crypto.randomUUID());
  if (s.p === null || s.p.length === 0) { const L = clone(layerOf(s)); L.id = L.id + '-copy'; L.name = (L.name || L.id) + ' copy'; S.glyph.layers.splice(s.l + 1, 0, L); S.sel = [{ l: s.l + 1, p: s.p }]; }
  else { const par = getParent(s); const i = s.p[s.p.length - 1]; par.children.splice(i + 1, 0, clone(par.children[i])); S.sel = [{ l: s.l, p: s.p.slice(0, -1).concat(i + 1) }]; }
  commit(); refresh(true); status('Duplicated in place as an instance. Geometry edits update linked instances; movement and transforms stay local.');
}
function del() {
  if (chosenEdges().length) { deleteEdges(); return; }
  if (!S.sel.length) return;
  const list = S.sel.slice().sort((a, b) => (b.l - a.l) || ((b.p || []).length - (a.p || []).length) || ((b.p?.at(-1) ?? 0) - (a.p?.at(-1) ?? 0)));
  for (const s of list) {
    if (s.p === null || s.p.length === 0) S.glyph.layers.splice(s.l, 1);
    else { const par = getParent(s); if (par) par.children.splice(s.p[s.p.length - 1], 1); }
  }
  S.glyph.layers = S.glyph.layers.filter(layer => !layer.node?.boolean || layer.node.children.length); // a Boolean group without shapes is gone
  S.sel = []; commit(); refresh(true);
}
/** arrow keys: they move the handle that is chosen, otherwise the chosen points, otherwise the selected shapes; false when nothing is selected */
function nudge(dx, dy) {
  const byPoint = ['direct', 'edge', 'pen'].includes(S.tool) || S.tool === 'area' && S.areaScope === 'anchors', { side } = byPoint ? readoutState() : {}, chosen = byPoint ? chosenPoints() : [];
  if (side && chosen.length === 1 && Array.isArray(getNode(chosen[0].s).pts[chosen[0].i][side])) {
    changePoints((node, i, to, back) => { const from = to(node.pts[i][side]), next = [from[0] + dx, from[1] + dy]; if (!overAnchor(from, next)) node.pts[i] = turnArm(node.pts[i], side, back(next).map(r4)); }); // it stops at its point
    return true;
  }
  if (chosen.length) { // the end of a line stops at the mirror line, and the points chosen with it
    const by = { x: dx, y: dy }, room = penDraft || S.proximityMerge ? 1 : Math.min(...chosen.map(({ s }) => mirrorLine.room(getNode(s), chosen.filter(other => same(other.s, s)).map(({ i }) => i), cutOf(s), fullMatrix(s), by)));
    changePoints((node, i, to, back, at) => movePoint(node, i, at, p => ({ x: p.x + dx * room, y: p.y + dy * room })));
    return true;
  }
  if (byPoint && pointsGone === selectionKey()) return false;
  const nodes = S.sel.filter(s => s.p !== null); if (!nodes.length) return false;
  nodes.forEach(s => translateSel(s, dx, dy, nodes.length > 1)); commit(); refresh(true); return true;
}
let nudgeStep = null; // the undo step of the arrow key that is held down
/** a held key repeats: what it moves is one step to undo */
function joinNudges(repeated, before) {
  const last = S.undo.at(-1), first = repeated ? nudgeStep : null; if (last === before) { nudgeStep = first; return; } // nothing moved
  if (!first || S.undo.at(-2) !== first) { nudgeStep = last; return; }
  S.undo.pop(); const had = new Set(first.peers.map(({ name }) => name)); first.peers.push(...last.peers.filter(({ name }) => !had.has(name)));
  const timeline = iconTimeline(); if (timeline.position > 1) { timeline.states.splice(timeline.position - 1, 1); timeline.position--; } updateHistoryBtns();
}
const TOOL_HINTS = {
  select: 'Drag to move · double-click isolates · arrows nudge',
  direct: 'Click an anchor · double-click: corner/smooth · ⌫ deletes',
  pen: 'Click or drag anchors · click first to close · Enter ends',
  area: 'Drag or click vertices to select · ⇧ adds · ⌥ subtracts',
};
function renderToolHint() {
  $('toolHint').textContent = TOOL_HINTS[S.tool] || TOOL_HINTS.select;
}
function setTool(t) {
  areaOf = LEVELS[t] || areaOf;
  if (gesture?.deferred) cancelGesture();
  areaPolygon=null;$('anchorMarquee')?.remove();renderErase();
  if (S.tool === 'pen' && t !== 'pen') finishPen();
  if (t !== 'pen') S.drawShape = 'pen';
  if (t === 'edge') { S.anchor = null; S.selectedAnchors = []; } S.edges = []; edgeHover = null;
  S.tool = t; if (t === 'direct') S.hmode = 'shape'; else if (t === 'select') { S.anchor = null; S.selectedAnchors = []; S.hmode = 'transform'; } else if (drawLayout?.on) S.hmode = 'shape';
  cv.classList.toggle('direct', t === 'direct'); cv.classList.toggle('pen', t === 'pen');cv.classList.toggle('area',t==='area'); syncToggles(); renderSelection();
  if (t === 'pen') status('Pen: click to place anchors, drag for curves, click the first anchor to close, Enter or Esc to finish.');
  if (t === 'direct') status('Direct Select: click anchors or drag empty space to select anchors. Shift adds; Option-click retracts handles; Option-drag subtracts.');
  if(t==='area')status(`${areaLabels[S.areaMode]} selection: ${S.areaScope}. Shift adds; Option/Alt subtracts. ${S.areaMode==='polygon'?'Click vertices; Return, double-click or click first vertex to finish; Escape cancels. Objects must be fully enclosed.':'Drag to select. Objects must be fully enclosed.'}`);
  const area=$('areaSelectBtn');area.classList.toggle('active',t==='area');area.setAttribute('aria-pressed',String(t==='area'));
  renderToolHint();
}
function setDrawShape(shape) {
  const next = ['pen', 'rect', 'triangle', 'ellipse'].includes(shape) ? shape : 'pen';
  if (S.tool === 'pen') finishPen();
  S.drawShape = next;
  if (S.tool !== 'pen') setTool('pen'); else { syncToggles(); renderSelection(); }
}

// Keyboard preferences are editor chrome, kept outside exported artwork.
let shortcuts = { ...DEFAULT_SHORTCUTS };
try {
  const stored = JSON.parse(localStorage.getItem('gw-shortcuts') || '{}');
  shortcuts = restoreShortcuts(stored);
} catch {}
function renderShortcuts() {
  const list = $('shortcutFields'); list.replaceChildren();
  for (const [action, item] of Object.entries(SHORTCUT_ACTIONS)) {
    const label = document.createElement('label'); label.textContent = item.label;
    const input = document.createElement('input'); input.type = 'text'; input.value = shortcuts[action]; input.setAttribute('aria-label', `${item.label} shortcut`);
    const apply = value => { try { shortcuts = setShortcut(shortcuts, action, value); localStorage.setItem('gw-shortcuts', JSON.stringify(shortcuts)); renderShortcuts(); status('Shortcut saved.'); } catch (error) { input.value = shortcuts[action]; status(error.message, true); } };
    input.onchange = () => apply(input.value);
    input.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Tab') return;
      event.preventDefault();
      if (event.key === 'Escape') { input.blur(); return; }
      if (['Meta', 'Control', 'Shift', 'Alt'].includes(event.key)) return;
      apply(shortcutFromEvent(event));
    };
    label.appendChild(input); list.appendChild(label);
  }
  root.querySelectorAll('[data-tool]').forEach(button => {
    const action=button.dataset.tool;button.dataset.controlTooltip=`${SHORTCUT_ACTIONS[action].label} (${shortcuts[action]})`;button.removeAttribute('title');
    button.setAttribute('aria-keyshortcuts',shortcuts[action].includes('Mod') ? `${shortcuts[action].replace('Mod','Meta')} ${shortcuts[action].replace('Mod','Control')}` : shortcuts[action]);
  });
}
const gestureSheet = $('gestureSheet');
let gestureSheetOpener = null;
function renderGestureShortcuts() {
  const list = $('gestureShortcuts');
  const platform = /Mac|iPhone|iPad/.test(navigator.platform) ? 'mac' : 'other';
  list.replaceChildren();
  for (const [action, item] of Object.entries(SHORTCUT_ACTIONS)) {
    const row = document.createElement('div'); row.className = 'gesture-shortcut-row';
    const label = document.createElement('span'); label.textContent = item.label;
    const binding = document.createElement('kbd'); binding.textContent = formatShortcut(shortcuts[action], platform);
    row.append(label, binding); list.appendChild(row);
  }
}
function closeGestureSheet() {
  if (gestureSheet.open) gestureSheet.close();
}
function openGestureSheet() {
  if (document.querySelector('dialog[open], .floating-panel:not([hidden])')) return;
  gestureSheetOpener = document.activeElement;
  renderGestureShortcuts();
  gestureSheet.showModal();
}
listen(gestureSheet, 'close', () => {
  if (gestureSheetOpener?.isConnected) gestureSheetOpener.focus({ preventScroll: true });
  gestureSheetOpener = null;
});
listen($('gestureSheetBtn'), 'click', openGestureSheet);
listen($('closeGestureSheetBtn'), 'click', closeGestureSheet);
listen($('gestureShortcutsLink'), 'click', () => {
  closeGestureSheet();
  setPlace('library');
  showLibrarySection('shortcuts');
});
$('resetShortcuts').onclick = () => { shortcuts = { ...DEFAULT_SHORTCUTS }; try { localStorage.removeItem('gw-shortcuts'); } catch {} renderShortcuts(); status('Default shortcuts restored.'); };
renderShortcuts();

// ---------- inspector ----------
function field(parent, label, value, onInput, opts = {}) {
  const w = document.createElement('label'); w.className = 'f' + (opts.wide ? ' wide' : '');
  const sp = document.createElement('span'); sp.textContent = label; w.appendChild(sp);
  let inp;
  if (opts.options) { inp = document.createElement('select'); for (const o of opts.options) { const op = document.createElement('option'); op.value = o; op.textContent = o === '' ? '(layer)' : o; inp.appendChild(op); } inp.value = value == null ? '' : value; inp.onchange = () => { onInput(inp.value); commit(); refresh(true); }; }
  else if (opts.check) { inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!value; inp.onchange = () => { onInput(inp.checked); commit(); refresh(true); }; w.style.flexDirection = 'row'; w.style.alignItems = 'center'; w.style.gap = '6px'; }
  else if (opts.area) { inp = document.createElement('textarea'); inp.rows = opts.rows || 3; inp.value = value; inp.oninput = () => { onInput(inp.value); refresh(false); }; inp.onchange = () => { commit(); refresh(true); }; }
  else if (opts.text) { inp = document.createElement('input'); inp.type = 'text'; inp.value = value == null ? '' : value; inp.oninput = () => { onInput(inp.value); refresh(false); }; inp.onchange = () => { commit(); refresh(true); }; if (opts.mono) inp.className = 'mono'; }
  else {
    inp = document.createElement('input'); inp.type = 'number'; inp.step = opts.step || (S.snap || 0.1); inp.value = value == null ? '' : value;
    inp.dataset.scrubLive = 'true';
    inp.oninput = () => { const v = parseFloat(inp.value); if (isFinite(v)) { onInput(v); refresh(false); } };
    inp.onchange = () => { commit(); refresh(false); renderTree(); };
  }
  if (opts.min != null) inp.min = opts.min;
  if (opts.max != null) inp.max = opts.max;
  if (opts.key) inp.dataset.key = opts.key;
  if (opts.scrubStep) inp.dataset.scrubStep=opts.scrubStep;
  w.appendChild(inp); parent.appendChild(w); return inp;
}
function sub(parent, text, btns) { const d = document.createElement('div'); d.className = 'sub'; d.textContent = text; if (btns) btns.forEach(b => d.appendChild(b)); parent.appendChild(d); return d; }
function smallBtn(text, fn, title, icon) {
  const b = document.createElement('button'); b.className = 'btn sm' + (icon && !text ? ' icon' : ''); if (title) b.title = title; b.onclick = fn;
  if (icon) { b.innerHTML = uiIcon(icon); if (!text) b.setAttribute('aria-label', title || icon); }
  if (text) { const sp = document.createElement('span'); sp.textContent = text; b.appendChild(sp); }
  return b;
}
function inspectorPathData(s, n) {
  try { const form = core.form(n, ancestorsOf(s)); return [form.closed, ...form.open].filter(Boolean).map(core.itemD).join(''); }
  catch (e) { return ''; }
}
function renderDataPointRows(list, s, n, focusIndex) {
  const scroll = list.scrollTop;
  list.replaceChildren();
  const points = anchorPointsForNode(n, s);
  if (!points.length) { const empty = document.createElement('li'); empty.className = 'data-points-empty'; empty.textContent = 'No editable points.'; list.appendChild(empty); return; }
  const contours = new Set(points.map(point => point.key)).size > 1;
  for (const point of points) {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'data-point mono';
    const x = r4(point.x), y = r4(point.y), contour = contours ? `${point.key} ` : '';
    row.dataset.point = point.index; row.dataset.x = x; row.dataset.y = y;
    row.setAttribute('aria-pressed', String(anchorSelected(point.selection, point.index)));
    row.setAttribute('aria-label', `${contours ? `Contour ${point.key}, ` : ''}point ${point.index + 1}, x ${x}, y ${y}`);
    row.textContent = `${contour}${point.index + 1}  ${x}  ${y}`;
    row.onclick = event => {
      const rows = list.scrollTop;
      materializeAnchorPoints([point]);
      if (!event.shiftKey) S.selectedAnchors = [];
      S.sel = [point.selection]; S.sourceAnchor = { key: point.key, index: point.index }; S.anchor = null; S.hmode = 'shape';
      if (getNode(point.selection)?.shape === 'pen') { selectAnchor(point.selection, point.index, event.shiftKey); setTool('direct'); }
      editAsDataFocus = { key: point.key, index: point.index, scroll: rows };
      refresh(true);
    };
    const item = document.createElement('li'); item.appendChild(row); list.appendChild(item);
  }
  list.scrollTop = focusIndex ? focusIndex.scroll : scroll;
  if (focusIndex) [...list.querySelectorAll('.data-point')].find((row, i) => points[i].key === focusIndex.key && points[i].index === focusIndex.index)?.focus({ preventScroll: true });
}
function editAsDataSection(g, s, n) {
  const details = document.createElement('details'); details.className = 'edit-as-data wide';
  const summary = document.createElement('summary'); summary.textContent = 'Edit as data'; details.appendChild(summary);
  const body = document.createElement('div'); body.className = 'edit-as-data-body'; details.appendChild(body);
  if (n.shape === 'pen') field(body, 'anchors (JSON, local: x, y, in/out handle offsets)', JSON.stringify(n.pts), v => { try { const p = JSON.parse(v); if (Array.isArray(p) && p.length >= 2) n.pts = p; } catch (e) {} }, { area: true, wide: true, rows: 4 });
  if (n.shape === 'polyline') field(body, 'points (x,y[,r] …)', n.pts.map(p => p.join(',')).join(' '), v => { const pts = v.trim().split(/\s+/).map(t => t.split(',').map(Number)).filter(p => (p.length === 2 || p.length === 3) && p.every(isFinite)); if (pts.length >= 2) n.pts = pts; }, { text: true, mono: true, wide: true });
  if (n.shape === 'path') field(body, 'd (escape hatch)', n.d, v => { n.d = v; }, { area: true, wide: true });
  let pathData = null;
  if (n.shape !== 'path') {
    const pathLabel = document.createElement('label'); pathLabel.className = 'f wide';
    const pathTitle = document.createElement('span'); pathTitle.textContent = 'Path data (SVG d)'; pathLabel.appendChild(pathTitle);
    pathData = document.createElement('textarea'); pathData.rows = 3; pathData.readOnly = true; pathLabel.appendChild(pathData); body.appendChild(pathLabel);
    const pathNote = document.createElement('p'); pathNote.className = 'wide data-note'; pathNote.textContent = 'This path in canvas coordinates, before Booleans and stroke.'; body.appendChild(pathNote);
  }
  const heading = document.createElement('p'); heading.className = 'wide data-points-heading'; heading.id = 'dataPointsH'; heading.textContent = 'Points (canvas)'; body.appendChild(heading);
  if (n.shape !== 'pen') { const note = document.createElement('p'); note.className = 'wide data-note'; note.textContent = 'Selecting a point converts this shape to an editable path. Undo restores it.'; body.appendChild(note); }
  const list = document.createElement('ol'); list.className = 'wide data-points'; list.setAttribute('aria-labelledby', heading.id); body.appendChild(list);
  g.appendChild(details);
  const fill = focus => { if (pathData) pathData.value = inspectorPathData(s, n); renderDataPointRows(list, s, n, focus); };
  if (editAsDataOpen) { details.open = true; fill(editAsDataFocus); }
  editAsDataFocus = null;
  details.ontoggle = () => {
    if (details.open === editAsDataOpen && (details.open ? list.childElementCount : !list.childElementCount)) return;
    editAsDataOpen = details.open;
    if (details.open) fill(); else { list.replaceChildren(); if (pathData) pathData.value = ''; }
  };
}
const COMBINE_OPS = [['union', 'Union', 'Union (⌘G, Group)'], ['subtract', 'Subtract', 'Subtract: first shape minus the rest'], ['intersect', 'Intersect', 'Intersect: keep only the overlap'], ['exclude', 'Exclude', 'Exclude: remove the overlap']];
function combineSection(g) {
  const nodes = S.sel.filter(s => s.p !== null);
  // Layer rows cannot join a Boolean; group() would silently drop them.
  const blocked = nodes.length === S.sel.length ? combineBlocker(nodes) : 'Layers cannot join a Boolean; select forms only.';
  const box = document.createElement('div'); box.className = 'combine wide'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Combine');
  const ops = document.createElement('div'); ops.className = 'seg';
  for (const [op, name, tip] of COMBINE_OPS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm icon'; b.dataset.combine = op; b.setAttribute('aria-label', name); b.dataset.controlTooltip = tip;
    b.innerHTML = uiIcon(op); b.disabled = !!blocked; b.onclick = () => group(op); controlTooltips.bind(b); ops.appendChild(b);
  }
  box.append(ops, smallBtn('Delete', del, 'Delete (⌫)', 'delete'));
  sub(g, 'Combine');
  g.appendChild(box);
  if (blocked) { const p = document.createElement('p'); p.className = 'wide lbl combine-blocked'; p.id = 'combineBlocked'; p.textContent = blocked; g.appendChild(p); box.setAttribute('aria-describedby', p.id); }
}
const DEF_FIELDS = { taper: ['top', 'bottom', 'left', 'right'], skew: ['x', 'y'], round: ['r'], offset: ['d'] };
function transformSection(g, n) {
  const t = n.transform || {};
  const b = core.rawBounds(n);
  sub(g, 'Transform (about the anchor point)', [smallBtn('Reset', () => { delete n.transform; commit(); refresh(true); }, 'Remove rotate / scale / flip', 'rotate')]);
  // 9-point anchor picker
  const wrap = document.createElement('div'); wrap.className = 'f';
  const lab = document.createElement('span'); lab.textContent = 'anchor point'; wrap.appendChild(lab);
  const pick = document.createElement('div'); pick.className = 'anchor-pick'; pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Anchor point');
  const o = Array.isArray(t.origin) ? t.origin : b ? [b[0] + b[2] / 2, b[1] + b[3] / 2] : [12, 12];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const btn = document.createElement('button'); btn.type = 'button';
    const ax = b ? b[0] + b[2] * i / 2 : 12, ay = b ? b[1] + b[3] * j / 2 : 12;
    btn.title = ['top', 'middle', 'bottom'][j] + ' ' + ['left', 'centre', 'right'][i];
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', String(!!b && Math.abs(o[0] - ax) < 1e-3 && Math.abs(o[1] - ay) < 1e-3));
    // the picked point is the displayed (transformed) bounds point, so the result does not jump
    btn.onclick = () => { const M = core.nodeMatrix(n); setOrigin(n, ap(M, { x: ax, y: ay })); commit(); refresh(true); };
    pick.appendChild(btn);
  }
  wrap.appendChild(pick); g.appendChild(wrap);
  const T = () => ensureT(n);
  field(g, 'anchor x', r4(o[0]), v => setOrigin(n, { x: v, y: T().origin[1] }), { key: 'ox' });
  field(g, 'anchor y', r4(o[1]), v => setOrigin(n, { x: T().origin[0], y: v }), { key: 'oy' });
  field(g, 'rotate°', t.rotate || 0, v => { T().rotate = v; }, { step: 1, key: 'rot' });
  field(g, 'scale x %', r4((t.scaleX == null ? 1 : t.scaleX) * 100), v => { const tt = T(); const old = tt.scaleX || 1; tt.scaleX = Math.max(0.01, v / 100); if (S.lockAspect) tt.scaleY = r4((tt.scaleY || 1) * tt.scaleX / old); }, { step: 1, key: 'sx' });
  field(g, 'scale y %', r4((t.scaleY == null ? 1 : t.scaleY) * 100), v => { const tt = T(); const old = tt.scaleY || 1; tt.scaleY = Math.max(0.01, v / 100); if (S.lockAspect) tt.scaleX = r4((tt.scaleX || 1) * tt.scaleY / old); }, { step: 1, key: 'sy' });
  const lock = field(g, 'lock aspect', S.lockAspect, v => { S.lockAspect = v; }, { check: true });
  lock.onchange = () => { S.lockAspect = lock.checked; };
  const fl = document.createElement('div'); fl.className = 'f'; fl.innerHTML = '<span>flip</span>';
  const row = document.createElement('div'); row.className = 'seg';
  const fh = smallBtn('H', () => { const tt = T(); tt.flipX = !tt.flipX; commit(); refresh(true); }, 'Flip horizontally about the anchor', 'flip-h'); fh.setAttribute('aria-pressed', String(!!t.flipX)); fh.setAttribute('aria-label', 'Flip horizontally');
  const fv = smallBtn('V', () => { const tt = T(); tt.flipY = !tt.flipY; commit(); refresh(true); }, 'Flip vertically about the anchor', 'flip-v'); fv.setAttribute('aria-pressed', String(!!t.flipY)); fv.setAttribute('aria-label', 'Flip vertically');
  row.appendChild(fh); row.appendChild(fv); fl.appendChild(row); g.appendChild(fl);
}
function cutterSection(g, s, n) {
  const par = getParent(s);
  if (par && par.children.length > 1) {
    const toggle = smallBtn('Use as cutter', cutterAction, 'Toggle cutter or normal geometry', 'cutter');
    toggle.setAttribute('aria-pressed', String(isCutter(par, s.p.at(-1)))); g.appendChild(toggle);
  }
  if (par?.boolean && operationOf(par, s.p.at(-1))) field(g, 'operation', operationOf(par, s.p.at(-1)), v => { setOperation(par, s.p.at(-1), v); }, { options: OPERATIONS });
  if (!par || !isCutter(par, s.p.at(-1))) return;
  sub(g, 'Cutter');
  field(g, 'edge', n.edge === 'open' ? 'open (clearance)' : 'drawn', v => { if (v.startsWith('open')) n.edge = 'open'; else delete n.edge; }, { options: ['drawn', 'open (clearance)'] });
  const fi = field(g, 'group fillet r', par.fillet || 0, v => { if (v > 0) par.fillet = r4(v); else delete par.fillet; }, { step: 0.05, key: 'fillet' });
  fi.title = 'Rounds the corners this group\'s cutters leave';
}
function symSection(g, obj, set) {
  const sym = obj.symmetry && obj.symmetry !== false ? obj.symmetry : {};
  const ensure = () => { if (!obj.symmetry || obj.symmetry === false) obj.symmetry = { mirror: null, rotate: 1 }; return obj.symmetry; };
  field(g, 'mirror', sym.mirror || 'none', v => { ensure(); setMirror(obj, v === 'none' ? null : v); }, { options: ['none', 'x', 'y', 'xy'] });
  field(g, 'radial copies', sym.rotate || 1, v => { ensure().rotate = Math.max(1, Math.min(32, Math.round(+v || 1))); }, { step: 1, min: 1, max: 32 });
  if (!symOn(sym)) return;
  const a = core.axisOf(sym);
  const setAx = (k, v) => { const sy = ensure(); sy.axis = Object.assign(core.axisOf(sy), { [k]: k === 'angle' ? ((((v + 90) % 180) + 180) % 180 - 90 === -90 ? 90 : (((v + 90) % 180) + 180) % 180 - 90) : v }); };
  field(g, 'axis x', a.x, v => setAx('x', v), { key: 'axx' });
  field(g, 'axis y', a.y, v => setAx('y', v), { key: 'axy' });
  field(g, 'axis angle°', a.angle, v => setAx('angle', v), { key: 'axa', step: 1 });
  if (sym.mirror && obj === S.glyph) field(g, 'merge points at the axis', sym.join !== false, v => { if (v) delete ensure().join; else ensure().join = false; }, { check: true });
  if (obj === S.glyph) g.appendChild(smallBtn('Flatten symmetry', flattenMirror, 'Turns every copy into real paths'));
  if (sym.mirror) field(g, 'draw half (clip at the axis)', !!sym.half, v => { if (v) ensure().half = true; else delete ensure().half; }, { check: true });
}
function renderInspectorAxisOnly() {
  if (!drag || !drag.sym) return;
  const a = core.axisOf(drag.sym), box = $('insp');
  const set = (k, v) => { const i = box.querySelector(`[data-key="${k}"]`); if (i && document.activeElement !== i) i.value = v; };
  set('axx', a.x); set('axy', a.y); set('axa', a.angle);
}
function renderInspectorTransformOnly() {
  const s = primarySel(); const n = s && getNode(s); if (!n || !n.transform) return;
  const t = n.transform, box = $('insp');
  const set = (k, v) => { const i = box.querySelector(`[data-key="${k}"]`); if (i && document.activeElement !== i) i.value = v; };
  set('ox', r4(t.origin[0])); set('oy', r4(t.origin[1])); set('rot', t.rotate || 0); set('sx', r4((t.scaleX || 1) * 100)); set('sy', r4((t.scaleY || 1) * 100));
}
function renderComponents() {
  const list=$('componentList');list.replaceChildren();$('componentsCount').textContent=S.components.size;
  for(const component of S.components.values()) {
    const instances=S.lib.flatMap(formsIn).filter(f=>f.node.component?.id===component.id),first=instances[0];
    const row=document.createElement('div');row.className='component-row';row.dataset.componentId=component.id;
    const preview=document.createElement('span');preview.className='component-preview';preview.setAttribute('aria-hidden','true');
    if(first)try{preview.innerHTML=core.toSVG({...first.glyph,name:component.name,symmetry:{rotate:1},layers:[{...first.glyph.layers[first.l],symmetry:false,node:clone(first.node)}]},{mode:'baked',size:40});}catch{}
    row.appendChild(preview);
    const edit=smallBtn(`${component.name} · ${instances.length}`,()=>{if(!first)return;setPlace('icon');loadGlyph(idx(first.glyph.name));S.sel=[{l:first.l,p:first.p}];setTool('select');refresh(true);},`Edit component ${component.name}, ${instances.length} instances`);
    edit.setAttribute('aria-label',`Edit component ${component.name}, ${instances.length} instances`);row.appendChild(edit);
    const insert=smallBtn('Insert',()=>{
      if(!first||!S.lib.length||guidedRepair?.active)return;
      setPlace('icon');const sourceLayer=first.glyph.layers[first.l];
      S.glyph.layers.push({...clone(sourceLayer),id:`component-${crypto.randomUUID()}`,name:component.name,symmetry:false,node:clone(first.node)});
      S.sel=[{l:S.glyph.layers.length-1,p:[]}];S.anchor=null;S.selectedAnchors=[];commit();refresh(true);status(`Inserted ${component.name} into ${S.glyph.name}. All instances share geometry and symmetry.`);
    },`Insert ${component.name} into current icon`);
    insert.setAttribute('aria-label',`Insert ${component.name} into current icon`);insert.disabled=!first||!S.lib.length||!!guidedRepair?.active;row.appendChild(insert);list.appendChild(row);
  }
  if(!list.children.length)list.textContent='Right-click a path or group and choose Create component, or duplicate a shape.';
}

let sharedCandidates = [];
function linkFormGroup(candidate,name) {
  if(!candidate?.members.length)return;
  // Resolve fresh nodes: a scan is only a proposal, never authority over stale geometry.
  const current=S.glyph.name;
  const library=S.lib.map((g,i)=>i===S.cur?S.glyph:g);
  const fresh=findSharedForms(library,core).find(group=>group.members.some(f=>f.glyph.name===candidate.members[0].glyph.name && f.l===candidate.members[0].l && JSON.stringify(f.p)===JSON.stringify(candidate.members[0].p)));
  if(!fresh){status('These forms changed. Scan again before linking.',true);return;}
  const source=fresh.members.find(f=>f.glyph.name===current && S.sel.some(s=>s.l===f.l && JSON.stringify(s.p)===JSON.stringify(f.p)));
  if(source)fresh.members=[source,...fresh.members.filter(f=>f!==source)];
  const peers=[...new Set(fresh.members.map(f=>f.glyph))].filter(g=>g.name!==current).map(clone);
  linkSharedForms(fresh,name || fresh.name,core,crypto.randomUUID());
  commit(peers);refresh(true);
  status(`Linked ${fresh.members.length} instances of ${name || fresh.name}. Geometry edits update all; placement and layer styling stay local. Undo reverses the whole link.`);
}
function sharedFormInspector(g,s,n) {
  sub(g,'Shared form');
  const p=document.createElement('div');p.className='wide lbl';g.appendChild(p);
  const enclosing=formsIn(S.glyph).find(f=>f.node.component && f.l===s.l && prefixOf(f.p,s.p));
  if(enclosing) {
    const component=enclosing.node.component;
    const uses=S.lib.flatMap(formsIn).filter(f=>f.node.component?.id===component.id);
    p.textContent=`◇ ${component.name} · ${uses.length} instances in ${new Set(uses.map(f=>f.glyph.name)).size} icons. Geometry edits update all instances. Long purple dashes mark shared forms.`;
    const detach=smallBtn('Detach instance',()=>{delete enclosing.node.component;commit();refresh(true);status('Detached. This instance now edits independently.');});g.appendChild(detach);
  } else {
    p.textContent='Find repeated geometry across the library and link it as a reusable form.';
    g.appendChild(smallBtn('Find matching forms',()=>openSharedForms({glyph:S.glyph.name,l:s.l,p:s.p})));
  }
}
function openSharedForms(selection) {
  sharedCandidates=findSharedForms(S.lib.map((g,i)=>i===S.cur?S.glyph:g),core);
  if(selection)sharedCandidates=sharedCandidates.filter(group=>group.members.some(f=>f.glyph.name===selection.glyph && f.l===selection.l && JSON.stringify(f.p)===JSON.stringify(selection.p)));
  $('sharedFormsSearch').value='';renderSharedCandidates();$('sharedFormsDialog').showModal();
}
function renderSharedCandidates() {
  const list=$('sharedFormsList');list.replaceChildren();const query=$('sharedFormsSearch').value.toLowerCase();
  const groups=sharedCandidates.filter(group=>[group.name,...group.members.map(f=>f.glyph.name)].join(' ').toLowerCase().includes(query));
  $('sharedFormsSummary').textContent=`${groups.length} repeated forms${groups.length>50 ? " (showing first 50; filter to narrow)" : ""}. Exact matches retain geometry. Near matches adopt the first instance’s geometry (within 0.6% of form size; each instance retains its own scale). Links are saved and included in ZIP exports.`;
  for(const group of groups.slice(0,50)) {
    const card=document.createElement('section');card.className='shared-form-card';
    const heading=document.createElement('strong');heading.textContent=`${group.approximate?'Near match':'Exact repeat'} · ${group.members.length} instances`;card.appendChild(heading);
    const preview=document.createElement('div');preview.className='shared-form-preview';
    for(const member of group.members.slice(0,6)) {
      const item=document.createElement('div');
      const fm=core.form(member.node,member.ancestors);
      const svg=core.toSVG(member.glyph,{size:48});
      item.innerHTML=svg.replace('</svg>',`<path d="${fm.d}" fill="none" stroke="var(--component)" stroke-width="0.35" stroke-dasharray="1.5 0.5" /></svg>`);
      const label=document.createElement('span');label.textContent=member.glyph.name;item.appendChild(label);preview.appendChild(item);
    }
    card.appendChild(preview);
    const uses=document.createElement('p');uses.textContent=group.members.map(f=>`${f.glyph.name} / ${f.node.name || f.node.shape || 'group'}`).join(', ');card.appendChild(uses);
    const input=document.createElement('input');input.value=group.name;input.setAttribute('aria-label','Shared form name');card.appendChild(input);
    card.appendChild(smallBtn(group.approximate?'Adopt shared shape and link':'Link repeated form',()=>{linkFormGroup(group,input.value.trim());$('sharedFormsDialog').close();}));
    list.appendChild(card);
  }
}
$('findSharedFormsBtn').onclick=()=>openSharedForms();
$('sharedFormsSearch').oninput=renderSharedCandidates;
$('closeSharedFormsBtn').onclick=()=>$('sharedFormsDialog').close();
function endRoundingFields(parent,layer) {
  if(layer.paint==='fill')return;
  const follows=layer.endRounding==null;
  field(parent,'follow library end rounding',follows,v=>{if(v)delete layer.endRounding;else layer.endRounding=S.glyph.setStyle?.endRounding??S.glyph.setStyle?.rounding??0;},{check:true});
  const input=field(parent,'layer end rounding',layer.endRounding??S.glyph.setStyle?.endRounding??S.glyph.setStyle?.rounding??0,v=>{layer.endRounding=v;},{min:0,step:.1});input.disabled=follows;
  const note=document.createElement('div');note.className='wide lbl';note.textContent=follows?'End radius follows the library; local width stays independent.':'Local end radius overrides library end rounding. Enable following to use the library radius.';parent.appendChild(note);
}
function renderEndRoundingScope() {
  const selected=primarySel(),layer=selected&&layerOf(selected),local=layer&&layer.paint!=='fill'&&layer.endRounding!=null;
  $('lineEndScopeNote').hidden=!local;$('useLibraryEndRounding').hidden=!local;
  if(local)$('lineEndScopeNote').textContent=`Selected layer has local end radius ${layer.endRounding}; library end rounding does not apply. Width can stay local while ends follow the library.`;
}
function renderInspector() {
  renderEndRoundingScope();
  const box = $('insp');
  // details.open changes on click; its toggle event is queued, so read the state before discarding the node.
  const shownData = box.querySelector('details.edit-as-data'); if (shownData) editAsDataOpen = shownData.open;
  controlTooltips.release(box);
  box.innerHTML = '';
  const g = document.createElement('div'); g.className = 'insp'; box.appendChild(g);
  const s = primarySel();
  $('inspPath').textContent = s ? (layerOf(s).name || layerOf(s).id) + (s.p ? ' / ' + (s.p.length ? s.p.join('.') : 'root') : '') : 'glyph';
  if (!s) {
    const G = S.glyph;
    field(g, 'name', G.name, v => { G.name = v; }, { text: true, mono: true, wide: true });
    field(g, 'base weight (no library)', G.weight, v => { G.weight = v; S.rt.weight = strokeWeight(G); }, { step: 0.1 });
    field(g, 'grid', G.grid, v => { G.grid = v; }, { step: 0.1 });
    sub(g, 'Symmetry (glyph)');
    symSection(g, G);
    const st = core.stats(G);
    const p = document.createElement('div'); p.className = 'wide lbl'; p.textContent = `${st.layers} layers · ${st.shapes} forms · ${st.ops} booleans · ${st.deformers} deformers · ${st.paths} path escape-hatches · ${(G.guides || []).length} guides. Select a form on the canvas or in the layer tree to edit it.`; g.appendChild(p);
    if ((G.guides || []).length) g.appendChild(smallBtn('Clear guides', () => { delete G.guides; commit(); refresh(true); renderRulers(); }));
    return;
  }
  if (S.sel.length > 1) {
    const p = document.createElement('div'); p.className = 'wide lbl'; g.appendChild(p);
    if (S.selectedAnchors.length) { p.textContent = `${S.selectedAnchors.length} anchors selected on ${S.sel.length} objects — use Simplify below or the right-click anchor menu.`; return; }
    p.textContent = `${S.sel.length} items selected — nudge with arrows, or combine them.`;
    combineSection(g);
    return;
  }
  const L = layerOf(s);
  if (s.p === null) {
    field(g, 'layer name', L.name, v => { L.name = v; }, { text: true });
    field(g, 'id', L.id, v => { L.id = v; }, { text: true, mono: true });
    field(g, 'role', L.role || 'primary', v => { L.role = v; }, { options: ['primary', 'secondary', 'accent'] });
    if (layerColorChoice(g, L)) field(g, 'custom color (#hex)', L.color || '', value => { if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(value)) L.color = value; else if (!value.trim()) delete L.color; }, { text: true });
    field(g, 'paint', L.paint || 'stroke', v => { L.paint = v; }, { options: ['stroke', 'fill', 'both'] });
    if(L.paint!=='fill'){
      const cell=document.createElement('div');cell.className='stroke-inherit';g.appendChild(cell);
      const own=field(cell,'own stroke width',L.strokeWidth!=null,v=>{if(v)L.strokeWidth=strokeWeight(S.glyph);else delete L.strokeWidth;},{check:true});
      const inherited=document.createElement('p');inherited.className='lbl layer-stroke-source';inherited.id='layerStrokeSource';inherited.textContent=`Inherits icon ${displayIconValue(strokeWeight(S.glyph))}`;cell.appendChild(inherited);own.setAttribute('aria-describedby',inherited.id);
    }
    if(L.rounding!=null||L.strokeWidth!=null)field(g,'layer corner rounding',L.rounding??S.glyph.setStyle?.rounding??0,v=>{L.rounding=v;},{min:0,step:.1});
    endRoundingFields(g,L);
    if(L.strokeWidth!=null)field(g,'layer stroke width',L.strokeWidth,v=>{L.strokeWidth=v;},{min:.1,max:8,step:'any',scrubStep:.01});
    if(L.strokeWidth!=null||L.strokeCap!=null||L.strokeJoin!=null){
      field(g,'layer cap',L.strokeCap??'library',v=>{if(v==='library')delete L.strokeCap;else{L.strokeCap=v;L.endRounding=0;}},{options:['library','round','butt','square']}).setAttribute('aria-label','layer cap');
      field(g,'layer join',L.strokeJoin??'library',v=>{if(v==='library')delete L.strokeJoin;else{L.strokeJoin=v;L.rounding=0;}},{options:['library','round','miter','bevel']}).setAttribute('aria-label','layer join');
    }
    field(g, 'opacity', L.opacity == null ? 1 : L.opacity, v => { L.opacity = Math.max(0, Math.min(1, v)); }, { step: 0.05 });
    field(g, 'visible', L.visible !== false, v => { L.visible = v; }, { check: true });
    field(g, 'uses glyph symmetry', L.symmetry !== false, v => { if (v) delete L.symmetry; else L.symmetry = false; }, { check: true });
    return;
  }
  const n = getNode(s); if (!n) return;
  sharedFormInspector(g,s,n);
  field(g, 'name', n.name || '', v => { if (v) n.name = v; else delete n.name; }, { text: true });
  if(L.paint!=='fill'&&(L.strokeWidth!=null||L.endRounding!=null)){sub(g,'Stroke end rounding (layer)');endRoundingFields(g,L);}
  if (n.children) {
    field(g, 'boolean', n.op || 'union', v => { setGroupOperation(n, v); }, { options: ['union', 'subtract', 'intersect', 'exclude', 'compound'] });
    if (n.op === 'compound') field(g, 'fill rule', n.fillRule || 'nonzero', v => { if (v === 'evenodd') n.fillRule = v; else delete n.fillRule; }, { options: ['nonzero', 'evenodd'] });
    const p = document.createElement('div'); p.className = 'wide lbl';
    p.textContent = n.op === 'compound' ? 'One filled outline made of every child path, like an SVG path with several subpaths: counters come from each path\'s drawn direction (nonzero) or from nesting (evenodd). Imported fill glyphs use this, one pen per subpath.'
      : (n.boolean ? 'Each child has its own operation on the ones before it; choosing one here gives it to all. ' : n.op === 'subtract' ? 'First child minus every later child. ' : n.op === 'intersect' ? 'Overlap of all children. ' : n.op === 'exclude' ? 'Even-odd of all children. ' : 'All children merged. ') + 'Open forms (lines, arcs, open pen paths) pass through unions and are clipped by subtract / intersect.';
    g.appendChild(p);
    if (n.op === 'subtract') {
      sub(g, 'Clean-up (on the result)');
      field(g, 'fillet r', n.fillet || 0, v => { if (v > 0) n.fillet = r4(v); else delete n.fillet; }, { step: 0.05, key: 'fillet' });
      field(g, 'cap (cleared ends)', n.cap || '', v => { if (v) n.cap = v; else delete n.cap; }, { options: ['', 'round', 'butt', 'square'] });
      const c = document.createElement('div'); c.className = 'wide lbl';
      c.textContent = `${n.children.length - 1} cutter(s). Fillet rounds every sharp corner the cutters leave (arc meets arc too). A cutter set to edge "open" is a clearance cutter: it removes outline without drawing its own edge.`;
      g.appendChild(c);
    }
    field(g, 'hidden', !!n.hidden, v => { if (v) n.hidden = true; else delete n.hidden; }, { check: true });
    sub(g, 'Symmetry (this group: draw one side, the rest follows)');
    symSection(g, n);
    cutterSection(g, s, n);
    transformSection(g, n);
    return;
  }
  const nf = (k, label, step) => field(g, label || k, n[k], v => { n[k] = v; }, { step });
  const capField = () => field(g, 'cap', L.strokeWidth!=null ? L.strokeCap??n.cap??'' : n.cap||'', v => { if (v) n.cap = v; else delete n.cap; if(L.strokeWidth!=null){if(v){L.strokeCap=v;L.endRounding=0;}else delete L.strokeCap;} }, { options: ['', 'round', 'butt', 'square'] }).setAttribute('aria-label','cap');
  switch (n.shape) {
    case 'rect': {
      nf('x'); nf('y'); nf('w'); nf('h');
      const rr = Array.isArray(n.r) ? n.r : [n.r || 0, n.r || 0, n.r || 0, n.r || 0];
      ['r tl', 'r tr', 'r br', 'r bl'].forEach((lab, i) => field(g, lab, rr[i], v => { const c = Array.isArray(n.r) ? n.r.slice() : rr.slice(); c[i] = v; n.r = c; }));
      break;
    }
    case 'triangle': nf('x'); nf('y'); nf('w'); nf('h'); nf('r', 'corner r'); break;
    case 'circle': nf('cx'); nf('cy'); nf('r'); break;
    case 'ellipse': nf('cx'); nf('cy'); nf('rx'); nf('ry'); break;
    case 'line': nf('x1'); nf('y1'); nf('x2'); nf('y2'); capField(); break;
    case 'polyline': {
      field(g, 'closed', !!n.closed, v => { n.closed = v; }, { check: true });
      capField();
      g.appendChild(smallBtn('+ point', () => { const a = n.pts[n.pts.length - 1], b = n.pts[n.pts.length - 2] || [a[0] - 2, a[1]]; n.pts.push([r4(a[0] + (a[0] - b[0]) / 2), r4(a[1] + (a[1] - b[1]) / 2)]); commit(); refresh(true); }));
      g.appendChild(smallBtn('− point', () => { if (n.pts.length > 2) { n.pts.pop(); commit(); refresh(true); } }));
      break;
    }
    case 'pen': {
      field(g, 'closed', !!n.closed, v => { n.closed = v; }, { check: true });
      capField();
      if (S.anchor != null && n.pts[S.anchor]) {
        const i = S.anchor, q = n.pts[i];
        sub(g, `Anchor ${i + 1} of ${n.pts.length}` + (n.from ? ` (path from ${n.from})` : ''));
        field(g, 'anchor x', q.x, v => { q.x = v; }, { key: 'ax' });
        field(g, 'anchor y', q.y, v => { q.y = v; }, { key: 'ay' });
        field(g, 'anchor type', q.in || q.out ? 'smooth' : 'corner', v => { if ((v === 'smooth') !== !!(q.in || q.out)) toggleSmooth(s, i); }, { options: ['corner', 'smooth'] });
        if (roundableAnchor(n,i,core)) field(g, 'anchor corner r', q.r || 0, v => { if (v > 0) q.r = r4(v); else delete q.r; }, { key: 'ar', step: 0.05 });
        g.appendChild(smallBtn('Delete anchor', () => deleteAnchor(), 'Remove this anchor (⌫)', 'delete'));
      }
      g.appendChild(smallBtn('Corners only', () => { n.pts.forEach(q => { delete q.in; delete q.out; }); commit(); refresh(true); }, 'Remove all bezier handles'));
      g.appendChild(smallBtn('Continue path', () => { penDraft = { s }; setTool('pen'); }, 'Add anchors to the end with the pen'));
      break;
    }
    case 'polygon':
      nf('cx'); nf('cy'); nf('r'); nf('sides', 'sides', 1); nf('rotation', 'rotation°', 1);
      field(g, 'star', !!n.star, v => { if (v) n.star = { inner: r4(n.r / 2) }; else delete n.star; }, { check: true });
      if (n.star) field(g, 'inner radius', n.star.inner, v => { n.star.inner = v; });
      break;
    case 'arc': nf('cx'); nf('cy'); nf('r'); nf('start', 'start° (0 = top)', 1); nf('end', 'end°', 1); capField(); break;
    case 'path': break;
  }
  if (['pen', 'polyline', 'path'].includes(n.shape)) editAsDataSection(g, s, n);
  field(g, 'hidden', !!n.hidden, v => { if (v) n.hidden = true; else delete n.hidden; }, { check: true });
  if (n.shape !== 'pen' && n.shape !== 'path') g.appendChild(smallBtn('Edit points', () => {
    const pn = core.toPen(n); if (!pn) return;
    if (s.p.length) getParent(s).children[s.p[s.p.length - 1]] = pn; else layerOf(s).node = pn;
    commit(); refresh(true); status(`${pn.from} is now a path (same place, transform and role). Pen tool: click its outline to add anchors.`);
  }, 'Convert to an editable path in place; or use the Pen on its outline to add an anchor', 'anchor'));
  cutterSection(g, s, n);
  transformSection(g, n);
  const add = document.createElement('select'); add.setAttribute('aria-label', 'Add deformer');
  add.innerHTML = '<option value="">+ deformer…</option><option>taper</option><option>skew</option><option>round</option><option>offset</option>';
  add.onchange = () => { if (!add.value) return; n.deform = n.deform || []; const d = { type: add.value }; if (add.value === 'round') d.r = 0.6; if (add.value === 'taper') d.top = 1.2; if (add.value === 'offset') d.d = 0.3; if (add.value === 'skew') { d.x = 10; d.y = 0; } n.deform.push(d); commit(); refresh(true); };
  sub(g, 'Deformers (applied in order, before the transform)', [add]);
  (n.deform || []).forEach((d, i) => {
    const card = document.createElement('div'); card.className = 'def-card'; g.appendChild(card);
    const head = document.createElement('div'); head.className = 'def-head'; head.textContent = (i + 1) + '. ' + d.type; card.appendChild(head);
    if (i > 0) head.appendChild(smallBtn('', () => { [n.deform[i - 1], n.deform[i]] = [n.deform[i], n.deform[i - 1]]; commit(); refresh(true); }, 'Apply earlier', 'up'));
    head.appendChild(smallBtn('Remove', () => { n.deform.splice(i, 1); if (!n.deform.length) delete n.deform; commit(); refresh(true); }, 'Remove deformer', 'delete'));
    for (const k of DEF_FIELDS[d.type] || []) field(card, k + (d.type === 'skew' ? '°' : ''), d[k] == null ? 0 : d[k], v => { if (v === 0 && d.type === 'taper') delete d[k]; else d[k] = v; }, { step: d.type === 'skew' ? 1 : (S.snap || 0.1) });
  });
}

// ---------- previews ----------
const SIZES = [12, 16, 20, 24, 32, 48];
function previewSVG(size, extraClass, glyph=S.glyph, resolved=S.resolved, mono=false) {
  const designspace=S.libraryProperties?.designspace,profile=S.libraryProperties?.output?.profile;
  const evaluated=designspace?atSize(glyph,designspace,pointSize(profile,size)):glyph;
  const previewResolved=evaluated===glyph?resolved:core.resolve(evaluated,S.rt),W=designspace?strokeWeight(evaluated):S.rt.weight;
  const parts = [referenceSVG(evaluated)],defs=[];
  for (const [layerIndex, L] of previewResolved.entries()) {
    if (!L.visible || !L.d) continue;
    const styled=layerStyleGlyph(evaluated,L);
    const col = L.color || core.ROLE_VARS[L.role] || 'currentColor';
    const colors=paintColors(L,evaluated,{colors:core.ROLE_VARS,fallback:col,mono});
    if (mono) colors.fill = colors.stroke = 'var(--tile-dark-fg)';
    const gradient=gradientSVG(L,evaluated,`preview-${evaluated.name}-${size}-${extraClass}-${layerIndex}`,mono);if(gradient){defs.push(gradient.defs);colors.fill=gradient.fill;}
    for (const part of L.parts) {
      let d = part.d, w = L.strokeWidth ?? W;
      if (S.rt.hint && size <= 20) { const h = core.hintD(d, size, w, part.fusion?'fill':L.paint); d = h.d; w = h.weight; }
      const stroke = !part.fusion && L.paint !== 'fill', fill = !!part.fusion || L.paint !== 'stroke';
      const style = core.strokeStyle(styled, S.rt, part);
      const faint = mono && fill && twoColors(L) ? ' fill-opacity="0.35"' : '';
      parts.push(`<path d="${d}" fill="${fill ? (part.fusion ? colors.stroke : colors.fill) : 'none'}"${faint}${stroke ? ` stroke="${colors.stroke}" style="stroke-width:${S.rt.hint && size <= 20 || L.strokeWidth!=null || designspace ? w : 'var(--icon-stroke-width)'};stroke-linecap:${style.runtimeCap};stroke-linejoin:${style.runtimeJoin}"` : ''}${L.opacity !== 1 ? ` opacity="${L.opacity}"` : ''}/>`);
      if (stroke) parts.push(core.strokeTipsSVG(styled, d, { mode: S.rt.hint && size <= 20 ? 'baked' : 'runtime', weight: w, fixedWidth:L.strokeWidth!=null || !!designspace, color: colors.stroke, opacity: L.opacity, layerIndex, part }));
    }
  }
  return `<svg class="icon ${extraClass || ''}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${defs.length?`<defs>${defs.join('')}</defs>`:''}${parts.join('')}</svg>`;
}
const previewSizes=()=>{const output=S.libraryProperties?.output;return output?.profile==='menu-bar'?output.sizes:SIZES;};
let variantPreviewCache=null;
function applySolidConstruction() {
  const source=variantSource(S.glyph,S.lib),at=idx(source.name);if(at<0)return;
  if(!$('solidBoxPadding').checkValidity()||!$('solidBoxRadius').checkValidity())return;
  const construction={treatment:$('solidTreatment').value,padding:+$('solidBoxPadding').value,cornerRounding:$('solidBoxFollowsRounding').checked?null:+$('solidBoxRadius').value};
  if(S.cur!==at)loadGlyph(at);
  S.glyph.solidConstruction=construction;commit();refresh(true);renderLibrary();
}
for(const id of ['solidTreatment','solidBoxPadding','solidBoxFollowsRounding','solidBoxRadius'])$(id).onchange=applySolidConstruction;
$('useLibraryEndRounding').onclick=()=>{const selected=primarySel(),layer=selected&&layerOf(selected);if(!layer||layer.paint==='fill')return;delete layer.endRounding;commit();refresh(true);};

function renderVariantPreviews() {
  const source=variantSource(S.glyph,S.lib),output=S.libraryProperties?.output;
  const key=JSON.stringify([S.glyph,source,output,S.rt.weight,S.rt.cap,S.rt.join]);
  if(variantPreviewCache?.key===key)return;
  const figure=(parent,svg,label)=>{const f=document.createElement('figure'),art=document.createElement('div'),caption=document.createElement('figcaption');art.className='variant-art';art.dataset.svg=svg;art.innerHTML=svg.replace(/var\(--[\w-]+,\s*(#[0-9a-f]{6})\)/gi,'$1');caption.textContent=label;f.append(art,caption);parent.appendChild(f);};
  $('solidPreview').replaceChildren();$('exportPreview').replaceChildren();$('approvePreviewSolid').disabled=true;
  const construction=source.solidConstruction;
  $('solidTreatment').value=construction?.treatment||'expanded';$('solidBoxSettings').hidden=construction?.treatment!=='cutout';
  $('solidBoxFollowsRounding').checked=construction?.cornerRounding==null;
  $('solidBoxRadius').disabled=construction?.cornerRounding==null;
  if(document.activeElement!==$('solidBoxPadding'))$('solidBoxPadding').value=construction?.padding??1;
  if(document.activeElement!==$('solidBoxRadius'))$('solidBoxRadius').value=construction?.cornerRounding??source.setStyle?.rounding??0;
  const recipe=source.solidReview?.recipe||{edge:'outside',holes:'preserve'};
  try{const solid=generateSolid(source,core,recipe);figure($('solidPreview'),core.toSVG(solid,{mode:'baked',size:160,mono:true}),source.solidConstruction?.treatment==='cutout'?'Rounded box with cutouts':'Filled geometry');
    $('solidPreviewStatus').textContent=(construction?.treatment==='cutout'?'Box corners have their own radius. Each bar keeps its own width and end radius and is subtracted from the box. ':'')+'Open strokes expand with their local widths and caps. Separate bars stay separate unless their ink overlaps. Source stays editable.';
    const signature=sourceSignature(source,core),approved=source.solidReview?.status==='approved'&&source.solidReview.sourceSignature===signature;
    $('approvePreviewSolid').textContent=approved?'Solid approved for export':'Approve solid for export';
    $('approvePreviewSolid').disabled=approved||source.variantFamily?.status==='needs-review';
    $('approvePreviewSolid').onclick=()=>{const at=idx(source.name);if(at<0||source.variantFamily?.status==='needs-review')return;if(sourceSignature(S.lib[at],core)!==signature){refresh(true);status('Source changed; review the updated solid first.',true);return;}if(S.cur!==at)loadGlyph(at);S.glyph.solidReview={recipe,status:'approved',stale:false,sourceSignature:signature,reason:'Owner approved current solid preview'};commit();renderLibrary();refresh(true);};
  }catch(error){$('solidPreviewStatus').textContent=`Solid unavailable: ${error.message}`;}
  try{const size=outputSize(),designspace=S.libraryProperties?.designspace,evaluate=designspace?glyph=>atSize(glyph,designspace,pointSize(output?.profile,size)):undefined,variants=variantGlyphs([standing(S.glyph)],S.lib.map(standing),core,output,{evaluate});for(const glyph of variants)figure($('exportPreview'),core.toSVG(glyph,{mode:'baked',weight:designspace?strokeWeight(glyph):S.rt.weight,cap:S.rt.cap,join:S.rt.join,size,useColorTokens:true}),`${glyph.name}.svg · ${size} × ${size}`);
    $('exportPreviewStatus').textContent=`${output?.variant||'source'} · ${OUTPUT_PROFILES[output?.profile||'interface'].label} · ${output?.sizes?.join(', ')||size}px. SVG color tokens use their fallback colors here. Single downloads use the first variant; ZIP includes all.`;
  }catch(error){$('exportPreviewStatus').textContent=`Export blocked: ${error.message}`;}
  variantPreviewCache={key};
}
function renderPreviews() {
  if (moment) { renderMomentPreviews(); return; }
  for (const id of ['drawLight', 'drawDark', 'pvLight', 'pvDark']) $(id)?.style.removeProperty('--icon-stroke-width');
  const root = document.documentElement.style;
  root.setProperty('--icon-stroke-width', S.rt.weight);
  root.setProperty('--icon-stroke-linecap', S.rt.cap);
  root.setProperty('--icon-stroke-linejoin', S.rt.join);
  if (drawLayout?.on) { drawLayout.previews(); return; } // the panels below are closed; leaving the layout draws them
  renderVariantPreviews();
  const output=S.libraryProperties?.output;const small=isSmall(S.glyph.name);let previews=[{glyph:S.glyph,resolved:S.resolved}];

  const sizes=previewSizes();
  const tiles=small?inText(previewSVG(16)):previews.map(({glyph,resolved})=>sizes.map(sz=>`<div class="pv">${previewSVG(sz,'',glyph,resolved)}<span>${sz}${previews.length>1 ? (glyph.generatedFrom?' solid':' outline') : ''}</span></div>`).join('')).join('');
  $('pvLight').innerHTML = tiles; $('pvDark').innerHTML = tiles;
  $('pvGrid').classList.toggle('rtl', S.rt.rtl);
  const ic = previewSVG(16), ic20 = previewSVG(20);
  const label = (S.glyph.name || 'icon').replace(/-outline$/, '').replace(/-/g, ' ');
  $('ctx').innerHTML = `<button class="cbtn" type="button" tabindex="-1">${ic}<span></span></button>
    ${small ? '' : `<div class="nav" aria-hidden="true"><div>${ic20}Home</div><div class="on">${ic20}<span></span></div><div>${ic20}Settings</div></div>`}
    <span class="badge">${previewSVG(14)}<span>3 new</span></span>`;
  $('ctx').querySelector('.cbtn span').textContent = label.charAt(0).toUpperCase() + label.slice(1);
  if (!small) $('ctx').querySelector('.nav .on span').textContent = label;
  $('ctx').classList.toggle('rtl', S.rt.rtl);
  $('wRange').min=S.glyph.strokeOverride!=null?.1:.8;$('wRange').max=S.glyph.strokeOverride!=null?8:2;
  $('wVal').textContent = S.rt.weight.toFixed(1); $('wRange').value = S.rt.weight;
  $('wWarn').hidden = S.rt.weight < 2.0;
}

// ---------- library ----------
// The browser: one button per glyph, built once; search and the provenance filter only toggle `hidden`.
// Thumbnails are generated lazily from each glyph's geometry.
const LIBEL = new Map();
const thumbCache = new WeakMap();
let thumbObserver = null;
const PROV_LABEL = { 'hand-built': 'hand-built', 'converted-stroke': 'converted stroke', 'imported-fill': 'imported fill', 'imported-stroke': 'imported stroke' };
function thumbOf(g) {
  if (!thumbCache.has(g)) thumbCache.set(g, thumbFor(g));
  return thumbCache.get(g);
}
function paintThumb(b) {
  const g = S.lib[idx(b.dataset.name)]; if (!g) return;
  b.querySelector('.thumb').innerHTML = thumbOf(g); b.dataset.painted = '1';
}
const problemGroups=new Set();
function libraryProblems(glyph){const own=iconProblems(glyph);if(S.libraryProperties?.output?.familyView && glyph.name.endsWith('-outline')){const reference=S.lib[idx(solidName(glyph.name))];if(reference)own.push(...iconProblems(reference).map(reason=>`Filled reference: ${reason}`));}return own;}
function libMatches(g, q, f) {
  if (q) { // "hairdryer" and "hair-dryer" find "Hair dryer"
    const words = [g.name, g.description || '', g.group || '', ...(g.tags || []), ...(g.aliases || [])].map(text => text.toLowerCase()), close = text => text.replace(/[\s-]+/g, ''), wanted = close(q);
    if (!words.join(' ').includes(q) && !(wanted && words.some(text => close(text).includes(wanted)))) return false;
  }
  switch (f) {
    case 'all': return true;
    case 'edited': return isEdited(g);
    case 'problems': return libraryProblems(g).length>0;
    default: return g.provenance === f;
  }
}
function applyLibFilter() {
  const q = $('libSearch').value.trim().toLowerCase(), f = $('libFilter').value;
  let shown = 0, total = 0;
  for (const g of S.lib) {
    const b = LIBEL.get(g.name); if (!b) continue;
    const familyHidden=S.libraryProperties?.output?.familyView && !g.name.endsWith('-outline') && idx(`${g.name}-outline`)>=0;
    const pool = !familyHidden && libMatches(g, '', f), on = pool && libMatches(g, q, f) && (!problemGroups.has(iconGroup(g)) || libraryProblems(g).length>0);
    if (pool) total++; if (on) shown++;
    b.hidden = !on;
  }
  for (const section of $('lib').querySelectorAll('.lib-group')) {
    const count = [...section.querySelectorAll('.lib-item')].filter(item=>!item.hidden).length;
    section.hidden = !count && !problemGroups.has(section.dataset.group); section.querySelector('.lib-group-count').textContent = count;
    const problems=section.querySelector('.group-problems');if(problems)problems.textContent=`⚠ ${S.lib.filter(g=>iconGroup(g)===section.dataset.group && iconProblems(g).length).length}`;
    section.open = !!q || !collapsedGroups.has(section.dataset.group);
  }
  $('libCount').textContent = q ? `${shown} of ${total} match` : `${shown}${shown!==total?' of '+total:''} glyph${shown===1?'':'s'}`;
  let empty = $('lib').querySelector('.lib-empty');
  if (!shown) { if (!empty) { empty = document.createElement('div'); empty.className = 'lib-empty'; $('lib').appendChild(empty); } empty.textContent = q ? `No icon metadata matches “${q}”.` : 'Nothing here yet.'; }
  else if (empty) empty.remove();
}
function syncLibrarySelection() {
  for (const name of librarySelection) if (idx(name) < 0) librarySelection.delete(name);
  for (const [name, button] of LIBEL) {
    const selected = librarySelection.has(name);
    button.classList.toggle('library-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.querySelector('.library-pick')?.setAttribute('aria-checked',String(selected));
    button.querySelector('.library-pick')?.setAttribute('aria-label', `${selected ? 'Deselect' : 'Select'} ${name}`);
  }
  $('librarySelectionCount').textContent = `${librarySelection.size} selected`;
  $('deleteIconsBtn').disabled = !librarySelection.size || libraryDeleteBusy;
  $('clearIconSelectionBtn').disabled = !librarySelection.size;
  $('restoreIconsBtn').disabled = !libraryTrash.length || libraryDeleteBusy;
  $('restoreIconsBtn').textContent = libraryTrash.length ? `Restore deleted (${libraryTrash.length})` : 'Restore deleted';
  syncDeletedSelection();
}
function shownLibraryIcons() {
  return [...$('lib').querySelectorAll('.lib-item')].filter(button=>!button.hidden && button.closest('.lib-group').open).map(button=>button.dataset.name);
}
function selectLibraryIcon(name, event, toggle = false) {
  if (event.shiftKey && librarySelectionAnchor) {
    const shown = shownLibraryIcons(), start = shown.indexOf(librarySelectionAnchor), end = shown.indexOf(name);
    if (start >= 0 && end >= 0) { if (!(event.metaKey || event.ctrlKey)) librarySelection.clear(); for(const value of shown.slice(Math.min(start,end),Math.max(start,end)+1))librarySelection.add(value); }
    else librarySelection.add(name);
  } else if (toggle || event.metaKey || event.ctrlKey) {
    if(librarySelection.has(name))librarySelection.delete(name);else librarySelection.add(name);
    librarySelectionAnchor = name;
  } else {
    librarySelection.clear();librarySelection.add(name);librarySelectionAnchor = name;
    const at = idx(name);if(at >= 0){setPlace('icon');loadGlyph(at);}
  }
  syncLibrarySelection();
}
async function deleteLibraryIcons() {
  if(libraryDeleteBusy || !librarySelection.size)return;
  if(!DB.db){status('Deletion needs browser storage so removed icons can be restored.',true);return;}
  libraryDeleteBusy=true;syncLibrarySelection();
  try {
    if(penDraft)finishPen();await flushSaves();
    if(pendingSave.size)throw new Error('Save your current edits before deleting icons.');
    const names=new Set(librarySelection), current=S.glyph.name;
    const entries=S.lib.filter(glyph=>names.has(glyph.name)).map(glyph=>({glyph:clone(glyph),original:ORIG.has(glyph.name)?clone(ORIG.get(glyph.name)):null}));
    const trash=[...libraryTrash,...entries];
    await DB.run('readwrite',(store,tx)=>{
      tx.objectStore('snapshots').put({id:'library-trash',entries:trash});
      for(const {glyph} of entries)store.put({name:glyph.name,deleted:true,savedAt:Date.now()});
    },'edits',['snapshots']);
    for(const {glyph} of entries){deletedIcons.add(glyph.name);EDITS.set(glyph.name,{name:glyph.name,deleted:true,savedAt:Date.now()});pendingSave.delete(glyph.name);}
    closeGroupReview();libraryTrash=trash;S.lib=S.lib.filter(glyph=>!names.has(glyph.name));librarySelection.clear();librarySelectionAnchor=null;
    renderLibrary();if(names.has(current))loadGlyph(Math.min(S.cur,Math.max(0,S.lib.length-1)));else S.cur=idx(current);
    setSaveState('saved');status(`Deleted ${entries.length} icon${entries.length===1?'':'s'}. Restore deleted brings them back, even after reload.`);
  } catch(error){status(`Delete: ${error.message}`,true);}
  finally{libraryDeleteBusy=false;syncLibrarySelection();}
}
async function restoreDeletedIcons() {
  if(libraryDeleteBusy || !deletedSelection.size || !DB.db)return;
  const trash=libraryTrash,library=S.lib,selected=trash.filter(entry=>deletedSelection.has(entry));
  if(!selected.length)return;
  libraryDeleteBusy=true;syncLibrarySelection();
  try {
    await flushSaves();if(pendingSave.size)throw new Error('Save your current edits before restoring icons.');
    if(libraryTrash!==trash || S.lib!==library)throw new Error('The library changed while restoring. Choose deleted icons again.');
    const result=mergeLibrary(S.lib,selected.map(entry=>tokenColored(entry.glyph)),'add');
    const remaining=trash.filter(entry=>!selected.includes(entry));
    const records=result.names.map((name,index)=>({name,glyph:result.library.find(glyph=>glyph.name===name),original:selected[index].original?{...clone(selected[index].original),name}:null,savedAt:Date.now()}));
    await DB.run('readwrite',(store,tx)=>{tx.objectStore('snapshots').put({id:'library-trash',entries:remaining});for(const record of records)store.put(record);},'edits',['snapshots']);
    S.lib=result.library;libraryTrash=remaining;deletedSelection.clear();librarySelection.clear();
    for(const record of records){deletedIcons.delete(record.name);EDITS.set(record.name,record);if(record.original)ORIG.set(record.name,record.original);librarySelection.add(record.name);}
    const continueReview=reviewingDeleted;renderLibrary();loadGlyph(idx(result.names[0]));if(remaining.length && continueReview)openDeletedReview();setSaveState('saved');status(`Restored ${records.length} icon${records.length===1?'':'s'}${result.renamed?' (renamed to preserve newer icons with matching names)':''}. ${remaining.length} remain deleted.`);
  }catch(error){status(`Restore: ${error.message}`,true);}
  finally{libraryDeleteBusy=false;syncLibrarySelection();}
}
$('selectShownIconsBtn').onclick=()=>{for(const name of shownLibraryIcons())librarySelection.add(name);syncLibrarySelection();};
$('clearIconSelectionBtn').onclick=()=>{librarySelection.clear();librarySelectionAnchor=null;syncLibrarySelection();};
$('deleteIconsBtn').onclick=deleteLibraryIcons;
$('restoreIconsBtn').onclick=openDeletedReview;
// ---------- the app's files; see app-sync.js ----------
const readFile = file => { const { glyphs: [glyph], originals } = parseLibraryArchive(JSON.stringify({ format: 'glyph-workbench-library', version: 1, glyphs: [file.glyph], ...(file.original ? { originals: [file.original] } : {}) })); core.settleMirror(glyph); return { glyph, original: originals.get(glyph.name) || null }; };
const filedLibrary = {
  edits: EDITS, properties: () => S.libraryProperties || null,
  toFile: ({ glyph, original }) => ({ glyph: withDrawings(glyph), original: original ? withDrawings(original) : null }),
  recall: () => DB.run('readonly', store => store.get('app-sync'), 'snapshots'),
  remember: state => DB.run('readwrite', store => store.put({ id: 'app-sync', ...clone(state) }), 'snapshots'),
  failed(error) { if (!disposed) setSaveState('error', error); },
  written() { if ($('saveState').dataset.state === 'error' && !pendingSave.size) setSaveState('saved'); },
  /** never in the middle of a stroke, and with the last change saved */
  async idle() { while (!disposed && (gesture || drag || penDraft || guidedRepair?.active || insetApplyActive || libraryDeleteBusy)) await new Promise(resolve => setTimeout(resolve, 100)); await flushSaves(); },
  usable(file) {
    if (!file.glyph) return true;
    try { const { glyph } = readFile(file); if (glyph.name !== file.name || core.resolve(glyph).some(layer => layer.error)) throw new Error('invalid drawing'); return true; }
    catch (error) { status(`${file.name} from the other device could not be read: ${error.message}`, true); return false; }
  },
  async apply(files) {
    const records = files.filter(file => file.glyph).map(file => ({ name: file.name, ...readFile(file), savedAt: file.savedAt })), gone = files.filter(file => file.deleted), plain = files.filter(file => file.shipped);
    const current = S.glyph.name, trash = [...libraryTrash]; for (const { name } of gone) if (idx(name) >= 0) trash.push({ glyph: clone(S.lib[idx(name)]), original: ORIG.has(name) ? clone(ORIG.get(name)) : null });
    await DB.run('readwrite', (store, tx) => {
      for (const record of records) store.put(record); for (const { name, savedAt } of gone) store.put({ name, deleted: true, savedAt }); for (const { name } of plain) store.delete(name);
      if (gone.length) tx.objectStore('snapshots').put({ id: 'library-trash', entries: trash });
    }, 'edits', ['snapshots']);
    const slots = new Map(S.lib.map((glyph, index) => [glyph.name, index])), put = glyph => { const at = slots.get(glyph.name); if (at == null) { slots.set(glyph.name, S.lib.length); S.lib.push(glyph); } else S.lib[at] = glyph; };
    for (const record of records) { put(record.glyph); EDITS.set(record.name, record); deletedIcons.delete(record.name); if (record.original) ORIG.set(record.name, record.original); else ORIG.delete(record.name); }
    for (const { name } of plain) { EDITS.delete(name); deletedIcons.delete(name); if (SHIPPED.has(name)) { put(clone(SHIPPED.get(name))); ORIG.set(name, clone(SHIPPED.get(name))); } }
    for (const { name, savedAt } of gone) { EDITS.set(name, { name, deleted: true, savedAt }); deletedIcons.add(name); }
    const absent = new Set([...gone, ...plain.filter(({ name }) => !SHIPPED.has(name))].map(({ name }) => name)); if (absent.size) S.lib = S.lib.filter(({ name }) => !absent.has(name));
    libraryTrash = trash; const settings = files.find(file => 'properties' in file); if (settings) { S.libraryProperties = validateLibraryProperties(settings.properties); saveLibraryProperties(); renderLibraryTokens(); }
    renderLibrary(); const at = idx(current); if (files.some(({ name }) => name === current) || at < 0 || settings) loadGlyph(Math.max(0, at)); else S.cur = at;
    drawLayout.listChanged(); drawLayout.sync(); setSaveState('saved');
  },
};
let reviewingGroup = null;
let insetReview=null,insetApplyActive=false;
const groupReview = document.createElement('section');groupReview.id='groupReview';groupReview.className='group-review';groupReview.hidden=true;groupReview.setAttribute('aria-label','Group drawing review');
root.querySelector('.canvas-wrap').appendChild(groupReview);
function closeGroupReview({keepInset=false}={}) { if(!keepInset&&!insetApplyActive)insetReview?.cancel();groupReview.hidden=true;root.querySelector('.stage').hidden=false;reviewingGroup=null;reviewingDeleted=false;deletedSelection.clear();groupReview.setAttribute('aria-label','Group drawing review');groupReview.removeAttribute('aria-labelledby'); }
function closeDeletedReview(){closeGroupReview();$('restoreIconsBtn').focus();}
function syncDeletedSelection(){
  if(!reviewingDeleted)return;
  for(const card of groupReview.querySelectorAll('.deleted-icon-card')){const entry=libraryTrash[Number(card.dataset.trashIndex)],selected=deletedSelection.has(entry);card.classList.toggle('is-selected',selected);const checkbox=card.querySelector('input');checkbox.checked=selected;checkbox.disabled=libraryDeleteBusy;}
  $('deletedSelectionCount').textContent=`${deletedSelection.size} selected`;
  $('restoreSelectedIconsBtn').disabled=libraryDeleteBusy || !deletedSelection.size;
  $('selectAllDeletedBtn').disabled=libraryDeleteBusy;$('clearDeletedSelectionBtn').disabled=libraryDeleteBusy || !deletedSelection.size;
}
function selectAllDeleted(){for(const entry of libraryTrash)deletedSelection.add(entry);syncDeletedSelection();}
function openDeletedReview(){
  if(!libraryTrash.length)return;
  if(penDraft)finishPen();setPlace('icon');closeGroupReview();reviewingDeleted=true;
  root.querySelector('.stage').hidden=true;groupReview.hidden=false;groupReview.replaceChildren();groupReview.setAttribute('aria-label','Deleted icon review');groupReview.setAttribute('aria-labelledby','deletedReviewHeading');
  const header=document.createElement('div');header.className='group-review-header';const heading=document.createElement('h2');heading.id='deletedReviewHeading';heading.tabIndex=-1;heading.textContent=`Deleted icons · ${libraryTrash.length}`;header.appendChild(heading);
  header.appendChild(smallBtn('Back to drawing',closeDeletedReview,'Close without restoring unchecked icons','undo'));groupReview.appendChild(header);
  const help=document.createElement('p');help.className='lbl';help.textContent='Select icons to restore. Unchecked items stay deleted. Matching names receive a suffix.';groupReview.appendChild(help);
  const actions=document.createElement('div');actions.className='row deleted-review-actions';
  for(const [id,label,action] of [['selectAllDeletedBtn','Select all deleted',selectAllDeleted],['clearDeletedSelectionBtn','Clear selection',()=>{deletedSelection.clear();syncDeletedSelection();}],['restoreSelectedIconsBtn','Restore selected',restoreDeletedIcons]]){const button=smallBtn(label,action,label);button.id=id;actions.appendChild(button);}
  const count=document.createElement('span');count.id='deletedSelectionCount';count.setAttribute('role','status');actions.appendChild(count);groupReview.appendChild(actions);
  const groups=new Map();
  libraryTrash.forEach((entry,index)=>{const name=iconGroup(entry.glyph);if(!groups.has(name))groups.set(name,[]);groups.get(name).push({entry,index});});
  for(const [name,items] of [...groups].sort(([a],[b])=>a.localeCompare(b))){const section=document.createElement('section');section.className='deleted-review-group';const title=document.createElement('h3');title.textContent=`${name} · ${items.length}`;section.appendChild(title);const grid=document.createElement('div');grid.className='group-review-grid';section.appendChild(grid);groupReview.appendChild(section);
    for(const {entry,index} of items){const card=document.createElement('article');card.className='group-review-card deleted-icon-card';card.dataset.trashIndex=index;const label=document.createElement('label');label.className='deleted-icon-pick';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.setAttribute('aria-label',`Select deleted ${entry.glyph.name}, item ${index+1}`);checkbox.onchange=()=>{if(checkbox.checked)deletedSelection.add(entry);else deletedSelection.delete(entry);syncDeletedSelection();};const caption=document.createElement('span');caption.textContent=entry.glyph.name;const drawing=document.createElement('span');drawing.className='review-drawing';drawing.innerHTML=core.toSVG(entry.glyph,{mode:'baked',size:160});drawing.setAttribute('aria-hidden','true');label.append(checkbox,caption,drawing);card.appendChild(label);grid.appendChild(card);}
  }
  syncDeletedSelection();heading.focus();
}
function openGroupReview(group) {
  setPlace('icon');closeGroupReview();reviewingGroup=group;root.querySelector('.stage').hidden=true;groupReview.hidden=false;groupReview.replaceChildren();
  const glyphs=S.lib.filter(glyph=>iconGroup(glyph)===group && !(S.libraryProperties?.output?.familyView && !glyph.name.endsWith('-outline') && idx(`${glyph.name}-outline`)>=0)), header=document.createElement('div');header.className='group-review-header';
  const heading=document.createElement('h2');heading.textContent=`${group} · ${glyphs.length} icons`;header.appendChild(heading);
  const back=smallBtn('Back to drawing',closeGroupReview,'Return to the drawing plane','undo');header.appendChild(back);
  const flagged=document.createElement('label'), only=document.createElement('input');only.type='checkbox';flagged.append(only,document.createTextNode('Problems only'));header.appendChild(flagged);groupReview.appendChild(header);
  const grid=document.createElement('div');grid.className='group-review-grid';groupReview.appendChild(grid);
  for(const glyph of glyphs){
    const card=document.createElement('article');card.className='group-review-card';card.dataset.needsReview=String(libraryProblems(glyph).length>0);
    const title=document.createElement('h3');title.textContent=glyph.name;card.appendChild(title);
    const state=document.createElement('p');state.className='reconstruction-status';state.dataset.status=glyph.reconstruction?.status || 'not-run';state.textContent=glyph.reconstruction?.status==='existing'?'Existing editable centerlines':glyph.reconstruction?.status==='candidate'?'Centerline candidate':glyph.reconstruction?.status==='applied'?'Centerlines applied':glyph.reconstruction?.status==='needs-review'?'⚠ Needs review':'Reconstruction not run';state.title=glyph.reconstruction?.reason || '';card.appendChild(state);
    const drawings=document.createElement('div');drawings.className='review-drawings';
    const source=document.createElement('button');source.type='button';source.className='review-drawing';source.setAttribute('aria-label',`Edit ${glyph.name}`);source.innerHTML=core.toSVG(glyph,{mode:'baked',mono:true,size:160});source.onclick=()=>{closeGroupReview();const at=idx(glyph.name);if(S.cur!==at)loadGlyph(at);else refresh(true);};drawings.appendChild(source);
    if(glyph.reconstruction?.candidate){
      const candidate=document.createElement('div');candidate.className='review-drawing candidate-drawing';candidate.innerHTML=core.toSVG(glyph.reconstruction.candidate,{mode:'baked',mono:true,size:160});candidate.setAttribute('aria-label',`${glyph.name} centerline approximation`);drawings.appendChild(candidate);
      const apply=smallBtn('Use centerlines',()=>{
        const at=idx(glyph.name);if(at<0)return;loadGlyph(at);
        const candidate=glyph.reconstruction.candidate;
        S.glyph.layers=clone(candidate.layers);S.glyph.weight=candidate.weight;S.glyph.provenance='converted-stroke';
        S.glyph.setStyle={...S.glyph.setStyle,thickness:candidate.weight,rounding:0,endRounding:0};
        S.glyph.reconstruction={...S.glyph.reconstruction,status:'applied'};commit();refresh(true);openGroupReview(group);
      },'Apply this approximate centerline reconstruction; icon Undo restores the outline','pen');
      if(glyph.reconstruction.status==='needs-review')apply.title='Approximation has a mismatch; inspect before applying. Icon Undo restores the outline.';
      card.appendChild(apply);
    }
    if(glyph.solidReview?.recipe){
      const result=glyph.solidReview;const controls=document.createElement('div');controls.className='row';for(const [key,choices] of [['edge',['outside','center','inside']],['holes',['preserve','fill']]]){const select=document.createElement('select');select.setAttribute('aria-label',`${glyph.name} solid ${key}`);for(const choice of choices){const option=document.createElement('option');option.value=choice;option.textContent=choice;select.appendChild(option);}select.value=result.recipe[key];select.onchange=()=>{loadGlyph(idx(glyph.name));S.glyph.solidReview={...result,recipe:{...result.recipe,[key]:select.value},status:'needs-review',reason:'Recipe changed; inspect before approving.',sourceSignature:sourceSignature(S.glyph,core),stale:false};commit();renderLibrary();openGroupReview(group);};controls.appendChild(select);}card.appendChild(controls);const note=document.createElement('p');note.textContent=`Solid: ${result.reason}${result.stale?' · source changed':''}`;card.appendChild(note);
      try {const generated=generateSolid(glyph,core,result.recipe);const preview=document.createElement('div');preview.className='review-drawing candidate-drawing';preview.innerHTML=core.toSVG(generated,{mode:'baked',mono:true,size:160});preview.setAttribute('aria-label',`${glyph.name} generated solid`);drawings.appendChild(preview);const reference=S.lib[idx(solidName(glyph.name))];if(reference){const ref=document.createElement('div');ref.className='review-drawing';ref.innerHTML=core.toSVG(reference,{mode:'baked',mono:true,size:160});ref.setAttribute('aria-label',`${glyph.name} filled reference`);drawings.appendChild(ref);}
      card.appendChild(smallBtn('Approve solid',()=>{loadGlyph(idx(glyph.name));S.glyph.solidReview={...result,status:'approved',stale:false,sourceSignature:sourceSignature(S.glyph,core)};commit();renderLibrary();openGroupReview(group);},'Approve the displayed solid recipe; Undo restores review status'));}catch(error){note.textContent+=` · ${error.message}`;}
    }
    card.appendChild(drawings);const caption=document.createElement('p');caption.textContent=glyph.reconstruction?.candidate?'Current drawing / centerline approximation':'Click the drawing to edit';card.appendChild(caption);
    if(glyph.reconstruction?.reason){const reason=document.createElement('p');reason.className='review-reason';reason.textContent=glyph.reconstruction.reason;card.appendChild(reason);}
    grid.appendChild(card);
  }
  only.onchange=()=>{for(const card of grid.children)card.hidden=only.checked&&card.dataset.needsReview!=='true';};
}
async function attachReconstructionReport(report) {
  const current=S.glyph.name;let attached=0, changed=0;const attachedNames=new Set();
  const entries=new Map(report.entries.map(entry=>[entry.name,entry]));
  S.lib=S.lib.map(glyph=>{
    if(report.sourceProject==='eds-icons'&&!glyph.eds){if(glyph.reconstruction?.reason==='Drawing has changed since the reconstruction source; candidate was not attached.'){const copy={...glyph};delete copy.reconstruction;attachedNames.add(glyph.name);return copy;}return glyph;}
    const entry=entries.get(glyph.name)||(report.sourceProject==='eds-icons'?entries.get(glyph.name.replace(/-\d+$/,'')):null);if(!entry)return glyph;
    const signature=JSON.stringify(core.resolve(glyph).map(layer=>({id:layer.id,paint:layer.paint,d:layer.d})));
    attached++;attachedNames.add(glyph.name);
    if(signature!==entry.sourceSignature){changed++;return {...glyph,reconstruction:{status:'needs-review',reason:'Drawing has changed since the reconstruction source; candidate was not attached.'}};}
    return {...glyph,reconstruction:clone(entry)};
  });
  for(const name of attachedNames)queueSave(name);
  await flushSaves();renderLibrary();loadGlyph(Math.max(0,idx(current)));status(`Attached ${attached} reconstruction results${changed?`; ${changed} changed drawings flagged`:''}. Original drawings retained; review a group to compare candidates.`);
}
function tileTitle(g) {
  return [g.name, redrawStateLabel(redrawState(g)), PROV_LABEL[g.provenance] || 'new', isEdited(g) ? 'edited (saved in this browser)' : '', customizedIcon(g)?'customized library settings':'', ...libraryProblems(g)].filter(Boolean).join(' · ');
}
function redrawTileState(tile, glyph) {
  const state = redrawState(glyph), marks = { 'needs-drawing': '○', 'in-progress': '◐', published: '✓' };
  if (state) tile.dataset.redrawState = state; else delete tile.dataset.redrawState;
  const marker = tile.querySelector('.redraw-state-mark');
  marker.hidden = !state; marker.textContent = state ? marks[state] : '';
  marker.setAttribute('aria-label', redrawStateLabel(state));
}
function renderRedrawStateCounts() {
  const counts = { 'needs-drawing': 0, 'in-progress': 0, published: 0 };
  for (const glyph of S.lib) { const state = redrawState(glyph); if (state) counts[state]++; }
  const labels = Object.entries(counts).filter(([, count]) => count).map(([state, count]) => `${redrawStateLabel(state)}: ${count}`);
  const target = $('libRedrawStates'); target.hidden = !labels.length; target.textContent = labels.join(' · ');
}
function renderLibrary() {
  const box = $('lib'); box.innerHTML = ''; LIBEL.clear();
  if (thumbObserver) thumbObserver.disconnect();
  thumbObserver = 'IntersectionObserver' in window ? new IntersectionObserver(ents => {
    for (const en of ents) if (en.isIntersecting) { paintThumb(en.target); thumbObserver.unobserve(en.target); }
  }, { root: box, rootMargin: '160px 0px' }) : null;
  const frag = document.createDocumentFragment(), groups = new Map();
  for(const name of [...new Set(S.lib.map(iconGroup))].sort((a,b)=>a==='Ungrouped'?1:b==='Ungrouped'?-1:a.localeCompare(b))){
    const section=document.createElement('details');section.className='lib-group';section.dataset.group=name;section.open=!collapsedGroups.has(name);
    const summary=document.createElement('summary'), title=document.createElement('span'), count=document.createElement('span');title.textContent=name;count.className='lib-group-count';summary.append(title,count);const review=document.createElement('button');review.className='btn sm icon group-review-arrow';review.type='button';review.textContent='→';review.setAttribute('aria-label',`Review ${name}`);review.title='Review this group on the drawing plane';review.onclick=event=>{event.preventDefault();event.stopPropagation();openGroupReview(name);};const problems=document.createElement('button');problems.type='button';problems.className='btn sm group-problems';const number=S.lib.filter(g=>iconGroup(g)===name && iconProblems(g).length).length;problems.textContent=`⚠ ${number}`;problems.setAttribute('aria-label',`Problems in ${name}`);problems.setAttribute('aria-pressed',String(problemGroups.has(name)));problems.title='Show only icons needing review in this group';problems.onclick=event=>{event.preventDefault();event.stopPropagation();if(problemGroups.has(name))problemGroups.delete(name);else problemGroups.add(name);problems.setAttribute('aria-pressed',String(problemGroups.has(name)));applyLibFilter();};summary.append(problems,review);section.appendChild(summary);
    const grid=document.createElement('div');grid.className='lib-group-grid';section.appendChild(grid);groups.set(name,grid);frag.appendChild(section);
    summary.onclick=()=>{if($('libSearch').value.trim())return; if(section.open)collapsedGroups.add(name);else collapsedGroups.delete(name);try{localStorage.setItem('gw-collapsed-groups',JSON.stringify([...collapsedGroups]));}catch{}};
  }
  for (const g of S.lib) {
    if (LIBEL.has(g.name)) continue;
    const b = document.createElement('button'); b.className = 'lib-item'; b.type = 'button'; b.dataset.name = g.name;
    b.setAttribute('aria-current', String(S.glyph ? g.name === S.glyph.name : false));
    b.innerHTML = `<i class="prov-dot" data-p="${g.provenance || ''}"></i><span class="edited" hidden>●</span><span class="customized-mark library-customized" hidden title="Customized library settings" aria-label="Customized library settings">◇</span><span class="redraw-state-mark"></span><span class="thumb"></span><span class="lbl-name"></span><span class="library-pick" role="checkbox" aria-checked="false" tabindex="-1"></span>`;
    b.querySelector('.lbl-name').textContent = g.name.replace(/^ui-/, '');
    if(iconProblems(g).length)b.classList.add('needs-reconstruction-review');
    b.querySelector('.library-customized').hidden=!customizedIcon(g);
    redrawTileState(b, g);
    b.title = tileTitle(g); b.querySelector('.edited').hidden = !isEdited(g);
    b.onclick = event => selectLibraryIcon(g.name,event,event.target.closest('.library-pick') != null);
    wireLibraryMenu(b, g.name);
    LIBEL.set(g.name, b); groups.get(iconGroup(g)).appendChild(b);
    if (thumbObserver) thumbObserver.observe(b); else paintThumb(b);
  }
  box.appendChild(frag);
  renderRedrawStateCounts();
  applyLibFilter();syncLibrarySelection();drawLayout?.sync();
}
function updateLibItem(name) {
  const b = LIBEL.get(name); if (!b) return;
  const g = S.lib[idx(name)]; if (!g) return;
  thumbCache.delete(g); // Shared forms publish into existing peer objects; cached thumbnails must follow.
  b.querySelector('.library-customized').hidden=!customizedIcon(g);
  redrawTileState(b, g); renderRedrawStateCounts();
  b.querySelector('.edited').hidden = !isEdited(g); b.title = tileTitle(g);b.classList.toggle('needs-reconstruction-review',iconProblems(g).length>0);
  if (b.dataset.painted) paintThumb(b);
}
function markCurrent() {
  for (const b of $('lib').querySelectorAll('.lib-item[aria-current="true"]')) b.setAttribute('aria-current', 'false');
  const b = LIBEL.get(S.glyph.name); if (!b) return;
  b.setAttribute('aria-current', 'true');
  if (!b.hidden) { const box = $('lib'), r = b.getBoundingClientRect(), br = box.getBoundingClientRect(); if (r.top < br.top || r.bottom > br.bottom) box.scrollTop += r.top - br.top - br.height / 2 + r.height / 2; }
}
function updateGlyphTags() {
  if (!S.glyph) return;
  const g = S.glyph, p = PROV_LABEL[g.provenance] || g.provenance || 'new glyph';
  const tile=LIBEL.get(g.name);if(tile){tile.querySelector('.library-customized').hidden=!customizedIcon(g);tile.title=tileTitle(g);}
  $('hdrProv').textContent = p;
  const edited = ORIG.has(g.name) && isEdited(g);
  $('hdrEdited').hidden = !edited && iconTimeline().states.length < 2;
  $('hdrEdited').textContent = edited ? 'edited' : 'history';
  $('revertBtn').disabled = !edited;
  $('revertBtn').title = ORIG.has(g.name) ? 'Put this glyph back to its library original (undo brings your edit back)' : 'Not in the library: nothing to revert to';
}

// ---------- refresh ----------
function displayIconValue(value) {
  return Number(value).toFixed(2).replace(/\.?0+$/, '');
}
function renderIconSection(output) {
  const override = S.glyph.strokeOverride != null;
  const thickness = S.libraryProperties ? tokenStyle(S.libraryProperties).thickness : null;
  const source = root.querySelector('.stroke-source');
  // Without an override, an icon may carry the library style itself (imported setStyle); with one, setStyle holds the override copy.
  const styled = thickness == null && !override && S.glyph.setStyle?.thickness != null;
  const fromLibrary = thickness != null || styled;
  const base = thickness != null ? thickness : styled ? S.glyph.setStyle.thickness : (S.glyph.weight ?? 1.2);
  const prefix = override ? `Overrides ${fromLibrary ? 'library' : 'icon base'}` : (fromLibrary ? 'Library' : 'Icon base');
  source.textContent = `${prefix} ${displayIconValue(base)}`;
  const overrideControl = $('iconThicknessOverride');
  const thicknessControl = $('iconThickness');
  overrideControl.checked = override;
  overrideControl.disabled = !!guidedRepair?.active || !S.lib.length;
  thicknessControl.disabled = !override || !!guidedRepair?.active;
  if (document.activeElement !== thicknessControl) thicknessControl.value = strokeWeight(S.glyph);
  const sizeSource = root.querySelector('.size-source');
  sizeSource.hidden = !output;
  if (output) {
    const profileLabel = $('libraryOutputProfile').selectedOptions[0]?.textContent || OUTPUT_PROFILES[output.profile].label;
    sizeSource.textContent = `From library output: ${profileLabel}, ${$('exportSize').value} px`;
  }
}
function refresh(full) {
  core.settleMirror(S.glyph); S.resolved = core.resolve(S.glyph,S.rt);
  const errs = S.resolved.filter(r => r.error);
  if (errs.length) status('Geometry error in ' + errs.map(e => e.id).join(', ') + ': ' + errs[0].error, true);
  renderCanvas(); renderPreviews();renderEndRoundingScope();variantStrip?.render();keyframeStrip?.render();if(keyframeStrip)runPreviews();
  if (full) { renderTree(); renderInspector(); }
  $('hdrName').textContent = S.glyph.name;
  const style = S.libraryProperties ? tokenStyle(S.libraryProperties) : S.glyph.setStyle || {};
  $('setThicknessEnabled').checked = style.thickness != null; $('setRoundingEnabled').checked = !!style.rounding;
  $('setEndRoundingEnabled').checked = !!(style.endRounding ?? style.rounding);
  const designspace=S.libraryProperties?.designspace;
  if(designspace)opticalPending=false;
  $('opticalSizeEnabled').checked=!!designspace||opticalPending;$('opticalCurve').disabled=!designspace&&!opticalPending;
  if(document.activeElement!==$('opticalCurve'))$('opticalCurve').value=designspace?designspace.opticalSize.curve.map(([size,multiplier])=>`${String(size)}: ${String(multiplier)}`).join(', '):'';
  if (document.activeElement !== $('setEndRounding')) $('setEndRounding').value = S.libraryProperties?.bindings?.endRounding ? style.endRounding : (style.endRounding ?? style.rounding) || 0.5;
  if (document.activeElement !== $('setThickness')) $('setThickness').value = style.thickness ?? 1.6;
  if (document.activeElement !== $('setRounding')) $('setRounding').value = S.libraryProperties?.bindings?.rounding ? style.rounding : style.rounding || 0.5;
  renderLibraryTokens();
  $('drawingMode').value = S.glyph.kind === 'app-icon' ? 'app-icon' : 'interface';
  const output=S.libraryProperties?.output;
  $('exportSize').value=output ? (output.profile==='custom'?output.sizes.at(-1):OUTPUT_PROFILES[output.profile].size) : S.glyph.exportSize || (S.glyph.kind==='app-icon'?1024:24);
  $('exportSize').disabled=!!output;$('exportSize').title=output?'Managed by Library properties → Output target':'';
  renderIconSection(output);
  const redrawControls = $('redrawReferenceControls'), redrawReference = S.glyph.redrawReference;
  redrawControls.hidden = !redrawReference;
  if (redrawReference) $('toggleRedrawReferenceBtn').textContent = redrawReference.hidden ? 'Show redraw reference' : 'Hide redraw reference';
  $('modeHint').textContent = S.glyph.kind === 'app-icon' ? 'App icon · 24-unit canvas · scalable export' : 'Interface icon · 24-unit canvas';
  if (document.activeElement !== $('iconDescription')) $('iconDescription').value = S.glyph.description || '';
  if (document.activeElement !== $('iconGroup')) $('iconGroup').value = S.glyph.group || '';
  if (document.activeElement !== $('iconTags')) $('iconTags').value = (S.glyph.tags || []).join(', ');
  if (document.activeElement !== $('iconAliases')) $('iconAliases').value = (S.glyph.aliases || []).join(', ');
  const st = core.stats(S.glyph);
  $('statsLine').textContent = `${st.nodes} nodes · ${st.shapes} forms · ${st.ops} booleans · ${st.deformers} deformers · ${st.paths} path`;
  syncToggles();
  if (full) renderLibraryThumb();
}
function renderLibraryThumb() { if(guidedRepair?.active){$('hdrEdited').hidden=true;$('revertBtn').disabled=true;return;} const b = LIBEL.get(S.glyph.name); if (b) { b.querySelector('.thumb').innerHTML = thumbFor(S.glyph); b.dataset.painted = '1'; } updateGlyphTags(); }
function renderAll() { renderGrid(); refresh(true); }
/** a mirror of the whole icon in one direction draws one side; every other symmetry shows all of the drawing in each copy */
function setMirror(target, mirror) {
  if (target === S.glyph) core.stopOneSided(S.glyph);
  const sym = target.symmetry; sym.mirror = mirror;
  if (target === S.glyph && (mirror === 'x' || mirror === 'y') && (sym.rotate || 1) <= 1 && !sym.half) core.startOneSided(S.glyph);
}
/** the mirror of the whole icon, from the draw layout's strip */
function setIconMirror(way) { S.glyph.symmetry ||= { mirror: null, rotate: 1 }; delete S.glyph.symmetry.off; setMirror(S.glyph, way); commit(); refresh(true); }
/** the icon's mirror leaves this shape alone, also when it is turned off and on */
function keepOut(node) { node.unmirrored = true; node.keepsOut = true; delete node.mirrored; }
/** its own mirror is gone: without a mirror of the icon there is nothing to stay out of */
function leftMirror(node) { if (S.glyph.symmetry?.mirror) keepOut(node); else { delete node.unmirrored; delete node.keepsOut; } }
const clearMirrorMarks = node => { delete node.beforeMirror; for (const child of node.children || []) clearMirrorMarks(child); };
// ---------- several mirrors and arrays on one shape ----------
/** the outermost node of the stack a node is in; without a stack the node itself */
const topOf = s => { let { p } = s; while (p.length && isStack(getNode({ l: s.l, p: p.slice(0, -1) }))) p = p.slice(0, -1); return { l: s.l, p }; };
const stackAt = top => stackOf(getNode(top)).map((entry, index) => { let { p } = top, node = getNode(top); while (node !== entry.node) { p = [...p, 0]; node = node.children[0]; } return { ...entry, index, off: !!entry.value.off, s: { l: top.l, p } }; });
const placeOf = top => JSON.stringify([S.glyph.name, layerOf(top).id, top.p]);
const chooseMember = (top, index) => { const entry = stackOf(getNode(top))[index]; S.modifier = entry ? { at: placeOf(top), kind: entry.kind, index } : null; };
/** the mirror or array that the tools change: the one that was chosen, as long as its shape is, otherwise the last one */
function currentMember(top, kind) {
  const all = stackAt(top), chosen = S.modifier?.at === placeOf(top) && S.modifier.kind === kind ? all[S.modifier.index] : null, own = all.filter(entry => entry.kind === kind);
  return chosen?.kind === kind ? chosen : own.findLast(entry => !entry.off) || own.at(-1) || null;
}
/** where the current mirror or array is, in the nearest stack around a selected node */
function memberNear(s, kind, least = 0) {
  for (let k = s.p.length; k >= least; k--) {
    const top = topOf({ l: s.l, p: s.p.slice(0, k) }); if (!isStack(getNode(top))) continue;
    const found = currentMember(top, kind); if (found) return found.s; k = Math.min(k, top.p.length);
  }
  return null;
}
/** the origins of a turned stack and of all that holds it, before anything about it changes */
function pinStack(top) { for (const own of ancestorsOf(top)) pinOrigin(own, core.rawBounds); for (let at = getNode(top); at; at = isStack(at) ? at.children[0] : null) pinOrigin(at, core.turnBounds); }
/** takes a mirror or array off the node that holds it; the others of its stack stay */
function dropMember(s, kind) {
  const top = topOf(s), node = getNode(s);
  if (!isStack(getNode(top))) { const legacy = node.array?.kind === 'mirror'; if (kind === 'array' || legacy && !node.symmetry?.mirror) delete node.array; else delete node.symmetry; if (kind === 'mirror') leftMirror(node); return; }
  pinStack(top); const index = stackAt(top).findIndex(entry => entry.kind === kind && entry.node === node); if (index < 0) return;
  const next = removeStackModifier(getNode(top), index); replaceNode(top, next); if (kind === 'mirror' && !stackOf(next).some(entry => entry.kind === 'mirror')) leftMirror(next);
  S.sel = [...S.sel.filter(own => !(own.l === top.l && own.p !== null && prefixOf(top.p, own.p))), top]; S.anchor = null; S.selectedAnchors = []; S.modifier = null;
}
/** the shape whose stack a strip shows: only for one shape */
function stackTarget(kind) { const all = kind === 'array' ? arrayTargets() : mirrorTargets().map(({ s }) => s); return all.length === 1 ? topOf(all[0]) : null; }
const legacyOf = entry => ({ ...entry, entries: [{ ...entry, ...(entry.kind === 'mirror' ? { sym: entry.legacy ? legacySymmetry(entry.value) : entry.value } : { array: entry.value }) }] });
const takesOver = top => !!S.glyph.symmetry?.mirror && !core.leftAlone(getNode(top), S.glyph.symmetry);
function addStack(kind) {
  let top = stackTarget(kind); if (!top || whyFull(getNode(top), kind, takesOver(top))) return false;
  if (takesOver(top)) { materializeOwnMirrors({ hidden: true }); top = stackTarget(kind); } // the mirror of the icon becomes its own, below the new one
  pinStack(top); const node = getNode(top), way = currentMember(top, 'mirror')?.value, center = ap(inv(parentMatrix(top)), { x: 12, y: 12 }), bounds = () => { const { closed, open } = core.evalNode({ ...node, pulses: undefined }), b = [...(closed ? [closed] : []), ...open].reduce((all, item) => all ? all.unite(item.bounds) : item.bounds, null); return b && [b.x, b.y, b.width, b.height]; };
  const mirror = (way?.mirror || way?.axis) === 'x' ? 'y' : 'x', value = kind === 'mirror' ? { mirror, rotate: 1, half: true, axis: localAxis(mirror, parentMatrix(top)) } : newArray(bounds(), center);
  const next = addStackModifier(node, kind, value); replaceNode(top, next); S.sel = [top]; S.anchor = null; S.selectedAnchors = []; chooseMember(top, stackOf(next).length - 1); commit(); refresh(true); return true;
}
function mirrorTargets() {
  const out = [];
  const selections = S.sel.flatMap(s => s.p !== null ? [s] : itemsOf(S.glyph.layers[s.l]).map((_, i) => ({ l: s.l, p: listsItems(S.glyph.layers[s.l]) ? [i] : [] })));
  for (const selected of selections) {
    const layer = layerOf(selected); if (!layer || layer.symmetry === false) continue;
    const base = objectPath(layer, selected.p), paths = [];
    for (let k = selected.p.length; k >= base.length; k--) paths.push(selected.p.slice(0, k));
    const p = paths.find(path => itemMirror(getNode({ l: selected.l, p: path }), true)) || base, stacked = memberNear(selected, 'mirror', base.length), s = stacked || { l: selected.l, p }, node = getNode(s);
    if (node && !out.some(target => target.node === node)) out.push({ node, s });
  }
  return out;
}
const replaceNode = (s, node) => { const parent = s.p.length ? getParent(s) : null; if (parent) parent.children[s.p.at(-1)] = node; else layerOf(s).node = node; };
const transferToWrapper = node => {
  const wrapper = { op: 'union', children: [node] };
  for (const key of ['name', 'array', 'pulses', 'edge', 'hidden', ...OPERAND_KEYS]) if (node[key] != null) { wrapper[key] = node[key]; delete node[key]; }
  return wrapper;
};
/** Put a simple mirror on every selected object. Old mirror Arrays become an uncut mirror without changing the drawing. `hidden`: a hidden mirror of the icon becomes one of the object, hidden too. */
function materializeOwnMirrors({ way = null, hidden = false } = {}) {
  const made = [];
  for (const target of mirrorTargets()) {
    let { node, s } = target, own = itemMirror(node, true); if (own && !own.legacy) { made.push({ s, node, sym: own.sym }); continue; }
    for (const ancestor of [...ancestorsOf(s), node]) pinOrigin(ancestor, core.rawBounds);
    const old = own?.legacy ? legacySymmetry(node.array) : null, icon = S.glyph.symmetry, turns = icon && (hidden || !icon.off) && (icon.mirror || (icon.rotate || 1) > 1), inherits = !old && !way && !!turns && !core.leftAlone(getNode(topOf(s)), icon), simple = ['x', 'y'].includes(icon?.mirror) && (icon.rotate || 1) <= 1, followsIcon = !old && (inherits || simple);
    if (old) delete node.array;
    const wrap = unevenScale(node) || !!node.symmetry || !!old && !!node.transform;
    if (wrap) { node = transferToWrapper(node); replaceNode(s, node); }
    if (!(old && icon?.mirror && !core.leftAlone(node, icon))) { clearMirrorMarks(node); delete node.mirrored; keepOut(node); } // an old copy in the icon's mirror stays in it
    const chosen = old?.mirror || way || (simple ? icon.mirror : 'x'), space = wrap ? parentMatrix(s) : fullMatrix(s);
    const sourceAxis = followsIcon ? core.axisOf(icon) : { x: 12, y: 12, angle: 0 };
    const axis = old ? old.axis : localAxis(chosen, space, sourceAxis, sourceAxis.angle);
    // a shape that leaves the icon's mirror for one of its own looks the same at first
    const like = inherits ? { mirror: icon.mirror, rotate: icon.rotate || 1, ...(core.oneSide(icon) || icon.half ? { half: true } : {}), ...(icon.join === false ? { join: false } : {}) } : { mirror: chosen, rotate: 1, ...(old ? {} : { half: true }) };
    node.symmetry = { ...like, axis, ...(inherits && icon.off ? { off: true } : {}) };
    made.push({ s, node, sym: node.symmetry });
  }
  S.sel = made.map(({ node }) => locate(S.glyph, node)).filter(Boolean).map(topOf); S.anchor = null; S.selectedAnchors = [];
  return made;
}
function removeOwnMirrors() {
  for (const { node, s } of mirrorTargets()) { if (!itemMirror(node)) continue; clearMirrorMarks(node); dropMember(s, 'mirror'); }
}
function ownMirrorInfo() { const targets = mirrorTargets(), own = targets.map(({ node }) => itemMirror(node, true)); return { targets, own, all: !!targets.length && own.every(Boolean), first: own[0] || null }; }
function groupMirrorTargets(targets) {
  const nodes = targets.map(({ node }) => node); if (nodes.length < 2) return;
  const holders = S.glyph.layers.filter(layer => itemsOf(layer).some(item => nodes.includes(item))), id = holders[0]?.group?.id;
  if (!(id && groupNodes(id).length === nodes.length && holders.every(layer => layer.group?.id === id))) groupObjects(S.glyph, nodes, core.rawBounds, 'Mirror');
  S.sel = nodes.map(node => locate(S.glyph, node)).filter(Boolean);
}
/** A tap changes only the selected objects; with no selection it changes the icon. */
function tapMirror() {
  const { targets, all, own } = ownMirrorInfo();
  if (!targets.length) { const on = !!S.glyph.symmetry?.mirror && !S.glyph.symmetry?.off; if (S.glyph.symmetry?.off) { delete S.glyph.symmetry.off; commit(); refresh(true); return 'icon'; } setIconMirror(on ? null : 'x'); return on ? false : 'icon'; }
  const several = targets.some(({ s }) => stackOf(getNode(topOf(s))).filter(entry => entry.kind === 'mirror').length > 1);
  if (!all && targets.length === 1 && isStack(getNode(topOf(targets[0].s)))) { addStack('mirror'); return 'own'; } // on top of the arrays it has
  if (all && own.every(item => item?.sym?.off)) { for (let i = 0; i < own.length; i++) { if (own[i].legacy) delete targets[i].node.array.off; else delete own[i].sym.off; } commit(); refresh(true); return 'own'; }
  if (all && several) return 'own'; // Remove in the strip is about one of them
  if (all) { removeOwnMirrors(); commit(); refresh(true); return false; }
  const sym = S.glyph.symmetry, shown = sym?.mirror && !sym.off && targets.every(({ s }) => !core.leftAlone(getNode(topOf(s)), sym));
  if (shown) { for (const { node } of targets) { keepOut(node); clearMirrorMarks(node); } commit(); refresh(true); return false; }
  groupMirrorTargets(targets);
  materializeOwnMirrors({ way: ['x', 'y'].includes(sym?.mirror) ? sym.mirror : 'x' }); commit(); refresh(true); return 'own';
}
function setOwnMirrorWay(way) {
  const state = mirrorState('own'), turnOff = state?.way === way && !state.sym.off;
  const made = materializeOwnMirrors();
  for (const { s, sym } of made) {
    if (turnOff) dropMember(s, 'mirror');
    else { delete sym.off; sym.mirror = way; sym.rotate = 1; }
  }
  commit(); refresh(true);
}
function setMirrorCut(on) { for (const { sym } of materializeOwnMirrors()) if (on) sym.half = true; else delete sym.half; commit(); refresh(true); }
function mirrorJoints(of = 'icon') {
  if (of === 'icon') return mirrorLine.joints(S.glyph, mirrorReach);
  const info = ownMirrorInfo(), all = info.targets.flatMap((target, index) => { const own = info.own[index]; return !own || own.legacy ? [] : [mirrorLine.itemJoints(target.node, own.sym, fullMatrix(target.s), mirrorReach(layerOf(target.s)))]; });
  return { merged: all.flatMap(item => item.merged), apart: all.flatMap(item => item.apart), near: all.flatMap(item => item.near) };
}
function mergeAtMirror(on, of = 'icon') {
  const own = of === 'own', made = own ? materializeOwnMirrors() : [], sym = own ? made[0]?.sym : S.glyph.symmetry; if (!sym?.mirror) return;
  if (on) {
    for (const entry of own ? made : [{ sym }]) delete entry.sym.join;
    const joints = mirrorJoints(of); for (const { node, index, to } of joints.near) { const s = locate(S.glyph, node); if (s) for (const item of [...ancestorsOf(s), node]) pinOrigin(item, core.rawBounds); Object.assign(node.pts[index], to); }
  } else for (const entry of own ? made : [{ sym }]) entry.sym.join = false;
  commit(); refresh(true);
}
/** whether the strip's line is away from the middle of the canvas, or leans */
function mirrorOff(of) {
  const info = of === 'icon' ? null : ownMirrorInfo(), own = info?.first, sym = own?.sym || S.glyph.symmetry; if (!['x', 'y'].includes(sym?.mirror)) return false;
  const { s } = info?.targets[0] || {}, M = !own ? ID : own.legacy ? parentMatrix(s) : fullMatrix(s), a = core.axisOf(sym), at = ap(M, a), v = apv(M, lineDirection(sym.mirror, a.angle)), size = Math.hypot(v.x, v.y) || 1, [along, gap] = sym.mirror === 'x' ? [v.x, at.x - 12] : [v.y, at.y - 12];
  return Math.abs(along) / size > 1e-3 || Math.abs(gap) > 1e-3;
}
function mirrorState(of) {
  if (of === 'icon') { const sym = S.glyph.symmetry; return sym?.mirror ? { way: sym.mirror, sym, cut: !!core.oneSide(sym) || !!sym.half } : null; }
  const { targets, first } = ownMirrorInfo();
  if (first) return { way: first.sym.mirror, sym: first.sym, cut: !first.legacy && !!first.sym.half, legacy: first.legacy };
  const sym = S.glyph.symmetry;
  return targets.length && sym?.mirror && targets.every(({ s }) => !core.leftAlone(getNode(topOf(s)), sym)) ? { way: sym.mirror, sym, cut: !!core.oneSide(sym) || !!sym.half, inherited: true } : null;
}
function mirrorLabel() { const targets = mirrorTargets(); return !targets.length ? 'Whole icon' : targets.length > 1 ? `${targets.length} layers` : getNode(topOf(targets[0].s)).name || layerOf(targets[0].s).name || 'Layer'; }
function straightenMirror(of) {
  if (of === 'icon') delete S.glyph.symmetry.axis;
  else for (const { s, sym } of materializeOwnMirrors()) sym.axis = localAxis(sym.mirror, fullMatrix(s));
  commit(); refresh(true);
}
/** moves a line sideways to where the pointer is, on the snap grid when it stands or lies straight */
function slideLine({ x, y }, dir, to) {
  const n = { x: -dir.y, y: dir.x }, d = (to.x - x) * n.x + (to.y - y) * n.y; let at = { x: x + d * n.x, y: y + d * n.y };
  if (Math.abs(n.x) > .999) at = { x: snapV(at.x), y }; else if (Math.abs(n.y) > .999) at = { x, y: snapV(at.y) }; return { x: r4(at.x), y: r4(at.y) };
}
/** an outline is only shown on the side of the mirror line that its shape is drawn on */
function shownSide(s) {
  const cut = cutOf(s); if (!cut) return {};
  const own = ownMirrorContext(s), raw = core.axisOf(own?.sym || S.glyph.symmetry), a = own ? ap(own.M, raw) : raw, vector = own ? apv(own.M, lineDirection(own.sym.mirror, raw.angle)) : lineDirection(S.glyph.symmetry.mirror, raw.angle), size = Math.hypot(vector.x, vector.y) || 1, dir = { x: vector.x / size, y: vector.y / size }, far = 200, past = cut({ x: a.x - dir.y, y: a.y + dir.x }) > 0, id = `mirrorSide${s.l}_${s.p.join('_')}_${+past}`, n = past ? { x: dir.y, y: -dir.x } : { x: -dir.y, y: dir.x }, p = (u, v) => `${a.x + dir.x * u + n.x * v} ${a.y + dir.y * u + n.y * v}`;
  let clip = $(id);
  if (!clip) { clip = el('clipPath', { id, clipPathUnits: 'userSpaceOnUse' }, cv.querySelector('defs') || el('defs', {}, cv)); el('path', {}, clip); }
  clip.firstChild.setAttribute('d', `M${p(-far, 0)}L${p(far, 0)}L${p(far, far)}L${p(-far, far)}Z`); return { 'clip-path': `url(#${id})` };
}
// ---------- flatten: what is drawn becomes plain paths ----------
function flattenMirror() {
  finishPen(); if (!flattener.flatIcon(S.glyph)) { status('Shapes that were fused cannot be flattened. Turn off their fusion first.', true); return; }
  S.sel = []; S.iso = null; S.anchor = null; S.selectedAnchors = []; commit(); refresh(true); status('Mirror flattened: both halves are real shapes now.');
}
const flattenTargets = () => arrayTargets().map(topOf).filter(s => canFlatten(getNode(s)));
const separateCopies = node => stackOf(node).some(entry => entry.kind === 'array' && !entry.value.off) ? isStack(node) ? copiesIn(node) : node.array.kind === 'grid' ? node.array.count * (node.array.rows || 1) : node.array.count : 0;
function flattenNodes(nodes) {
  finishPen(); const made = []; let separate = 0;
  for (const node of nodes) {
    const s = locate(S.glyph, node); if (!s) continue; for (const own of ancestorsOf(s)) pinOrigin(own, core.rawBounds);
    if (itemMirror(node) && S.glyph.symmetry?.mirror) keepOut(node);
    const copies = separateCopies(node), layer = layerOf(s), parent = s.p.length ? getParent(s) : null, inList = !parent || parent === layer.node && listsItems(layer), { nodes: pieces, loops } = flattener.flat(node, !inList); if (!pieces.length) continue;
    if (parent) parent.children.splice(s.p.at(-1), 1, ...pieces); else layer.node = { op: 'union', children: pieces };
    if (inList) { flattener.separate(S.glyph, layer, loops); separate += copies; } made.push(...pieces);
  }
  if (!made.length) return;
  S.sel = made.map(node => locate(S.glyph, node)).filter(Boolean); S.iso = null; S.anchor = null; S.selectedAnchors = []; commit(); refresh(true); notice(separate ? `Array flattened. ${separate} separate shapes.` : 'Flattened to plain paths.');
}
const flattenSelection = () => flattenNodes(flattenTargets().map(getNode));
function symmetryTarget() {
  if ($('symScope').value === 'glyph') return S.glyph;
  const selected = primarySel();
  const node = selected && selected.p !== null && getNode(selected);
  return node?.children ? node : null;
}
function syncToggles() {
  $('proximityMergeBtn').setAttribute('aria-pressed', String(!!S.proximityMerge));
  const selection = primarySel();
  const cutter = !!selection?.p?.length && isCutter(getParent(selection), selection.p.at(-1));
  $('makeCutterBtn').setAttribute('aria-pressed', String(cutter));
  root.querySelectorAll('[data-snap]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.snap === S.snap)));
  const target = symmetryTarget();
  const sym = target?.symmetry || {};
  root.querySelectorAll('[data-mirror]').forEach(b => b.setAttribute('aria-pressed', String((sym.mirror || '').includes(b.dataset.mirror))));
  root.querySelectorAll('[data-rot]').forEach(b => b.setAttribute('aria-pressed', String((sym.rotate || 1) === +b.dataset.rot)));
  root.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', String(!!S.show[b.dataset.show])));
  const selectedStyle=primarySel(),localStyle=selectedStyle&&layerOf(selectedStyle);
  root.querySelectorAll('[data-cap]').forEach(b => b.setAttribute('aria-pressed', String((localStyle?.strokeCap??S.glyph.ends??S.rt.cap) === b.dataset.cap)));
  root.querySelectorAll('[data-join]').forEach(b => b.setAttribute('aria-pressed', String((localStyle?.strokeJoin??(S.glyph.corner?.all?joinOf(S.glyph.corner):S.rt.join)) === b.dataset.join)));
  root.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(S.tool === b.dataset.tool)));
  root.querySelectorAll('[data-hmode]').forEach(b => b.setAttribute('aria-pressed', String(S.hmode === b.dataset.hmode)));
  root.querySelectorAll('[data-palette="pen"]').forEach(b => b.setAttribute('aria-pressed', String(S.tool === 'pen')));
  $('hintBtn').setAttribute('aria-pressed', String(S.rt.hint)); $('rtlBtn').setAttribute('aria-pressed', String(S.rt.rtl));
  drawLayout?.sync();
}

// ---------- wiring ----------
decorate();
const pal = $('palette');
const palBtn = (k, parent) => { const b = document.createElement('button'); b.className = 'btn'; b.title = k === 'pen' ? 'Pen tool (P)' : 'Add ' + k; b.dataset.palette = k; b.innerHTML = `${uiIcon(k)}<span>${k}</span>`; b.onclick = () => {addShape(k);moreLbl.open=false;}; parent.appendChild(b); };
PRIMARY_TOOLS.forEach(k => palBtn(k, pal));
const moreLbl = document.createElement('details');moreLbl.className='more-forms';const moreSummary=document.createElement('summary');moreSummary.textContent='More forms';moreLbl.appendChild(moreSummary);pal.appendChild(moreLbl);
const more = document.createElement('div'); more.className = 'more'; moreLbl.appendChild(more);
MORE_TOOLS.forEach(k => palBtn(k, more));
listen(moreLbl,'toggle',()=>{if(!moreLbl.open)return;const bounds=moreSummary.getBoundingClientRect();more.style.left=Math.max(8,Math.min(bounds.left,window.innerWidth-Math.min(430,window.innerWidth-32)-8))+'px';more.style.top=Math.min(bounds.bottom+6,window.innerHeight-more.getBoundingClientRect().height-8)+'px';});
listen(moreLbl,'keydown',event=>{if(event.key==='Escape'){event.preventDefault();moreLbl.open=false;moreSummary.focus({preventScroll:true});}});
listen(document,'pointerdown',event=>{if(moreLbl.open && !moreLbl.contains(event.target))moreLbl.open=false;}, {capture:true});

root.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
root.querySelectorAll('[data-hmode]').forEach(b => b.onclick = () => { S.hmode = b.dataset.hmode; syncToggles(); renderSelection(); });
function updateAreaTool() {
  const button=$('areaSelectBtn'),name=areaLabels[S.areaMode];button.innerHTML=uiSVG(S.areaMode==='polygon'?'polygon-lasso':S.areaMode);button.setAttribute('aria-label',`${name} selection`);button.dataset.controlTooltip=`${name}: select ${S.areaScope}. Shift adds; Option/Alt subtracts.`;button.setAttribute('aria-description',`Select ${S.areaScope}`);
  root.querySelectorAll('[data-area-scope]').forEach(choice=>{choice.setAttribute('aria-checked',String(choice.dataset.areaScope===S.areaScope));choice.setAttribute('aria-label',`Select ${choice.dataset.areaScope}`);});
  root.querySelectorAll('[data-area-choice]').forEach(choice=>{choice.setAttribute('aria-checked',String(choice.dataset.areaChoice===S.areaMode));choice.setAttribute('aria-label',areaLabels[choice.dataset.areaChoice]);});
}
$('areaSelectBtn').onclick=()=>setTool('area');
$('areaSelectToggle').onclick=()=>{if(popup?.panel===$('areaSelectionMenu')){closePopup(true);return;}const button=$('areaSelectToggle'),bounds=button.getBoundingClientRect();openPopup($('areaSelectionMenu'),button,bounds.left,bounds.bottom+6,()=>button);};
root.querySelectorAll('[data-area-choice]').forEach(choice=>choice.onclick=()=>{S.areaMode=choice.dataset.areaChoice;try{localStorage.setItem('gw-area-mode',S.areaMode);}catch{}updateAreaTool();closePopup(true);setTool('area');});
root.querySelectorAll('[data-area-scope]').forEach(choice=>choice.onclick=()=>{S.areaScope=choice.dataset.areaScope;try{localStorage.setItem('gw-area-scope',S.areaScope);}catch{}updateAreaTool();closePopup(true);setTool('area');});
updateAreaTool();
$('ungroupBtn').onclick = ungroup; $('upBtn').onclick = () => move(-1); $('downBtn').onclick = () => move(1);
$('dupBtn').onclick = duplicate; $('delBtn').onclick = del; $('addLayerBtn').onclick = () => addLayer(true);
$('undoBtn').onclick = undo; $('redoBtn').onclick = redo;
$('isoExit').onclick = () => isoExit();
const snapButtons = [...root.querySelectorAll('[data-snap]')];
try {
  const saved = JSON.parse(localStorage.getItem('gw-snap-preferences') || 'null');
  if (saved && Array.isArray(saved.slots) && saved.slots.length === snapButtons.length && saved.slots.every(value => Number.isFinite(value) && value >= 0 && value <= 24) && Number.isFinite(saved.active)) {
    saved.slots.forEach((value, index) => { snapButtons[index].dataset.snap = value; snapButtons[index].textContent = value ? String(value) : 'off'; }); S.snap = saved.active;
  }
} catch {}
try { S.proximityMerge = localStorage.getItem('gw-proximity-merge') === 'true'; } catch {}
$('proximityMergeBtn').onclick = () => {
  S.proximityMerge = !S.proximityMerge;
  try { localStorage.setItem('gw-proximity-merge', String(S.proximityMerge)); } catch {}
  syncToggles();
  renderMergePreview();
  status(S.proximityMerge ? `Proximity merge on: drag an anchor within ${mergeDistance} screen pixels of its neighbor. Highlighted pairs merge on release; outer handles retained.` : 'Proximity merge off. Anchors remain separate when moved.');
};
const saveSnap = () => { try { localStorage.setItem('gw-snap-preferences', JSON.stringify({ slots: snapButtons.map(button => +button.dataset.snap), active: S.snap })); } catch {} };
snapButtons.forEach(button => button.onclick = event => {
  if (!event.altKey) { S.snap = +button.dataset.snap; saveSnap(); syncToggles(); renderInspector(); renderMeasurements(); return; }
  itemMenu.replaceChildren(); menuHeading('Define snap spacing');
  const label = document.createElement('label'); label.textContent = 'Snap spacing (units)';
  const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = '24'; input.step = 'any'; input.value = button.dataset.snap; input.setAttribute('aria-label', 'Custom snap spacing'); label.appendChild(input); itemMenu.appendChild(label);
  menuAction('Save snap spacing', 'anchor', () => {
    const value = +input.value;
    if (!Number.isFinite(value) || value < 0 || value > 24) { status('Snap spacing must be between 0 and 24 units.', true); return; }
    button.dataset.snap = value; button.textContent = value ? String(value) : 'off'; S.snap = value; saveSnap(); syncToggles(); renderInspector(); renderMeasurements(); status('Snap preference saved.');
  });
  const bounds = button.getBoundingClientRect(); openPopup(itemMenu, button, bounds.left, bounds.bottom, () => button); input.focus(); input.select();
});
root.querySelectorAll('[data-mirror]').forEach(b => b.onclick = () => {
  const target = symmetryTarget(); if (!target) { status('Select a group in the Layers tree first.', true); return; }
  toggleMirror(target, b.dataset.mirror);
});
function toggleMirror(target, k) {
  const sym = target.symmetry = target.symmetry || { mirror: null, rotate: 1 };
  const set = new Set((sym.mirror || '').split('').filter(Boolean));
  if (set.has(k)) set.delete(k); else set.add(k);
  setMirror(target, set.size === 2 ? 'xy' : set.size ? [...set][0] : null); commit(); refresh(true);
}
root.querySelectorAll('[data-rot]').forEach(b => b.onclick = () => { const target = symmetryTarget(); if (!target) { status('Select a group in the Layers tree first.', true); return; } target.symmetry ||= { mirror: null }; target.symmetry.rotate = +b.dataset.rot; commit(); refresh(true); });
$('symScope').onchange = syncToggles;
root.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { S.show[b.dataset.show] = !S.show[b.dataset.show];
  if (['anchorNumbers', 'anchorValues'].includes(b.dataset.show)) {
    try { localStorage.setItem('gw-anchor-labels', JSON.stringify({ anchorNumbers: S.show.anchorNumbers, anchorValues: S.show.anchorValues })); } catch {}
  }
  renderGrid(); renderCanvas(); syncToggles(); });
$('wRange').oninput = () => { S.rt.weight = +$('wRange').value; S.resolved=core.resolve(S.glyph,S.rt); renderCanvas(); renderPreviews(); };
function setIconThickness(value) {
  S.glyph.strokeOverride=value;
  if(S.glyph.insetConversion)S.glyph.insetConversion={...S.glyph.insetConversion,stroke:value,strokeBinding:'override'};
  if(S.glyph.setStyle)S.glyph.setStyle.thickness=value;
  S.rt.weight=value;commit();refresh(true);status('Icon thickness overrides the library; other library settings still apply.');
}
$('iconThicknessOverride').onchange=()=>{
  if($('iconThicknessOverride').checked)setIconThickness(strokeWeight(S.glyph));
  else {delete S.glyph.strokeOverride;if(S.glyph.insetConversion)S.glyph.insetConversion.strokeBinding='library';if(S.libraryProperties)S.glyph.setStyle=libraryStyle(S.glyph,tokenStyle(S.libraryProperties));else if(S.glyph.setStyle)S.glyph.setStyle.thickness=S.glyph.weight;S.rt.weight=strokeWeight(S.glyph);commit();refresh(true);status('Icon thickness follows the library.');}
};
$('iconThickness').oninput=()=>{const input=$('iconThickness');if(S.glyph.strokeOverride==null||!input.checkValidity()||!Number.isFinite(input.valueAsNumber))return;S.rt.weight=input.valueAsNumber;S.resolved=core.resolve(S.glyph,S.rt);renderCanvas();renderPreviews();};
$('iconThickness').onchange=()=>{const input=$('iconThickness');if(!input.checkValidity()||!Number.isFinite(input.valueAsNumber)){S.rt.weight=strokeWeight(S.glyph);input.value=S.rt.weight;refresh(false);return;}setIconThickness(input.valueAsNumber);};
$('wRange').onchange=()=>{if(S.glyph.strokeOverride!=null&&!guidedRepair?.active)setIconThickness(S.rt.weight);};
root.querySelectorAll('[data-cap]').forEach(b => b.onclick = () => { const selected=primarySel(),layer=selected&&layerOf(selected);if(layer?.strokeWidth!=null&&layer.paint!=='fill'){layer.strokeCap=b.dataset.cap;layer.endRounding=0;commit();refresh(true);return;} S.rt.cap = b.dataset.cap;if(S.glyph.ends){setIconEnds(S.glyph,S.rt.cap);commit();refresh(true);return;}if(guidedRepair?.active||S.glyph.strokeCap!=null){S.glyph.strokeCap=S.rt.cap;commit();} refresh(false); });
root.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { const selected=primarySel(),layer=selected&&layerOf(selected);if(layer?.strokeWidth!=null&&layer.paint!=='fill'){layer.strokeJoin=b.dataset.join;layer.rounding=0;commit();refresh(true);return;} S.rt.join = b.dataset.join;if(S.glyph.corner?.all){setIconCorner(S.glyph,core,{style:{miter:'sharp',round:'round',bevel:'chamfer'}[S.rt.join],size:S.glyph.corner.size});commit();refresh(true);return;}if(guidedRepair?.active||S.glyph.strokeJoin!=null){S.glyph.strokeJoin=S.rt.join;commit();} refresh(false); });
$('hintBtn').onclick = () => { S.rt.hint = !S.rt.hint; refresh(false); };
$('rtlBtn').onclick = () => { S.rt.rtl = !S.rt.rtl; refresh(false); };
const sw = () => { const st = $('pvGrid').style; st.setProperty('--sw-secondary-light', $('swSecL').value); st.setProperty('--sw-secondary-dark', $('swSecD').value); st.setProperty('--sw-accent-light', $('swAccL').value); st.setProperty('--sw-accent-dark', $('swAccD').value); };
['swSecL', 'swSecD', 'swAccL', 'swAccD'].forEach(id => $(id).oninput = sw);
mountAppearance({ root, listen, openPopup, closePopup, getPopup: () => popup, renderGrid, renderRulers });
$('drawingMode').onchange = () => { S.glyph.kind = $('drawingMode').value === 'app-icon' ? 'app-icon' : 'interface'; S.glyph.exportSize = S.glyph.kind === 'app-icon' ? 1024 : 24; commit(); refresh(true);
  if(S.glyph.kind==='app-icon'){const button=root.querySelector('.responsive-pane-controls [aria-controls="pane-left"]');if(button?.getAttribute('aria-expanded')!=='true')button?.click();requestAnimationFrame(()=>appStudio?.revealFill());}
};
$('exportSize').onchange = () => { S.glyph.exportSize = Math.max(16, Math.min(4096, Math.round(+$('exportSize').value || 24))); commit(); refresh(true); };
$('newBtn').onclick = () => {
  const g = TEMPLATES[$('tplSel').value](); let name = $('tplSel').value === 'blank' ? 'untitled' : g.name + '-copy'; let k = 1;
  while (idx(name) >= 0) name = name.replace(/-\d+$/, '') + '-' + (++k);
  g.name = name; g.provenance = 'hand-built'; ensureLayerNames(g); ORIG.set(name, clone(g)); S.lib.push(g); renderLibrary(); loadGlyph(S.lib.length - 1); storeCurrent(); status(`New glyph from ${$('tplSel').value} template.`);
};
function saveLibraryProperties() {
  try {localStorage.setItem('gw-library-properties',JSON.stringify(S.libraryProperties));appSync?.check();}catch(error){status(`Library properties could not be saved: ${error.message}`,true);}
}
try {S.libraryProperties=validateLibraryProperties(JSON.parse(localStorage.getItem('gw-library-properties') || 'null'));}catch {}
const tokenControls={thickness:['setThickness','setThicknessEnabled'],rounding:['setRounding','setRoundingEnabled'],endRounding:['setEndRounding','setEndRoundingEnabled']};
function renderLibraryTokens() {
  const properties=S.libraryProperties, source=properties?.source;
  const output=properties?.output || DEFAULT_OUTPUT;
  for(const [id,key] of [['libraryVariant','variant'],['libraryColorMode','colorMode'],['libraryFillColor','fillColor'],['libraryStrokeColor','strokeColor'],['libraryAccentColor','accentColor'],['libraryOutputProfile','profile']])$(id).value=output[key];
  $('libraryAccentToken').value=output.colorTokens?.accent || '--icon-accent';
  $('libraryUseColorTokens').checked=output.useColorTokens ?? false;$('libraryFillToken').value=output.colorTokens?.fill || '--icon-fill';$('libraryStrokeToken').value=output.colorTokens?.stroke || '--icon-stroke';
  $('libraryFamilyView').checked=output.familyView;$('libraryOutputSizes').value=output.sizes.join(', ');
  $('libraryOutputHint').textContent=output.profile==='menu-bar'?'Black template artwork, transparent background. Editable 18 / 36 px preset.': 'Vector artwork scales from the 24-unit drawing plane. PNG sizes are pixels.';
  $('libraryTokensTitle').textContent=source ? `Library tokens · ${source.name}` : 'Library tokens';
  $('libraryTokenSource').textContent=source ? 'Linked values · reselect the file to update' : 'Defined in this library';
  $('unlinkTokensBtn').disabled=!source;
  const tokens=source ? numberTokens(source.document) : {};
  for(const [key,field] of Object.entries(TOKEN_FIELDS)) {
    const [input,checkbox]=tokenControls[key],binding=properties?.bindings?.[key];
    $(input).disabled=!!binding;$(checkbox).disabled=!!binding;
    $(`${key}TokenRow`).hidden=!source;
    const select=$(`${key}Token`);
    const choices=['',...Object.keys(tokens).filter(name=>tokens[name]>=field.min && tokens[name]<=field.max)];
    if(JSON.stringify([...select.options].map(option=>option.value))!==JSON.stringify(choices)) {
      select.replaceChildren(...choices.map(name=>{const option=document.createElement('option');option.value=name;option.textContent=name || 'Define in library';return option;}));
    }
    select.value=binding || '';
  }
  const colored=!!Object.keys(libraryColors().colors).length;
  for(const key of Object.keys(COLOR_FIELDS)) {
    const id=`library${key[0].toUpperCase()}${key.slice(1)}`,select=$(`${id}Token`),binding=properties?.bindings?.[key];
    $(`${id}TokenRow`).hidden=!colored;$(id).disabled=!!binding;
    listColorTokens(select,[['','Custom color']],binding);select.value=binding ? `token:${binding}` : '';
  }
  renderTokenNotice();
}
/** the warning that this library's colors come from no design system */
function renderTokenNotice() {
  const source=S.libraryProperties?.source,none=!Object.keys(libraryColors().colors).length;
  $('tokenNotice').hidden=!none;
  if(none)$('tokenNoticeText').textContent=source ? `No color tokens in ${source.name}. Colors here are not tied to a design system.` : 'No design tokens. This library is not linked to an app’s tokens file, so its colors are not tied to a design system.';
}
/** fill a list with `first` ([value, text] pairs), then the color tokens; a name the file does not have stays listed */
function listColorTokens(select,first,token) {
  const names=Object.keys(libraryColors().colors),gone=token && !names.includes(token);
  const options=[...first,...(gone?[[`token:${token}`,`${token} (not in the tokens file)`]]:[]),...names.map(name=>[`token:${name}`,name])];
  if(JSON.stringify([...select.options].map(option=>[option.value,option.textContent]))!==JSON.stringify(options))select.replaceChildren(...options.map(([value,text])=>new Option(text,value)));
}
/** a layer's color: its role, a token or a custom value. False when the custom field has nothing to do. */
function layerColorChoice(parent,layer) {
  const {colors}=libraryColors();
  if(!Object.keys(colors).length && !layer.colorToken)return true;
  const select=field(parent,'color','',value=>{
    if(value==='role'){delete layer.color;delete layer.colorToken;}
    else if(value==='custom'){delete layer.colorToken;layer.color ||= '#000000';}
    else {const name=value.slice(6);layer.colorToken=name;if(Object.hasOwn(colors,name))layer.color=colors[name];}
  },{options:[],wide:true});
  select.setAttribute('aria-label','Layer color');
  listColorTokens(select,[['role','Color role'],['custom','Custom color']],layer.colorToken);
  select.value=layer.colorToken ? `token:${layer.colorToken}` : layer.color ? 'custom' : 'role';
  if(layer.color){const swatch=document.createElement('i');swatch.className='color-chip';swatch.style.background=layer.color;swatch.setAttribute('aria-hidden','true');select.before(swatch);select.parentElement.classList.add('has-chip');}
  return !!layer.color && !layer.colorToken;
}
function applyLibraryProperties(input) {
  const properties=validateLibraryProperties(input), style=tokenStyle(properties),before=clone(S.libraryProperties);
  S.libraryProperties=properties;saveLibraryProperties();
  const peers=S.lib.filter((glyph,i)=>i!==S.cur).map(clone);
  const apply=glyph=>{const copy=tokenColored({...glyph,setStyle:libraryStyle(glyph,style)});if(properties.output)copy.output=clone(properties.output);else delete copy.output;if(copy.solidReview)copy.solidReview={...copy.solidReview,stale:copy.solidReview.sourceSignature!==sourceSignature(copy,core)};return copy;};
  S.glyph=apply(S.glyph);S.lib=S.lib.map((glyph,i)=>i===S.cur?S.glyph:apply(glyph));
  if(S.lib.length)commit(peers,before);
  else {
    S.undo.push({kind:'library-properties',libraryProperties:before});if(S.undo.length>300)S.undo.shift();
    S.redo=[];lastSnap=JSON.stringify(S.glyph);saveHistory();updateHistoryBtns();
  }
  for(const glyph of S.lib)queueSave(glyph.name);
  S.rt.weight=strokeWeight(S.glyph);
  refresh(true);renderLibrary();status(`Library tokens applied to ${S.lib.length} icons.`);
}
function applyOutputSettings(profileChanged=false) {
  try {const previous=S.libraryProperties?.output || DEFAULT_OUTPUT,profile=$('libraryOutputProfile').value;
    const output=validateOutput({...previous,profile,variant:$('libraryVariant').value,familyView:$('libraryFamilyView').checked,colorMode:$('libraryColorMode').value,fillColor:$('libraryFillColor').value,strokeColor:$('libraryStrokeColor').value,accentColor:$('libraryAccentColor').value,useColorTokens:$('libraryUseColorTokens').checked,colorTokens:{fill:$('libraryFillToken').value.trim(),stroke:$('libraryStrokeToken').value.trim(),accent:$('libraryAccentToken').value.trim()},sizes:profileChanged?OUTPUT_PROFILES[profile].sizes:$('libraryOutputSizes').value.split(',').map(value=>Number(value.trim()))});
    applyLibraryProperties({...S.libraryProperties,values:tokenStyle(S.libraryProperties || {values:S.glyph.setStyle || {}}),output});
  }catch(error){renderLibraryTokens();status(error.message,true);}
}
for(const id of ['libraryVariant','libraryFamilyView','libraryColorMode','libraryFillColor','libraryStrokeColor','libraryAccentColor','libraryAccentToken','libraryOutputSizes','libraryUseColorTokens','libraryFillToken','libraryStrokeToken'])$(id).onchange=()=>applyOutputSettings();
$('libraryOutputProfile').onchange=()=>applyOutputSettings(true);
$('testSolidVariantsBtn').onclick=async()=>{
  const button=$('testSolidVariantsBtn');button.disabled=true;
  const sources=S.lib.filter(g=>g.name.endsWith('-outline') && (!librarySelection.size || librarySelection.has(g.name) || librarySelection.has(solidName(g.name)))).map(clone),results=new Map();
  try {for(let i=0;i<sources.length;i++){const source=sources[i];$('solidTestProgress').textContent=`Testing ${i+1} / ${sources.length}`;await new Promise(resolve=>requestAnimationFrame(resolve));const reference=S.lib[idx(solidName(source.name))];results.set(source.name,reference ? reviewSolid(source,reference,core) : {status:'needs-review',recipe:{edge:'outside',holes:'preserve'},reason:'No filled reference; inspect and approve manually.',sourceSignature:sourceSignature(source,core)});}
    const peers=[];let candidates=0;for(const [name,result] of results){const at=idx(name);if(at<0)continue;result.stale=result.sourceSignature!==sourceSignature(S.lib[at],core);if(result.status==='candidate'&&!result.stale)candidates++;if(at===S.cur)S.glyph.solidReview=result;else{peers.push(clone(S.lib[at]));S.lib[at]={...S.lib[at],solidReview:result};}}
    if(results.size){commit(peers);for(const name of results.keys())queueSave(name);renderLibrary();if(reviewingGroup)openGroupReview(reviewingGroup);}
    $('solidTestProgress').textContent=`${candidates} matched; ${results.size-candidates} need review. Originals retained.`;
  }catch(error){status(`Solid test: ${error.message}`,true);}finally{button.disabled=false;}
};
function applySetSettings() {
  if (penDraft) finishPen();
  const style = {
    thickness: $('setThicknessEnabled').checked ? Math.max(0.1, Math.min(8, +$('setThickness').value || 1.6)) : null,
    rounding: $('setRoundingEnabled').checked ? Math.max(0, Math.min(6, +$('setRounding').value || 0)) : 0,
    endRounding: $('setEndRoundingEnabled').checked ? Math.max(0, Math.min(6, +$('setEndRounding').value || 0)) : 0,
  };
  applyLibraryProperties({...S.libraryProperties,values:style});
}
for (const id of ['setThicknessEnabled', 'setRoundingEnabled', 'setThickness', 'setRounding', 'setEndRoundingEnabled', 'setEndRounding']) $(id).onchange = applySetSettings;
function applyOpticalCurve() {
  const input=$('opticalCurve');
  try {
    const curve=input.value.split(',').map(part=>{
      const match=part.trim().match(/^([^:]+):\s*(.+)$/);if(!match)throw Error('Invalid optical size curve');
      return [Number(match[1].trim()),Number(match[2].trim())];
    });
    const designspace=validateDesignspace({version:1,opticalSize:{reference:24,curve}});
    if(JSON.stringify(S.libraryProperties?.designspace)===JSON.stringify(designspace)){refresh(true);return;}
    applyLibraryProperties({...S.libraryProperties,values:tokenStyle(S.libraryProperties || {values:S.glyph.setStyle || {}}),designspace});
  }catch(error){const designspace=S.libraryProperties?.designspace;input.value=designspace?designspace.opticalSize.curve.map(([size,multiplier])=>`${String(size)}: ${String(multiplier)}`).join(', '):'';refresh(true);status(`Optical size curve: ${error.message}`,true);}
}
$('opticalSizeEnabled').onchange=()=>{
  if(!$('opticalSizeEnabled').checked&&!S.libraryProperties?.designspace){opticalPending=false;refresh(true);return;}
  if(!$('opticalSizeEnabled').checked){const properties={...S.libraryProperties,values:tokenStyle(S.libraryProperties || {values:S.glyph.setStyle || {}})};delete properties.designspace;applyLibraryProperties(properties);return;}
  if(!$('opticalCurve').value.trim()){opticalPending=true;$('opticalCurve').disabled=false;$('opticalCurve').focus();return;}
  applyOpticalCurve();
};
$('opticalCurve').onchange=()=>{if($('opticalSizeEnabled').checked)applyOpticalCurve();};
$('opticalCurve').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();if($('opticalSizeEnabled').checked)applyOpticalCurve();}};
for(const key of Object.keys(TOKEN_FIELDS))$(`${key}Token`).onchange=()=>{
  try {const properties=clone(S.libraryProperties);properties.bindings[key]=$(`${key}Token`).value;applyLibraryProperties(properties);}catch(error){refresh(true);status(error.message,true);}
};
$('libraryPropertiesMenuBtn').onclick=()=>{const button=$('libraryPropertiesMenuBtn'),bounds=button.getBoundingClientRect();if(popup?.panel===$('libraryPropertiesMenu'))closePopup(true);else openPopup($('libraryPropertiesMenu'),button,bounds.left,bounds.bottom+6,()=>button);};
for(const [key,name] of [['fillColor','fill'],['strokeColor','stroke'],['accentColor','accent']])$(`library${key[0].toUpperCase()}${key.slice(1)}Token`).onchange=event=>{
  try {
    const token=event.target.value.slice(6),properties=clone(S.libraryProperties),output=properties.output || clone(DEFAULT_OUTPUT);
    properties.bindings={...properties.bindings,[key]:token};
    if(token)output.colorTokens={...output.colorTokens,[name]:cssTokenName(token)};
    properties.output=output;applyLibraryProperties(properties);
  }catch(error){renderLibraryTokens();status(error.message,true);}
};
$('tokenNoticeBtn').onclick=()=>$('tokensFile').click();
$('linkTokensBtn').onclick=()=>{closePopup(true);$('tokensFile').click();};
$('tokensFile').onchange=async()=>{
  const file=$('tokensFile').files[0];if(!file)return;
  try {if(file.size>2*1024*1024)throw new Error('Tokens file exceeds 2 MB');const document=JSON.parse(await file.text());applyLibraryProperties(linkedLibraryProperties(document,file.name,S.libraryProperties || {values:S.glyph.setStyle || {}}));
    const {colors,skipped}=libraryColors(),count=Object.keys(colors).length,missing=missingColorTokens(S.lib,colors);
    if(count || skipped || missing.length)status([`Linked ${file.name}: ${count} color ${count===1?'token':'tokens'}`,skipped && `${skipped} skipped (transparent, not sRGB, or a broken reference)`,missing.length && `icons keep their last color for ${missing.slice(0,3).join(', ')}${missing.length>3?` and ${missing.length-3} more`:''}, not in this file`].filter(Boolean).join(' · '));}
  catch(error){status(`Tokens: ${error.message}`,true);}finally{$('tokensFile').value='';}
};
$('unlinkTokensBtn').onclick=()=>{closePopup(true);applyLibraryProperties({...S.libraryProperties,source:null,values:tokenStyle(S.libraryProperties),bindings:{}});};
$('exportTokensBtn').onclick=()=>{closePopup(true);const properties=S.libraryProperties || {values:S.glyph.setStyle || {}};const values=tokenStyle(properties);const document=properties.source?.document || {icon:{thickness:{$type:'number',$value:values.thickness ?? S.glyph.weight ?? 1.2},cornerRadius:{$type:'number',$value:values.rounding},endRadius:{$type:'number',$value:values.endRounding}}};downloadBlob(properties.source?.name || 'iconerd.tokens.json',new Blob([JSON.stringify(document,null,2)],{type:'application/json'}));};
$('iconDescription').onchange = () => { S.glyph.description = $('iconDescription').value.trim(); commit(); applyLibFilter(); };
$('iconAliases').onchange = () => { S.glyph.aliases = [...new Set($('iconAliases').value.split(',').map(term => term.trim()).filter(Boolean))]; commit(); applyLibFilter(); };
$('iconGroup').onchange = () => { S.glyph.group = $('iconGroup').value.split('/').map(part=>part.trim()).filter(Boolean).join('/'); S.glyph.groupSource='manual'; commit(); renderLibrary(); };
$('iconTags').onchange = () => { S.glyph.tags = [...new Set($('iconTags').value.split(',').map(term=>term.trim()).filter(Boolean))]; commit(); applyLibFilter(); };
for (const id of ['exportStructure','exportRoot','exportSVGs','exportPNGs']) {
  try { const saved=localStorage.getItem(`gw-${id}`); if(saved!=null) { if(['exportSVGs','exportPNGs'].includes(id))$(id).checked=saved==='true';else $(id).value=saved; } } catch {}
  $(id).onchange=()=>{try{localStorage.setItem(`gw-${id}`,['exportSVGs','exportPNGs'].includes(id)?String($(id).checked):$(id).value);}catch{}};
}
const io = $('ioText');
$('expJson').onclick = () => { if (penDraft) finishPen(); io.value = JSON.stringify(libraryDocument([S.glyph], 'one', ORIG, S.components,S.libraryProperties), null, 2); status('Editable JSON and reset original in the box — Copy, or edit and Import.'); };
$('expSvg').onclick = () => {try{io.value=core.toSVG(outputGlyph(),{size:outputSize()});status('Runtime SVG at the library output variant.');}catch(error){status(error.message,true);}};
$('expBaked').onclick = () => {try{io.value=bakedSVG(true);status('Baked SVG at the library output variant.');}catch(error){status(error.message,true);}};
$('copyBtn').onclick = async () => {
  if (!io.value) $('expJson').onclick();
  try { await navigator.clipboard.writeText(io.value); status('Copied to clipboard.'); }
  catch (e) { io.focus(); io.select(); status('Clipboard blocked here — text is selected, press ⌘C.'); }
};
$('importBtn').onclick = () => { closeExportSheet(); requestLibraryImport(io.value, 'pasted JSON'); };
const outputSize=()=>{const output=S.libraryProperties?.output;return output ? (output.profile==='custom'?output.sizes.at(-1):OUTPUT_PROFILES[output.profile].size) : S.glyph.exportSize || 24;};
const outputGlyph=(size=outputSize())=>{const output=S.libraryProperties?.output,designspace=S.libraryProperties?.designspace,evaluate=designspace?glyph=>atSize(glyph,designspace,pointSize(output?.profile,size)):undefined;return variantGlyphs([standing(S.glyph)],S.lib.map(standing),core,output,{evaluate})[0];};
const bakedSVG = (useColorTokens=false) => {const glyph=outputGlyph();return core.toSVG(glyph, { mode: 'baked', weight:S.libraryProperties?.designspace?strokeWeight(glyph):S.rt.weight, cap: S.rt.cap, join: S.rt.join,size:outputSize(),useColorTokens });};
$('downloadSvg').onclick = () => {try{if (penDraft) finishPen();const glyph=outputGlyph();downloadBlob(`${glyph.name.replace(/[^a-z0-9_-]+/gi,'-')}.svg`, new Blob([bakedSVG(true)], { type: 'image/svg+xml' })); closeExportSheet(); status('Downloaded SVG.');}catch(error){status(error.message,true);} };
$('downloadPng').onclick = async () => {
  if (penDraft) finishPen();
  try { const size = outputSize(); downloadBlob(`${outputGlyph().name.replace(/[^a-z0-9_-]+/gi,'-')}-${size}.png`, await svgToPNG(bakedSVG(), size)); closeExportSheet(); status(`Downloaded ${size} × ${size} PNG.`); }
  catch (error) { status(error.message, true); }
};
async function exportLibrary(scope) {
  if (penDraft) finishPen();
  const glyphs = scope === 'one' ? [S.glyph] : scope === 'edited' ? S.lib.filter(isEdited) : S.lib;
  if (!glyphs.length) { status('No glyphs to export.', true); return; }
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
  try {
    const output=S.libraryProperties?.output,designspace=S.libraryProperties?.designspace,still=S.lib.map(standing),renderGlyphs=variantGlyphs(glyphs.map(standing),still,core,output),outputAt=size=>output ? (output.profile==='custom'?size:pointSize(output.profile,size)) : size;
    const svgForGlyph=glyph=>core.toSVG(glyph,{mode:'baked',weight:strokeWeight(glyph),size:output ? (output.profile==='custom'?output.sizes.at(-1):OUTPUT_PROFILES[output.profile].size) : glyph.exportSize || 24,useColorTokens:true});
    const variantCache=new Map(),sizeSVG=designspace?(glyph,size)=>{const source=glyph.generatedFrom?still.find(candidate=>candidate.name===glyph.generatedFrom)||glyph:glyph,evaluate=candidate=>atSize(candidate,designspace,outputAt(size)),key=`${source.name}\u0000${size}`;if(!variantCache.has(key))variantCache.set(key,variantGlyphs([source],still,core,output,{evaluate}));const evaluated=variantCache.get(key).find(candidate=>candidate.name===glyph.name),rendered=evaluated||evaluate(source);return core.toSVG(rendered,{mode:'baked',weight:strokeWeight(rendered),size,useColorTokens:true});}:undefined;
    const data = await libraryZIP(libraryDocument(glyphs, scope, ORIG, S.components,S.libraryProperties), svgForGlyph, { structure: $('exportStructure').value, root: $('exportRoot').value, includeSVG: $('exportSVGs').checked,renderGlyphs,includePNG:$('exportPNGs').checked,sizeSVG,rasterize:async(svg,size)=>new Uint8Array(await (await svgToPNG(svg.replace(/var\(--[\w-]+,\s*(#[0-9a-f]{6})\)/gi,'$1'),size)).arrayBuffer()) });
    downloadBlob(`glyph-library-${scope}-${stamp}.zip`, new Blob([data], { type: 'application/zip' }));
    closeExportSheet();
  } catch (error) { status(`Export: ${error.message}`, true); return; }
  status(`Exported ${glyphs.length} glyph${glyphs.length === 1 ? '' : 's'}.`);
}
let pendingImport = null;
function requestLibraryImport(text, fileName) {
  try {
    const data=JSON.parse(text);
    $('importCleanupChoices').hidden=true;
    if(data?.format==='iconerd-solid-review'){
      if(data.version!==1 || !Array.isArray(data.entries) || data.entries.length>10000)throw new Error('Invalid solid report');const names=new Set();
      for(const entry of data.entries){if(typeof entry.name!=='string' || names.has(entry.name))throw new Error('Invalid or duplicate solid entry');names.add(entry.name);normalizeGlyph({name:entry.name,layers:[{id:'check',node:{shape:'circle',r:1}}],solidReview:entry});}
      pendingImport={solidReport:data};$('importSummary').textContent=`${fileName}: ${data.entries.length} solid comparisons. Attach review results; preserve drawings and references.`;$('importReplace').closest('label').hidden=true;$('importTokensRow').hidden=true;$('confirmImportBtn').textContent='Attach solid results';$('importDialog').showModal();return;
    }
    if(data?.format==='glyph-workbench-reconstruction'){
      if(data.version!==1 || !Array.isArray(data.entries) || data.entries.length>10000)throw new Error('Invalid reconstruction report');
      const names=new Set();
      for(const entry of data.entries){if(typeof entry.name!=='string' || names.has(entry.name) || !['candidate','needs-review','existing'].includes(entry.status) || typeof entry.sourceSignature!=='string')throw new Error('Invalid or duplicate reconstruction entry');names.add(entry.name);if(entry.candidate){entry.candidate=normalizeGlyph(entry.candidate);if(core.resolve(entry.candidate).some(layer=>layer.error))throw new Error('Invalid reconstruction geometry');}}
      pendingImport={report:data};$('importSummary').textContent=`${fileName}: ${data.entries.length} reconstruction results. Attach review flags and candidates; current drawings stay intact.`;$('importReplace').closest('label').hidden=true;$('confirmImportBtn').textContent='Attach review results';$('importDialog').showModal();return;
    }
    $('importReplace').closest('label').hidden=false;
    $('importCleanupChoices').hidden=false;$('importOnly').checked=true;$('importCleanup').checked=false;
    const archive = parseLibraryArchive(text);
    $('importTokensRow').hidden=!archive.libraryProperties;$('importLibraryTokens').checked=false;
    for (const glyph of [...archive.glyphs, ...archive.originals.values()]) {
      const errors = core.resolve(glyph).filter(layer => layer.error);
      if (errors.length) throw new Error(`${glyph.name}: ${errors[0].error}`);
    }
    const matches = archive.glyphs.filter(glyph => idx(glyph.name) >= 0).length;
    pendingImport = { text, fileName };
    $('importSummary').textContent = `${fileName}: ${archive.glyphs.length} icon${archive.glyphs.length === 1 ? '' : 's'}, ${matches} matching existing name${matches === 1 ? '' : 's'}.`;
    $('importReplace').checked = data?.scope==='all' || archive.glyphs.length>1;
    $('importLibraryTokens').checked = $('importReplace').checked && !!archive.libraryProperties;
    $('confirmImportBtn').textContent = $('importReplace').checked ? 'Replace library' : 'Add icons';
    $('importDialog').showModal();
    $('importReplace').focus();
  } catch (error) { status(`Import: ${error.message}`, true); }
}
const importActionLabel=()=>{const cleanup=$('importCleanup').checked; $('confirmImportBtn').textContent=$('importReplace').checked?(cleanup?'Replace and clean up':'Replace library'):(cleanup?'Add and clean up':'Add icons');};
$('importReplace').onchange=importActionLabel;$('importOnly').onchange=importActionLabel;$('importCleanup').onchange=importActionLabel;
$('cancelImportBtn').onclick = () => $('importDialog').close();
listen($('importDialog'), 'close', () => { pendingImport = null; });
$('confirmImportBtn').onclick = async () => {
  if (!pendingImport) return;
  const { text, fileName, report,solidReport } = pendingImport, mode = $('importReplace').checked ? 'replace' : 'add', useTokens=$('importLibraryTokens').checked, cleanup=$('importCleanup').checked && !$('importCleanupChoices').hidden;
  pendingImport = null;
  $('importDialog').close();
  if(solidReport){const peers=[];let count=0;for(const entry of solidReport.entries){const at=idx(entry.name);if(at<0)continue;const result={...clone(entry),stale:entry.sourceSignature!==sourceSignature(S.lib[at],core)};if(at===S.cur)S.glyph.solidReview=result;else{peers.push(clone(S.lib[at]));S.lib[at]={...S.lib[at],solidReview:result};}count++;}if(count){commit(peers);for(const glyph of S.lib)if(glyph.solidReview)queueSave(glyph.name);renderLibrary();await flushSaves();}status(`Attached ${count} solid results. Drawings and references retained.`);}
  else if(report)await attachReconstructionReport(report);else {root.inert=true;try{const result=await importLibraryText(text,fileName,mode,useTokens,cleanup);if(result?.cleanup?.pending){librarySelection.clear();for(const name of result.names)if(S.lib[idx(name)]?.variantFamily?.status==='needs-review')librarySelection.add(name);root.inert=false;await insetReview.open();}}catch(error){status(`Import: ${error.message}`,true);}finally{root.inert=false;}}
};
async function importLibraryText(text, fileName, mode = 'add', useTokens = false, cleanup = false) {
  if(guidedRepair?.active)throw Error('Save or discard the repair before importing a library.');
  let result, archive, cleanupResult, rawVersion;
  try {
    archive = parseLibraryArchive(text);
    const { glyphs } = archive;
    // Evaluate before touching the current library: bad geometry cannot leave a partial import.
    for (const glyph of [...glyphs, ...archive.originals.values()]) {
      const errors = core.resolve(glyph).filter(layer => layer.error);
      if (errors.length) throw new Error(`${glyph.name}: ${errors[0].error}`);
    }
    if (penDraft) finishPen();
    if (archive.components.size) projectComponents(glyphs,archive.components,core);
    const ids=remapSharedForms(glyphs,()=>crypto.randomUUID());
    for(const original of archive.originals.values())for(const {node} of formsIn(original))if(node.component && ids.has(node.component.id))node.component.id=ids.get(node.component.id);
    if(cleanup){
      rawVersion={id:`version-${crypto.randomUUID()}`,name:`Untouched import ${fileName || 'icons'}`,createdAt:Date.now(),current:glyphs[0]?.name,document:libraryDocument(glyphs,'all',archive.originals,collectComponents(glyphs,core),archive.libraryProperties)};
      const chosenProperties=useTokens?archive.libraryProperties:mode==='add'?S.libraryProperties:null;
      cleanupResult=cleanImportedLibrary({...archive,libraryProperties:chosenProperties});
      archive={...archive,...cleanupResult};
      if(mode==='add'&&!useTokens&&S.libraryProperties)archive.libraryProperties=clone(S.libraryProperties);
    }
    result = mergeLibrary(mode==='replace' ? [] : S.lib, archive.glyphs, mode==='replace' ? 'add' : mode);
  } catch (error) { status(`Import: ${error.message}`, true); return null; }
  if(cleanup){
    try{
      const originals=mode==='add'?new Map(ORIG):new Map();
      result.names.forEach((name,i)=>{const source=archive.glyphs[i];originals.set(name,{...clone(archive.originals.get(source.name)||source),name});});
      const style=tokenStyle(archive.libraryProperties);
      const imported=new Set(result.names),{colors}=colorTokens(archive.libraryProperties.source?.document);
      let library=result.library.map(g=>{if(!imported.has(g.name))return g;const copy={...applyTokenColors(g,colors)};if(g.kind==='app-icon')return copy;if(useTokens||(mode==='add'&&S.libraryProperties))copy.setStyle=libraryStyle(g,style);if(archive.libraryProperties.output)copy.output=clone(archive.libraryProperties.output);else delete copy.output;return copy;});
      library=library.map(g=>imported.has(g.name)?auditDerivedFills([g],core)[0]:g);
      const fillProblems=library.filter(g=>imported.has(g.name)&&g.variantFamily?.status==='ready'&&g.solidReview?.status==='needs-review').length;
      const document=libraryDocument(library,'all',originals,collectComponents(library,core),archive.libraryProperties);
      await restoreLibraryVersion({name:fileName || 'Cleaned import',current:result.names[0],document},{checkpointName:`Before importing and cleaning ${fileName || 'icons'}`,retainedVersions:[rawVersion],replacesLibrary:mode==='replace',message:`Imported and cleaned: ${cleanupResult.paired} pairs consolidated; ${cleanupResult.outlined} editable outlines; ${cleanupResult.pending} need reconstruction; ${fillProblems} generated fills need review. Untouched import retained in Library versions.`});
      return {...result,cleanup:cleanupResult};
    }catch(error){status(`Import cleanup: ${error.message}`,true);return null;}
  }
  if (mode==='replace') {
    const removed=S.lib.length;
    try {
      const document=libraryDocument(archive.glyphs,'all',archive.originals,collectComponents(archive.glyphs,core),useTokens ? archive.libraryProperties : null);
      await restoreLibraryVersion({name:fileName || 'Imported library',current:result.names[0],document}, {
        checkpointName:`Before replacing library with ${fileName || 'icons'}`,
        message:`Replaced library with ${result.added} icons from ${fileName || 'JSON'}; ${removed} previous icons retained in Library versions.`});
      return {...result,removed};
    } catch(error) { status(`Import: ${error.message}`,true);return null; }
  }
  if (penDraft) finishPen();
  const current = S.glyph.name;
  try { await saveLibraryVersion(`Before importing ${fileName || 'icons'}`); } catch(error) { status(error.message,true); return null; }
  S.lib = result.library; S.lib.forEach(core.settleMirror);
  if(useTokens && archive.libraryProperties){S.libraryProperties=archive.libraryProperties;saveLibraryProperties();}
  if(S.libraryProperties) {
    const style=tokenStyle(S.libraryProperties);
    S.lib=S.lib.map(glyph=>{if(!useTokens && !result.names.includes(glyph.name))return glyph;const copy=tokenColored({...glyph,setStyle:libraryStyle(glyph,style)});if(S.libraryProperties.output)copy.output=clone(S.libraryProperties.output);else delete copy.output;return copy;});
    if(useTokens)for(const glyph of S.lib)queueSave(glyph.name);
  }
  if(!S.libraryProperties)for(const glyph of S.lib)if(result.names.includes(glyph.name))delete glyph.output;
  S.undo=[];S.redo=[];S.iconHistories={};saveHistory();
  result.names.forEach((name, index) => { const source = archive.glyphs[index]; ORIG.set(name, { ...clone(archive.originals.get(source.name) || source), name }); });
  for (const name of result.names) queueSave(name);
  await flushSaves();
  renderLibrary();
  loadGlyph(Math.max(0, idx(result.names.length === 1 ? result.names[0] : current)));
  status(`Imported ${fileName || 'JSON'}: ${result.added} added, ${result.replaced} overwritten${result.renamed ? ` (${result.renamed} renamed to keep existing icons)` : ''}.`);
  return { added: result.added, replaced: result.replaced, renamed: result.renamed, names: result.names };
}
$('expOne').onclick = () => exportLibrary('one');
$('expEdited').onclick = () => exportLibrary('edited');
$('expAll').onclick = () => exportLibrary('all');
$('impFileBtn').onclick = () => $('impFile').click();
$('impFile').onchange = async () => { const f = $('impFile').files[0]; if (!f) return; try { const bytes = new Uint8Array(await f.arrayBuffer()); const text = /\.zip$/i.test(f.name) || (bytes[0] === 80 && bytes[1] === 75) ? readLibraryZIP(bytes) : new TextDecoder().decode(bytes); requestLibraryImport(text, f.name); } catch (error) { status(`Import: ${error.message}`, true); } finally { $('impFile').value = ''; } };
$('revertBtn').onclick = revert;
$('toggleRedrawReferenceBtn').onclick = () => {
  const reference = S.glyph.redrawReference; if (!reference) return;
  if (reference.hidden) delete reference.hidden; else reference.hidden = true;
  commit(); refresh(true);
};
$('deleteRedrawReferenceBtn').onclick = () => {
  if (!S.glyph.redrawReference) return;
  delete S.glyph.redrawReference; commit(); refresh(true);
};
$('makeCutterBtn').onclick = cutterAction;
$('libSearch').oninput = applyLibFilter;
$('libFilter').onchange = () => { applyLibFilter(); try { localStorage.setItem('gw-lib-filter', $('libFilter').value); } catch (e) {} };
try { const f = localStorage.getItem('gw-lib-filter'); if (f && [...$('libFilter').options].some(o => o.value === f)) $('libFilter').value = f; } catch (e) {}
$('libSearchIcon').innerHTML = uiIcon('search-outline');
listen(document, 'keydown', e => {
  if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
  if(root.inert||guidedRepair?.busy){e.preventDefault();return;}
  const t = e.target;
  // Dialogs own their keys. In particular, do not turn Delete, tool keys,
  // arrows, or Undo into canvas edits while a modal is open; native Escape
  // still reaches the dialog's cancel handler.
  if (document.querySelector('dialog[open]')) return;
  const inLibraryPlace = !$('libraryPlace').hidden;
  if (inLibraryPlace && e.key === 'Escape' && t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
    e.preventDefault(); t.blur(); return;
  }
  if (inLibraryPlace && e.key === 'Escape' && !document.querySelector('dialog[open]') && !popup) {
    e.preventDefault(); setPlace('icon'); $('placeLibrary').focus({preventScroll:true}); return;
  }
  if(reviewingDeleted && (groupReview.contains(t) || t===document.body)){
    if(e.key==='Escape'){e.preventDefault();closeDeletedReview();return;}
    if((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='a'){e.preventDefault();selectAllDeleted();return;}
    return;
  }
  if (drawLayout?.pasting) { drawLayout.key(e); return; }
  if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
  if (drawLayout?.on && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && S.sel.length && (t === cv || t?.closest?.('#canvas'))) { e.preventDefault(); copyIcon(S.glyph, true); notice(`Copied ${copiedIcon.layers.length} ${copiedIcon.layers.length === 1 ? 'layer' : 'layers'}.`); refresh(true); return; }
  if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openGestureSheet(); return; }
  const key = shortcutFromEvent(e), action = Object.keys(shortcuts).find(action => shortcuts[action] === key);
  if (action === 'libraryPlace') { e.preventDefault(); if (!document.querySelector('dialog[open], .floating-panel:not([hidden])')) setPlace(inLibraryPlace ? 'icon' : 'library'); return; }
  if (action === 'exportSheet') { e.preventDefault(); if (!document.querySelector('dialog[open], .floating-panel:not([hidden])')) openExportSheet(); return; }
  const mod = e.metaKey || e.ctrlKey;
  if(t?.closest?.('#lib')) {
    if(e.key === 'Delete' || e.key === 'Backspace'){e.preventDefault();deleteLibraryIcons();return;}
    if(mod && e.key.toLowerCase()==='a'){e.preventDefault();$('selectShownIconsBtn').click();return;}
    if(e.key === 'Escape'){e.preventDefault();$('clearIconSelectionBtn').click();return;}
  }
  if (inLibraryPlace && action) {
    e.preventDefault();
    if (action === 'undo') undo();
    else if (action === 'redo') redo();
    return;
  }
  if (inLibraryPlace && !['Tab', 'Enter', ' '].includes(e.key)) { e.preventDefault(); return; }
  if (penDraft && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); finishPen(); setTool('select'); return; }
  if(areaPolygon && (e.key==='Enter' || e.key==='Escape')){e.preventDefault();if(e.key==='Enter')finishAreaPolygon();else {areaPolygon=null;$('anchorMarquee')?.remove();status('Polygon selection cancelled.');}return;}
  if (e.key === 'Escape' && drag?.kind === 'area-selection') {
    e.preventDefault(); drag = null; $('anchorMarquee')?.remove(); refresh(true);
    status('Selection gesture cancelled.'); return;
  }
  if (action) {
    e.preventDefault();
    if (['select', 'direct', 'pen'].includes(action)) setTool(action);
    else if (action === 'undo') undo(); else if (action === 'redo') redo();
    else if (action === 'duplicate') duplicate(); else if (action === 'group') group('union'); else if (action === 'ungroup') ungroup();
    else if (action === 'delete') { if (!deleteAnchor()) del(); }
    else if (action === 'selectAll') { if(S.tool==='direct' || S.tool==='area' && S.areaScope==='anchors')selectAllAnchors();else { S.sel = S.glyph.layers.filter(layer => layer.visible !== false).map(layer => ({ l: S.glyph.layers.indexOf(layer), p: [] })); S.anchor = null; S.selectedAnchors=[];refresh(true); } }
    else if (action === 'handles') { S.hmode = S.hmode === 'transform' ? 'shape' : 'transform'; syncToggles(); renderSelection(); }
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    if (!S.sel.length && !S.selectedAnchors.length && !S.sourceAnchor && isoExit()) return;
    S.sel = []; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null;
    refresh(true); status('Selection cleared.'); return;
  }
  if (e.defaultPrevented || (drawLayout?.on ? drawLayout.covered : document.activeElement === document.body)) return; // page-level Select All/Escape must not turn navigation arrows into nudges
  const step = (drawLayout?.on ? drawLayout.nudge : S.snap || 0.1) * (e.shiftKey ? 10 : 1);
  const dirs = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (dirs[e.key] && t && t.getAttribute && t.getAttribute('role') === 'treeitem' && !S.sel.some(s => s.p !== null)) return;
  const before = S.undo.at(-1); if (dirs[e.key] && !mod && !e.altKey && !drag && nudge(...dirs[e.key])) { e.preventDefault(); joinNudges(e.repeat, before); }
});
// ---------- iPad draw layout: the actions behind its controls ----------
const layerWeight = layer => layer.paint === 'fill' ? null : layer.strokeWidth ?? strokeWeight(S.glyph);
const pickedLayer = () => { const s = primarySel(), layer = s && S.glyph.layers[s.l]; return layer && (s.p === null || getNode(s)) ? layer : null; };
/** the objects an action is for, by layer: the selected ones, or every visible one when nothing is selected */
function targetObjects() {
  const out = new Map();
  if (!pickedLayer()) { for (const layer of S.glyph.layers) if (layer.visible !== false) out.set(layer, itemsOf(layer)); return out; }
  for (const s of S.sel) {
    const layer = S.glyph.layers[s.l]; if (!layer?.node) continue;
    const items = s.p?.length ? [getNode({ l: s.l, p: objectPath(layer, s.p) })] : itemsOf(layer);
    out.set(layer, [...new Set([...(out.get(layer) || []), ...items])]);
  }
  return out;
}
/** changes layers through change(layer, items) => true, giving objects their own layer where needed; the selection follows them */
function changeObjects(change, live = false) {
  const targets = targetObjects(), before = clone(S.glyph);
  const picked = S.sel.map(s => ({ s, layer: S.glyph.layers[s.l], node: getNode(s), items: s.p?.length ? null : itemsOf(S.glyph.layers[s.l]) })), anchors = S.selectedAnchors.map(a => ({ node: getNode(a.selection), index: a.index })), edges = chosenEdges().map(a => ({ node: getNode(a.selection), index: a.index }));
  let changed = false;
  for (const [layer, items] of targets) if (items.length && change(layer, items)) changed = true;
  if (!changed) return false;
  if (S.glyph.layers.length > 128) { S.glyph = before; refresh(true); status('This icon has too many layers to give a shape its own.', true); return true; }
  // A whole layer that was divided stays selected as the items it had.
  S.sel = picked.flatMap(({ s, layer, node, items }) => !items ? locate(S.glyph, node) : items.every(item => itemsOf(layer).includes(item)) ? { ...s, l: S.glyph.layers.indexOf(layer) } : items.map(item => locate(S.glyph, item))).filter(Boolean);
  [S.selectedAnchors, S.edges] = [anchors, edges].map(list => list.map(({ node, index }) => ({ selection: locate(S.glyph, node), index })).filter(a => a.selection));
  if (live) refresh(false); else { commit(); refresh(true); } return true;
}
/** true when an object encloses an area, on its own or together with its mirrored half */
const encloses = (layer, item) => core.resolve({ ...S.glyph, layers: [{ ...layer, node: listsItems(layer) ? { ...layer.node, children: [item] } : item }] }, S.rt)[0].d.includes('Z');
const isSolid = () => { const layer = pickedLayer(); return (layer ? [layer] : S.glyph.layers.filter(l => l.visible !== false)).some(l => l.node && (l.paint || 'stroke') !== 'stroke'); };
function toggleSolid() {
  const solid = isSolid(), scoped = !!pickedLayer();
  const changed = changeObjects((layer, items) => {
    const paint = layer.paint || 'stroke';
    if (solid === (paint === 'stroke')) return false;
    const chosen = solid ? items : items.filter(item => encloses(layer, item)); if (!chosen.length) return false;
    // An outline keeps its outer edge as a solid, so it is filled and stroked. Artwork that was fill only goes back to that.
    for (const own of ownLayers(S.glyph, layer, chosen, core.rawBounds)) {
      (solid ? outlined : filled)(own);
    }
    return true;
  });
  if (!changed) status(scoped ? 'Only a closed shape can be solid.' : 'There is no closed shape to fill yet.', true);
}
/** what Align moves, by tool: the selected edges, anchors or whole objects, each with its box on the canvas */
function alignItems() {
  const around = points => ({ x0: Math.min(...points.map(p => p.x)), y0: Math.min(...points.map(p => p.y)), x1: Math.max(...points.map(p => p.x)), y1: Math.max(...points.map(p => p.y)) }), edges = chosenEdges();
  if (edges.length) return edges.map(({ selection, index }) => { const { a, b } = edgeLine(edgeNow({ selection, index })); return { box: around([a, b]), anchors: edgeEnds(getNode(selection), index).map(i => ({ selection, index: i })) }; });
  if ((S.tool === 'direct' || S.tool === 'area' && S.areaScope === 'anchors') && S.selectedAnchors.length) return S.selectedAnchors.filter(({ selection, index }) => getNodeOrNull(selection)?.pts?.[index]).map(anchor => ({ box: around([ap(fullMatrix(anchor.selection), getNode(anchor.selection).pts[anchor.index])]), anchors: [anchor] }));
  const picked = S.sel.flatMap(s => s.p !== null ? [s] : itemsOf(S.glyph.layers[s.l]).map((_, i) => ({ l: s.l, p: listsItems(S.glyph.layers[s.l]) ? [i] : [] })));
  return picked.filter((s, i) => !picked.some((other, k) => k !== i && other.l === s.l && other.p.length < s.p.length && prefixOf(other.p, s.p))).flatMap(s => {
    const all = formCache.filter(f => f.fm && f.l === s.l && prefixOf(s.p, f.p)).flatMap(f => [...(f.fm.closed ? [f.fm.closed] : []), ...f.fm.open]).map(item => item.bounds).filter(b => b && (b.width || b.height || b.x || b.y));
    return all.length ? [{ box: around(all.flatMap(b => [{ x: b.left, y: b.top }, { x: b.right, y: b.bottom }])), s }] : [];
  });
}
/** aligns or distributes them as one undo step; false when nothing moved */
function alignSelection(way, options) {
  const items = alignItems(), moves = items.length ? alignMoves(items.map(item => item.box), way, { ...options, frame: { x0: 0, y0: 0, x1: 24, y1: 24 } }) : null; if (!moves?.some(({ dx, dy }) => dx || dy)) return false;
  for (const { anchors = [] } of items) for (const { selection } of anchors) for (const own of [...ancestorsOf(selection), getNode(selection)]) pinOrigin(own, core.rawBounds);
  const done = new Set();
  items.forEach(({ s, anchors }, k) => {
    const { dx, dy } = moves[k]; if (!dx && !dy) return; if (s) { translateSel(s, dx, dy, items.length > 1); return; }
    for (const { selection, index } of anchors) { const key = `${treeKey(selection)}:${index}`; if (done.has(key)) continue; done.add(key); const point = getNode(selection).pts[index], by = apv(inv(fullMatrix(selection)), { x: dx, y: dy }); point.x = r4(point.x + by.x); point.y = r4(point.y + by.y); }
  });
  commit(); refresh(true); return true;
}
/** the shapes that are selected, whole or by their points or edges; a layer stands for its shapes */
function chosenShapes() {
  const own = S.selectedAnchors.length ? S.selectedAnchors : chosenEdges(), chosen = own.length ? own.map(({ selection }) => selection) : S.sel.flatMap(s => s.p !== null ? [s] : itemsOf(layerOf(s)).map((_, i) => ({ l: s.l, p: listsItems(layerOf(s)) ? [i] : [] })));
  return chosen.filter((s, i) => getNodeOrNull(s) && chosen.findIndex(other => same(other, s)) === i);
}
const waveTargets = () => chosenShapes().filter(s => isWave(getNode(s), fullMatrix(s)));
/** evens out every selected wave, each by itself, as one undo step */
function evenWaves() {
  const targets = waveTargets(); if (!targets.length) return false;
  let changed = false; for (const s of targets) { const node = getNode(s); for (const own of [...ancestorsOf(s), node]) pinOrigin(own, core.rawBounds); if (evenWave(node, fullMatrix(s))) changed = true; }
  if (changed) { commit(); refresh(true); } return changed;
}
/** the nodes an array is on: the selected shapes, or the group around one that has an array already */
function arrayTargets() {
  const out = [];
  for (const s of S.sel.flatMap(s => s.p !== null ? [s] : itemsOf(S.glyph.layers[s.l]).map((_, i) => ({ l: s.l, p: listsItems(S.glyph.layers[s.l]) ? [i] : [] })))) {
    let own = topOf(s); for (let k = s.p.length; k >= 0; k--) { const at = { l: s.l, p: s.p.slice(0, k) }, top = topOf(at), stacked = isStack(getNode(top)) && currentMember(top, 'array'); if (stacked) { own = stacked.s; break; } if (getNode(at)?.array) { own = at; break; } }
    if (getNode(own) && !out.some(other => same(other, own))) out.push(own);
  }
  return out;
}
/** null takes the array off; otherwise values, or a function from the array to values. A new array starts as a row */
function setArray(change) {
  if (change) {
    const icon = S.glyph.symmetry, needsOwn = mirrorTargets().some(({ node, s }) => itemMirror(node)?.legacy || icon?.mirror && !core.leftAlone(getNode(topOf(s)), icon));
    if (needsOwn) materializeOwnMirrors({ hidden: true });
  }
  const targets = arrayTargets(); if (!targets.length) return;
  const sizeOf = node => { if (!itemMirror(node)) return core.rawBounds(node); const { closed, open } = core.evalNode({ ...node, array: undefined, pulses: undefined }), b = [...(closed ? [closed] : []), ...open].reduce((all, item) => all ? all.unite(item.bounds) : item.bounds, null); return b && [b.x, b.y, b.width, b.height]; }; // with both halves
  const bounds = targets.map(s => sizeOf(getNode(s))).filter(Boolean).map(b => new paper.Rectangle(...b)).reduce((all, b) => all ? all.unite(b) : b, null), had = getNode(targets[0]).array;
  for (const s of targets) {
    const node = getNode(s); for (const ancestor of ancestorsOf(s)) pinOrigin(ancestor, core.rawBounds); // the copies must not move the middle it turns around
    if (!change) { dropMember(s, 'array'); continue; }
    const prior = { ...had }; if (change) delete prior.off;
    const center = ap(inv(parentMatrix(s)), { x: 12, y: 12 }), array = { ...newArray(bounds && [bounds.x, bounds.y, bounds.width, bounds.height], center), ...prior, x: r4(center.x), y: r4(center.y) };
    let next = typeof change === 'function' ? change(array) : change; const size = bounds && [bounds.x, bounds.y, bounds.width, bounds.height];
    // a spacing that nobody chose follows the direction; one that was chosen stays
    if ((next.angle != null || next.kind) && next.spacing == null && array.spacing === roomySpacing(size, array)) next = { ...next, spacing: roomySpacing(size, { ...array, ...next }) };
    const before = node.array; node.array = changeArray(array, next); delete node.array.off; const top = getNode(topOf(s)); if (before && isStack(top) && copiesIn(top) > LIMITS.copies) node.array = before;
  }
  commit(); refresh(true);
}
function linkSelections() {
  const out = chosenShapes();
  if (out.length < 2 || out.some(s => layerOf(s).visible === false || getNode(s).hidden)) return null;
  const parent = getParent(out[0]) || layerOf(out[0]).node; if (!parent?.children || out.some(s => (getParent(s) || layerOf(s).node) !== parent)) return null;
  return { parent, selections: out, nodes: out.map(getNode) };
}
/** Array on separate shapes that are alike and stand in a row makes them one again; on anything else it is a new Array */
function startArray() {
  const selected = linkSelections(), linked = selected && linkCopies(selected.nodes); if (!linked) { setArray({}); return; }
  const { parent, nodes } = selected, original = nodes[linked.from];
  for (const s of selected.selections) for (const own of ancestorsOf(s)) pinOrigin(own, core.rawBounds);
  parent.children = parent.children.filter(node => node === original || !nodes.includes(node));
  S.sel = [locate(S.glyph, original)]; S.iso = null; S.anchor = null; S.selectedAnchors = []; setArray(linked.array);
  notice(`Linked again: ${linked.array.count} copies of ${original.name || 'the shape'}.${linked.same ? '' : ' The others were replaced.'}`);
}
/** Pulses belong to one selected shape or group; their path is in the space of its parent. */
function pulseTarget() {
  const [s] = S.sel, layer = s && S.glyph.layers[s.l], items = itemsOf(layer), list = listsItems(layer); if (S.sel.length !== 1 || !items.length) return null;
  const whole = s.p === null ? items.length === 1 ? { l: s.l, p: list ? [0] : [] } : null : list && !s.p.length ? null : s;
  let at = whole; while (at && isStack(getNode(at))) at = { l: at.l, p: [...at.p, 0] }; return at && isLine(getNode(at)) ? at : whole; // along a line they belong to the line, not to its copies
}
function pulsesState() {
  const s = pulseTarget(), node = s && getNode(s);
  return node ? { pulses: node.pulses, selection: s, line: isLine(node), animated: !!S.glyph.animation?.on } : null;
}
function setPulses(change) {
  if (!pulseTarget()) return;
  if (change && mirrorTargets().some(({ s }) => S.glyph.symmetry?.mirror && !core.leftAlone(getNode(topOf(s)), S.glyph.symmetry))) materializeOwnMirrors({ hidden: true }); // the mirror of the icon would cut the pulses
  const s = pulseTarget(), node = getNode(s); for (const ancestor of ancestorsOf(s)) pinOrigin(ancestor, core.rawBounds); // the pulses must not move the middle it turns around
  if (!change) {
    delete node.pulses;
    if (!hasPulses(S.glyph) && S.glyph.animation && keyframes(S.glyph).list.length < 2) S.glyph = setAnimated(S.glyph, false);
  } else {
    const fresh = !node.pulses, oldLine = !fresh && !node.pulses.along && isLine(node), { closed, open } = core.evalNode({ ...node, pulses: undefined }), M = parentMatrix(s), right = Math.max(...[...(closed ? [closed] : []), ...open].flatMap(({ bounds: b }) => [b.topLeft, b.topRight, b.bottomLeft, b.bottomRight]).map(corner => ap(M, corner).x)), pulses = node.pulses || newPulses(Number.isFinite(right) ? 24 - right : 10, isLine(node));
    node.pulses = changePulses(pulses, { ...(oldLine ? { along: true, length: .3 } : {}), ...(typeof change === 'function' ? change(pulses) : change) });
    delete node.pulses.off; S.glyph = setAnimated(S.glyph, true);
    if (fresh && node.pulses.along) notice('The pulse runs along the line. Play shows it here.');
  }
  commit(); refresh(true);
}
/** the mirrored copy of what is selected: null without a selection, otherwise its direction, or `other` for another kind of array */
function mirrorCopy() {
  const [first] = arrayTargets(); if (!first) return null;
  const { array } = getNode(first); return { way: array?.kind === 'mirror' ? array.axis : null, other: !!array && array.kind !== 'mirror' };
}
/** every copy of the selection becomes a shape of its own, right above the original, and is selected; the drawing looks the same */
function detachCopies() {
  const made = [];
  const nodes = mirrorTargets().map(({ node }) => node).filter((node, i, all) => all.indexOf(node) === i);
  for (const node of nodes) {
    const ownMirror = itemMirror(node), own = ownMirror && !ownMirror.legacy && !ownMirror.sym.half; let places = own ? core.symmetryMatrices(ownMirror.sym) : arrayMatrices(node.array); if (!places) continue;
    const s = locate(S.glyph, node); for (const ancestor of ancestorsOf(s)) pinOrigin(ancestor, core.rawBounds);
    if (own && node.transform) { const T = core.nodeMatrix(node), Ti = inv(T); places = places.map(place => mul(mul(T, place), Ti)); }
    const raw = core.evalNode({ ...node, symmetry: undefined, transform: undefined, array: undefined, pulses: undefined }), bounds = [...(raw.closed ? [raw.closed] : []), ...raw.open].reduce((all, item) => all ? all.unite(item.bounds) : item.bounds, null); if (!bounds) continue;
    if (own) delete node.symmetry; else delete node.array;
    const copies = places.slice(1).map(place => ownCopy(node, place, [bounds.center.x, bounds.center.y], translateNode)), parent = s.p.length ? getParent(s) : null;
    if (S.glyph.symmetry?.mirror) for (const part of [node, ...copies]) keepOut(part);
    if (parent && isUnion(parent)) { parent.children.splice(s.p.at(-1) + 1, 0, ...copies); delete parent.stack; } // with more shapes in it, it is a group
    else { // inside a Boolean operation the shapes keep acting as one
      const whole = { op: 'union', ...(node.name && parent ? { name: node.name } : {}), children: [node, ...copies] };
      for (const key of OPERAND_KEYS) { if (node[key] != null) whole[key] = node[key]; for (const part of whole.children) delete part[key]; }
      if (parent) parent.children[s.p.at(-1)] = whole; else layerOf(s).node = whole;
    }
    made.push(...copies);
  }
  if (!made.length) return;
  S.sel = made.map(node => locate(S.glyph, node)); S.anchor = null; S.selectedAnchors = []; commit(); refresh(true);
}
/** the copies of what is selected, dashed; with the Array strip open, a row also has a handle for its spacing and direction */
function renderCopies(parent, px) {
  for (const s of S.sel) {
    if (s.p === null) continue;
    const maps = copyMaps(s).slice(1); if (!maps.length) continue;
    const node = getNode(s), own = itemMirror(node), { d } = core.form(own && !own.legacy ? { ...node, symmetry: undefined } : node, ancestorsOf(s)); for (const map of maps) el('path', { d, transform: `matrix(${map.join(' ')})`, fill: 'none', stroke: 'var(--sel)', 'stroke-width': 1, 'stroke-dasharray': '4 3', 'data-copy': 'true', ...NS }, parent);
  }
  if (drawLayout?.mirrorOpen === 'own' && mirrorCopy()?.way && itemMirror(getNode(arrayTargets()[0]))?.legacy) {
    const targets = arrayTargets(), s = targets[0], { axis, x, y, angle = 0 } = getNode(s).array, M = parentMatrix(s), dir = lineDirection(axis, angle);
    const at = ap(M, { x, y }), along = apv(M, dir), size = Math.hypot(along.x, along.y) || 1, shown = { x: along.x / size, y: along.y / size }, [a, z] = lineEnds(at, shown);
    el('path', { d: `M${a.x} ${a.y}L${z.x} ${z.y}`, stroke: 'var(--sel)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4', 'data-mirror-line': 'true', ...NS }, parent);
    mirrorHandles(parent, at, shown, px, ([turn, move]) => activeHandles.push(
      { ...turn, kind: 'own-axis', turns: true, s, Mi: ID, set(node, start, p, ev) { materializeOwnMirrors(); changeOwnAxes(at, axisAngle({ x: p.x - at.x, y: p.y - at.y }, axis, ev)); } },
      { ...move, kind: 'own-axis', s, Mi: ID, set(node, start, p) { materializeOwnMirrors(); changeOwnAxes(slideLine(at, shown, p), canvasAxisAngle(axis, shown)); } }));
  }
  if (drawLayout?.mirrorOpen && mirrorState(drawLayout.mirrorOpen)?.way) {
    const { merged, apart, near } = mirrorJoints(drawLayout.mirrorOpen);
    for (const [kind, points] of [['merged', merged], ['apart', [...apart, ...near]]]) for (const { x, y } of points) el('circle', { cx: x, cy: y, r: 6 * px, fill: kind === 'merged' ? 'var(--sel)' : 'var(--canvas-bg)', stroke: kind === 'merged' ? 'var(--canvas-bg)' : 'var(--sel)', 'stroke-width': 2, 'data-joint': kind, ...NS }, parent);
  }
  if (drawLayout?.arrayOpen) {
    const targets = arrayTargets(), s = targets[0], array = s && getNode(s)?.array;
    if (array?.kind === 'row' && !array.off) {
      const b = core.rawBounds(getNode(s)); if (!b) return;
      const M = parentMatrix(s), from = ap(core.nodeMatrix(getNode(s)), { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 }), place = arrayMatrices(array)[1], a = ap(M, from), z = ap(M, { x: from.x + place[4], y: from.y + place[5] });
      el('path', { d: `M${a.x} ${a.y}L${z.x} ${z.y}`, stroke: 'var(--sel)', 'stroke-width': 1.5, ...NS }, parent);
      el('circle', { cx: z.x, cy: z.y, r: 8 * px, fill: 'var(--sel)', stroke: 'var(--canvas-bg)', 'stroke-width': 2, 'data-array-handle': 'true', ...NS }, parent);
      activeHandles.push({ x: z.x, y: z.y, kind: 'array', s, Mi: inv(M), set(node, start, p) {
        const x = p.x - from.x, y = p.y - from.y, next = changeArray(start.array, { spacing: Math.round(Math.hypot(x, y) * 2) / 2, angle: Math.round(Math.atan2(y, x) * 180 / Math.PI / 15) * 15 });
        for (const target of targets) getNode(target).array = { ...getNode(target).array, spacing: next.spacing, angle: next.angle };
      } });
    }
  }
  if (!drawLayout?.pulsesOpen) return;
  const pulse = pulsesState(), target = pulse?.selection, pulses = pulse?.pulses;
  if (!target || !pulses || pulses.off) return;
  const pulseNode = getNode(target), pulseBounds = core.rawBounds(pulseNode); if (!pulseBounds) return;
  if (pulses.along) {
    if (playing) return;
    const form = core.form({ ...pulseNode, pulses: undefined }, ancestorsOf(target)), path = form.open[0]; if (!path?.length) return;
    const reverse = !!pulses.reverse, end = reverse ? path.firstSegment.point : path.lastSegment.point, tangent = path.getTangentAt(reverse ? 0 : path.length); if (!tangent?.length) return;
    const unit = tangent.normalize(), direction = reverse ? unit.multiply(-1) : unit, tip = end.add(direction.multiply(14 * px)), side = direction.rotate(90).normalize(6 * px);
    const inset = Math.min(22 * px, S.view.s / 2), lo = S.view.x + inset, hi = S.view.x + S.view.s - inset;
    tip.x = Math.min(hi, Math.max(lo, tip.x)); tip.y = Math.min(hi, Math.max(lo, tip.y));
    const back = tip.subtract(direction.multiply(12 * px)), left = back.add(side), right = back.subtract(side);
    el('path', { d: `M${tip.x} ${tip.y}L${left.x} ${left.y}L${right.x} ${right.y}Z`, fill: 'var(--sel)', stroke: 'var(--sel)', 'stroke-width': px, 'data-pulse-way': 'true', ...NS }, parent);
    activeHandles.push({ x: tip.x, y: tip.y, kind: 'pulse-way', s: target, end: { x: end.x, y: end.y } });
    return;
  }
  const M = parentMatrix(target), from = ap(core.nodeMatrix(pulseNode), { x: pulseBounds[0] + pulseBounds[2] / 2, y: pulseBounds[1] + pulseBounds[3] / 2 }), a = ap(M, from), end = ap(M, { x: from.x + pulses.x, y: from.y + pulses.y });
  // an end beyond the canvas has its handle where the path leaves it
  const reach = Math.min(1, ...['x', 'y'].map(k => { const way = end[k] - a[k]; return way > 0 ? (23.5 - a[k]) / way : way < 0 ? (.5 - a[k]) / way : 1; })), part = reach > 0 ? reach : 1, z = { x: a.x + (end.x - a.x) * part, y: a.y + (end.y - a.y) * part };
  el('path', { d: `M${a.x} ${a.y}L${z.x} ${z.y}`, stroke: 'var(--sel)', 'stroke-width': 1.5, ...NS }, parent);
  el('circle', { cx: z.x, cy: z.y, r: 8 * px, fill: 'var(--sel)', stroke: 'var(--canvas-bg)', 'stroke-width': 2, 'data-pulse-handle': 'true', ...NS }, parent);
  activeHandles.push({ x: z.x, y: z.y, kind: 'pulses', s: target, Mi: inv(M), set(node, start, p) {
    node.pulses = changePulses(start.pulses, { x: Math.round((p.x - from.x) * 2) / 2, y: Math.round((p.y - from.y) * 2) / 2 });
  } });
}
/** one thickness for the selected objects; that of the icon makes them follow the icon again. `live`: while the slider is dragged */
function setThickness(weight, live) {
  const icon = strokeWeight(S.glyph), follows = Math.abs(weight - icon) < .006;
  changeObjects((layer, items) => {
    const now = layerWeight(layer); if (now == null || (follows ? layer.strokeWidth == null : now === weight)) return false;
    for (const own of ownLayers(S.glyph, layer, items, core.rawBounds)) if (follows) delete own.strokeWidth; else own.strokeWidth = weight;
    return true;
  }, live);
}
/** the one color shown by the selected objects, or Mixed when they do not agree */
function selectedColor() {
  if (!pickedLayer()) return null;
  const targets = [...targetObjects().entries()];
  const state = part => {
    const values = targets.map(([layer, items]) => part === 'fill' && !items.some(item => encloses(layer, item)) ? null : colorParts(layer)[part]);
    const first = values[0], mixed = values.some(value => JSON.stringify(value) !== JSON.stringify(first));
    return { ...(first || {}), none: first === null, mixed };
  };
  const tokens = targets.flatMap(([layer]) => [colorParts(layer).line, colorParts(layer).fill]).filter(Boolean).map(value => value.token).filter(Boolean);
  return { line: state('line'), fill: state('fill'), fillPossible: targets.some(([layer, items]) => items.some(item => encloses(layer, item))), names: colorTokenNames([...Object.keys(libraryColors().colors), ...tokens]) };
}
/** one color for the selected objects; live picker updates wait for its change event to make one undo step */
function setColor(choice, part = 'line', live = false) {
  changeObjects((layer, items) => {
    const chosen = part === 'fill' ? items.filter(item => encloses(layer, item)) : items;
    if (!chosen.length) return false;
    let changed = false; for (const own of ownLayers(S.glyph, layer, chosen, core.rawBounds)) if (setColorPart(own, part, choice)) changed = true;
    return changed;
  }, live);
}
/** a new path is a line on top of the rest: the top layer takes it only if it is a plain outline; returns the id of a layer added for it */
function drawInOutline() {
  const l = S.glyph.layers.findLastIndex(layer => layer.visible !== false), layer = S.glyph.layers[l];
  if (layer && layer.symmetry !== false && (layer.paint || 'stroke') === 'stroke' && layer.strokeWidth == null && !layer.color && !layer.colorToken && !layer.fillColor && !layer.fillToken && !layer.strokeColor && !layer.strokeToken && !layer.group && (!layer.node || listsItems(layer))) { pinOrigin(layer.node, core.rawBounds); S.sel = [{ l, p: null }]; return null; }
  addLayer(false); return S.glyph.layers.at(-1).id;
}
/** objects as selections; an object of a plain group brings the whole group */
function withGroups(objects) {
  const ids = new Set(objects.map(s => S.glyph.layers[s.l].group?.id).filter(Boolean)), out = [];
  S.glyph.layers.forEach((layer, l) => {
    const paths = listsItems(layer) ? itemsOf(layer).map((_, i) => [i]) : [[]];
    for (const p of paths) { const s = { l, p }; if (ids.has(layer.group?.id) || objects.some(other => same(other, s))) out.push(s); }
  });
  return out;
}
/** every visible object that a box or a lasso touches */
function selectTouched(points) {
  $('anchorMarquee')?.remove();
  const box = new paper.Path({ segments: points.map(p => [p.x, p.y]), closed: true, insert: false }), touched = [];
  if (Math.hypot(box.bounds.width, box.bounds.height) * pxPerUnit() > 6) for (const form of formCache) {
    if (!form.fm || form.n.hidden || S.glyph.layers[form.l].visible === false) continue;
    const paths = [...(form.fm.closed ? form.fm.closed.children || [form.fm.closed] : []), ...form.fm.open];
    if (paths.some(path => box.contains(path.firstSegment.point) || path.intersects(box))) touched.push({ l: form.l, p: objectPath(S.glyph.layers[form.l], form.p) });
  }
  box.remove(); S.sel = withGroups(touched); S.anchor = null; S.selectedAnchors = []; S.hmode = 'transform';
  renderTree(); renderInspector(); renderSelection(); syncToggles();
}
/** the selected whole objects, or null when a part of one is selected */
function pickedObjects() {
  const nodes = new Set();
  for (const s of S.sel) {
    const layer = S.glyph.layers[s.l]; if (!layer?.node) return null;
    if (s.p === null) { for (const item of itemsOf(layer)) nodes.add(item); continue; }
    if (s.p.length !== objectPath(layer, s.p).length) return null;
    nodes.add(getNode(s));
  }
  return [...nodes];
}
function canGroup() {
  const nodes = pickedObjects(); if (!nodes || nodes.length < 2) return false;
  const layers = S.glyph.layers.filter(layer => itemsOf(layer).some(item => nodes.includes(item))), id = layers[0].group?.id; // one whole group is grouped already
  return !(id && layers.every(layer => layer.group?.id === id) && S.glyph.layers.filter(layer => layer.group?.id === id).flatMap(itemsOf).length === nodes.length);
}
/** changes layers or groups through change(glyph); what it returns, or the same nodes as before, stays selected */
function changeLayers(change) {
  if (S.tool === 'pen') finishPen();
  const before = clone(S.glyph), picked = S.sel.map(s => s.p === null ? itemsOf(S.glyph.layers[s.l]) : [getNode(s)]).flat(), result = change(S.glyph);
  if (!result) return null;
  if (S.glyph.layers.length > 128) { S.glyph = before; refresh(true); status('This icon has too many layers for that.', true); return null; }
  S.sel = (Array.isArray(result) ? result : picked).map(node => locate(S.glyph, node)).filter(Boolean); S.anchor = null; S.selectedAnchors = [];
  commit(); refresh(true); return result;
}
function renameLayer(row, name) {
  if (S.tool === 'pen') finishPen();
  const old = row.name;
  forgetCarried(S.glyph, row, old); renameRow(S.glyph, row, name);
  const history = [], peers = shareName(S.glyph, row.node, S.lib.filter((_, index) => index !== S.cur), { carried });
  for (const peer of peers) {
    const at = idx(peer.name); if (at < 0) continue;
    const previous = clone(S.lib[at]); history.push(previous); S.lib[at] = peer; rememberCarried(previous, peer, name);
  }
  commit(history); pruneSel(); refresh(true);
  if (peers.length) notice(peers.length === 1 ? `Also named in ${peers[0].name}.` : `Also named in ${peers.length} similar icons.`);
  return true;
}
const groupNodes = id => S.glyph.layers.filter(layer => layer.group?.id === id).flatMap(itemsOf);
/** true when a shape lies fully inside the closed shapes below it */
function insideOthers(node, below) {
  const shape = core.evalNode(node), others = below.map(other => core.evalNode(other).closed).filter(Boolean);
  if (!shape.closed || !others.length) return false;
  const area = item => (item.children || [item]).reduce((sum, path) => sum + Math.abs(path.area), 0);
  return others.some(other => { const rest = shape.closed.subtract(other); return area(rest) < 1e-3 && area(shape.closed) < area(other) - 1e-3; });
}
const pictures = new Map();
/** a small picture of one row of the Layers panel */
function rowPicture(row) {
  const layers = leafRows(row).map(({ l, node }) => ({ ...S.glyph.layers[l], visible: true, node: { op: 'union', children: [{ ...node, hidden: false }] } }));
  const key = JSON.stringify([layers, S.glyph.symmetry, S.glyph.weight, S.glyph.setStyle, S.rt.weight]);
  if (!pictures.has(key)) { if (pictures.size > 300) pictures.clear(); let picture = ''; try { picture = core.toSVG({ ...S.glyph, layers }, { size: 28 }); } catch {} pictures.set(key, picture); }
  return pictures.get(key);
}
/**
 * The corners and line ends the selection is about: its selected points, or those of the selected shapes. A shape that is not
 * a path yet comes as the path it would become; see `materialize`.
 */
function lookTargets() {
  const anchors = pointAnchors(), out = [], add = (s, picked) => {
    const node = getNodeOrNull(s), pen = node?.shape === 'pen' && !node.deform?.length ? node : node?.shape ? core.toPen(node) : null; if (pen?.shape !== 'pen') return;
    const corners = sharpAnchors(pen, core), ends = pen.closed ? [] : [0, pen.pts.length - 1];
    for (const [kind, list] of [['corner', corners], ['end', ends]]) for (const index of list) if (!picked || picked.includes(index)) out.push({ s, node: pen, index, kind, converted: pen !== node });
  };
  if (anchors.length) for (const key of new Set(anchors.map(a => treeKey(a.selection)))) { const own = anchors.filter(a => treeKey(a.selection) === key); add(own[0].selection, own.map(a => a.index)); }
  else for (const leaf of leafList()) if (S.sel.some(s => s.l === leaf.l && (s.p === null || prefixOf(s.p, leaf.p)))) add({ l: leaf.l, p: leaf.p });
  return { targets: out, points: anchors.length };
}
function materialize(targets) { for (const { s, node, converted } of targets) if (converted) { if (s.p.length) getParent(s).children[s.p.at(-1)] = node; else layerOf(s).node = node; } }
/** what the Corners strip and a point's options show and change; `scope` is 'icon' or 'own', what is selected */
const rounding = {
  state() {
    const icon = { corner: iconCorner(S.glyph), end: { look: iconEnds(S.glyph) } }, { targets, points } = lookTargets(), one = list => list.every(value => value === list[0]) ? list[0] : null;
    const corners = targets.filter(({ kind }) => kind === 'corner').map(({ node, index }) => cornerLook(S.glyph, node, index)), ends = targets.filter(({ kind }) => kind === 'end').map(({ node, index }) => endLook(S.glyph, node, index));
    const own = !points && !S.sel.length ? null : {
      name: points > 1 ? `${points} points` : points ? 'This point' : S.sel.length > 1 ? 'These shapes' : 'This shape',
      corner: corners.length ? { style: one(corners.map(look => look.style)), size: one(corners.map(look => look.size)) ?? corners[0].size, own: corners.some(look => look.own) } : null,
      end: ends.length ? { look: one(ends.map(look => look.end)), own: ends.some(look => look.own) } : null,
    };
    return { icon, own, exceptions: exceptionsOf(S.glyph, core).length };
  },
  /** `live`: while a slider is dragged; settle() then ends the undo step */
  change(scope, change, live = false) {
    if (scope === 'own') {
      const { targets } = lookTargets(), wanted = targets.filter(({ kind }) => kind === (change.end ? 'end' : 'corner')); if (!wanted.length) return;
      materialize(wanted); setOwn(S.glyph, core, wanted, change);
    } else if (change.end) setIconEnds(S.glyph, change.end); else setIconCorner(S.glyph, core, change);
    if (live) { refresh(false); return; } commit(); refresh(true);
  },
  settle() { commit(); refresh(true); },
  reset(scope) { if (scope === 'own') clearOwn(S.glyph, core, lookTargets().targets.filter(({ converted }) => !converted)); else clearOwn(S.glyph, core); commit(); refresh(true); },
};
// ---------- what lies behind the drawing (draw layout) ----------
/** a pasted picture and the original share the space behind the drawing, so one shows at a time */
function shownBehind() {
  const picture = S.glyph.referenceImage, original = S.glyph.redrawReference; if (!picture && !original) return null;
  const shown = picture?.visible ? 'Picture' : original && !original.hidden ? 'Original' : null; return { name: shown || (picture ? 'Picture' : 'Original'), shown: !!shown };
}
function showBehind(name) {
  const { referenceImage: picture, redrawReference: original } = S.glyph; if (picture) picture.visible = name === 'Picture';
  if (original) { if (name === 'Original') delete original.hidden; else original.hidden = true; }
}
/** picture, original, nothing, and round again */
function nextBehind() {
  const behind = shownBehind(); if (!behind) return;
  const order = [S.glyph.referenceImage && 'Picture', S.glyph.redrawReference && 'Original', null].filter(name => name !== undefined);
  showBehind(order[(order.indexOf(behind.shown ? behind.name : null) + 1) % order.length]); commit(); refresh(true);
}
function placePicture(reference) { S.glyph.referenceImage = reference; showBehind('Picture'); commit(); refresh(true); }
/** the shapes of a pasted SVG become layers of the icon; the picture stays, hidden */
function editPicture(reference) {
  const made = shapeLayers(paper, core, reference, S.glyph.layers.map(layer => layer.id)), kept = S.glyph.layers.some(layer => itemsOf(layer).length) ? S.glyph.layers : [];
  if (!made.length) { placePicture(reference); status('There are no shapes inside the crop to edit.', true); return; }
  if (kept.length + made.length > 128) { placePicture(reference); status('That SVG has too many shapes to edit. It was placed as a picture.', true); return; }
  S.glyph.layers = [...kept, ...made]; S.glyph.referenceImage = reference; showBehind(null); S.iso = null; S.anchor = null; S.selectedAnchors = [];
  S.sel = made.map((_, i) => ({ l: kept.length + i, p: [0] })); setTool('select'); commit(); refresh(true);
}
const hiddenByMirror = node => !!node && (node.beforeMirror === true || !!node.children?.length && node.children.every(hiddenByMirror));
const modifierLeaves = row => row.rows && !row.boolean ? row.rows.flatMap(modifierLeaves) : [row];
function modifierOf(node, kind) {
  if (kind === 'mirror') {
    if (node.symmetry?.mirror) return { node, kind, legacy: false, off: !!node.symmetry.off, sym: node.symmetry };
    if (S.glyph.symmetry?.only && S.glyph.symmetry.mirror && node.mirrored) return { node, kind, shared: true, off: !!S.glyph.symmetry.off, sym: S.glyph.symmetry }; // an older mirror for some shapes
    if (node.array?.kind === 'mirror') return { node, kind, legacy: true, off: !!node.array.off, sym: legacySymmetry(node.array) };
    return null;
  }
  if (kind === 'array') return node.array && node.array.kind !== 'mirror' ? { node, kind, off: !!node.array.off, array: node.array } : null;
  return node.pulses ? { node, kind, off: !!node.pulses.off, pulses: node.pulses } : null;
}
function modifiersFor(row) {
  const stack = row.id || row.rows && !row.boolean && !isStack(row.node) ? [] : stackOf(row.node);
  if (stack.length > 1) { const all = stack.map((entry, index) => ({ ...legacyOf(entry), index, off: !!entry.value.off, several: stack.filter(({ kind }) => kind === entry.kind).length > 1 })), pulses = modifierOf(row.node, 'pulses') || modifierOf(bodyOf(row.node), 'pulses'); return pulses ? [...all, { kind: 'pulses', entries: [pulses], off: pulses.off }] : all; }
  const leaves = modifierLeaves(row);
  return ['mirror', 'array', 'pulses'].flatMap(kind => {
    const entries = leaves.map(({ node }) => modifierOf(node, kind));
    if (!entries.length || entries.some(entry => !entry)) return [];
    return [{ kind, entries, off: entries.every(entry => entry.off), all: !!row.rows && !row.boolean }];
  });
}
function modifierNote(modifier) {
  const entry = modifier.entries[0];
  if (modifier.kind === 'mirror') {
    const { mirror, axis = {} } = entry.sym, angle = ((axis.angle || 0) % 180 + 180) % 180;
    if (!angle && mirror === 'x') return 'Left and right';
    if (!angle && mirror === 'y') return 'Top and bottom';
    return `Angled ${Math.round(axis.angle || 0)}°`;
  }
  if (modifier.kind === 'pulses') return String(entry.pulses.count);
  const { array } = entry;
  if (array.kind === 'grid') return `Grid, ${array.count} × ${array.rows || 1}`;
  if (array.kind === 'around') return `Around, ${array.count}`;
  return `Linear, ${array.count}`;
}
function modifierText(modifier) {
  const entry = modifier.entries[0];
  if (modifier.kind === 'mirror') { const { mirror, axis = {} } = entry.sym; const angle = ((axis.angle || 0) % 180 + 180) % 180; return !angle && mirror === 'x' ? 'Mirror left/right' : !angle && mirror === 'y' ? 'Mirror top/bottom' : `Mirror at ${Math.round(axis.angle || 0)}°`; }
  const { array } = entry; return array.kind === 'grid' ? `Array in a grid ×${array.count * (array.rows || 1)}` : array.kind === 'around' ? `Array around ×${array.count}` : `Array in a row ×${array.count}`;
}
/** shapes that share an older mirror get one each, so that a change is only about these */
function ownModifiers(modifier) {
  if (!modifier.entries.some(entry => entry.shared)) return modifier; const nodes = modifier.entries.map(({ node }) => node), chosen = S.sel.map(s => getNodeOrNull(s)), off = modifier.off;
  S.sel = nodes.map(node => locate(S.glyph, node)).filter(Boolean); const made = materializeOwnMirrors({ hidden: true }); if (off) for (const { sym } of made) sym.off = true;
  S.sel = chosen.map(node => node && locate(S.glyph, made[nodes.indexOf(node)]?.node || node)).filter(Boolean); return { ...modifier, entries: made.map(({ node }) => modifierOf(node, 'mirror')) };
}
function setModifierOff(modifier, off) {
  for (const entry of modifier.entries) {
    const target = entry.shared ? entry.sym : entry.kind === 'pulses' ? entry.node.pulses : entry.kind === 'array' || entry.legacy ? entry.node.array : entry.node.symmetry;
    if (off) target.off = true; else delete target.off;
  }
}
const layerActions = {
  chip: chipState, setChip: changeChip,
  array: () => { const targets = arrayTargets(); return targets.length ? { array: getNode(targets[0]).array } : null; }, setArray, startArray, pulses: pulsesState, setPulses, pulsePlaying: () => !!playing, pulsePlay: () => { if (playing) stopPlaying(); else if (variantsReady()) startPlaying(); }, arrayView: () => { renderSelection(); renderAxes(symScopes()); }, detach: detachCopies,
  flattenTitle: () => { const count = flattenTargets().map(getNode).map(separateCopies).find(Boolean); if (!count) return 'Turn it into plain paths'; return `Turns the ${count} copies into separate shapes`; },
  setIconMirror, setOwnMirrorWay, setMirrorCut, mirrorState, mirrorLabel, mirrorSelection: () => mirrorTargets().length > 0, tapMirror, selectionKey: () => JSON.stringify(S.sel), mirrorJoints, mergeAtMirror, mirrorOff, straightenMirror, flattenMirror, flatten: flattenSelection, canFlatten: () => flattenTargets().length > 0, flattenRow: row => flattenNodes([row.node]), canFlattenRow: row => !row.id && canFlatten(row.node),
  mirrorReach: () => mirrorReach(S.glyph.layers.find(layer => layer.symmetry !== false)), setMirrorReach(value) { mirrorSnap = value; try { localStorage.setItem('gw-mirror-snap', JSON.stringify(value)); } catch {} renderSelection(); },
  rounding, mirrorReachFirst: () => { const layer = S.glyph.layers.find(layer => layer.symmetry !== false); return (layer?.strokeWidth ?? strokeWeight(S.glyph)) / 2; },
  modifiers: modifiersFor, hiddenNote: row => !row.rows && hiddenByMirror(row.node) && core.oneSide(S.glyph.symmetry) ? 'Hidden: the mirror replaces it' : '',
  iconModifiers: () => S.glyph.symmetry?.mirror && !S.glyph.symmetry.only ? [{ kind: 'mirror', entries: [{ node: S.glyph, kind: 'mirror', off: !!S.glyph.symmetry.off, sym: S.glyph.symmetry }], off: !!S.glyph.symmetry.off, icon: true }] : [],
  modifierNote,
  modifierText,
  /** the members of the stack a strip is about, and the one it changes */
  modifierStack(kind) { const top = stackTarget(kind), current = top && currentMember(top, kind); return top ? stackAt(top).map(entry => ({ kind: entry.kind, index: entry.index, off: entry.off, current: entry.index === current?.index, text: modifierText(legacyOf(entry)) })) : []; },
  chooseModifier(kind, index) { const top = stackTarget(kind); if (top) chooseMember(top, index); },
  addModifier: addStack,
  removeMirror() { const [target] = mirrorTargets(); if (!target) return; dropMember(target.s, 'mirror'); commit(); refresh(true); },
  moveModifier(row, from, to) {
    const top = locate(S.glyph, row.node); if (!top || from === to || !stackOf(row.node)[from] || !stackOf(row.node)[to]) return;
    changeLayers(() => { pinStack(top); const next = moveStackModifier(row.node, from, to); replaceNode(top, next); chooseMember(top, to); return [next]; });
  },
  modifierFull(kind) { const top = stackTarget(kind); return top ? whyFull(getNode(top), kind, takesOver(top)) : 'Select one shape first.'; },
  openModifier(row, modifier) {
    S.sel = modifier.icon ? [] : modifier.entries.map(({ node }) => locate(S.glyph, node)).filter(Boolean).map(topOf); if (modifier.index != null) chooseMember(S.sel[0], modifier.index); S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null; renderTree(); renderInspector(); renderSelection(); syncToggles();
    drawLayout?.openModifier(modifier.kind, modifier.icon ? 'icon' : 'own');
  },
  toggleModifier(row, modifier) {
    if (modifier.icon) { setModifierOff(modifier, !modifier.off); commit(); refresh(true); return; }
    if (modifier.kind === 'pulses') { changeLayers(() => { setModifierOff(modifier, !modifier.off); return true; }); return; }
    changeLayers(() => { setModifierOff(modifier.entries.length === core.mirrorMembers(S.glyph)?.length ? modifier : ownModifiers(modifier), !modifier.off); return true; });
  },
  removeModifier(row, modifier) {
    if (modifier.icon) { delete S.glyph.symmetry.off; setIconMirror(null); return; }
    if (modifier.kind === 'pulses') { changeLayers(() => { for (const entry of modifier.entries) delete entry.node.pulses; if (!hasPulses(S.glyph) && S.glyph.animation && keyframes(S.glyph).list.length < 2) S.glyph = setAnimated(S.glyph, false); return true; }); return; }
    changeLayers(() => { if (modifier.index != null) { const s = locate(S.glyph, modifier.entries[0].node); if (!s) return false; const top = topOf(s); dropMember(s, modifier.kind); return [getNode(top)]; } for (const entry of ownModifiers(modifier).entries) { if (entry.kind === 'array' || entry.legacy) delete entry.node.array; else delete entry.node.symmetry; if (entry.kind === 'mirror') leftMirror(entry.node); } return true; });
  },
  rows: () => layerRows(S.glyph), rowPicture, canGroup,
  isSelected: row => leafRows(row).length > 0 && leafRows(row).every(({ l, p }) => S.sel.some(s => s.l === l && (s.p === null || same(s, { l, p })))),
  select(row, several) {
    const own = leafRows(row).map(({ l, p }) => ({ l, p })), on = layerActions.isSelected(row), all = S.sel.flatMap(s => s.p === null ? itemsOf(S.glyph.layers[s.l]).map((_, i) => ({ l: s.l, p: listsItems(S.glyph.layers[s.l]) ? [i] : [] })) : [s]);
    S.sel = !several ? own : on ? all.filter(s => !own.some(other => same(other, s))) : [...all, ...own.filter(s => !all.some(other => same(other, s)))];
    S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null; renderTree(); renderInspector(); renderSelection(); syncToggles();
  },
  /** this row and nothing else is selected */
  onlySelected: row => layerActions.isSelected(row) && S.sel.reduce((n, s) => n + (s.p === null ? itemsOf(S.glyph.layers[s.l]).length : 1), 0) === leafRows(row).length,
  deselect() { finishPen(); S.sel = []; S.edges = []; S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null; renderTree(); renderInspector(); renderSelection(); syncToggles(); },
  toggle: row => changeLayers(glyph => { toggleRow(glyph, row); return true; }),
  rename: renameLayer,
  suggestions: row => suggestNames(S.glyph, row.node, peerIcons()),
  oddNames: currentOddNames,
  oddRow: item => { const all = rows => rows.flatMap(row => [row, ...(row.rows ? all(row.rows) : [])]); return all(layerRows(S.glyph)).find(row => row.node === item.node); },
  useOdd(item) { const row = layerActions.oddRow(item); if (row && item.proposal) renameLayer(row, item.proposal); },
  keepOdd(item) { const names = new Set(keptNames[S.glyph.name] || []); names.add(item.name); keptNames[S.glyph.name] = [...names]; writeNames('gw-kept-names', keptNames); oddOf = null; },
  move: (siblings, from, to) => changeLayers(glyph => moveRow(glyph, siblings, from, to, core.rawBounds)),
  group: () => changeLayers(glyph => { const nodes = pickedObjects(), id = nodes && groupObjects(glyph, nodes, core.rawBounds); return id && groupNodes(id); }),
  newGroup: () => { if (canGroup()) layerActions.group(); else changeLayers(glyph => { addEmptyGroup(glyph); return true; }); },
  canDropInto: (row, target) => canDropInto(S.glyph, row, target),
  dropInto: (row, target) => changeLayers(glyph => { const node = dropInto(glyph, row.node, target, core.rawBounds, insideOthers); return node && [node]; }),
  dropOut: (row, beside, above) => changeLayers(glyph => { const node = dropOut(glyph, row.node, beside, above, core.rawBounds, insideOthers); return node && [node]; }),
  canMakeSmall: () => !isSmall(S.glyph.name), makeSmall: () => makeSmall(),
  duplicateRow: row => { S.iso = null; return changeLayers(glyph => duplicateRow(glyph, row)); },
  removeRow: row => { S.iso = null; return changeLayers(glyph => removeRow(glyph, row, core.rawBounds)); },
  canChange: row => !!row.id || canSeparate(S.glyph, row.node),
  ungroup: row => changeLayers(glyph => { const id = row.id || booleanOff(glyph, row.node, core.rawBounds); if (!id) return null; const nodes = groupNodes(id); ungroupLayers(glyph, id); return nodes; }),
  /** returns what the group is now: a node when Boolean is on, an id when it is off */
  boolean(row, on) {
    let now = null;
    changeLayers(glyph => { now = on ? booleanOn(glyph, row.id, insideOthers) : booleanOff(glyph, row.node, core.rawBounds); return now && (on ? [now] : groupNodes(now)); });
    if (!now) status(on ? 'These shapes mirror differently, so they cannot work on each other.' : 'This group cannot be taken apart here.', true);
    return now;
  },
  operation: (row, operation) => changeLayers(() => setOperation(row.list, row.p.at(-1), operation)),
};
// ---------- variants: other drawings kept under the icon ----------
onNewDrawing(entry => { if (DB.db) DB.run('readwrite', store => store.put(entry), 'snapshots').catch(error => setSaveState('error', error)); });
/** pictures of saved drawings, kept while the library's tokens and the components they use stay the same */
const variantPictures = new Map(); let picturesFor;
function variantPicture({ id, drawing }) {
  if (picturesFor !== S.libraryProperties) { picturesFor = S.libraryProperties; variantPictures.clear(); }
  const used = formsIn(drawing).map(({ node }) => node.component?.id).filter(Boolean), key = used.length ? id + JSON.stringify(used.map(part => S.components.get(part)?.node)) : id;
  if (!variantPictures.has(key)) variantPictures.set(key, thumbFor(todaysDrawing({ name: S.glyph.name, kind: S.glyph.kind, setStyle: S.glyph.setStyle, output: S.glyph.output, ...clone(drawing) })));
  return { key, svg: variantPictures.get(key) };
}
/** a saved drawing with the token colors and components the library has now */
function todaysDrawing(glyph) { const next = tokenColored(glyph); projectComponents([next], S.components, core); core.settleMirror(next); return next; }
const variantsReady = () => { if (guidedRepair?.active) return false; if (gesture) cancelGesture(); finishPen(); return true; };
variantStrip = createVariantStrip({ root, listen, api: {
  state: () => ({ ...shownVariants(S.glyph), count: slotCount(S.glyph), drawn: isDrawn(S.glyph) }),
  picture: variantPicture, current: () => { const [first] = S.glyph.animation?.at ? keyframes(S.glyph).list : []; if (first) return variantPicture(first); const svg = isDrawn(S.glyph) ? thumbFor(S.glyph) : ''; return { key: svg, svg }; },
  save(slot) {
    if (!variantsReady() || !isDrawn(S.glyph)) return;
    const over = shownVariants(S.glyph).saved.some(entry => entry.slot === slot), next = saveVariant(S.glyph, slot); if (next === S.glyph) return;
    S.glyph = next; commit(); refresh(true); status(over ? `Saved over variant ${slot + 1}. Undo brings the old one back.` : `Saved as variant ${slot + 1}.`);
  },
  show(id) {
    if (!variantsReady()) return;
    const next = showVariant(S.glyph, id); if (next === S.glyph) return;
    showDrawing(next);
  },
} });
/** another drawing of this icon comes on the canvas */
function showDrawing(next) {
  S.glyph = todaysDrawing(next); S.sel = []; S.iso = null; S.anchor = null; S.selectedAnchors = []; S.sourceAnchor = null; penHover = null; penCloseHover = null; grabHover = null;
  S.rt.weight = strokeWeight(S.glyph); if (S.glyph.strokeCap) S.rt.cap = S.glyph.strokeCap; if (S.glyph.strokeJoin) S.rt.join = S.glyph.strokeJoin;
  commit(); renderAll(); status('');
}
// ---------- keyframes of an animated icon ----------
/** the icon as it stands still, whichever keyframe is on the canvas */
function standing(glyph) { const next = still(glyph); return next === glyph ? glyph : todaysDrawing(clone(next)); }
const changeKeyframes = change => { if (!variantsReady()) return; const next = change(S.glyph); if (next !== S.glyph) showDrawing(next); };
let switching = { of: '', list: [] };
keyframeStrip = createKeyframeStrip({ root, listen, api: {
  drawn: () => isDrawn(S.glyph),
  state() {
    const state = keyframes(S.glyph); if (!state?.on) return state;
    const of = JSON.stringify([S.glyph.layers, S.glyph.symmetry, S.glyph.animation]); if (switching.of !== of) switching = { of, list: switches(S.glyph) };
    return { ...state, switching: switching.list };
  },
  picture(index) {
    const { list, at } = keyframes(S.glyph); if (index !== at) return variantPicture(list[index]);
    let svg = ''; try { svg = core.toSVG(S.glyph, { size: 24, resolved: S.resolved }); } catch {} return { key: svg, svg };
  },
  animate: on => { stopPlaying(); changeKeyframes(glyph => setAnimated(glyph, on)); },
  show: index => { stopPlaying(); changeKeyframes(glyph => showFrame(glyph, index)); },
  add: index => { stopPlaying(); changeKeyframes(glyph => addFrame(glyph, index)); },
  remove: index => { stopPlaying(); changeKeyframes(glyph => removeFrame(glyph, index)); },
  move: (from, to) => { stopPlaying(); changeKeyframes(glyph => moveFrame(glyph, from, to)); },
  offer(index, x, y, from) {
    const state = keyframes(S.glyph); if (!state?.list[index]) return;
    iconSheet.offer({ title: `Keyframe ${index + 1}`, label: 'Keyframe actions', x, y, from, items: [
      { label: 'Duplicate', detail: 'Adds a copy after this one', disabled: state.list.length >= MOST_FRAMES, run: () => { stopPlaying(); changeKeyframes(glyph => addFrame(glyph, index)); keyframeStrip.row.querySelector(`[data-keyframe="${index + 1}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } },
      { label: 'Delete', danger: true, disabled: state.list.length < 2, run: () => { stopPlaying(); changeKeyframes(glyph => removeFrame(glyph, index)); } },
    ] });
  },
  timing(change) { if (!variantsReady()) return; S.glyph = setTiming(S.glyph, change); commit(); refresh(false); },
  play: () => { if (playing) stopPlaying(); else if (variantsReady()) startPlaying(); },
} });
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
/** the real-size previews run by themselves while an animated icon is on the canvas; they wait while a drag needs the time */
let previewTimer = null; const previewStart = performance.now(), PREVIEW_STEP = 33, PREVIEW_REST = .8;
const previewsMove = () => { const { animation } = S.glyph; return !!animation?.on && (animation.frames.length > 1 || hasPulses(S.glyph)) && !lessMotion.matches; };
function runPreviews() {
  if (previewTimer || !previewsMove()) return;
  previewTimer = setTimeout(() => requestAnimationFrame(time => {
    previewTimer = null; if (disposed || !previewsMove()) return;
    if (!playing && !gesture && !penDraft && !guidedRepair?.active) {
      const { seconds, repeat } = S.glyph.animation, length = seconds + (repeat === 'once' ? PREVIEW_REST : 0), at = Math.max(0, time - previewStart) / 1000 % length;
      showMoment(at / seconds);
    }
    runPreviews();
  }), PREVIEW_STEP);
}
listen(lessMotion, 'change', () => { refresh(false); runPreviews(); });
/** only the real-size tiles: the controls around them keep the values of the icon */
function renderMomentPreviews() {
  const boxes = drawLayout?.on ? [$('drawLight'), $('drawDark')] : [$('pvLight'), $('pvDark')];
  for (const box of boxes) box.style.setProperty('--icon-stroke-width', S.rt.weight);
  if (drawLayout?.on) { drawLayout.previews(); return; }
  const tiles = isSmall(S.glyph.name) ? inText(previewSVG(16)) : previewSizes().map(size => `<div class="pv">${previewSVG(size)}<span>${size}</span></div>`).join(''); for (const box of boxes) box.innerHTML = tiles;
}
function startPlaying() {
  playing = { start: performance.now(), frame: 0 }; keyframeStrip.playing(true); drawLayout?.pulses();
  const step = time => {
    if (!S.glyph.animation?.on) { stopPlaying(); return; }
    const { seconds, repeat } = S.glyph.animation, through = Math.max(0, time - playing.start) / 1000 / seconds;
    if (repeat === 'once' && through >= 1) { stopPlaying(); return; }
    showMoment(through % 1, true); playing.frame = requestAnimationFrame(step);
  };
  playing.frame = requestAnimationFrame(step);
}
/** draws one moment of the animation; the icon itself is back before anything else runs */
function showMoment(progress, canvas = false) {
  const { glyph: own, resolved, sel, iso, anchor, selectedAnchors, sourceAnchor, show } = S, weight = S.rt.weight;
  try {
    const now = inbetween(S.glyph, progress, { steps: lessMotion.matches }), glyph = lessMotion.matches ? now : pulsesAt(now, progress);
    Object.assign(S, { glyph: todaysDrawing(clone(glyph)), sel: [], iso: null, anchor: null, selectedAnchors: [], sourceAnchor: null, show: { ...show, forms: false, points: false, cutters: false, original: false } });
    S.rt.weight = strokeWeight(S.glyph); S.resolved = core.resolve(S.glyph, S.rt); moment = true; if (canvas) renderCanvas(); renderPreviews();
  } finally { moment = false; Object.assign(S, { glyph: own, resolved, sel, iso, anchor, selectedAnchors, sourceAnchor, show }); S.rt.weight = weight; }
}
function stopPlaying() { if (!playing) return; cancelAnimationFrame(playing.frame); playing = null; keyframeStrip.playing(false); refresh(true); }
// touching anything but the row, or a key outside it, goes back to the drawing first
for (const type of ['pointerdown', 'keydown']) listen(root, type, event => { if (playing && !keyframeStrip.row.contains(event.target) && event.target.id !== 'drawPulsesPlay') stopPlaying(); }, true);
// ---------- an icon as a whole: copy, paste, duplicate, rename ----------
const copiedHere = () => !!copiedIcon && S.glyph?.name !== copiedIcon.name && !copyIgnored && copyAnswered.get(S.glyph.name) !== copyGeneration;
const copyIcon = (glyph, selected = false) => { copiedIcon = { name: glyph.name, layers: copiedLayers(glyph, selected ? S.sel : null).layers, selected, drawing: isDrawn(glyph) ? clone(wholeDrawing(glyph)) : null, original: glyph.redrawReference ? clone(glyph.redrawReference) : null }; copyGeneration++; copyIgnored = 0; copyAnswered.clear(); };
const iconNamed = name => name === S.glyph.name ? S.glyph : S.lib[idx(name)];
const openIcon = name => { finishPen(); if (name !== S.glyph.name) selectLibraryIcon(name, {}); };
/** the small one of an icon is an icon of its own; when there is one already it is opened */
function makeSmall(name = S.glyph.name) {
  const small = smallName(name), there = idx(small) >= 0; if (there) openIcon(small); else iconSheet.create({ like: name, name: small });
  drawLayout.closeList(); notice(there ? `“${small}” was already there.` : `Made “${small}”.`);
}
const tooMany = count => { if (count > 128) status('This icon would have too many layers.', true); return count > 128; };
function addCopiedLayers() {
  if (!copiedIcon) return;
  if (tooMany((isDrawn(S.glyph) ? S.glyph.layers.length : 0) + copiedIcon.layers.length)) return;
  if (!isDrawn(S.glyph)) S.glyph.layers = []; const first = S.glyph.layers.length; S.glyph = pastedLayers(S.glyph, copiedIcon, () => crypto.randomUUID()); S.sel = copiedIcon.layers.map((_, index) => ({ l: first + index, p: null })); S.iso = null; S.anchor = null; S.selectedAnchors = [];
  answerCopiedHere(); commit(); refresh(true);
}
function pasteStart() {
  if (!copiedIcon) return;
  if (isDrawn(S.glyph) || copiedIcon.selected) { addCopiedLayers(); return; }
  const { drawing, original } = copiedIcon;
  if (!drawing) { S.glyph.redrawReference = clone(original); answerCopiedHere(); commit(); renderAll(); return; }
  answerCopiedHere(); showDrawing({ ...iconOf(S.glyph), ...clone(drawing) });
}
function startOriginal() {
  if (!S.glyph.redrawReference || isDrawn(S.glyph)) return;
  const made = layersFromOriginal(S.glyph.redrawReference, () => crypto.randomUUID()); if (tooMany(made.layers.length)) return; S.glyph.layers = made.layers; S.sel = []; S.iso = null; S.anchor = null; S.selectedAnchors = []; answerCopiedHere(); commit(); refresh(true);
  notice(`${[[made.lines, 'line'], [made.solids, 'solid shape']].filter(([count]) => count).map(([count, word]) => `${count} ${word}${count === 1 ? '' : 's'}`).join(', ')}.`);
}
iconSheet = createIconSheet({ root, listen, api: {
  about(name) { const glyph = iconNamed(name), drawn = isDrawn(glyph); return { copied: copiedIcon, drawn, copyable: drawn || !!glyph.redrawReference, selected: name === S.glyph.name && S.sel.length > 0, removable: !glyph.source?.meaning && S.lib.length > 1, small: isSmall(name) ? '' : idx(smallName(name)) >= 0 ? 'open' : 'make' }; },
  makeSmall,
  taken: name => idx(name) >= 0,
  copy(name) { finishPen(); copyIcon(iconNamed(name)); refresh(true); },
  copySelected(name) { finishPen(); copyIcon(iconNamed(name), true); notice(`Copied ${copiedIcon.layers.length} ${copiedIcon.layers.length === 1 ? 'layer' : 'layers'}.`); refresh(true); },
  /** the drawing that was there goes to a free variant, so a paste never loses one */
  paste(name) {
    if (!copiedIcon) return; openIcon(name); drawLayout.closeList(); const { drawing, original } = copiedIcon;
    if (copiedIcon.selected) { addCopiedLayers(); return; }
    if (!drawing) { S.glyph.redrawReference = clone(original); commit(); renderAll(); return; }
    const kept = shownVariants(S.glyph), taken = new Set(kept.saved.map(({ slot }) => slot)); let glyph = S.glyph, slot = 0; while (taken.has(slot)) slot++;
    if (isDrawn(glyph) && !kept.from) { glyph = saveVariant(glyph, slot); delete glyph.variants.from; } // the canvas gets another drawing
    showDrawing({ ...iconOf(glyph), ...clone(drawing) });
  },
  /** a new icon, empty or like another one; it is the app's own only once it gets a key */
  create({ like, group, tags, name: wanted }) {
    finishPen(); const from = like && clone(iconNamed(like)), glyph = from || { ...TEMPLATES.blank(), provenance: 'hand-built', ...(group ? { group } : {}), ...(tags ? { tags: [...tags] } : {}) }, base = wanted || (like ? `${like} copy` : 'New icon');
    if (glyph.source) { delete glyph.source.meaning; delete glyph.source.locations; } delete glyph.published;
    let name = base, n = 1; while (idx(name) >= 0) name = `${base} ${++n}`; glyph.name = name; ensureLayerNames(glyph);
    const at = like ? idx(like) + 1 : S.lib.length; S.lib.splice(at, 0, glyph); if (S.cur >= at) S.cur++; renderLibrary(); selectLibraryIcon(name, {}); storeCurrent(); drawLayout.listChanged(); return name;
  },
  rename(name, next) { openIcon(name); S.glyph.name = next; if (copiedIcon?.name === name) copiedIcon.name = next; if (copyAnswered.has(name)) copyAnswered.set(next, copyAnswered.get(name)); commit(); refresh(true); drawLayout.listChanged(); },
  async remove(name) { finishPen(); librarySelection.clear(); librarySelection.add(name); await deleteLibraryIcons(); drawLayout.listChanged(); },
} });
drawLayout = createDrawLayout({ root, S, listen, api: {
  holdIcon: (name, x, y, from) => iconSheet.show(name, x, y, from), newIcon(details) { iconSheet.rename(iconSheet.create(details)); },
  level: () => ({ objects: 'object', edges: 'edge', anchors: 'anchor' })[areaOf], ...layerActions, align: { count: () => S.sel.length ? alignItems().length : 0, run: alignSelection }, wave: { count: () => waveTargets().length, run: evenWaves }, points: pointActions, edges: { count: () => chosenEdges().length, note: () => edgeNote, parallel: () => alignEdges(makeParallel), square: () => alignEdges(makeSquare) },
  busy: () => !!(guidedRepair?.active || guidedRepair?.busy),
  start: () => ({ paste: copiedHere(), original: !!S.glyph.redrawReference && !isDrawn(S.glyph), name: copiedIcon?.name, layers: copiedIcon?.layers.length || 0, busy: iconSheet?.open || !!playing || drag?.kind === 'stroke' }),
  startPaste: pasteStart, startOriginal, startLater() { copyIgnored = copyGeneration; refresh(true); },
  changed(on) {
    if (gesture) cancelGesture();
    touchRules.fingersSelect = on; if (!on) uprightCanvas();
    if (on) { setPlace('icon'); closeGroupReview(); closePopup(); }
    if (!S.glyph) return;
    finishPen(); S.drawShape = 'pen'; if (on) S.iso = null;
    setTool(on && S.tool === 'area' ? 'select' : !on && S.tool === 'edge' ? 'direct' : S.tool); renderGrid(); refresh(true);
  },
  icons() {
    const icons = new Map(S.lib.map(glyph => [glyph.name, glyph])); icons.set(S.glyph.name, S.glyph);
    return [...$('lib').querySelectorAll('.lib-item')].map(button => icons.get(button.dataset.name)).filter(Boolean).map(glyph => ({ name: glyph.name, drawn: isDrawn(glyph), original: !!glyph.redrawReference, group: glyph.group?.trim(), tags: glyph.tags }));
  },
  matches: (name, query) => libMatches(S.lib[idx(name)], query, 'all'),
  picture(name) {
    const glyph = S.lib[idx(name)]; if (isDrawn(glyph) || !glyph.redrawReference) return thumbOf(glyph);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24');
    drawRedrawReference(svg, glyph.redrawReference); return svg.outerHTML;
  },
  open(name) { finishPen(); selectLibraryIcon(name, {}); $('zoomFit').onclick(); },
  undo, redo, canUndo: () => !$('undoBtn').disabled, canRedo: () => !$('redoBtn').disabled,
  tool: setTool, drawShape: () => S.drawShape, setDrawShape, area: chooseArea, areaShape, drafting: () => !!penDraft, finish: finishPen,
  paint: toggleSolid, solid: isSolid, original: nextBehind, behind: shownBehind, pasted: {
    paper, picture: () => S.glyph.referenceImage || null, ready() { if (gesture) cancelGesture(); finishPen(); uprightCanvas(); }, notice: message => status(message, true),
    place: placePicture, editable: editPicture,
    remove() { delete S.glyph.referenceImage; delete S.glyph.redrawReference?.hidden; commit(); refresh(true); },
  },
  guides() { S.show.keylines = S.show.safe = !S.show.keylines; renderGrid(); syncToggles(); },
  fit: () => $('zoomFit').onclick(), grid() { renderGrid(); syncToggles(); },
  remove() { if (!(S.tool === 'direct' && deleteAnchor())) del(); }, thickness: setThickness, thicknessSet: () => { commit(); refresh(true); },
  color: selectedColor, colors: () => {
    const colors = libraryColors().colors, accentToken = Object.keys(colors).find(token => token === 'icon.accent') || Object.keys(colors).find(token => token.split('.').at(-1).toLowerCase() === 'accent');
    return { colors, names: colorTokenNames(Object.keys(colors)), accent: accentToken ? { token: accentToken, color: colors[accentToken] } : { token: 'icon.accent', color: DEFAULT_OUTPUT.accentColor } };
  }, setColor, colorSet: () => { commit(); refresh(true); },
  selection: () => pickedLayer() ? { weight: [...targetObjects().keys()].map(layerWeight).find(weight => weight != null) ?? null, icon: strokeWeight(S.glyph) } : null,
  preview: (size, mono = false) => previewSVG(size, 'draw', S.glyph, S.resolved, mono),
  monochrome: () => {
    const colors = new Set();
    for (const layer of S.glyph.layers) for (const part of [colorParts(layer).line, colorParts(layer).fill]) if (part) colors.add(part.token ? `token:${part.token}` : part.color || 'automatic');
    return colors.size > 1;
  },
} });
const resizeObserver = new ResizeObserver(() => { if (!S.glyph || disposed) return; renderGrid(); renderRulers(); renderSelection(); });
resizeObserver.observe(cv);

appStudio=createAppIconStudio({root:$('appIconStudio'),getGlyph:()=>S.glyph,getLayer:()=>primarySel()?.l ?? 0,setLayer:l=>{S.sel=[{l,p:null}];S.selectedAnchors=[];S.anchor=null;refresh(true);},commit:()=>commit(),refresh:()=>refresh(true),getColors:()=>libraryColors().colors,listColorTokens,status});
const repairLocked=[...root.querySelectorAll('#componentsPanel,#tokenNotice,#variants,#keyframes,.library-panel,.set-settings,.shortcut-settings,#exportSheetBtn,#exportSheet,#appIconStudio,#drawingMode,#exportSize,#hdrEdited,#revertBtn,#placeIcon,#placeLibrary,#libraryPlace')];
function repairWorking(glyph){S.glyph=clone(glyph);S.sel=[];S.selectedAnchors=[];S.anchor=null;S.sourceAnchor=null;S.iso=null;penDraft=null;penHover=null;penCloseHover=null;S.rt.weight=strokeWeight(S.glyph);S.rt.cap=S.glyph.strokeCap||'round';S.rt.join=S.glyph.strokeJoin||'round';}
const fusionDialog=createFusionDialog({root,core,getGlyph:()=>S.glyph,apply:(selection,recipe)=>{getNode({...selection,p:selection.p||[]}).fusion=recipe;commit();refresh(true);renderLibrary();},status});
const shapeCenterline=createShapeCenterline({root,core,getGlyph:()=>S.glyph,apply:layer=>{S.glyph.layers.push(layer);S.iso=null;S.sel=[{l:S.glyph.layers.length-1,p:null}];S.anchor=null;S.selectedAnchors=[];commit();refresh(true);},status});
guidedRepair=createGuidedRepair({root,core,getGlyph:()=>S.glyph,getLibrary:()=>S.lib,getStyle:()=>S.libraryProperties?tokenStyle(S.libraryProperties):null,
  enter:glyph=>{repairContext={name:S.glyph.name,lastSnap,tool:S.tool,rt:clone(S.rt),original:S.show.original};setPlace('icon');closeGroupReview();root.querySelector('.stage').hidden=false;for(const el of repairLocked)el.inert=true;$('exportSheetBtn').disabled=true;S.show.original=false;repairWorking(glyph);setTool('direct');setSaveState('draft');},
  leave:name=>{for(const el of repairLocked)el.inert=false;$('exportSheetBtn').disabled=false;const context=repairContext;repairContext=null;S.show.original=context.original;S.rt=context.rt;lastSnap=context.lastSnap;loadGlyph(Math.max(0,idx(name||context.name)));setTool(context.tool);setSaveState('saved');},
  replace:repairWorking,refresh:()=>{S.rt.weight=strokeWeight(S.glyph);refresh(true);updateHistoryBtns();},finishPen:()=>{if(penDraft)finishPen();},publish:applyInsetCandidate,status,listen});
const correctionRecords=async()=>{const rows=await DB.run('readonly',store=>store.getAll(),'snapshots');return rows.filter(r=>r.id.startsWith('correction-')&&r.schemaVersion===1);};
insetReview=createInsetReview({root:groupReview,core,getStyle:()=>S.libraryProperties?tokenStyle(S.libraryProperties):null,repair:entry=>guidedRepair.begin(entry),resume:()=>guidedRepair.resume(),hasDraft:()=>guidedRepair.hasDraft(),discardDraft:()=>guidedRepair.discardSaved(),clearExamples:async()=>{const records=await correctionRecords();await DB.run('readwrite',store=>{for(const r of records)store.delete(r.id);},'snapshots');status('Local correction examples cleared; artwork unchanged.');},suggestInset:async(source,stroke)=>learnedInset(await correctionRecords(),S.lib,source,stroke),exportExamples:async()=>{const records=await correctionRecords();downloadBlob('iconerd-correction-examples.json',new Blob([JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),examples:records.map(r=>({...r,state:exampleState(r,S.lib)}))},null,2)],{type:'application/json'}));status(`Exported ${records.length} local correction examples. Superseded examples are labeled.`);},getLibrary:()=>S.lib,getSelection:()=>new Set(librarySelection),activate:()=>{setPlace('icon');closeGroupReview({keepInset:true});root.querySelector('.stage').hidden=true;groupReview.hidden=false;},close:closeGroupReview,apply:applyInsetCandidate,status,download:async(candidate,source)=>{
  try{const originals=new Map([[candidate.name,{...clone(source),name:candidate.name}]]),document=libraryDocument([candidate],'one',originals,new Map());const bytes=await libraryZIP(document,g=>core.toSVG(g,{mode:'baked'}));downloadBlob(`${candidate.name}.zip`,new Blob([bytes],{type:'application/zip'}));}catch(error){status(error.message,true);}
}});
$('insetReviewBtn').onclick=()=>{setPlace('icon');insetReview.open().catch(error=>status(error.message,true));};

// ---------- boot: saved edits applied, then the last-open glyph (or camera) loaded ----------
window.__gw = { S, core, refresh, group, addShape, commit, setTool, setOrigin, getNode, fullMatrix, loadGlyph, idx, paintUI, isoEnter, isoExit,
  revert, flushSaves, linkFormGroup, findSharedForms:()=>findSharedForms(S.lib,core), exportLibrary, importLibraryText, withDrawings, isEdited, EDITS, ORIG, queueSave, saveHistory, ready: false };
const ready = (async () => {
  await loadSaved();
  if (disposed) return;
  if (globalThis.iconApp && !S.libraryProperties?.source) {
    try { const response = await fetch('design-tokens.json'); if (response.ok) appColors = colorTokens(await response.json()); } catch {}
  }
  try {
    for(const g of JSON.parse(localStorage.getItem('gw-open-pending-components') || '[]')) { const glyph=normalizeGlyph(g);if(deletedIcons.has(glyph.name))continue;const at=idx(glyph.name);if(at>=0){S.lib[at]=glyph;queueSave(glyph.name);} }
    const journal = localStorage.getItem('gw-open-pending-glyph');
    if (journal) { const glyph = normalizeGlyph(JSON.parse(journal)); if(deletedIcons.has(glyph.name))throw new Error('Deleted icon journal'); const at = idx(glyph.name); if (at >= 0) S.lib[at] = glyph; else S.lib.push(glyph); queueSave(glyph.name); }
  } catch {}
  try { const journal = localStorage.getItem('gw-open-pending-set-style'); if (journal) { const style = JSON.parse(journal); S.lib = S.lib.map(glyph => ({ ...glyph, setStyle: clone(style) })); for (const glyph of S.lib) queueSave(glyph.name); } } catch {}
  // A fully deleted library stays empty; editing the blank canvas creates a new icon.
  S.lib.forEach(glyph => { ensureLayerNames(glyph); core.settleMirror(glyph); });
  renderLibraryTokens();
  renderLibrary();
  let last = null; try { last = localStorage.getItem('gw-current'); } catch (e) {}
  const at = last ? idx(last) : -1;
  drawLayout.update();
  loadGlyph(at >= 0 ? at : 0);
  if (drawLayout.on) setTool('pen');
  renderToolHint();
  if (DB.db) {
    try { const keys=await DB.run('readonly',store=>store.getAllKeys(),'snapshots'); if(!keys.some(id=>id.startsWith('version-')))await saveLibraryVersion('Initial library checkpoint'); }catch(error){status(error.message,true);}
  }
  if (globalThis.iconApp && DB.db) { appSync = createAppSync({ app: globalThis.iconApp, library: filedLibrary }); window.__gw.appSync = appSync; await appSync.start(); }
  window.__gw.ready = true; window.__gw.readyAt = performance.now();
})();
return {
  ready,
  dispose() {
    disposed = true;
    shapeCenterline.dispose();fusionDialog.dispose();
    guidedRepair?.dispose();
    insetReview?.cancel();
    clearTimeout(previewTimer); abort.abort(); resizeObserver.disconnect(); thumbObserver?.disconnect();
    clearTimeout(saveTimer); appSync?.stop();
    if (pendingSave.size && DB.db) flushSaves().finally(() => DB.db?.close());
    else DB.db?.close();
    project.remove();
    if (window.__gw?.S === S) delete window.__gw;
  },
};
}
