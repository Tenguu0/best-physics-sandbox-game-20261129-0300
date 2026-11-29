// input-controls.js — mouse + keyboard: place, drag, rotate, delete, pause, tools.
// One clear job: turn player input into game actions. No physics here.

'use strict';

class InputControls {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.mouseX = 0; this.mouseY = 0;
    this.mouseDown = false;
    this.dragParticle = null;
    this.dragBall = null;
    this.placing = false;
    this.bind();
  }

  canvasPos(evt) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = this.game.width / rect.width;
    const sy = this.game.height / rect.height;
    return { x: (evt.clientX - rect.left) * sx, y: (evt.clientY - rect.top) * sy };
  }

  bind() {
    const game = this.game;
    this.canvas.addEventListener('mousedown', (evt) => {
      const pos = this.canvasPos(evt);
      this.mouseDown = true;
      this.mouseX = pos.x; this.mouseY = pos.y;
      if (pos.y > game.height - 64) { this.clickToolbar(pos.x, pos.y); return; }
      if (evt.button === 2) { deleteAt(game.engine, pos.x, pos.y); return; }
      if (game.selectedTool === 'bomb') { game.detonate(pos.x, pos.y); return; }
      if (game.selectedTool === 'grab') {
        this.dragParticle = this.nearestParticle(pos.x, pos.y);
        this.dragBall = this.dragParticle ? null : this.nearestBall(pos.x, pos.y);
        return;
      }
      this.placing = true;
      game.placeAt(pos.x, pos.y);
    });
    this.canvas.addEventListener('mousemove', (evt) => {
      const pos = this.canvasPos(evt);
      this.mouseX = pos.x; this.mouseY = pos.y;
      game.preview = pos.y < game.height - 64 ? { x: pos.x, y: pos.y } : null;
      if (this.dragParticle) {
        this.dragParticle.x = pos.x; this.dragParticle.y = pos.y;
        this.dragParticle.px = pos.x; this.dragParticle.py = pos.y;
      } else if (this.dragBall) {
        this.dragBall.p.x = pos.x; this.dragBall.p.y = pos.y;
        this.dragBall.p.px = pos.x; this.dragBall.p.py = pos.y;
      } else if (this.mouseDown && this.placing && game.selectedPart === 'beam') {
        // Dragging a beam previews its angle; release places it.
      }
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
      this.dragParticle = null;
      this.dragBall = null;
      this.placing = false;
    });
    this.canvas.addEventListener('contextmenu', (evt) => evt.preventDefault());
    window.addEventListener('keydown', (evt) => this.onKey(evt));
  }

  nearestParticle(x, y) {
    let best = null, bestD = 34;
    for (const p of this.game.engine.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  nearestBall(x, y) {
    let best = null, bestD = 40;
    for (const b of this.game.engine.balls) {
      const d = Math.hypot(b.p.x - x, b.p.y - y);
      if (d < bestD + b.radius) { bestD = d; best = b; }
    }
    return best;
  }

  clickToolbar(x, y) {
    const game = this.game;
    const barY = game.height - 64;
    const row = y < barY + 32 ? 0 : 1;
    const col = Math.floor((x - 70) / 98);
    if (col < 0) return;
    if (row === 0 && col < PART_DEFS.length) {
      game.selectedPart = PART_DEFS[col].id;
      game.selectedTool = null;
    } else if (row === 1 && col < TOOL_DEFS.length) {
      game.selectedTool = TOOL_DEFS[col].id;
      game.selectedPart = null;
    }
    const modeX = 800;
    if (y < barY + 32 && x >= modeX) {
      const idx = Math.floor((x - modeX) / 124);
      if (idx === 0) game.setChallenge('free');
      if (idx === 1) game.setChallenge('bridge');
      if (idx === 2) game.setChallenge('tower');
    }
  }

  onKey(evt) {
    const game = this.game;
    const k = evt.key.toLowerCase();
    for (const def of PART_DEFS) {
      if (k === def.key) { game.selectedPart = def.id; game.selectedTool = null; return; }
    }
    if (k === ' ') { game.togglePause(); evt.preventDefault(); }
    else if (k === 'r') { game.rotateAngle += Math.PI / 6; }
    else if (k === 'delete' || k === 'backspace') { deleteAt(game.engine, this.mouseX, this.mouseY); }
    else if (k === 'c') { game.clearBuild(); }
    else if (k === 'v') { game.toggleGravity(); }
    else if (k === 'x') { game.detonate(this.mouseX, this.mouseY); }
    else if (k === 'b') { game.selectedTool = 'bomb'; game.selectedPart = null; }
    else if (k === 'w') { game.toggleWind(); }
    else if (k === 'g') { game.selectedTool = 'grab'; game.selectedPart = null; }
    else if (k === 'f') { game.setChallenge('free'); }
    else if (k === 't') { game.setChallenge('tower'); }
    else if (k === 'enter' && game.goals.mode === 'bridge') { game.goals.launchTestBall(); }
  }
}
