/** Rules for fingers and Pencil on the canvas. Positions are client pixels; views are {x, y, s} in icon units. */
export const VIEW_MOVE_THRESHOLD = 8;
export const PALM_COOLDOWN = 500;
export const VIEW_SIZE = { min: 1.2, max: 40 };

const midpoint = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const spread = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y);

/** the view after two fingers move, keeping the icon point under their midpoint in place; square is the drawn view on screen */
export function pinchView(from, to, view, square) {
  const start = midpoint(from), end = midpoint(to), before = spread(from), after = spread(to);
  const ratio = before && after ? before / after : 1;
  const s = Math.max(VIEW_SIZE.min, Math.min(VIEW_SIZE.max, view.s * ratio));
  const x = view.x + (start.x - square.left) / square.size * view.s, y = view.y + (start.y - square.top) / square.size * view.s;
  return { x: x - (end.x - square.left) / square.size * s, y: y - (end.y - square.top) / square.size * s, s };
}

/**
 * Which fingers count. down() answers what a new finger does: 'edit' (it may start a gesture), 'view' (it is the
 * second finger of a view move) or 'ignore'.
 */
export function createTouchRules(now = () => performance.now()) {
  const fingers = new Map();
  let view = null, pencil = null, pencilLifted = -Infinity, pencilSeen = false, pencilOnly = false;
  let fingersSelect = false; // the draw layout: a finger never draws there, so Pencil only has nothing to stop
  return {
    get pencilSeen() { return pencilSeen; },
    get pencilOnly() { return pencilOnly; },
    set pencilOnly(value) { pencilOnly = value; },
    set fingersSelect(value) { fingersSelect = value; },
    down(id, point) {
      if (pencil !== null || now() - pencilLifted < PALM_COOLDOWN) return 'ignore';
      fingers.set(id, point);
      if (view || fingers.size > 2) return 'ignore';
      if (fingers.size === 2) { view = { ids: [...fingers.keys()], from: [...fingers.values()], moving: false }; return 'view'; }
      return pencilOnly && !fingersSelect ? 'ignore' : 'edit';
    },
    /** the two fingers' start and current positions once they have moved the view, otherwise null */
    move(id, point) {
      if (!fingers.has(id)) return null;
      fingers.set(id, point);
      if (!view?.ids.every(key => fingers.has(key)) || !view.ids.includes(id)) return null;
      const to = view.ids.map(key => fingers.get(key));
      if (!view.moving) view.moving = to.some((p, i) => Math.hypot(p.x - view.from[i].x, p.y - view.from[i].y) >= VIEW_MOVE_THRESHOLD);
      return view.moving ? { from: view.from, to } : null;
    },
    up(id) { fingers.delete(id); if (!fingers.size) view = null; },
    pencilDown(id) {
      pencil = id; fingers.clear(); view = null;
      if (!pencilSeen) { pencilSeen = true; pencilOnly = true; }
    },
    pencilUp(id) { if (pencil === id) { pencil = null; pencilLifted = now(); } },
  };
}
