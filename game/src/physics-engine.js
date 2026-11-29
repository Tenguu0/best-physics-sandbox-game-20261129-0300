// physics-engine.js — the Verlet sandbox core for Gravity Yard.
// One clear job: move particles, satisfy constraints, collide with the world.
// No imports: every other module reads the globals this file defines.

'use strict';

/** A single point mass. Verlet integration: position + previous position. */
class PhysicsParticle {
  constructor(x, y, mass, fixed) {
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.mass = mass || 1;
    this.invMass = fixed ? 0 : 1 / this.mass;
    this.fixed = !!fixed;
    this.radius = 5;
    this.resting = false;
  }
}

/** A distance link between two particles. kind: 'beam' | 'rope' | 'spring' | 'frame'. */
class PhysicsConstraint {
  constructor(a, b, restLength, kind, strength) {
    this.a = a; this.b = b;
    this.rest = restLength;
    this.kind = kind || 'beam';
    this.strength = strength === undefined ? 1 : strength;
    this.broken = false;
    this.strain = 0; // 0 = slack, 1 = at break point
  }
  currentLength() {
    const dx = this.b.x - this.a.x, dy = this.b.y - this.a.y;
    return Math.hypot(dx, dy);
  }
}

/** A round body: one particle with a visible radius (ball, wheel). */
class PhysicsBall {
  constructor(x, y, radius, kind) {
    this.p = new PhysicsParticle(x, y, radius * radius * 0.02, false);
    this.p.radius = radius;
    this.radius = radius;
    this.kind = kind || 'ball'; // 'ball' | 'wheel'
    this.spin = 0;
  }
}

/** The world: gravity, wind, ground segments, particles, constraints, balls. */
class PhysicsEngine {
  constructor(width, height) {
    this.width = width; this.height = height;
    this.gravity = 0.55;
    this.gravityOn = true;
    this.wind = 0; // -1..1, blown sideways
    this.particles = [];
    this.constraints = [];
    this.balls = [];
    this.grounds = []; // {x1,y1,x2,y2} solid segments
    this.iterations = 8;
    this.breakStrain = 1.9; // beams snap when stretched past this
    this.time = 0;
    this.brokenThisStep = 0;
    this.impacts = []; // {x,y,power} for renderer + sound, cleared each frame
  }

  addGround(x1, y1, x2, y2) { this.grounds.push({ x1, y1, x2, y2 }); }

  addParticle(x, y, mass, fixed) {
    const p = new PhysicsParticle(x, y, mass, fixed);
    this.particles.push(p);
    return p;
  }

  addConstraint(a, b, kind, strength) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const c = new PhysicsConstraint(a, b, rest, kind, strength);
    this.constraints.push(c);
    return c;
  }

  addBall(x, y, radius, kind) {
    const ball = new PhysicsBall(x, y, radius, kind);
    this.balls.push(ball);
    return ball;
  }

  removeParticle(p) {
    this.particles = this.particles.filter((q) => q !== p);
    this.constraints = this.constraints.filter((c) => c.a !== p && c.b !== p);
  }

  removeBall(ball) { this.balls = this.balls.filter((b) => b !== ball); }

  removeConstraint(c) { this.constraints = this.constraints.filter((q) => q !== c); }

  /** Blast: push everything away from (x,y) with the given power. */
  explode(x, y, power) {
    const all = this.particles.concat(this.balls.map((b) => b.p));
    for (const p of all) {
      if (p.invMass === 0) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      const force = power * Math.max(0, 1 - d / 260);
      p.px -= (dx / d) * force;
      p.py -= (dy / d) * force - force * 0.25;
    }
    this.impacts.push({ x, y, power: 1 });
  }

  /** One fixed simulation step. dt is folded into the gravity constant. */
  step() {
    this.time++;
    this.brokenThisStep = 0;
    const g = this.gravityOn ? this.gravity : 0;
    const all = this.particles.concat(this.balls.map((b) => b.p));
    for (const p of all) {
      if (p.invMass === 0) continue;
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      p.x += vx + this.wind * 0.12;
      p.y += vy + g;
    }
    for (let i = 0; i < this.iterations; i++) this.satisfyConstraints();
    for (const p of all) this.collideWorld(p);
    this.collideBalls();
  }

  satisfyConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      c.strain = Math.abs(diff);
      // Ropes only pull, never push.
      if (c.kind === 'rope' && diff < 0) continue;
      // Springs are soft: only part of the correction each pass.
      const k = c.kind === 'spring' ? 0.25 * c.strength : c.strength;
      // Beams snap under extreme strain.
      if (c.kind === 'beam' && Math.abs(diff) > 0.9) {
        c.broken = true; this.brokenThisStep++;
        this.impacts.push({ x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2, power: 0.6 });
        continue;
      }
      const w = c.a.invMass + c.b.invMass;
      if (w === 0) continue;
      const ox = dx * diff * k, oy = dy * diff * k;
      c.a.x += ox * (c.a.invMass / w);
      c.a.y += oy * (c.a.invMass / w);
      c.b.x -= ox * (c.b.invMass / w);
      c.b.y -= oy * (c.b.invMass / w);
    }
  }

  /** Circle vs ground-segment collision, plus the world walls and floor. */
  collideWorld(p) {
    const r = p.radius;
    for (const g of this.grounds) {
      const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = g.x1 + dx * t, cy = g.y1 + dy * t;
      const ddx = p.x - cx, ddy = p.y - cy;
      const d = Math.hypot(ddx, ddy);
      if (d < r && d > 0.0001) {
        const push = (r - d) / d;
        const impact = Math.abs((p.y - p.py)) + Math.abs((p.x - p.px));
        p.x += ddx * push; p.y += ddy * push;
        if (impact > 6) this.impacts.push({ x: p.x, y: p.y, power: Math.min(1, impact / 14) });
        p.resting = true;
      }
    }
    if (p.x < r) { p.x = r; }
    if (p.x > this.width - r) { p.x = this.width - r; }
    if (p.y > this.height - r) {
      p.y = this.height - r;
      const impact = Math.abs(p.y - p.py);
      if (impact > 7) this.impacts.push({ x: p.x, y: p.y, power: Math.min(1, impact / 14) });
    }
    if (p.y < r) { p.y = r; }
  }

  /** Cheap ball-vs-ball push-apart so piles of balls stay fair. */
  collideBalls() {
    const balls = this.balls;
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i].p, b = balls[j].p;
        const rr = balls[i].radius + balls[j].radius;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.0001 && d < rr) {
          const push = (rr - d) / d / 2;
          a.x -= dx * push; a.y -= dy * push;
          b.x += dx * push; b.y += dy * push;
        }
      }
    }
  }

  /** Fraction of live constraints that are unstrained: the stability meter's input. */
  stabilityScore() {
    const live = this.constraints.filter((c) => !c.broken);
    if (live.length === 0) return this.particles.length === 0 && this.balls.length === 0 ? 100 : 100;
    let calm = 0;
    for (const c of live) if (c.strain < 0.12) calm++;
    return Math.round((calm / live.length) * 100);
  }

  partCount() {
    return this.particles.length + this.balls.length + this.constraints.length;
  }

  clearDynamic() {
    this.particles = [];
    this.constraints = [];
    this.balls = [];
    this.impacts = [];
  }
}
