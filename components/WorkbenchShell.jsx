'use client';
import { Button } from '@base-ui/react/button';
import { LibraryPanel } from './LibraryPanel';
import { PaneControls, closePane } from './PaneControls';
import { DrawLayout } from './DrawLayout';

// React owns the shell. The editor controller owns children of its empty canvas/tree/inspector slots.
// It keeps no state: drawing it again would replace the onclick handlers the controller has set on its buttons.
export function WorkbenchShell() {
  return <>
<header className="bar">
  <h1>ICONERD <span className="app-version" aria-label={`Version ${process.env.NEXT_PUBLIC_ICONERD_VERSION}`}>{process.env.NEXT_PUBLIC_ICONERD_VERSION}</span></h1><a className="lbl credits-link" href="/third-party-notices.txt" target="_blank" rel="noreferrer">Credits</a>
  <span className="glyph-name mono" id="hdrName"></span>
  <span className="glyph-tag" id="hdrProv"></span><Button className="glyph-tag edited" id="hdrEdited" hidden aria-label="Scrub edit history" aria-haspopup="dialog" aria-controls="historyPalette" aria-expanded="false">edited</Button>
  <div id="historyPalette" className="floating-panel history-palette" role="dialog" aria-label="Edit history" hidden>
    <h2>Edit history</h2><p>This icon’s edit history · drag left to go back.</p>
    <label className="lbl" htmlFor="historyScrubber">History position</label>
    <input id="historyScrubber" type="range" min="0" max="0" step="1" defaultValue="0" />
    <div className="history-ends"><span>Oldest retained</span><span>Latest</span></div>
    <output id="historyPosition" htmlFor="historyScrubber"></output>
    <p className="history-note">Stopping keeps this state. A new edit replaces later states for this icon.</p>
  </div>
  <span className="spacer"></span>
  <span className="lbl" id="modeHint"></span>
  <span className="save-state" id="saveState" role="status" aria-live="polite" data-state="saved">Saved</span>
  <Button className="btn sm" id="revertBtn" title="Put this glyph back to its library original (undo brings your edit back)" data-icon-ui="undo">Revert icon</Button>
  <div className="seg" role="group" aria-label="Place">
    <Button className="btn sm" id="placeIcon" aria-pressed="true">Icon</Button>
    <Button className="btn sm" id="placeLibrary" aria-pressed="false">Library</Button>
  </div>
  <Button className="btn sm" id="drawLayoutBtn" hidden>Draw layout</Button>
  <Button className="btn sm primary" id="exportSheetBtn" aria-haspopup="dialog" aria-controls="exportSheet">Export…</Button>
  <div className="seg" role="group" aria-label="History">
    <Button className="btn sm icon" id="undoBtn" title="Undo (⌘Z)" aria-label="Undo" data-icon-ui="undo"></Button>
    <Button className="btn sm icon" id="redoBtn" title="Redo (⇧⌘Z)" aria-label="Redo" data-icon-ui="redo"></Button>
  </div>
  <div className="seg" role="group" aria-label="Theme">
    <Button className="btn sm icon" data-theme-choice="light" title="Light theme" aria-label="Light theme" data-icon-ui="sun"></Button>
    <Button className="btn sm icon" data-theme-choice="dark" title="Dark theme" aria-label="Dark theme" data-icon-ui="theme"></Button>
    <Button className="btn sm icon" id="appearanceToggle" title="Customize appearance" aria-label="Customize appearance" aria-haspopup="dialog" aria-controls="appearancePalette" aria-expanded="false">▾</Button>
  </div>
  <div id="appearancePalette" className="floating-panel appearance-palette" role="dialog" aria-label="Customize appearance" hidden>
    <h2 id="appearanceTheme">Appearance</h2><p>Colors and opacity (%) for this theme.</p>
    <div id="appearanceFields"></div><Button className="btn sm" id="resetAppearance">Reset this theme</Button>
  </div>
  <PaneControls />
</header>

<DrawLayout />
<main className="app">
  <Button className="btn pane-backdrop" aria-label="Close editor pane" onClick={closePane} />
  {/* LEFT: library */}
  <div className="col-left" id="pane-left">
    <Button className="btn sm pane-close" onClick={closePane}>Close pane</Button>
    <LibraryPanel />
    <div id="appIconStudio" hidden></div>
  </div>

  <section id="libraryPlace" className="library-place" aria-label="Library place" hidden>
    <nav className="library-section-nav" aria-label="Library sections">
      {['tokens', 'output', 'colors', 'components', 'organize', 'versions', 'shortcuts'].map(section => <Button key={section} className="btn sm" data-library-section={section}>{section[0].toUpperCase() + section.slice(1)}</Button>)}
    </nav>
    <div className="library-place-content">
      <div className="set-settings" aria-label="Library properties">
        <section data-library-section="tokens">
          <h2 id="libraryTokensTitle">Library tokens</h2>
          <p className="lbl library-place-lead">Applies to the whole library. Source shapes remain editable.</p>
          <div className="set-settings-fields">
        <div className="row library-token-source"><span className="lbl" id="libraryTokenSource">Defined in this library</span><Button className="btn icon-only" id="libraryPropertiesMenuBtn" aria-label="Library properties options" aria-haspopup="menu" aria-controls="libraryPropertiesMenu" aria-expanded="false" data-icon-ui="more" /></div>
        <div id="libraryPropertiesMenu" className="floating-panel item-menu" role="menu" aria-label="Library properties options" hidden>
          <Button className="menu-item" role="menuitem" id="linkTokensBtn">Link tokens file…</Button>
          <Button className="menu-item" role="menuitem" id="unlinkTokensBtn" disabled>Disconnect tokens file</Button>
          <Button className="menu-item" role="menuitem" id="exportTokensBtn">Export tokens JSON</Button>
        </div>
        <input id="tokensFile" type="file" accept=".json,.tokens,.tokens.json,application/json" hidden />
        <label><input id="setThicknessEnabled" type="checkbox" /> Override thickness</label>
        <label htmlFor="setThickness">Thickness <input id="setThickness" type="number" min="0.1" max="8" step="0.1" defaultValue="1.6" /></label>
        <label id="thicknessTokenRow" hidden>Thickness token <select id="thicknessToken" /></label>
        <label><input id="opticalSizeEnabled" type="checkbox" /> Optical size</label>
        <label htmlFor="opticalCurve">Thickness by size (pt: ×) <input id="opticalCurve" type="text" placeholder="18: 1.2121, 24: 1" disabled /></label>
        <label><input id="setRoundingEnabled" type="checkbox" /> Round corners</label>
        <label htmlFor="setRounding">Corner radius <input id="setRounding" type="number" min="0" max="6" step="0.1" defaultValue="0.5" /></label>
        <label id="roundingTokenRow" hidden>Corner radius token <select id="roundingToken" /></label>
        <label><input id="setEndRoundingEnabled" type="checkbox" /> Round line ends</label>
        <label htmlFor="setEndRounding">End radius <input id="setEndRounding" type="number" min="0" max="6" step="0.1" defaultValue="0.5" /></label>
        <label id="endRoundingTokenRow" hidden>End radius token <select id="endRoundingToken" /></label>
          </div>
        </section>
        <section data-library-section="colors" hidden>
          <h2>Variants and colors</h2><p className="lbl library-place-lead">Set the exported variants and colors for every icon.</p>
          <fieldset className="library-output-fields"><legend>Variants &amp; colors</legend>
          <label>Output variant <select id="libraryVariant" defaultValue="source"><option value="source">As drawn</option><option value="outline">Outline</option><option value="solid">Generated solid</option><option value="both">Outline + solid files</option><option value="fill-stroke">Filled with stroke</option></select></label>
          <label><input id="libraryFamilyView" type="checkbox" /> One icon per EDS family</label>
          <label>Colors <select id="libraryColorMode" defaultValue="original"><option value="original">Keep layer colors</option><option value="single">Single color</option><option value="multicolor">Fill / stroke / accent</option></select></label>
          <div className="library-paint-row">
            <label>Fill <input id="libraryFillColor" aria-label="Fill" type="color" defaultValue="#0267e0" /></label>
            <label>Stroke <input id="libraryStrokeColor" aria-label="Stroke" type="color" defaultValue="#1d2430" /></label>
            <label>Accent <input id="libraryAccentColor" aria-label="Accent" type="color" defaultValue="#ffb300" /></label>
          </div>
          <label id="libraryFillColorTokenRow" hidden>Fill from <select id="libraryFillColorToken" aria-label="Fill from token" /></label>
          <label id="libraryStrokeColorTokenRow" hidden>Stroke from <select id="libraryStrokeColorToken" aria-label="Stroke from token" /></label>
          <label id="libraryAccentColorTokenRow" hidden>Accent from <select id="libraryAccentColorToken" aria-label="Accent from token" /></label>
          <label className="row"><input id="libraryUseColorTokens" type="checkbox" /> Export SVG color tokens</label>
          <label>Fill token <input id="libraryFillToken" type="text" defaultValue="--icon-fill" /></label>
          <label>Stroke token <input id="libraryStrokeToken" type="text" defaultValue="--icon-stroke" /></label>
          <label>Accent token <input id="libraryAccentToken" type="text" defaultValue="--icon-accent" /></label>
          <p className="lbl">Accent applies to layers with the Accent color role. CSS custom properties with fallback colors. A layer or gradient stop that uses a token exports that token’s name. PNG uses the fallback colors.</p>
          <Button className="btn sm" id="testSolidVariantsBtn">Test solid variants</Button><span className="lbl" id="solidTestProgress" role="status" aria-live="polite"></span>
          </fieldset>
        </section>
        <section data-library-section="output" hidden>
          <h2>Output</h2><p className="lbl library-place-lead">Choose the target and sizes for generated output.</p>
          <fieldset className="library-output-fields"><legend>Output target</legend>
          <label>Profile <select id="libraryOutputProfile" defaultValue="interface"><option value="interface">Interface icons</option><option value="menu-bar">macOS menu bar</option><option value="mac-app">Mac app icon</option><option value="pc-app">PC app icon</option><option value="custom">Custom</option></select></label>
          <label>Export sizes (px) <input id="libraryOutputSizes" type="text" defaultValue="24" /></label>
          <p className="lbl" id="libraryOutputHint">Vector artwork stays editable. Output scales to these pixel sizes.</p>
          </fieldset>
        </section>
      </div>
      <section id="componentsPanel" className="panel component-library" data-library-section="components" hidden>
        <h2>Components <span id="componentsCount" className="num">0</span></h2><p className="lbl library-place-lead">Reusable vector forms. Edit any instance to update them all; Insert adds one to the current icon.</p><div id="componentList"></div>
      </section>
      <section data-library-section="organize" hidden>
        <h2>Organize</h2><p className="lbl library-place-lead">Organize and review library-wide relationships.</p>
        <div className="row lib-organize"><Button className="btn sm" id="organizeLibraryBtn">Suggest groups</Button><Button className="btn sm" id="undoOrganizationBtn" disabled>Undo grouping</Button></div>
        <div className="row"><Button className="btn sm" id="findSharedFormsBtn">Find shared forms</Button><span className="lbl">◇ purple long dashes = linked geometry</span></div>
        <div className="row"><Button className="btn sm" id="insetReviewBtn">Convert fills to outlines</Button></div>
        <div className="row"><Button className="btn sm" id="resetLibraryBtn" title="Restore imported originals; undo restores your edits">Revert library</Button><Button className="btn sm" id="undoLibraryResetBtn" disabled>Undo library revert</Button></div>
      </section>
      <section data-library-section="versions" hidden>
        <h2>Versions</h2><p className="lbl library-place-lead">Save a checkpoint before changing the whole library.</p>
        <div className="row"><Button className="btn sm" id="libraryVersionsBtn">Library versions</Button><Button className="btn sm" id="newLibraryBtn" title="Start an empty library; the current library is saved in Library versions">New library</Button></div>
      </section>
      <section className="shortcut-settings" data-library-section="shortcuts" hidden>
        <h2>Keyboard shortcuts</h2><p className="lbl library-place-lead">Click a field and press a key combination. Mod means Cmd on Mac or Ctrl on Windows.</p><div id="shortcutFields"></div><Button className="btn sm" id="resetShortcuts">Restore defaults</Button>
      </section>
    </div>
  </section>

  {/* CENTRE: canvas */}
  <div className="col-centre">
    <section className="panel" aria-label="Canvas">
      <div className="canvas-tools">
        <div className="row primary-tool-row"><span className="lbl">Tool</span>
          <div className="seg" role="group" aria-label="Tool"><Button className="btn sm icon" data-tool="select" data-control-tooltip="Select (V)" aria-label="Select" title="Select (V)" data-icon-ui="select"></Button><Button className="btn sm icon" data-tool="direct" data-control-tooltip="Direct selection (A)" aria-label="Direct selection" title="Direct selection (A)" data-icon-ui="direct"></Button><Button className="btn sm icon" data-tool="pen" data-control-tooltip="Pen (P)" aria-label="Pen" title="Pen (P): click an outline to add a point; Alt-click an anchor to remove it; click empty space to draw" data-icon-ui="pen"></Button></div>
          <div className="seg" role="group" aria-label="Area selection"><Button className="btn sm icon" id="areaSelectBtn" aria-label="Marquee selection" aria-pressed="false" data-control-tooltip="Marquee selection" data-icon-ui="marquee"></Button><Button className="btn sm icon" id="areaSelectToggle" aria-label="Choose area selection tool" aria-haspopup="menu" aria-expanded="false" data-control-tooltip="Choose marquee, lasso or polygon lasso" data-icon-ui="chevron"></Button></div>
          <Button className="btn sm icon" id="gestureSheetBtn" aria-label="All gestures and shortcuts" data-control-tooltip="Gestures and shortcuts (?)">?</Button>
          <div id="areaSelectionMenu" className="floating-panel item-menu" role="menu" aria-label="Area selection tools" hidden><div role="group" aria-label="Selection shape"><Button className="menu-item" role="menuitemradio" data-area-choice="marquee" aria-checked="true" data-icon-ui="marquee">Marquee</Button><Button className="menu-item" role="menuitemradio" data-area-choice="lasso" aria-checked="false" data-icon-ui="lasso">Lasso</Button><Button className="menu-item" role="menuitemradio" data-area-choice="polygon" aria-checked="false" data-icon-ui="polygon-lasso">Polygon lasso</Button></div><div role="separator" /><div role="group" aria-label="Selection target"><Button className="menu-item" role="menuitemradio" data-area-scope="anchors" aria-checked="true">Select anchors</Button><Button className="menu-item" role="menuitemradio" data-area-scope="objects" aria-checked="false">Select objects</Button></div></div>
        <div className="palette shape-toolbar" id="palette" role="group" aria-label="Shapes"></div>
          <div className="handle-tools"><span className="lbl">Handles</span>
          <div className="seg" role="group" aria-label="Handle mode"><Button className="btn sm" data-hmode="shape" title="Edit the form's own parameters" data-icon-ui="path">Shape</Button><Button className="btn sm" data-hmode="transform" title="Rotate / scale about the anchor point (T)" data-icon-ui="transform">Transform</Button></div></div></div>
        <div className="canvas-options" data-expanded="false">
        <Button className="btn sm canvas-options-toggle" aria-expanded="false" aria-controls="canvasOptions" onClick={event => { const expanded = event.currentTarget.getAttribute('aria-expanded') !== 'true'; event.currentTarget.setAttribute('aria-expanded', String(expanded)); event.currentTarget.parentElement.dataset.expanded = String(expanded); }}><span className="disclosure-arrow" aria-hidden="true">▾</span>Drawing controls</Button>
        <div id="canvasOptions" className="canvas-options-content">
        <div className="row"><span className="lbl">Snap</span>
          <div className="seg" role="group" aria-label="Snap step" id="snapSeg">
            <Button className="btn sm" data-snap="0.1">0.1</Button><Button className="btn sm" data-snap="0.3">0.3</Button><Button className="btn sm" data-snap="0.5">0.5</Button><Button className="btn sm" data-snap="0">off</Button>
          </div><Button className="btn sm" id="proximityMergeBtn" aria-pressed="false" data-control-tooltip="Proximity merge: merge neighboring anchors within 8 screen pixels on release; retain outer handle directions and lengths">Proximity merge</Button></div>
        <div className="row"><span className="lbl">Symmetry</span><select id="symScope" aria-label="Symmetry scope"><option value="glyph">Whole icon</option><option value="group">Selected group</option></select><span className="lbl">Mirror</span>
          <div className="seg" role="group" aria-label="Mirror symmetry">
            <Button className="btn sm" data-mirror="x" title="Mirror across vertical axis">X</Button><Button className="btn sm" data-mirror="y" title="Mirror across horizontal axis">Y</Button>
          </div>
          <span className="lbl">Rotate</span>
          <div className="seg" role="group" aria-label="Radial symmetry">
            <Button className="btn sm" data-rot="1">1</Button><Button className="btn sm" data-rot="2">2</Button><Button className="btn sm" data-rot="4">4</Button><Button className="btn sm" data-rot="6">6</Button><Button className="btn sm" data-rot="8">8</Button><Button className="btn sm" data-rot="12">12</Button>
          </div></div>

        </div></div>
      </div>
      <div className="iso-bar" id="isoBar" role="status" hidden><span className="lbl">Isolated</span><span className="crumbs" id="isoCrumbs"></span><Button className="btn sm" id="isoExit" title="Exit isolation (Esc)">Exit</Button></div>
      <div className="canvas-wrap"><output className="point-readout" aria-label="Point" aria-live="off" hidden></output><div className="stage">
        <div className="ruler-corner" aria-hidden="true"></div>
        <svg id="rulerTop" className="ruler top" xmlns="http://www.w3.org/2000/svg" aria-label="Top ruler: drag down to add a horizontal guide"></svg>
        <svg id="rulerLeft" className="ruler left" xmlns="http://www.w3.org/2000/svg" aria-label="Left ruler: drag right to add a vertical guide"></svg>
        <svg id="canvas" xmlns="http://www.w3.org/2000/svg" tabIndex="0" aria-label="Glyph canvas, 24 by 24 units">
          <rect id="artboard" x="0" y="0" width="24" height="24" fill="var(--canvas-bg)"></rect>
          <g id="gGrid"></g><g id="gKey"></g><g id="gOrig"></g><g id="gReference" pointerEvents="none"></g><g id="gLayers"></g><g id="gStroke" pointerEvents="none"></g><g id="gErase" pointerEvents="none" opacity=".8"></g><use id="gKeyOver" href="#gKey" pointerEvents="none"></use><g id="gIso"></g><g id="gForms"></g><g id="gGhost" pointerEvents="none"></g><g id="gCut"></g><g id="gSym"></g><g id="gGuides"></g><g id="gPoints" pointerEvents="none"></g><g id="gSel"></g>
        </svg>
      </div></div>
      <div className="variants" id="variants" role="group" aria-label="Variants"><span className="variants-title" aria-hidden="true">Variants</span><div className="variant-cells" id="variantCells"></div><span className="spacer"></span><button type="button" className="strip-text" id="animatedToggle" aria-pressed="false" title="Gives this icon keyframes">Animated</button></div>
      <div className="variants" id="keyframes" role="group" aria-label="Keyframes" hidden>
        <span className="variants-title" aria-hidden="true">Keyframes</span>
        <button type="button" className="strip-control" id="playKeyframes" aria-label="Play" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path className="play" d="M8 5l11 7-11 7z" /><path className="stop" d="M7 7h10v10H7z" /></svg></button>
        <div className="variant-cells" id="keyframeCells"></div>
        <button type="button" className="strip-control" id="addKeyframe" aria-label="Add keyframe" title="Adds a copy of this keyframe after it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
        <span className="spacer"></span>
        <button type="button" className="strip-control" id="removeKeyframe" aria-label="Remove keyframe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg></button>
        <button type="button" className="strip-control" id="shorterKeyframes" aria-label="Shorter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg></button>
        <output id="keyframeSeconds" aria-label="Length"></output>
        <button type="button" className="strip-control" id="longerKeyframes" aria-label="Longer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg></button>
        <select id="easeKeyframes" aria-label="Movement" defaultValue="smooth"><option value="smooth">Smooth</option><option value="even">Even</option><option value="in">Slow start</option><option value="out">Slow end</option><option value="spring">Spring</option></select>
        <select id="repeatKeyframes" aria-label="Repeat" defaultValue="loop"><option value="loop">Loop</option><option value="back">Back and forth</option><option value="once">Once</option></select>
      </div>
      <div className="canvas-tools view-controls" aria-label="View controls">
        <Button className="btn icon" id="showToggle" aria-label="Show view controls" title="Show" aria-haspopup="dialog" aria-controls="showPalette" aria-expanded="false" data-icon-ui="eye"></Button>
        <div className="floating-panel show-palette" id="showPalette" role="dialog" aria-label="Show overlays" hidden>
          <Button className="btn view-tile" data-show="grid" aria-label="Grid" title="Grid" data-icon-ui="grid">Grid</Button>
          <Button className="btn view-tile" data-show="safe" aria-label="Safe area" title="Safe area" data-icon-ui="safe">Safe area</Button>
          <Button className="btn view-tile" data-show="artboard" aria-label="Artboard" title="Artboard" data-icon-ui="rect">Artboard</Button>
          <Button className="btn view-tile" data-show="guides" aria-label="Guides" title="Guides" data-icon-ui="guides">Guides</Button>
          <Button className="btn view-tile" data-show="keylines" aria-label="Keylines" title="Keylines" data-icon-ui="keylines">Keylines</Button>
          <Button className="btn view-tile" data-show="points" aria-label="Points" title="Points" data-icon-ui="points">Points</Button>
          <Button className="btn view-tile" data-show="anchorNumbers" aria-label="Anchor numbers" title="Anchor numbers">#</Button>
          <Button className="btn view-tile" data-show="anchorValues" aria-label="Anchor coordinates" title="Anchor coordinates">X, Y</Button>
          <Button className="btn view-tile" data-show="forms" aria-label="Forms" title="Forms" data-icon-ui="forms">Forms</Button>
          <Button className="btn view-tile" data-show="original" id="origBtn" aria-label="Original" title="Original" data-icon-ui="duplicate">Original</Button>
          <Button className="btn view-tile" data-show="cutters" id="cuttersBtn" aria-label="Cutters" title="Cutters" data-icon-ui="cutter">Cutters</Button>
          <label className="grid-density" htmlFor="gridDensity">Grid spacing
            <select aria-label="Grid spacing" id="gridDensity" defaultValue="auto">
              <option value="auto">Auto</option><option value="0.1">0.1 units</option><option value="0.3">0.3 units</option><option value="0.5">0.5 units</option><option value="1">1 unit</option><option value="2">2 units</option>
            </select>
          </label>
        </div>
        <div className="row"><div className="seg" role="group" aria-label="Zoom">
          <Button className="btn sm icon" id="zoomOut" aria-label="Zoom out" title="Zoom out" data-icon-ui="zoom-out"></Button><Button className="btn sm" id="zoomFit" data-icon-ui="fit">Fit</Button><Button className="btn sm icon" id="zoomIn" aria-label="Zoom in" title="Zoom in" data-icon-ui="zoom-in"></Button>
        </div><Button className="btn pencil-only" id="pencilOnlyBtn" aria-pressed="false" hidden>Pencil only</Button><span className="lbl mono" id="zoomLbl"></span></div>
      </div>
      <div className="status" id="status" role="status" aria-live="polite"></div>
      <div className="hint-line"><span id="toolHint"></span></div>
    </section>
  </div>

  {/* RIGHT: layers, inspector, cleanup, previews, runtime controls, context, export */}
  <div className="col-right" id="pane-right">
    <Button className="btn sm pane-close" onClick={closePane}>Close pane</Button>
    <div className="warn token-notice" id="tokenNotice" role="note" aria-labelledby="tokenNoticeText" hidden><p id="tokenNoticeText"></p><Button className="btn sm" id="tokenNoticeBtn">Link tokens file…</Button></div>
    <section className="panel" aria-labelledby="treeH">
      <h2 id="treeH">Layers <span className="h-actions"><Button className="btn sm" id="addLayerBtn" aria-label="Add layer" data-icon-ui="plus-outline">Layer</Button></span></h2>
      <div className="tree" id="tree" role="tree" aria-label="Layers and booleans"></div>
      <div className="tree-tools">
        <Button className="btn sm" id="ungroupBtn" data-icon-ui="ungroup">Ungroup</Button>
        <Button className="btn sm" id="makeCutterBtn" data-icon-ui="cutter">Use as cutter</Button>
        <Button className="btn sm icon" id="upBtn" title="Move up" aria-label="Move up" data-icon-ui="up"></Button>
        <Button className="btn sm icon" id="downBtn" title="Move down" aria-label="Move down" data-icon-ui="down"></Button>
        <Button className="btn sm" id="dupBtn" title="Duplicate (⌘D)" data-icon-ui="duplicate">Duplicate</Button>
        <Button className="btn sm" id="delBtn" title="Delete (⌫)" data-icon-ui="delete">Delete</Button>
      </div>
    </section>
    <div className="canvas-details" id="pane-details">
      <section className="panel icon-section" aria-labelledby="iconSectionH">
        <h2 id="iconSectionH">Icon</h2>
        <div className="icon-fields">
          <label className="icon-field" htmlFor="drawingMode">Kind<select id="drawingMode" defaultValue="interface"><option value="interface">Interface icons</option><option value="app-icon">App icons</option></select></label>
          <label className="icon-field" htmlFor="exportSize">Output size<input id="exportSize" type="number" min="16" max="4096" step="1" defaultValue="24" aria-describedby="sizeSource" /></label>
          <p className="lbl size-source" id="sizeSource" hidden></p>
          <label className="icon-check" htmlFor="iconThicknessOverride">Override<input id="iconThicknessOverride" type="checkbox" aria-describedby="strokeSource" /></label>
          <label className="icon-field" htmlFor="iconThickness">Stroke weight<input id="iconThickness" type="number" min="0.1" max="8" step="0.1" defaultValue="1.2" aria-describedby="strokeSource" /></label>
          <p className="lbl stroke-source" id="strokeSource" aria-live="polite"></p>
          <div id="redrawReferenceControls" className="redraw-reference-controls" hidden>
            <p className="lbl" id="redrawReferenceNote">Cyan redraw reference</p>
            <Button className="btn sm" id="toggleRedrawReferenceBtn" aria-describedby="redrawReferenceNote">Hide redraw reference</Button>
            <Button className="btn sm" id="deleteRedrawReferenceBtn">Delete redraw reference</Button>
          </div>
        </div>
      </section>
      <section className="panel" aria-labelledby="inspH">
        <h2 id="inspH">Inspector <span className="h-actions mono" id="inspPath"></span></h2>
        <p id="lineEndScopeNote" className="lbl" role="status" hidden></p><Button id="useLibraryEndRounding" className="btn sm" hidden>Use library end rounding for this layer</Button>
        <div id="insp"></div>
        <details className="tool-settings insp-sub" data-collapse="tool-settings">
          <summary>Simplify</summary>
          <div className="pad">
            <label className="cleanup-tolerance" htmlFor="cleanupTolerance">Cleanup tolerance <input id="cleanupTolerance" type="number" min="0.001" step="0.001" defaultValue="0.03" /> units</label>
            <label className="cleanup-tolerance" htmlFor="mergeDistance">Merge distance <input id="mergeDistance" type="number" min="1" max="64" step="1" defaultValue="8" /> screen px</label>
            <div className="row cleanup-presets" role="group" aria-label="Cleanup tolerance presets"><Button className="btn sm" data-cleanup-tolerance="0.03">0.03</Button><Button className="btn sm" data-cleanup-tolerance="0.1">0.1</Button><Button className="btn sm" data-cleanup-tolerance="0.25">0.25</Button><Button className="btn sm" data-cleanup-tolerance="0.5">0.5</Button><Button className="btn sm" data-cleanup-tolerance="1">1</Button><Button className="btn sm" data-cleanup-tolerance="5">5</Button></div>
            <p className="lbl">Maximum outline deviation on the 24-unit canvas. Higher values allow more simplification.</p>
            <Button className="btn sm" id="cleanupSelectedBtn" disabled>Simplify selected anchors</Button>
            <p className="lbl" id="cleanupSelectionHint">Select anchors to simplify. Undo restores the original.</p>
          </div>
        </details>
      </section>
      <details className="panel disclosure-panel" data-collapse="metadataH" aria-labelledby="metadataH">
        <summary id="metadataH">Icon metadata</summary>
        <div className="pad metadata">
          <label htmlFor="iconDescription">Description</label><textarea id="iconDescription" rows="2" placeholder="What does this icon represent?"></textarea>
          <label htmlFor="iconGroup">Primary group (export folder)</label><input id="iconGroup" type="text" placeholder="Navigation / Arrows" />
          <label htmlFor="iconTags">Usage tags (comma separated)</label><input id="iconTags" type="text" placeholder="navigation, table, action" />
          <label htmlFor="iconAliases">Search terms (comma separated)</label><input id="iconAliases" type="text" placeholder="suggestion, vote, ballot" />
        </div>
      </details>
    </div>
    <details className="panel disclosure-panel" data-collapse="geometryH" aria-labelledby="geometryH">
      <summary id="geometryH">Points &amp; overlaps</summary>
      <div className="pad"><p className="lbl" id="geometrySummary" role="status"></p><div id="overlapList"></div>
        <details open><summary>Source anchors · canvas coordinates (24 × 24)</summary><div className="point-table-wrap"><table className="point-table"><thead><tr><th>Object</th><th>Point</th><th>X</th><th>Y</th><th>Round</th></tr></thead><tbody id="pointRows"></tbody></table></div></details>
      </div>
    </details>
    <details className="panel disclosure-panel" data-collapse="measureH" aria-labelledby="measureH">
      <summary id="measureH">Measurements</summary>
      <div className="pad"><div id="measurementDetails" className="measurement-details"></div>
        <div className="row measurement-actions" id="measurementActions" hidden>
          <Button className="btn sm" id="roundDistancePixel">Round to pixel</Button><Button className="btn sm" id="roundDistanceSnap">Round to snap</Button>
        </div><p className="lbl" id="measurementHint">Select an object or two or more anchors.</p>
      </div>
    </details>
    <details className="panel disclosure-panel" data-collapse="solidPreviewH" aria-labelledby="solidPreviewH">
      <summary id="solidPreviewH">Solid preview</summary>
      <div className="pad"><label>Solid treatment <select id="solidTreatment" defaultValue="expanded"><option value="expanded">Expanded artwork</option><option value="cutout">Box with cutouts</option></select></label>
        <div id="solidBoxSettings" hidden><label>Box padding <input id="solidBoxPadding" aria-label="Solid box padding" type="number" min="0" max="24" step="0.1" defaultValue="1" /></label><label><input id="solidBoxFollowsRounding" type="checkbox" defaultChecked /> Follow library box corner rounding</label><label>Box corner radius <input id="solidBoxRadius" aria-label="Solid box corner radius" type="number" min="0" max="24" step="0.1" defaultValue="0.5" /></label></div>
        <div id="solidPreview" className="variant-preview" aria-label="Solid preview artwork"></div><p id="solidPreviewStatus" className="lbl" role="status"></p><Button id="approvePreviewSolid" className="btn sm">Approve solid for export</Button></div>
    </details>
    <details className="panel disclosure-panel" data-collapse="exportPreviewH" aria-labelledby="exportPreviewH">
      <summary id="exportPreviewH">Export preview</summary>
      <div className="pad"><div id="exportPreview" className="variant-preview" aria-label="Export preview artwork"></div><p id="exportPreviewStatus" className="lbl" role="status"></p></div>
    </details>
    <details className="panel disclosure-panel" data-collapse="pvH" aria-labelledby="pvH">
      <summary id="pvH">Drawing previews</summary>
      <div className="pv-grid" id="pvGrid">
        <div className="pv-tile light" id="pvLight" aria-label="Light tile"></div>
        <div className="pv-tile dark" id="pvDark" aria-label="Dark tile"></div>
      </div>
      <div className="ctrls">
        <div className="ctrl"><label className="lbl" htmlFor="wRange">Weight</label><input type="range" id="wRange" min="0.8" max="2" step="0.1" /><span className="num" id="wVal"></span></div>
        <div className="warn" id="wWarn" hidden>2.0 and heavier: small counters start to close at 12–16px.</div>
        <div className="ctrl"><span className="lbl">Linecap</span><div className="seg" role="group" aria-label="Linecap" id="capSeg"><Button className="btn sm" data-cap="round">Round</Button><Button className="btn sm" data-cap="butt">Butt</Button><Button className="btn sm" data-cap="square">Square</Button></div><span></span></div>
        <div className="ctrl"><span className="lbl">Linejoin</span><div className="seg" role="group" aria-label="Linejoin" id="joinSeg"><Button className="btn sm" data-join="round">Round</Button><Button className="btn sm" data-join="miter">Miter</Button><Button className="btn sm" data-join="bevel">Bevel</Button></div><span></span></div>
        <div className="row"><Button className="btn sm" id="hintBtn" aria-pressed="false" title="Snap geometry and weight to whole pixels at 12–20px">Pixel hinting ≤20px</Button><Button className="btn sm" id="rtlBtn" aria-pressed="false">RTL flip</Button></div>
        <div className="swatches" aria-label="Colour roles">
          <span className="swatch"><span className="role-dot" style={{"background": "currentColor"}}></span>primary = currentColor</span>
          <label className="swatch">secondary <input type="color" id="swSecL" defaultValue="#7a8494" aria-label="Secondary, light" /><input type="color" id="swSecD" defaultValue="#8f9aa8" aria-label="Secondary, dark" /></label>
          <label className="swatch">accent <input type="color" id="swAccL" defaultValue="#0267e0" aria-label="Accent, light" /><input type="color" id="swAccD" defaultValue="#4b94f0" aria-label="Accent, dark" /></label>
        </div>
      </div>
    </details>
    <details className="panel disclosure-panel" data-collapse="ctxH" aria-labelledby="ctxH">
      <summary id="ctxH">In context</summary>
      <div className="ctx" id="ctx"></div>
    </details>
  </div>
</main>
        <dialog id="exportSheet" className="export-sheet" aria-labelledby="exportSheetTitle">
          <h2 id="exportSheetTitle">Export</h2>
          <fieldset className="export-sheet-scopes"><legend>Scope</legend>
            <label><input type="radio" name="exportScope" value="icon" defaultChecked /> This icon</label>
            <label><input type="radio" name="exportScope" value="edited" /> Edited icons</label>
            <label><input type="radio" name="exportScope" value="library" /> Whole library</label>
          </fieldset>
          <fieldset className="export-sheet-formats"><legend>Format</legend>
            <label data-export-scope="icon edited library"><input type="radio" name="exportFormat" value="zip" defaultChecked /> ZIP</label>
            <label data-export-scope="icon"><input type="radio" name="exportFormat" value="svg-live" /> SVG, live</label>
            <label data-export-scope="icon"><input type="radio" name="exportFormat" value="svg-fixed" /> SVG, fixed</label>
            <label data-export-scope="icon"><input type="radio" name="exportFormat" value="png" /> PNG</label>
            <label data-export-scope="icon"><input type="radio" name="exportFormat" value="json" /> JSON</label>
            <label data-export-scope="icon"><input type="radio" name="exportFormat" value="text" /> Text</label>
            <label data-export-scope="library"><input type="radio" name="exportFormat" value="tokens" /> Tokens JSON</label>
          </fieldset>
          <section className="export-sheet-content" data-export-formats="zip">
            <div className="export-settings">
              <label htmlFor="exportStructure">Folder structure</label><select id="exportStructure"><option value="group">By primary group</option><option value="flat">Flat — all icons together</option></select>
              <label htmlFor="exportRoot">Root folder (optional)</label><input id="exportRoot" type="text" placeholder="icons" />
              <label><input id="exportSVGs" type="checkbox" defaultChecked /> Include SVG files</label>
              <label><input id="exportPNGs" type="checkbox" /> Include PNG sizes / Apple assets</label>
              <p>Unassigned icons go in Ungrouped. Editable JSON and organization metadata are always included.</p>
            </div>
            <Button className="btn" id="expOne" data-icon-ui="export" data-export-scope-action="icon">Export ZIP</Button>
            <Button className="btn" id="expEdited" data-icon-ui="export" data-export-scope-action="edited">Export ZIP</Button>
            <Button className="btn" id="expAll" data-icon-ui="export" data-export-scope-action="library">Export ZIP</Button>
          </section>
          <section className="export-sheet-content" data-export-formats="svg-live text"><Button className="btn" id="expSvg" data-icon-ui="export">SVG, live</Button></section>
          <section className="export-sheet-content" data-export-formats="svg-fixed text"><Button className="btn" id="expBaked" data-icon-ui="export">SVG, fixed</Button><Button className="btn" id="downloadSvg" data-icon-ui="export">Download SVG</Button></section>
          <section className="export-sheet-content" data-export-formats="png"><Button className="btn" id="downloadPng" data-icon-ui="export">Download PNG</Button></section>
          <section className="export-sheet-content" data-export-formats="json text"><Button className="btn" id="expJson" data-icon-ui="export">JSON</Button></section>
          <section className="export-sheet-content" data-export-formats="svg-live svg-fixed json text">
            <div className="pad"><textarea id="ioText" spellCheck="false" aria-label="Export / import text" rows="8"></textarea></div>
            <div className="row"><Button className="btn" id="copyBtn" data-icon-ui="duplicate">Copy</Button><Button className="btn" id="importBtn" title="Parse the textarea as glyph JSON and load it" data-icon-ui="import">Import pasted JSON</Button></div>
            <div className="pad lbl mono" id="statsLine"></div>
          </section>
          <section className="export-sheet-content" data-export-formats="tokens"><Button className="btn" id="exportTokensFromSheet" data-icon-ui="export">Export tokens JSON</Button></section>
          <div className="row export-sheet-footer"><Button className="btn" id="cancelExportSheetBtn">Cancel</Button></div>
        </dialog>
        <dialog id="gestureSheet" className="import-dialog" aria-labelledby="gestureSheetTitle">
          <h2 id="gestureSheetTitle">Gestures and shortcuts</h2>
          <section className="gesture-sheet-section"><h3>Canvas</h3><p>Double-click an object to isolate it (Esc exits). Drag a form to move.</p></section>
          <section className="gesture-sheet-section"><h3>Selection and anchors</h3><p>double-click an anchor for corner / smooth, ⌫ deletes it. arrows nudge (⇧ ×10).</p></section>
          <section className="gesture-sheet-section"><h3>Pen</h3><p>Pen on an outline adds an anchor (primitives convert to vectors). Alt-click an anchor removes it. In the iPad drawing layout, hold a line to add a point; hold a point and lift to remove it. Pen: click / drag anchors, click the first to close, Enter ends.</p></section>
          <section className="gesture-sheet-section"><h3>Area selection</h3><p>Marquee, lasso and polygon selection. ⇧ adds, ⌥ subtracts. Polygon: click vertices; Return, double-click or click first vertex to finish; Esc cancels.</p></section>
          <section className="gesture-sheet-section"><h3>Shapes and transforms</h3><p>Shape handles resize, round corners (inner dot), taper (◆). Transform handles: corners scale, ○ rotates, ⊕ is the anchor point.</p></section>
          <section className="gesture-sheet-section"><h3>Cutters and symmetry</h3><p>drag the mirror axis by its square, turn it by its circle (snaps 0 / 45 / 90°). Select a subtract group to see its cutters (dashed orange). click a cutter to drag it or pull its radius handle.</p></section>
          <section className="gesture-sheet-section"><h3>Guides and view</h3><p>drag from a ruler for a guide, back onto it to delete. ⌘-scroll zooms.</p></section>
          <section className="gesture-sheet-section"><h3>Keyboard shortcuts</h3><p>Fixed keys: ? opens this sheet; Esc closes or cancels; Enter ends paths or finishes a polygon; arrows (⇧ ×10) nudge; ⌘-scroll zooms.</p><div id="gestureShortcuts"></div><Button className="btn sm" id="gestureShortcutsLink">Change in Library › Shortcuts</Button></section>
          <div className="row"><Button className="btn" id="closeGestureSheetBtn">Close</Button></div>
        </dialog>
        <dialog id="importDialog" className="import-dialog" aria-labelledby="importHeading" aria-describedby="importSummary">
          <h2 id="importHeading">Import icons</h2>
          <p id="importSummary"></p>
          <fieldset id="importCleanupChoices">
            <legend>Import preparation</legend>
            <label className="row"><input type="radio" name="importPreparation" id="importOnly" defaultChecked /> Just import — keep artwork and variants</label>
            <label className="row"><input type="radio" name="importPreparation" id="importCleanup" /> Import and clean up</label>
            <p id="importCleanupHelp">Cleanup keeps one editable outline per family, removes -outline from library names and generates fills on export. Existing outlines are preferred. Missing outlines stay intact and flagged for guided inset / Pen repair. Groups, layer names and color roles are kept; the untouched import is saved in Library versions. This does not simplify anchors or guess that two different drawings are equivalent. Choose single or multicolor / accent output in Library properties.</p>
          </fieldset>
          <label className="row"><input type="checkbox" id="importReplace" /> Replace entire library</label>
          <label className="row" id="importTokensRow" hidden><input type="checkbox" id="importLibraryTokens" /> Use imported library properties / tokens</label>
          <p>Replace removes all current icons, components and library settings. The previous library is saved in Library versions. Add keeps existing icons and renames conflicting incoming names.</p>
          <div className="row"><Button className="btn" id="cancelImportBtn">Cancel</Button><Button className="btn" id="confirmImportBtn">Add icons</Button></div>
        </dialog>


  </>;
}
