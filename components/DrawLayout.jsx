// The iPad draw layout's own controls. Like the shell it keeps no state: src/draw-layout.js wires and updates them.
const PATHS = {
  icons: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  layers: <><path d="M12 4l9 5-9 5-9-5z" /><path d="M3 14l9 5 9-5" /></>,
  previous: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  undo: <path d="M9 4L4 9l5 5M4 9h10a5 5 0 0 1 0 10h-3" />,
  redo: <path d="M15 4l5 5-5 5M20 9H10a5 5 0 0 0 0 10h3" />,
  object: <path d="M6 3l12 9-5.4 1.3 3.2 6-2.6 1.4-3.2-6L6 18z" fill="currentColor" />,
  edge: <><path d="M7.500 16.500l9-9" strokeWidth="3" /><circle cx="5" cy="19" r="2.300" /><circle cx="19" cy="5" r="2.300" /></>,
  anchor: <><path d="M3.500 19C4.500 11 8 7 12 7s7.500 4 8.500 12" /><rect x="9" y="4" width="6" height="6" fill="currentColor" /></>,
  align: <path d="M4 3v18M8 7h10v4H8zM8 14h6v4H8z" />,
  alignLeft: <path d="M4 3v18M8 7h10v4H8zM8 14h6v4H8z" />, alignCenter: <path d="M12 3v18M6 7h12v4H6zM9 14h6v4H9z" />, alignRight: <path d="M20 3v18M6 7h10v4H6zM10 14h6v4h-6z" />,
  alignTop: <path d="M3 4h18M7 8v10h4V8zM14 8v6h4V8z" />, alignMiddle: <path d="M3 12h18M7 6v12h4V6zM14 9v6h4V9z" />, alignBottom: <path d="M3 20h18M7 6v10h4V6zM14 10v6h4v-6z" />,
  parallel: <path d="M8 20L12 4M13 20l4-16" />,
  square: <path d="M5 4v15h15M5 13.500h5.500V19" />,
  draw: <path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" />,
  rect: <rect x="4" y="5" width="16" height="14" rx="1" />,
  triangle: <path d="M12 4l8 16H4z" />,
  oval: <ellipse cx="12" cy="12" rx="8" ry="5.5" />,
  erase: <path d="M8.500 19h11M4.500 14.500L14 5a1.800 1.800 0 0 1 2.500 0l3 3a1.800 1.800 0 0 1 0 2.500L11 19H8zM9 10l5.500 5.500" />,
  array: <path d="M3 9h4v6H3zM10 9h4v6h-4zM17 9h4v6h-4z" />,
  lines: <><path d="M4 20 20 4" /><circle cx="12" cy="12" r="2.6" /></>,
  snap: <><path d="M5 5h.01M12 5h.01M19 5h.01M5 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01" /><circle cx="12" cy="12" r="2.6" /></>,
  nudge: <path d="M12 4v16M4 12h16M9.500 6.500L12 4l2.500 2.500M9.500 17.500L12 20l2.500-2.500M6.500 9.500L4 12l2.500 2.500M17.500 9.500L20 12l-2.500 2.500" />,
  mirror: <><path d="M12 3v18" strokeDasharray="2 3" /><path d="M9 7L3 18h6zM15 7l6 11h-6z" /></>,
  paint: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 4h5a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-5z" fill="currentColor" /></>,
  view: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  original: <><rect x="3.5" y="3.5" width="12" height="12" rx="2" strokeDasharray="2.4 2.4" /><rect x="8.500" y="8.500" width="12" height="12" rx="2" /></>,
  marquee: <rect x="4" y="5" width="16" height="14" rx="1.5" strokeDasharray="3 2.4" />,
  lasso: <path d="M8.500 16.500C2.500 14.500 2 5 12 4.500s11.500 11 1.500 12.200c-3 .4-6-.6-6 1.300 0 1.700 3 1.500 2.500 3.500" />,
  folder: <path d="M3 7.500a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 11v5M9.500 13.500h5" />,
  fold: <path d="M15 6l-6 6 6 6" />,
  guides: <><rect x="4" y="4" width="16" height="16" rx="1.5" /><circle cx="12" cy="12" r="8" /><path d="M4 4l16 16M20 4L4 20" /></>,
  paste: <><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V4h6v1M9 11h6M9 15h4" /></>,
  up: <path d="M6 14l6-6 6 6" />, down: <path d="M6 10l6 6 6-6" />, left: <path d="M14 6l-6 6 6 6" />, right: <path d="M10 6l6 6-6 6" />,
  previews: <path d="M7 10l5 5 5-5" />,
  delete: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  corner: <><path d="M5 20V11a6 6 0 0 1 6-6h9" /><path d="M5 5h.01" strokeWidth="3" /></>,
  thinner: <path d="M6 12h12" />,
  thicker: <path d="M6 12h12M12 6v12" />,
};
const Icon = ({ name, ...props }) => <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>{PATHS[name]}</svg>;
const Bar = ({ action, label, icon = action }) => <button type="button" data-draw={action} aria-label={label}><Icon name={icon} /></button>;
const Tool = ({ action, label }) => <button type="button" data-draw={action} aria-pressed="false"><Icon name={action} /><span>{label}</span></button>;

const Step = ({ value, label }) => <div className="draw-step" data-step={value}>
  <button type="button" data-draw={`${value}Less`} aria-label={`Less: ${label}`}><Icon name="thinner" /></button>
  <output id={`draw-${value}`} aria-label={label} /><small aria-hidden="true">{label}</small>
  <button type="button" data-draw={`${value}More`} aria-label={`More: ${label}`}><Icon name="thicker" /></button>
</div>;

/** wired by src/slider-field.js */
const Slider = ({ name, label }) => <div className="slider" data-slider={name}>
  <div className="slider-top"><span className="slider-name">{label}</span><input type="text" inputMode="decimal" autoComplete="off" enterKeyHint="done" role="spinbutton" aria-label={label} readOnly /></div>
  <div className="slider-field" aria-hidden="true"><small /><small /><i /></div>
</div>;
const STYLES = ['Sharp', 'Round', 'Chamfer'], ENDS = [['butt', 'Flat'], ['square', 'Square'], ['round', 'Round']];

const Number = ({ name, label }) => <input type="text" inputMode="decimal" autoComplete="off" enterKeyHint="done" data-point={name} aria-label={label} />;
const Kind = () => ['Corner', 'Smooth'].map(name => <button key={name} type="button" data-point-kind-of={name.toLowerCase()} aria-label={`${name} point`} aria-pressed="false">{name}</button>);

export function DrawLayout() {
  return <>
    <div className="draw-top" role="group" aria-label="Icon">
      <button type="button" data-draw="icons" aria-label="Icon list" aria-haspopup="dialog"><Icon name="icons" /></button>
      <Bar action="previous" label="Previous icon" />
      <button type="button" className="draw-title" data-draw="title" aria-haspopup="dialog"><b id="drawName" /><small id="drawCount" /><i id="drawQuarters" aria-hidden="true" /></button>
      <Bar action="next" label="Next icon" />
      <span id="drawSave" role="alert" hidden />
      <span className="spacer" />
      <div className="draw-point" id="drawPoint" role="group" aria-label="Point" data-empty="">
        <small className="draw-point-hint">Select a point to see its numbers.</small>
        <output className="point-readout" aria-live="off" hidden />
        <span className="draw-numbers" hidden>
          <label><small>X</small><Number name="x" label="X" /></label><label><small>Y</small><Number name="y" label="Y" /></label>
          {['In', 'Out'].map(side => <span key={side} data-side={side.toLowerCase()}><small>{side}</small><Number name={`${side.toLowerCase()}.angle`} label={`${side} angle`} /><small aria-hidden="true">°</small><Number name={`${side.toLowerCase()}.length`} label={`${side} length`} /></span>)}
        </span>
        <span className="draw-corner-kind" hidden><Kind /></span>
        <label className="draw-tenth" hidden><input type="checkbox" /> Snap 0.1</label>
      </div>
      <button type="button" data-draw="undo" aria-label="Undo" title="Or tap with two fingers"><Icon name="undo" /><span>Undo</span></button>
      <button type="button" data-draw="redo" aria-label="Redo" title="Or tap with three fingers"><Icon name="redo" /><span>Redo</span></button>
      <button type="button" data-draw="full">All tools</button>
      <button type="button" data-draw="layers" aria-label="Layers" aria-expanded="false" aria-controls="drawLayers"><Icon name="layers" /></button>
    </div>
    <div className="draw-rail" role="group" aria-label="Drawing">
      <div className="draw-level" id="drawLevel" role="group" aria-label="Select">
        <Tool action="object" label="Object" />
        <Tool action="edge" label="Edge" />
        <Tool action="anchor" label="Anchor" />
      </div>
      <button type="button" data-draw="area" aria-pressed="false" title="Tap again to change between a box and a lasso"><Icon name="marquee" /><Icon name="lasso" /><span>Marquee</span></button>
      <hr />
      <div className="draw-level draw-shape-level" id="drawShapeLevel" role="group" aria-label="Draw tools">
        <button type="button" data-draw="draw" aria-pressed="false" aria-label="Draw"><span className="draw-shape-icon"><Icon name="draw" data-shape-icon="pen" /><Icon name="rect" data-shape-icon="rect" /><Icon name="triangle" data-shape-icon="triangle" /><Icon name="oval" data-shape-icon="ellipse" /></span><span>Draw</span></button>
        {[['rect', 'Rectangle'], ['triangle', 'Triangle'], ['ellipse', 'Oval']].map(([shape, label]) => <button key={shape} type="button" data-draw={`shape-${shape}`} aria-label={label} aria-pressed="false" hidden><Icon name={shape === 'ellipse' ? 'oval' : shape} /></button>)}
      </div>
      <Tool action="erase" label="Erase" />
      <Tool action="paste" label="Paste" />
      <hr />
      <button type="button" data-draw="mirror" aria-label="Mirror" aria-pressed="false" title="Hold for its options"><Icon name="mirror" /><span>Mirror</span><small id="drawMirrorShown" aria-hidden="true">…</small></button>
      <button type="button" data-draw="array" aria-label="Array" aria-expanded="false" aria-controls="drawArray" aria-pressed="false"><Icon name="array" /><span>Array</span></button>
      <button type="button" data-draw="corners" aria-label="Corners" aria-expanded="false" aria-controls="drawCorners"><Icon name="corner" /><span>Corners</span><small id="drawExceptions" aria-hidden="true" /></button>
      <button type="button" data-draw="paint"><Icon name="paint" /><span id="drawPaint">Outline</span></button>
    </div>
    <div className="draw-view" id="drawView" role="group" aria-label="Canvas">
      <button type="button" data-draw="view" aria-expanded="false" aria-controls="drawViewOptions">{['guides', 'original', 'snap', 'lines', 'view', 'fold'].map(name => <span key={name} data-on={name}><Icon name={name} /></span>)}</button>
      <div id="drawViewOptions" hidden>
        <Tool action="guides" label="Guides" />
        <Tool action="original" label="Original" />
        <button type="button" data-draw="snap" aria-pressed="false" title="Hold to change the step"><Icon name="snap" /><span>Snap grid</span><small id="drawSnapStep" aria-hidden="true" /></button>
        <Tool action="lines" label="Snap lines" />
        <button type="button" data-draw="nudge" aria-label="Nudge step" title="Arrow keys move by this; Shift is ten times that"><Icon name="nudge" /><span>Nudge</span><small id="drawNudgeStep" aria-hidden="true" /></button>
      </div>
    </div>
    <div className="draw-start" id="drawStart" role="group" aria-label="Start" hidden>
      <button type="button" data-draw="startPaste" className="main" />
      <button type="button" data-draw="startOriginal" className="main">Start from original</button>
      <button type="button" data-draw="startLater">Not now</button>
    </div>
    <div className="draw-dock">
      <div className="draw-previews" id="drawPreviews">
        <button type="button" data-draw="previews" aria-label="Hide previews" aria-expanded="true"><span>Real size</span><Icon name="previews" /></button>
        <div className="draw-sizes light" id="drawLight" /><div className="draw-sizes dark" id="drawDark" /><div className="draw-sizes dark" id="drawMono" hidden />
      </div>
      <div className="draw-selection" id="drawSelection" role="group" aria-label="Selection" hidden>
        <button type="button" data-draw="delete"><Icon name="delete" /><span>Delete</span></button>
        <div className="draw-edges" id="drawEdges" role="group" aria-label="Edges" hidden>
          <button type="button" data-draw="parallel"><Icon name="parallel" /><span>Parallel</span></button>
          <button type="button" data-draw="square"><Icon name="square" /><span>Right angle</span></button>
          <p id="drawEdgeNote" aria-live="polite" />
        </div>
        <button type="button" data-draw="align" aria-expanded="false" aria-controls="drawAlign"><Icon name="align" /><span>Align</span></button>
        <Slider name="weight" label="Thickness" />
        <button type="button" data-draw="color" aria-expanded="false" aria-controls="drawColors"><i aria-hidden="true"><b /><b /></i><span id="drawColorName" /></button>
        <button type="button" data-draw="pulses" aria-expanded="false" aria-controls="drawPulses" aria-pressed="false">Pulses</button>
        <button type="button" data-draw="corner" aria-expanded="false" aria-controls="drawCorners" hidden><Icon name="corner" /><span /></button>
        <button type="button" data-draw="group" hidden>Group</button>
        <button type="button" data-draw="flatten" title="Turn it into plain paths" hidden>Flatten</button>
      </div>
    </div>
    <div className="icon-sheet draw-shapes" id="drawShapes" role="dialog" aria-label="Draw shapes" tabIndex={-1} hidden>
      <div role="radiogroup" aria-label="Shape">
        {[['pen', 'draw', 'Pencil'], ['rect', 'rect', 'Rectangle'], ['triangle', 'triangle', 'Triangle'], ['ellipse', 'oval', 'Oval']].map(([shape, icon, label]) => <button key={shape} type="button" data-draw-shape={shape} role="radio" aria-checked="false"><Icon name={icon} /><span>{label}</span></button>)}
      </div>
      <hr />
      <label><input type="checkbox" /> <span>Pin shapes to toolbar</span></label>
    </div>
    <div className="draw-chip" id="drawChip" role="group" aria-label="What the new shape does" hidden>
      <button type="button" data-chip="join" aria-pressed="false">Join</button>
      <button type="button" data-chip="cut" aria-pressed="false">Cut</button>
      <button type="button" data-chip="apart" aria-pressed="false">Apart</button>
    </div>
    <div className="draw-array" id="drawArray" role="group" aria-label="Array" hidden>
      <div id="drawModifierChips" className="draw-kinds" role="group" aria-label="Mirrors and arrays" hidden />
      <div className="draw-kinds" role="group" aria-label="Arrangement">
        <button type="button" data-kind="row" aria-pressed="false">Linear</button>
        <button type="button" data-kind="grid" aria-pressed="false">Grid</button>
        <button type="button" data-kind="around" aria-pressed="false">Around</button>
      </div>
      <div className="draw-kinds draw-two" id="drawArrayDirection" role="group" aria-label="Direction"><button type="button" data-array-angle="0" aria-pressed="false">Horizontal</button><button type="button" data-array-angle="90" aria-pressed="false">Vertical</button></div>
      <output id="drawArrayAngle" hidden />
      <Step value="count" label="Count" /><Step value="rows" label="Rows" /><Step value="spacing" label="Spacing" /><Step value="sweep" label="Spread" />
      <span className="spacer" />
      <button type="button" data-draw="arrayAdd">+ Array</button>
      <button type="button" data-draw="arrayOff">Remove</button>
      <button type="button" data-draw="arrayDone">Done</button>
    </div>
    <div className="draw-array" id="drawPulses" role="group" aria-label="Pulses" hidden>
      <Step value="pulseCount" label="Count" /><Step value="pulseRuns" label="Speed" /><Step value="pulseGrow" label="Growth" /><Step value="pulseLength" label="Length" />
      <span className="spacer" />
      <button type="button" data-draw="pulsesPlay" id="drawPulsesPlay">Play</button>
      <button type="button" data-draw="pulsesOff">Remove</button>
      <button type="button" data-draw="pulsesDone">Done</button>
    </div>
    <div className="draw-array" id="drawAlign" role="group" aria-label="Align" hidden>
      {[['Across', ['Left', 'Center', 'Right']], ['Up and down', ['Top', 'Middle', 'Bottom']]].map(([group, ways]) => <div key={group} className="draw-kinds" role="group" aria-label={group}>
        {ways.map(way => <button key={way} type="button" data-align={way.toLowerCase()} aria-label={`Align ${way.toLowerCase()}`}><Icon name={`align${way}`} /></button>)}
      </div>)}
      <label className="draw-tenth"><input type="checkbox" data-align-option="together" /> Keep together</label>
      <label className="draw-tenth"><input type="checkbox" data-align-option="pixel" /> Snap to pixel</label>
      <label className="draw-tenth"><input type="checkbox" data-align-option="distribute" /> Distribute</label>
      <button type="button" data-draw="evenOut" title="Same gap and same height for every wave" hidden>Even out</button>
      <span id="drawAlignNote" aria-live="polite" />
      <span className="spacer" />
      <button type="button" data-draw="alignDone">Done</button>
    </div>
    <div className="draw-array" id="drawColors" role="group" aria-label="Color options" hidden>
      <div className="draw-kinds draw-color-parts" role="radiogroup" aria-label="Part">
        <button type="button" role="radio" data-color-part="line" aria-checked="false"><i aria-hidden="true" />Line</button>
        <button type="button" role="radio" data-color-part="fill" aria-checked="false"><i aria-hidden="true" />Fill</button>
      </div>
      <button type="button" data-color="automatic" aria-pressed="false">Automatic</button>
      <div data-colors />
      <label className="draw-color-custom"><input type="color" aria-label="Custom" />Custom</label>
      <button type="button" data-color="none" aria-pressed="false" hidden>None</button>
      <span id="drawColorNote" aria-live="polite" />
      <span className="spacer" />
      <button type="button" data-draw="colorDone">Done</button>
    </div>
    <div className="draw-array" id="drawMirror" role="group" aria-label="Mirror options" hidden>
      <span id="drawMirrorOf">Whole icon</span>
      <div className="draw-kinds draw-two" role="group" aria-label="Direction">
        <button type="button" data-mirror-way="x" aria-label="X: left and right" aria-pressed="false"><b>X</b><small>left, right</small></button>
        <button type="button" data-mirror-way="y" aria-label="Y: top and bottom" aria-pressed="false"><b>Y</b><small>top, bottom</small></button>
      </div>
      <div className="draw-kinds"><button type="button" data-draw="mirrorCut" aria-pressed="false">Cut at the line</button></div>
      <div className="draw-kinds draw-two"><button type="button" data-draw="mirrorMerge" aria-label="Merge points" aria-describedby="drawMirrorCount" aria-pressed="false"><b>Merge points</b><small id="drawMirrorCount" /></button></div>
      <Slider name="mirrorSnap" label="Snap distance" />
      <span className="spacer" />
      <button type="button" data-draw="mirrorStraight">Straighten</button>
      <button type="button" data-draw="mirrorFlatten">Flatten</button>
      <button type="button" data-draw="mirrorDetach">Detach</button>
      <button type="button" data-draw="mirrorAdd">+ Mirror</button>
      <button type="button" data-draw="mirrorRemove" hidden>Remove</button>
      <button type="button" data-draw="mirrorDone">Done</button>
    </div>
    <div className="draw-array" id="drawCorners" role="group" aria-label="Corner options" hidden>
      <div className="draw-kinds" role="group" aria-label="What to change">
        <button type="button" data-corner-of="icon" aria-pressed="false">Whole icon</button>
        <button type="button" data-corner-of="own" aria-pressed="false">Selected point</button>
      </div>
      <div className="draw-kinds corner-styles" role="group" aria-label="Corners">{STYLES.map(name => <button key={name} type="button" data-corner-style={name.toLowerCase()} aria-pressed="false">{name}</button>)}</div>
      <Slider name="corner" label="Corner size" />
      <div className="corner-ends"><small aria-hidden="true">Line ends</small><div className="draw-kinds" role="group" aria-label="Line ends">{ENDS.map(([end, name]) => <button key={end} type="button" data-corner-end={end} aria-label={`${name} ends`} aria-pressed="false">{name}</button>)}</div></div>
      <span className="spacer" />
      <output id="drawCornerNote" />
      <button type="button" data-draw="cornersReset" hidden>Reset all</button>
      <button type="button" data-draw="cornersDone">Done</button>
    </div>
    <section className="draw-layers" id="drawLayers" aria-label="Layers" hidden>
      <header><h2>Layers</h2><button type="button" data-draw="newGroup" aria-label="New group"><Icon name="folder" /></button><span className="spacer" /><button type="button" id="drawSeveral" aria-pressed="false" title="Tap several layers to select them together">Select</button></header>
      <div className="draw-rows" id="drawRows" />
    </section>
    <div className="draw-scrim" id="drawScrim" hidden />
    <section className="draw-list" id="drawList" role="dialog" aria-label="Icons" tabIndex={-1} hidden>
      <header>
        <input id="drawSearch" type="search" aria-label="Search icons" placeholder="Search icons" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
        <div className="draw-filter" role="group" aria-label="Show">
          <button type="button" data-filter="todo" aria-pressed="false">To draw</button>
          <button type="button" data-filter="drawn" aria-pressed="false">Drawn</button>
          <button type="button" data-filter="all" aria-pressed="false">All</button>
        </div>
        <div className="draw-filter draw-arrange" id="drawArrange" role="group" aria-label="Arrange by" hidden>
          <button type="button" data-arrange="function" aria-pressed="true">Function</button>
          <button type="button" data-arrange="media" aria-pressed="false">Media</button>
        </div>
        <p id="drawProgress" />
      </header>
      <div className="draw-tiles" id="drawTiles" />
    </section>
    <div className="icon-sheet" id="iconSheet" role="menu" aria-label="Icon actions" tabIndex={-1} hidden>
      <h2 />
      <div className="sheet-items" role="none" />
      <form hidden><input type="text" aria-label="Icon name" autoComplete="off" autoCapitalize="sentences" spellCheck={false} enterKeyHint="done" /><button type="submit">Save</button><p role="alert" /></form>
    </div>
    <div className="draw-top draw-pastebar" id="pasteBar" role="group" aria-label="Picture" hidden>
      <span className="draw-kinds" id="pasteModes" role="group" aria-label="What a drag does">
        <button type="button" data-paste="move" aria-pressed="true">Move</button>
        <button type="button" data-paste="crop" aria-pressed="false">Crop</button>
      </span>
      <span className="spacer" />
      <button type="button" data-paste="cancel">Cancel</button>
      <button type="button" className="main" data-paste="place">Place</button>
    </div>
    <svg className="draw-pasteart" id="pasteArt" hidden role="img" aria-label="The picture over the icon"><g id="pastePicture" /><g id="pasteFrame" /></svg>
    <div className="draw-pastehere" id="pasteEmpty" hidden>
      <p id="pasteHint">Tap here, then choose Paste</p>
      <div id="pasteBox" contentEditable="true" suppressContentEditableWarning inputMode="none" role="textbox" aria-labelledby="pasteHint" />
      <button type="button" data-paste="choose">Choose file</button>
    </div>
    <div className="draw-pixels" id="pastePixels" role="group" aria-label="Pixel view" hidden>
      <canvas id="pasteLoupe" width="24" height="24" role="img" aria-label="The picture in real pixels" />
      <div className="draw-pixelset">
        <div className="draw-kinds" role="group" aria-label="Size of the icon in pixels">{[16, 20, 24, 32].map(size => <button type="button" key={size} data-pixels={size} aria-pressed="false">{size}</button>)}</div>
        <div className="draw-nudge" role="group" aria-label="Move by an eighth of a pixel">{['left', 'right', 'up', 'down'].map(way => <button type="button" key={way} data-paste={way} aria-label={`Nudge ${way}`}><Icon name={way} /></button>)}</div>
        <div className="draw-nudge" role="group" aria-label="Size of the picture"><button type="button" data-paste="smaller" aria-label="Smaller picture"><Icon name="thinner" /></button><button type="button" data-paste="larger" aria-label="Larger picture"><Icon name="thicker" /></button><button type="button" data-paste="fit" title="Fit the part that shows to the live area">Fit</button></div>
        <button type="button" className="wide" data-paste="clearest">Clearest position</button>
        <output id="pasteAt" />
        <div className="draw-nudge"><button type="button" data-paste="editable" hidden>Make editable</button><button type="button" data-paste="another">Replace</button><button type="button" data-paste="remove" hidden>Remove</button></div>
        <p id="pasteCredit" hidden />
      </div>
    </div>
    <input id="pasteFile" type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg" aria-label="Choose a picture" hidden />
    <button type="button" className="draw-fit" data-draw="fit" hidden>Fit</button>
  </>;
}
