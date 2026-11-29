// parts-toolbar.js — the build palette: every placeable part and how it is built.
// One clear job: define parts, their cost/keys, and spawn them into the engine.

'use strict';

/** The seven placeable parts, in toolbar order. Keys 1-7 select them. */
const PART_DEFS = [
  { id: 'beam',   key: '1', name: 'Beam',   icon: '━', color: '#b4763a', desc: 'Wood beam — snap ends to joints', cost: 10 },
  { id: 'box',    key: '2', name: 'Box',    icon: '▣', color: '#c98f2e', desc: 'Crate — stackable, heavy', cost: 15 },
  { id: 'ball',   key: '3', name: 'Ball',   icon: '●', color: '#3f8f4f', desc: 'Bouncy ball — rolls and drops', cost: 5 },
  { id: 'wheel',  key: '4', name: 'Wheel',  icon: '◉', color: '#4a4a52', desc: 'Wheel — build a vehicle', cost: 20 },
  { id: 'rope',   key: '5', name: 'Rope',   icon: '〰', color: '#8a6d3b', desc: 'Rope — hangs, swings, pulls only', cost: 8 },
  { id: 'spring', key: '6', name: 'Spring', icon: '∿', color: '#c94f6d', desc: 'Spring — bouncy connector', cost: 12 },
  { id: 'anchor', key: '7', name: 'Anchor', icon: '⚓', color: '#5b7fa6', desc: 'Anchor — a fixed joint in the sky', cost: 0 },
];

/** Tools that act on the world instead of placing a part. */
const TOOL_DEFS = [
  { id: 'bomb', key: 'B', name: 'Boom', icon: '💥', desc: 'Click to detonate — test your build' },
  { id: 'wind', key: 'W', name: 'Wind', icon: '🌬', desc: 'Toggle a sideways gale' },
  { id: 'grab', key: 'G', name: 'Grab', icon: '✋', desc: 'Drag any part around' },
];

const SNAP_RADIUS = 26;

/** Find a particle near (x,y) to snap a beam end onto, or null. Fixed anchors count. */
function findSnapParticle(engine, x, y) {
  let best = null, bestD = SNAP_RADIUS;
  for (const p of engine.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** Place one part at (x,y). angle rotates beams/boxes. Returns what was made. */
function placePart(engine, partId, x, y, angle) {
  angle = angle || 0;
  switch (partId) {
    case 'beam': {
      const len = 90;
      const dx = Math.cos(angle) * len / 2, dy = Math.sin(angle) * len / 2;
      const a = findSnapParticle(engine, x - dx, y - dy)
        || engine.addParticle(x - dx, y - dy, 1, false);
      const b = findSnapParticle(engine, x + dx, y + dy)
        || engine.addParticle(x + dx, y + dy, 1, false);
      const c = engine.addConstraint(a, b, 'beam', 1);
      return { kind: 'beam', constraint: c, particles: [a, b] };
    }
    case 'box': {
      const s = 34, c = Math.cos(angle), sn = Math.sin(angle);
      const corners = [];
      for (const [ox, oy] of [[-s, -s], [s, -s], [s, s], [-s, s]]) {
        corners.push(engine.addParticle(x + ox * c - oy * sn, y + ox * sn + oy * c, 1.4, false));
      }
      const made = [];
      const links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
      for (const [i, j] of links) made.push(engine.addConstraint(corners[i], corners[j], 'frame', 1));
      return { kind: 'box', particles: corners, constraints: made };
    }
    case 'ball': return { kind: 'ball', ball: engine.addBall(x, y, 16, 'ball') };
    case 'wheel': return { kind: 'wheel', ball: engine.addBall(x, y, 22, 'wheel') };
    case 'rope': {
      const segs = 5, pts = [];
      const anchor = findSnapParticle(engine, x, y) || engine.addParticle(x, y, 0.6, false);
      pts.push(anchor);
      for (let i = 1; i <= segs; i++) {
        const p = engine.addParticle(x + i * 3, y + i * 16, 0.5, false);
        engine.addConstraint(pts[i - 1], p, 'rope', 1);
        pts.push(p);
      }
      return { kind: 'rope', particles: pts };
    }
    case 'spring': {
      const len = 70;
      const dx = Math.cos(angle) * len / 2, dy = Math.sin(angle) * len / 2;
      const a = findSnapParticle(engine, x - dx, y - dy)
        || engine.addParticle(x - dx, y - dy, 0.8, false);
      const b = findSnapParticle(engine, x + dx, y + dy)
        || engine.addParticle(x + dx, y + dy, 0.8, false);
      const c = engine.addConstraint(a, b, 'spring', 1);
      return { kind: 'spring', constraint: c, particles: [a, b] };
    }
    case 'anchor': {
      const p = engine.addParticle(x, y, 1, true);
      p.radius = 7;
      return { kind: 'anchor', particle: p };
    }
    default: return null;
  }
}

/** Delete the nearest dynamic thing to (x,y): ball, particle, or constraint. */
function deleteAt(engine, x, y) {
  let bestD = 30, bestBall = null;
  for (const b of engine.balls) {
    const d = Math.hypot(b.p.x - x, b.p.y - y);
    if (d < bestD + b.radius) { bestD = d; bestBall = b; }
  }
  if (bestBall) { engine.removeBall(bestBall); return 'ball'; }
  let bestP = null; bestD = 30;
  for (const p of engine.particles) {
    if (p.fixed) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; bestP = p; }
  }
  if (bestP) { engine.removeParticle(bestP); return 'part'; }
  return null;
}
