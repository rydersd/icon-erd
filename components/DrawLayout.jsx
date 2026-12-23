// The iPad draw layout's own controls. Like the shell it keeps no state: src/draw-layout.js wires and updates them.
const PATHS = {
  icons: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  layers: <><path d="M12 4l9 5-9 5-9-5z" /><path d="M3 14l9 5 9-5" /></>,
  previous: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  undo: <path d="M9 4L4 9l5 5M4 9h10a5 5 0 0 1 0 10h-3" />,
  redo: <path d="M15 4l5 5-5 5M20 9H10a5 5 0 0 0 0 10h3" />,
  object: <path d="M6 3l12 9-5.4 1.3 3.2 6-2.6 1.4-3.2-6L6 18z" fill="currentColor" />,
  element: <path d="M6 3l12 9-5.4 1.3 3.2 6-2.6 1.4-3.2-6L6 18z" />,
  draw: <path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" />,
  erase: <path d="M8.500 19h11M4.500 14.500L14 5a1.800 1.800 0 0 1 2.500 0l3 3a1.800 1.800 0 0 1 0 2.500L11 19H8zM9 10l5.500 5.500" />,
  array: <path d="M3 9h4v6H3zM10 9h4v6h-4zM17 9h4v6h-4z" />,
  snap: <><path d="M5 5h.01M12 5h.01M19 5h.01M5 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01" /><circle cx="12" cy="12" r="2.6" /></>,
  mirror: <><path d="M12 3v18" strokeDasharray="2 3" /><path d="M9 7L3 18h6zM15 7l6 11h-6z" /></>,
  paint: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 4h5a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-5z" fill="currentColor" /></>,
  original: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  guides: <><rect x="4" y="4" width="16" height="16" rx="1.5" /><circle cx="12" cy="12" r="8" /><path d="M4 4l16 16M20 4L4 20" /></>,
  previews: <path d="M7 10l5 5 5-5" />,
  delete: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  corner: <><path d="M5 20V11a6 6 0 0 1 6-6h9" /><path d="M5 5h.01" strokeWidth="3" /></>,
  thinner: <path d="M6 12h12" />,
  thicker: <path d="M6 12h12M12 6v12" />,
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>;
const Bar = ({ action, label, icon = action }) => <button type="button" data-draw={action} aria-label={label}><Icon name={icon} /></button>;
const Tool = ({ action, label }) => <button type="button" data-draw={action} aria-pressed="false"><Icon name={action} /><span>{label}</span></button>;

const Step = ({ value, label }) => <div className="draw-step" data-step={value}>
  <button type="button" data-draw={`${value}Less`} aria-label={`Less: ${label}`}><Icon name="thinner" /></button>
  <output id={`draw-${value}`} aria-label={label} /><small aria-hidden="true">{label}</small>
  <button type="button" data-draw={`${value}More`} aria-label={`More: ${label}`}><Icon name="thicker" /></button>
</div>;

export function DrawLayout() {
  return <>
    <div className="draw-top" role="group" aria-label="Icon">
      <button type="button" data-draw="icons" aria-label="Icon list" aria-haspopup="dialog"><Icon name="icons" /></button>
      <Bar action="previous" label="Previous icon" />
      <button type="button" className="draw-title" data-draw="title" aria-haspopup="dialog"><b id="drawName" /><small id="drawCount" /></button>
      <Bar action="next" label="Next icon" />
      <span id="drawSave" role="alert" hidden />
      <span className="spacer" />
      <Bar action="undo" label="Undo" />
      <Bar action="redo" label="Redo" />
      <button type="button" data-draw="full">All tools</button>
      <button type="button" data-draw="layers" aria-label="Layers" aria-expanded="false" aria-controls="drawLayers"><Icon name="layers" /></button>
    </div>
    <div className="draw-rail" role="group" aria-label="Drawing">
      <Tool action="object" label="Object" />
      <Tool action="element" label="Element" />
      <Tool action="draw" label="Draw" />
      <Tool action="erase" label="Erase" />
      <hr />
      <button type="button" data-draw="snap" aria-label="Snap" aria-pressed="false"><Icon name="snap" /><span>Snap</span><small id="drawSnapStep" aria-hidden="true" /></button>
      <Tool action="mirror" label="Mirror" />
      <button type="button" data-draw="paint"><Icon name="paint" /><span id="drawPaint">Outline</span></button>
      <Tool action="original" label="Original" />
      <Tool action="guides" label="Guides" />
    </div>
    <div className="draw-dock">
      <div className="draw-previews" id="drawPreviews">
        <button type="button" data-draw="previews" aria-label="Hide previews" aria-expanded="true"><span>Real size</span><Icon name="previews" /></button>
        <div className="draw-sizes light" id="drawLight" /><div className="draw-sizes dark" id="drawDark" />
      </div>
      <div className="draw-selection" id="drawSelection" role="group" aria-label="Selection" hidden>
        <Bar action="delete" label="Delete" />
        <Bar action="thinner" label="Thinner" />
        <output id="drawWeight" />
        <Bar action="thicker" label="Thicker" />
        <button type="button" data-draw="corner" aria-label="Corner" aria-pressed="false" hidden><Icon name="corner" /><span>Corner</span></button>
        <button type="button" data-draw="cornerStyle" hidden />
        <Bar action="cornerSmaller" label="Smaller corner" icon="thinner" />
        <output id="drawCornerSize" />
        <Bar action="cornerLarger" label="Larger corner" icon="thicker" />
        <button type="button" data-draw="array" aria-expanded="false" aria-controls="drawArray"><Icon name="array" /><span>Array</span></button>
        <button type="button" data-draw="group" hidden>Group</button>
      </div>
    </div>
    <div className="draw-chip" id="drawChip" role="group" aria-label="What the new shape does" hidden>
      <button type="button" data-chip="join" aria-pressed="false">Join</button>
      <button type="button" data-chip="cut" aria-pressed="false">Cut</button>
      <button type="button" data-chip="apart" aria-pressed="false">Apart</button>
    </div>
    <div className="draw-array" id="drawArray" role="group" aria-label="Array" hidden>
      <div className="draw-kinds" role="group" aria-label="Arrangement">
        <button type="button" data-kind="row" aria-pressed="false">Row</button>
        <button type="button" data-kind="grid" aria-pressed="false">Grid</button>
        <button type="button" data-kind="around" aria-pressed="false">Around</button>
      </div>
      <Step value="count" label="Count" /><Step value="rows" label="Rows" /><Step value="spacing" label="Spacing" /><Step value="angle" label="Angle" /><Step value="sweep" label="Angle" />
      <span className="spacer" />
      <button type="button" data-draw="arrayOff">Off</button>
      <button type="button" data-draw="arrayDone">Done</button>
    </div>
    <section className="draw-layers" id="drawLayers" aria-label="Layers" hidden>
      <header><h2>Layers</h2><button type="button" id="drawSeveral" aria-pressed="false" title="Tap several layers to select them together">Select</button></header>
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
        <p id="drawProgress" />
      </header>
      <div className="draw-tiles" id="drawTiles" />
    </section>
    <button type="button" className="draw-fit" data-draw="fit" hidden>Fit</button>
  </>;
}
