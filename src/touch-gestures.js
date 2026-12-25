/** Rules for fingers and Pencil on the canvas. Positions are client pixels; views are {x, y, s} in icon units. */
export const VIEW_MOVE_THRESHOLD = 8;
export const PALM_COOLDOWN = 500;
export const TAP_TIME = 350;
export const VIEW_SIZE = { min: 1.2, max: 40 };

const midpoint = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const spread = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y);

/** degrees fingers must turn before the canvas turns, so that a pinch does not tilt it; and how close to a quarter turn it settles on it */
export const TWIST_START = 10, TWIST_SETTLE = 4;
const whole = angle => { const a = ((angle + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a || 0; };
const direction = ([a, b]) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
/** how far two fingers have turned, in degrees clockwise */
export const twistOf = (from, to) => whole(direction(to) - direction(from));
/** {x, y} turned by degrees clockwise on the screen */
export function turned({ x, y }, degrees) { const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { x: x * c - y * s, y: x * s + y * c }; }

/**
 * The view after two fingers move, keeping the icon point under their midpoint in place. `square` is the drawn view on
 * screen before it is turned; the canvas turns around its middle by `r` degrees clockwise, absent when upright.
 */
export function pinchView(from, to, view, square, twist = 0) {
  const before = spread(from), after = spread(to), half = square.size / 2, ratio = before && after ? before / after : 1;
  const s = Math.max(VIEW_SIZE.min, Math.min(VIEW_SIZE.max, view.s * ratio)), was = view.r || 0;
  let r = whole(was + twist); const quarter = Math.round(r / 90) * 90; if (twist && Math.abs(r - quarter) <= TWIST_SETTLE) r = whole(quarter);
  // from a screen position to one on the upright square, whose corner is 0, 0
  const flat = (point, angle) => { const p = turned({ x: point.x - square.left - half, y: point.y - square.top - half }, -angle); return { x: p.x + half, y: p.y + half }; };
  const start = flat(midpoint(from), was), end = flat(midpoint(to), r);
  return { x: view.x + start.x / square.size * view.s - end.x / square.size * s, y: view.y + start.y / square.size * view.s - end.y / square.size * s, s, ...(r ? { r } : {}) };
}

/**
 * Which fingers count. down() answers what a new finger does: 'edit' (it may start a gesture), 'view' (it is the
 * second finger of a view move) or 'ignore'.
 */
export function createTouchRules(now = () => performance.now()) {
  const fingers = new Map();
  let view = null, pencil = null, pencilLifted = -Infinity, pencilSeen = false, pencilOnly = false;
  let tap = null; // { from: Map, since }: fingers that landed together and have not moved
  let fingersSelect = false; // the draw layout: a finger never draws there, so Pencil only has nothing to stop
  return {
    get pencilSeen() { return pencilSeen; },
    get pencilOnly() { return pencilOnly; },
    set pencilOnly(value) { pencilOnly = value; },
    set fingersSelect(value) { fingersSelect = value; },
    down(id, point) {
      if (pencil !== null || now() - pencilLifted < PALM_COOLDOWN) return 'ignore';
      fingers.set(id, point);
      if (fingers.size === 1) tap = { from: new Map(), since: now() }; tap?.from.set(id, point);
      if (view || fingers.size > 2) return 'ignore';
      if (fingers.size === 2) { view = { ids: [...fingers.keys()], from: [...fingers.values()], moving: false }; return 'view'; }
      return pencilOnly && !fingersSelect ? 'ignore' : 'edit';
    },
    /** the two fingers' start and current positions once they have moved the view, otherwise null */
    move(id, point) {
      if (!fingers.has(id)) return null;
      fingers.set(id, point);
      const start = tap?.from.get(id); if (start && Math.hypot(point.x - start.x, point.y - start.y) >= VIEW_MOVE_THRESHOLD) tap = null;
      if (!view?.ids.every(key => fingers.has(key)) || !view.ids.includes(id)) return null;
      const to = view.ids.map(key => fingers.get(key));
      if (!view.moving) view.moving = to.some((p, i) => Math.hypot(p.x - view.from[i].x, p.y - view.from[i].y) >= VIEW_MOVE_THRESHOLD);
      return view.moving ? { from: view.from, to } : null;
    },
    /** how many fingers were tapped together, two or more, once the last of them lifts; otherwise 0 */
    up(id, cancelled = false) {
      if (!fingers.delete(id)) return 0; if (cancelled) tap = null;
      if (fingers.size) return 0;
      const count = tap && now() - tap.since <= TAP_TIME ? tap.from.size : 0; view = tap = null; return count > 1 ? count : 0;
    },
    pencilDown(id) {
      pencil = id; fingers.clear(); view = tap = null;
      if (!pencilSeen) { pencilSeen = true; pencilOnly = true; }
    },
    pencilUp(id) { if (pencil === id) { pencil = null; pencilLifted = now(); } },
  };
}
