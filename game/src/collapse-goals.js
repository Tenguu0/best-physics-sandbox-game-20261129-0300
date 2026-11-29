// collapse-goals.js — goals beyond free play: Bridge the Gap + Tower challenge.
// One clear job: track challenge state, score, win/lose, and the stability meter.

'use strict';

/** Challenge definitions: each names its goal, its pass line, and its reward. */
const CHALLENGES = {
  free: {
    id: 'free', name: 'Free Build', goal: 'Build anything. Break it. Build it better.',
    target: 0, reward: 0,
  },
  bridge: {
    id: 'bridge', name: 'Bridge the Gap', goal: 'Span the canyon so the test ball rolls to the far side.',
    target: 500, reward: 500,
  },
  tower: {
    id: 'tower', name: 'Tower Up', goal: 'Stack parts as high as you can — height is your score.',
    target: 300, reward: 300,
  },
};

class CollapseGoals {
  constructor(engine) {
    this.engine = engine;
    this.mode = 'free';
    this.score = 0;
    this.bestHeight = 0;
    this.status = 'playing'; // 'playing' | 'won' | 'collapsed'
    this.message = '';
    this.messageTimer = 0;
    this.testBall = null;
    this.bridgeCrossed = false;
    this.startTime = Date.now();
  }

  setMode(mode) {
    this.mode = mode;
    this.score = 0;
    this.bestHeight = 0;
    this.status = 'playing';
    this.bridgeCrossed = false;
    this.message = CHALLENGES[mode].name + ' — ' + CHALLENGES[mode].goal;
    this.messageTimer = 240;
    if (this.testBall) { this.engine.removeBall(this.testBall); this.testBall = null; }
  }

  /** Drop the bridge test ball from the left cliff. */
  launchTestBall() {
    if (this.testBall) this.engine.removeBall(this.testBall);
    this.testBall = this.engine.addBall(120, 300, 16, 'ball');
    this.testBall.p.px = 120 - 6; // rolling start
    this.message = 'Test ball rolling…';
    this.messageTimer = 120;
  }

  /** Called every frame: measure height, check the win line, watch for collapse. */
  update() {
    if (this.messageTimer > 0) this.messageTimer--;
    const eng = this.engine;
    // Tower height: highest live structure particle above the ground line.
    // Balls do not count: only the built structure measures the tower.
    let top = eng.height;
    for (const p of eng.particles) if (!p.fixed && p.y < top) top = p.y;
    const groundY = eng.height - 90;
    const height = Math.max(0, Math.round(groundY - top));
    if (height > this.bestHeight) {
      this.bestHeight = height;
      if (this.mode === 'tower') this.score = height;
    }
    if (this.mode === 'tower' && this.status === 'playing' && height >= CHALLENGES.tower.target) {
      this.status = 'won';
      this.score = height + CHALLENGES.tower.reward;
      this.message = 'TOWER COMPLETE! Height ' + height + 'px — Score ' + this.score;
      this.messageTimer = 600;
    }
    // Bridge: the test ball reached the far cliff.
    if (this.mode === 'bridge' && this.testBall && !this.bridgeCrossed) {
      if (this.testBall.p.x > 900 && this.testBall.p.y > 480) {
        this.bridgeCrossed = true;
        this.status = 'won';
        this.score += CHALLENGES.bridge.reward;
        this.message = 'BRIDGE HOLDS! Ball crossed — Score ' + this.score;
        this.messageTimer = 600;
      }
    }
    // Collapse watch: a hard snap while a challenge runs costs score.
    if (eng.brokenThisStep > 0 && this.status === 'playing' && this.mode !== 'free') {
      this.score = Math.max(0, this.score - 25 * eng.brokenThisStep);
      this.message = 'CRACK! A beam snapped — −' + (25 * eng.brokenThisStep) + ' pts';
      this.messageTimer = 150;
    }
  }

  /** Stability meter 0-100, blended from the engine and recent breakage. */
  stability() {
    const base = this.engine.stabilityScore();
    return Math.max(0, Math.min(100, base));
  }

  reset() {
    this.setMode(this.mode);
  }
}
