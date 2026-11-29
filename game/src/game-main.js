// game-main.js — Gravity Yard bootstrap: world setup, demo scenes, game loop.
// One clear job: wire engine + toolbar + goals + renderer + input together.

'use strict';

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 800;
const GROUND_Y = 710;

class GravityYardGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = GAME_WIDTH;
    this.height = GAME_HEIGHT;
    this.engine = new PhysicsEngine(GAME_WIDTH, GAME_HEIGHT);
    this.goals = new CollapseGoals(this.engine);
    this.sounds = new SoundEffects();
    this.selectedPart = 'beam';
    this.selectedTool = null;
    this.rotateAngle = 0;
    this.paused = false;
    this.frozen = false; // demo freeze: holds the scene without the PAUSED overlay
    this.fps = 60;
    this.preview = null;
    this.windOn = false;
    this.frameCount = 0;
    this.lastFpsTime = performance.now();
    this.lastFpsFrames = 0;
    this.buildWorld();
    this.input = new InputControls(this, canvas);
    const params = new URLSearchParams(window.location.search);
    const demo = params.get('demo');
    if (demo) this.loadDemo(demo);
    else this.loadDemo('build');
    // ?freeze=1 holds the demo scene still for screenshots: no more steps.
    if (params.get('freeze') === '1') this.frozen = true;
  }

  /** Cliffs, canyon gap, floor — the stage every mode plays on. */
  buildWorld() {
    const e = this.engine;
    e.addGround(0, GROUND_Y, 520, GROUND_Y);      // left cliff
    e.addGround(760, GROUND_Y, GAME_WIDTH, GROUND_Y); // right cliff
    e.addGround(0, GROUND_Y + 90, GAME_WIDTH, GROUND_Y + 90); // canyon floor far below
  }

  setChallenge(mode) {
    this.goals.setMode(mode);
    this.engine.clearDynamic();
    if (mode === 'bridge') this.buildBridgeStarter();
    if (mode === 'tower') this.buildTowerStarter();
    if (mode === 'free') this.buildFreeStarter();
  }

  placeAt(x, y) {
    if (!this.selectedPart) return;
    placePart(this.engine, this.selectedPart, x, y, this.rotateAngle);
    this.sounds.place();
  }

  detonate(x, y) {
    this.engine.explode(x, y, 14);
    this.sounds.boom();
  }

  togglePause() { this.paused = !this.paused; }

  toggleGravity() {
    this.engine.gravityOn = !this.engine.gravityOn;
    this.goals.message = this.engine.gravityOn ? 'Gravity ON' : 'Gravity OFF — zero-G float!';
    this.goals.messageTimer = 120;
  }

  toggleWind() {
    this.windOn = !this.windOn;
    this.engine.wind = this.windOn ? 0.7 : 0;
    this.goals.message = this.windOn ? 'Wind ON — gale from the left!' : 'Wind OFF';
    this.goals.messageTimer = 120;
  }

  clearBuild() {
    this.engine.clearDynamic();
    this.goals.message = 'Cleared — fresh canvas';
    this.goals.messageTimer = 120;
  }

  /** A starter tower of crates + beams on the left cliff. */
  buildFreeStarter() {
    const e = this.engine;
    placePart(e, 'box', 180, GROUND_Y - 34, 0);
    placePart(e, 'box', 180, GROUND_Y - 102, 0);
    placePart(e, 'box', 250, GROUND_Y - 34, 0);
    placePart(e, 'beam', 215, GROUND_Y - 150, 0);
    placePart(e, 'ball', 420, 300, 0);
    placePart(e, 'wheel', 950, 500, 0);
  }

  buildTowerStarter() {
    const e = this.engine;
    placePart(e, 'box', 300, GROUND_Y - 34, 0);
    placePart(e, 'box', 300, GROUND_Y - 102, 0);
    placePart(e, 'box', 368, GROUND_Y - 34, 0);
    placePart(e, 'beam', 334, GROUND_Y - 150, 0);
  }

  buildBridgeStarter() {
    const e = this.engine;
    // Two anchor posts + first span beams from the left cliff edge.
    placePart(e, 'anchor', 520, 480, 0);
    placePart(e, 'beam', 480, GROUND_Y - 60, 0);
    placePart(e, 'beam', 560, GROUND_Y - 60, 0);
    placePart(e, 'box', 200, GROUND_Y - 34, 0);
    placePart(e, 'box', 200, GROUND_Y - 102, 0);
  }

  /** Reproducible screenshot scenes, picked by ?demo=build|collapse|vehicle|result. */
  loadDemo(name) {
    const e = this.engine;
    e.clearDynamic();
    if (name === 'build') {
      this.goals.setMode('bridge');
      this.goals.score = 120;
      // Anchored bridge: beams chained between fixed anchors at both cliff
      // edges, a rope swinging from a high anchor, a crate tower behind.
      placePart(e, 'anchor', 520, 690, 0);
      placePart(e, 'anchor', 760, 690, 0);
      placePart(e, 'beam', 565, 685, 0);
      placePart(e, 'beam', 655, 685, 0);
      placePart(e, 'beam', 745, 685, 0);
      placePart(e, 'anchor', 640, 520, 0);
      placePart(e, 'rope', 640, 520, 0);
      placePart(e, 'box', 200, GROUND_Y - 34, 0);
      placePart(e, 'box', 200, GROUND_Y - 102, 0);
      placePart(e, 'box', 268, GROUND_Y - 34, 0);
      placePart(e, 'beam', 234, GROUND_Y - 150, 0);
      placePart(e, 'box', 900, GROUND_Y - 34, 0);
      placePart(e, 'box', 900, GROUND_Y - 102, 0);
      placePart(e, 'ball', 380, 420, 0);
      placePart(e, 'ball', 1050, 350, 0);
      placePart(e, 'anchor', 1080, 600, 0);
      placePart(e, 'spring', 1080, 600, 0.4);
      this.runSteps(12);
      this.goals.message = 'BRIDGE THE GAP — 3 beams placed • Score 120 • Stability ' + this.goals.stability() + '%';
      this.goals.messageTimer = 99999;
    } else if (name === 'collapse') {
      this.goals.setMode('tower');
      this.goals.score = 210;
      // A tall 2-wide, 5-high crate wall with a cap box + beam on top
      // (top ~430px above the ground), already shearing: snap the cap
      // beam and shove the upper block sideways so the top topples while
      // the base still stands. Frozen early (14 steps) so the crates are
      // visibly mid-air, leaning and scattered — not yet a pile on the floor.
      const colX = [300, 368];
      const rowY = [676, 608, 540, 472, 404];
      for (const y of rowY) for (const x of colX) placePart(e, 'box', x, y, 0);
      placePart(e, 'box', 334, 336, 0);
      const beamMade = placePart(e, 'beam', 334, 288, 0.15);
      placePart(e, 'ball', 170, 300, 0);
      placePart(e, 'ball', 520, 380, 0);
      placePart(e, 'wheel', 560, 500, 0);
      // Break the tower's cap beam so the collapse is visibly under way,
      // and shove only the upper block (y < 540) sideways so the top
      // shears off while the base stays standing.
      if (beamMade && beamMade.constraint) beamMade.constraint.broken = true;
      for (const p of e.particles) if (p.y < 540 && !p.fixed) p.px -= 7;
      for (const b of e.balls) if (b.p.x < 300) b.p.px -= 10;
      this.runSteps(14);
      // The tall tower trips the tower win line during the fall; this scene
      // is a collapse, not a win, so restore the playing state + banner.
      this.goals.status = 'playing';
      this.goals.score = 185;
      this.goals.message = 'CRACK! A beam snapped — the tower is coming down!  −25 pts';
      this.goals.messageTimer = 99999;
    } else if (name === 'vehicle') {
      this.goals.setMode('free');
      this.goals.score = 340;
      // A wheeled cart: two wheels joined by beams, launched off the left cliff.
      const w1 = placePart(e, 'wheel', 300, 520, 0).ball;
      const w2 = placePart(e, 'wheel', 400, 520, 0).ball;
      const axle = e.addConstraint(w1.p, w2.p, 'beam', 1);
      void axle;
      const top1 = e.addParticle(320, 460, 1, false);
      const top2 = e.addParticle(380, 460, 1, false);
      e.addConstraint(w1.p, top1, 'beam', 1);
      e.addConstraint(w2.p, top2, 'beam', 1);
      e.addConstraint(top1, top2, 'beam', 1);
      placePart(e, 'box', 350, 420, 0);
      placePart(e, 'ball', 700, 300, 0);
      placePart(e, 'ball', 760, 240, 0);
      placePart(e, 'spring', 1000, 640, 0.3);
      // Launch the cart: give every wheel particle a rightward + upward push.
      for (const p of [w1.p, w2.p, top1, top2]) { p.px -= 12; p.py += 8; }
      this.engine.wind = 0.5;
      this.windOn = true;
      this.runSteps(26);
      this.goals.message = 'VEHICLE TEST — cart mid-flight over the gap!  Score 340';
      this.goals.messageTimer = 99999;
    } else if (name === 'result') {
      this.goals.setMode('bridge');
      this.goals.score = 620;
      this.goals.status = 'won';
      // A finished bridge spanning the whole gap, test ball safe on the far side.
      placePart(e, 'anchor', 520, 690, 0);
      placePart(e, 'anchor', 760, 690, 0);
      placePart(e, 'beam', 565, 685, 0);
      placePart(e, 'beam', 655, 685, 0);
      placePart(e, 'beam', 745, 685, 0);
      placePart(e, 'beam', 475, 685, 0);
      placePart(e, 'beam', 835, 685, 0);
      placePart(e, 'anchor', 640, 520, 0);
      placePart(e, 'rope', 640, 520, 0);
      placePart(e, 'box', 200, GROUND_Y - 34, 0);
      placePart(e, 'box', 200, GROUND_Y - 102, 0);
      placePart(e, 'ball', 900, GROUND_Y - 20, 0);
      placePart(e, 'wheel', 1000, GROUND_Y - 24, 0);
      this.runSteps(12);
      this.goals.message = '★ BRIDGE HOLDS! Ball crossed — Score 620 • Stability ' + this.goals.stability() + '% ★';
      this.goals.messageTimer = 99999;
    }
  }

  runSteps(n) {
    for (let i = 0; i < n; i++) {
      this.engine.step();
      this.goals.update();
    }
    this.engine.impacts = [];
  }

  frame(now) {
    this.frameCount++;
    if (now - this.lastFpsTime >= 500) {
      const frames = this.frameCount - this.lastFpsFrames;
      // Only trust a real sample: a headless virtual-time run may fire almost
      // no frames, and a 0 would be a lie about a live 60 fps game.
      if (frames > 0) this.fps = Math.round(frames / ((now - this.lastFpsTime) / 1000));
      this.lastFpsTime = now;
      this.lastFpsFrames = this.frameCount;
    }
    if (!this.paused && !this.frozen) {
      this.engine.step();
      // Wheel spin follows horizontal motion, for the eye.
      for (const b of this.engine.balls) {
        if (b.kind === 'wheel') b.spin += (b.p.x - b.p.px) * 0.04;
      }
      this.goals.update();
      if (this.engine.brokenThisStep > 0) this.sounds.snap();
      if (this.engine.impacts.some((i) => i.power > 0.7)) this.sounds.place();
      this.engine.impacts = [];
    }
    renderScene(this.ctx, this);
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const game = new GravityYardGame(canvas);
  window.__gravityYard = game;
  game.start();
});
