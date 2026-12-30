import { CONFIG } from './config.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}
function rgb(c, a = 1) {
  return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(2)})`;
}

const POWERUP_META = {
  shield: { color: '#38bdf8', bg: 'rgba(56,189,248,0.24)', glyph: 'S', toast: 'SHIELD — blocks 1 hit!' },
  magnet: { color: '#c084fc', bg: 'rgba(192,132,252,0.24)', glyph: 'M', toast: 'MAGNET — pulls shards!' },
  slow:   { color: '#2dd4bf', bg: 'rgba(45,212,191,0.24)', glyph: 'T', toast: 'SLOW-MO — steady pace!' },
  double: { color: '#facc15', bg: 'rgba(250,204,21,0.24)', glyph: '2x', toast: '2x BOOST — double score!' },
  heart:  { color: '#4ade80', bg: 'rgba(74,222,128,0.24)', glyph: '+', toast: '+1 HEART restored!' },
};

export class GameEngine {
  constructor(canvas, sound, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.cb = callbacks;
    this.skin = CONFIG.skins[0];

    this.width = 360;
    this.height = 640;
    this.dpr = 1;
    this.groundY = 500;

    this.mode = 'title';
    this.rafId = 0;
    this.lastTs = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.scrollX = 0;
    this.time = 0;

    this.farBuildings = [];
    this.midBuildings = [];
    this.stars = [];
    this.haze = [];

    // Interactive Tour Guide state
    this.tourActive = false;
    this.tourStep = 0; // 0=jump, 1=double-jump, 2=slide, 3=done
    this.tourPausedForPrompt = false;
    this.tourBanner = null;
    this.tourCompletedOnce = false;

    this.resetState();
    this.resize();
  }

  setSkin(skin) { if (skin) this.skin = skin; }

  resetState() {
    this.score = 0;
    this.distance = 0;
    this.elapsedRun = 0;
    this.shardsCollected = 0;
    this.dronesSlid = 0;
    this.nearMisses = 0;
    this.powerupsGot = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.obstaclesSpawned = 0;

    // Regulated speed controller
    this.baseSpeed = CONFIG.startSpeed;
    this.speed = CONFIG.startSpeed;
    this.hitDipTimer = 0;

    // Survival: 3 Energy Hearts + forgiving grace
    this.hearts = CONFIG.maxHearts;
    this.graceTimer = 0;
    this.shieldActive = false;
    this.magnetTimer = 0;
    this.slowTimer = 0;
    this.doubleTimer = 0;

    this.spawnTimer = 1.05;
    this.powerupTimer = CONFIG.firstPowerupDelay;
    this.lastObstacleType = 'barrier';

    const px = Math.round(this.width * CONFIG.playerXRatio);
    const scarf = [];
    for (let i = 0; i < 7; i++) scarf.push({ x: px - i * 7, y: this.groundY - 34 });

    this.player = {
      x: px,
      y: this.groundY,
      vy: 0,
      w: CONFIG.playerW,
      h: CONFIG.playerH,
      jumpsLeft: 2,
      grounded: true,
      coyote: CONFIG.coyoteTime,
      jumpBuffer: 0,
      slideTimer: 0,
      spin: 0,
      squash: 1,
      stretch: 1,
      runPhase: 0,
      trail: [],
      scarf,
    };

    this.obstacles = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.hitStop = 0;
    this.shake = 0;
    this.tourPausedForPrompt = false;
    this.tourBanner = null;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(260, rect.width || window.innerWidth);
    this.height = Math.max(400, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.groundY = Math.round(this.height * CONFIG.groundRatio);
    if (this.player) {
      this.player.x = Math.round(this.width * CONFIG.playerXRatio);
      if (this.player.y > this.groundY) this.player.y = this.groundY;
    }

    this._buildScenery();
  }

  _buildScenery() {
    this.farBuildings = [];
    let x = 0;
    while (x < 960) {
      const w = rand(46, 98);
      this.farBuildings.push({ x, w, h: rand(70, 195), beacon: Math.random() > 0.65, phase: Math.random() * Math.PI * 2 });
      x += w + rand(4, 18);
    }
    this.midBuildings = [];
    x = 0;
    while (x < 960) {
      const w = rand(38, 86);
      this.midBuildings.push({ x, w, h: rand(42, 132), lit: Math.random() > 0.35, antenna: Math.random() > 0.72 });
      x += w + rand(12, 34);
    }
    this.stars = [];
    for (let i = 0; i < 44; i++) {
      this.stars.push({ x: Math.random(), y: Math.random() * 0.56, r: rand(0.8, 2.0), phase: Math.random() * Math.PI * 2 });
    }
    this.haze = [];
    for (let i = 0; i < 4; i++) {
      this.haze.push({ x: rand(0, this.width), y: rand(60, this.groundY * 0.58), w: rand(120, 220), h: rand(18, 34), sp: rand(12, 26) });
    }
  }

  startLoop() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(rawDt, 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startGame({ withTour = false } = {}) {
    this.sound.unlock();
    this.resetState();
    this.tourActive = Boolean(withTour);
    this.tourStep = 0;
    this.tourCompletedOnce = false;
    this.mode = 'playing';
    this.sound.setMusicDuck(false);
    this.sound.setMusicRate(1.0);
    this.sound.setMusicPlaying(true);

    if (this.tourActive) {
      // Seed clean scripted teaching sequence!
      this._seedTourSequence();
    }
    this._emitHud();
  }

  skipTour() {
    this.tourActive = false;
    this.tourPausedForPrompt = false;
    this.tourBanner = null;
    this.cb.onTourChange(null);
    this.cb.onTourComplete();
  }

  _seedTourSequence() {
    // 1) Easy low barrier for Jump
    this.obstacles = [
      { type: 'barrier', x: this.player.x + 290, y: this.groundY - 40, w: 30, h: 40, passed: false, tourTag: 'jump' },
      // 2) Tall barrier for Double-Jump
      { type: 'barrier', x: this.player.x + 690, y: this.groundY - 68, w: 34, h: 68, passed: false, tourTag: 'double' },
      // 3) Drone for Slide
      { type: 'drone', x: this.player.x + 1110, y: this.groundY - 72, w: 54, h: 30, passed: false, bobPhase: 0, tourTag: 'slide' },
    ];
    this._spawnShardArc(this.player.x + 305, this.groundY - 92, 3);
    this._spawnShardArc(this.player.x + 707, this.groundY - 128, 3);
    // Rewarding Shield right after the slide lesson!
    this.powerups.push({ type: 'shield', x: this.player.x + 1320, y: this.groundY - 44, r: 18, phase: 0 });
    this.spawnTimer = 4.6;
    this.powerupTimer = 7.5;
    this.cb.onTourChange({ step: 1, total: 3, title: 'STEP 1/3 · JUMP', body: 'Tap anywhere when you reach the barrier.' });
  }

  pause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.sound.setMusicDuck(true);
    }
  }

  resume() {
    if (this.mode === 'paused') {
      this.mode = 'playing';
      this.sound.setMusicDuck(false);
      this.lastTs = performance.now();
    }
  }

  toTitle() {
    this.resetState();
    this.tourActive = false;
    this.cb.onTourChange(null);
    this.mode = 'title';
    this.sound.setMusicRate(1.0);
    this.sound.setMusicPlaying(false);
  }

  queueJump() {
    if (this.mode !== 'playing') return;
    this.sound.unlock();
    const p = this.player;

    // Advance interactive tour on jump!
    if (this.tourActive && this.tourPausedForPrompt) {
      if (this.tourStep === 0) {
        this.tourPausedForPrompt = false;
        this.tourStep = 1;
        this.sound.guideGood();
        this._spawnPopup(p.x, p.y - 68, 'NICE JUMP!', '#38bdf8');
        this.cb.onTourChange({ step: 2, total: 3, title: 'STEP 2/3 · DOUBLE-JUMP', body: 'Tap AGAIN in mid-air to clear tall walls.' });
        this._executeJump(false);
        return;
      } else if (this.tourStep === 1) {
        this.tourPausedForPrompt = false;
        this.tourStep = 2;
        this.sound.guideGood();
        this._spawnPopup(p.x, p.y - 78, 'AWESOME ×2!', '#38bdf8');
        this.cb.onTourChange({ step: 3, total: 3, title: 'STEP 3/3 · SLIDE', body: 'Swipe ↓ or tap SLIDE to duck under drones.' });
        this._executeJump(!p.grounded);
        return;
      }
      // Step 2 waits for slide, not jump
      if (this.tourStep === 2) return;
    }

    p.jumpBuffer = CONFIG.jumpBufferTime;
  }

  triggerSlide() {
    if (this.mode !== 'playing') return;
    this.sound.unlock();
    const p = this.player;

    if (this.tourActive && this.tourPausedForPrompt && this.tourStep === 2) {
      this.tourPausedForPrompt = false;
      this.tourStep = 3;
      this.tourActive = false;
      this.tourCompletedOnce = true;
      this.sound.guideGood();
      this._spawnPopup(p.x, p.y - 52, 'YOU GOT IT!', '#4ade80');
      this.cb.onTourChange({ step: 3, total: 3, title: 'TOUR COMPLETE!', body: 'Grab S · M · T · 2× · + power-ups! Good luck.' });
      this.cb.onTourComplete();
      setTimeout(() => {
        if (!this.tourActive) this.cb.onTourChange(null);
      }, 3200);
    }

    if (p.grounded) {
      if (p.slideTimer <= 0.12) {
        this.sound.slide();
        this._spawnDust(p.x, this.groundY, 6, this.skin.scarf);
      }
      p.slideTimer = CONFIG.slideDuration;
      p.squash = 1.25;
      p.stretch = 0.72;
    } else {
      p.vy = Math.max(p.vy, CONFIG.fastDropBoost);
      p.slideTimer = CONFIG.slideDuration * 0.85;
      this.sound.slide();
    }
  }

  _executeJump(isDouble) {
    const p = this.player;
    p.vy = isDouble ? CONFIG.doubleJumpVelocity : CONFIG.jumpVelocity;
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.slideTimer = 0;
    p.jumpsLeft = isDouble ? 0 : 1;
    p.squash = 0.76;
    p.stretch = 1.28;
    if (isDouble) {
      p.spin = Math.PI * 2;
      this.sound.doubleJump();
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: p.x + rand(-8, 8),
          y: p.y - 4,
          vx: rand(-90, 20),
          vy: rand(120, 290),
          life: rand(0.18, 0.36),
          maxLife: 0.36,
          r: rand(2.2, 4.8),
          color: i % 2 === 0 ? this.skin.scarf : '#ffffff',
        });
      }
    } else {
      this.sound.jump();
      this._spawnDust(p.x, this.groundY, 8, 'rgba(248,250,252,0.72)');
    }
  }

  _theme() {
    const themes = CONFIG.themes;
    const raw = (this.score / CONFIG.themeStepScore) % themes.length;
    const i0 = Math.floor(raw);
    const i1 = (i0 + 1) % themes.length;
    const frac = raw - i0;
    const t = frac > 0.78 ? (frac - 0.78) / 0.22 : 0;
    const a = themes[i0];
    const b = themes[i1];
    return {
      skyTop: lerpRgb(a.skyTop, b.skyTop, t),
      skyMid: lerpRgb(a.skyMid, b.skyMid, t),
      skyLow: lerpRgb(a.skyLow, b.skyLow, t),
      sun: lerpRgb(a.sun, b.sun, t),
      far: lerpRgb(a.far, b.far, t),
      mid: lerpRgb(a.mid, b.mid, t),
      ground: lerpRgb(a.ground, b.ground, t),
      accent: lerpRgb(a.accent, b.accent, t),
    };
  }

  _paceZone() {
    for (const z of CONFIG.paceZones) {
      if (this.speed <= z.max) return z.name;
    }
    return 'APEX';
  }

  _spawnPowerup() {
    const pool = ['shield', 'magnet', 'slow', 'double'];
    // Smart heal: only spawn Repair Heart when player is missing a heart!
    if (this.hearts < CONFIG.maxHearts) {
      pool.push('heart', 'heart');
    }
    const filtered = this.shieldActive ? pool.filter((x) => x !== 'shield') : pool;
    const type = filtered[Math.floor(Math.random() * filtered.length)];
    const yOff = Math.random() < 0.5 ? 58 : 108;
    this.powerups.push({
      type,
      x: this.width + 70,
      y: this.groundY - yOff,
      r: 18,
      phase: Math.random() * Math.PI * 2,
    });
  }

  _spawnObstacle() {
    this.obstaclesSpawned++;
    const x = this.width + 60;
    const diff = clamp((this.speed - CONFIG.startSpeed) / (CONFIG.maxSpeed - CONFIG.startSpeed), 0, 1);

    // Gentle confidence-building opening wave (first 3 spawns)
    if (this.obstaclesSpawned <= 3) {
      const h = 38;
      this.obstacles.push({ type: 'barrier', x, y: this.groundY - h, w: 28, h, passed: false });
      this._spawnShardArc(x + 14, this.groundY - 88, 3);
      this.lastObstacleType = 'barrier';
      return;
    }

    const roll = Math.random();
    if (roll < 0.36) {
      const tall = diff > 0.35 && Math.random() < 0.35;
      const w = tall ? 34 : 30;
      const h = tall ? 64 : 40;
      this.obstacles.push({ type: 'barrier', x, y: this.groundY - h, w, h, passed: false });
      this._spawnShardArc(x + w * 0.5, this.groundY - h - 44, 3);
      this.lastObstacleType = 'barrier';
    } else if (roll < 0.64) {
      const h = 30;
      const w = 52;
      const clearance = 42; // extra generous slide headroom!
      this.obstacles.push({ type: 'drone', x, y: this.groundY - clearance - h, w, h, passed: false, bobPhase: Math.random() * Math.PI * 2 });
      for (let i = 0; i < 3; i++) {
        this.shards.push({ x: x - 10 + i * 32, y: this.groundY - 18, r: 8, got: false, phase: i * 0.5 });
      }
      this.lastObstacleType = 'drone';
    } else if (roll < 0.84) {
      const beamH = 12;
      const clearance = 41;
      this.obstacles.push({ type: 'laser', x, y: this.groundY - clearance - beamH - 18, w: 62, h: beamH + 18, passed: false, pulse: Math.random() * Math.PI * 2 });
      this._spawnShardArc(x + 31, this.groundY - 114, 3);
      this.lastObstacleType = 'laser';
    } else {
      const w = 24;
      const h = 34;
      this.obstacles.push({ type: 'barrier', x, y: this.groundY - h, w, h, passed: false });
      this.obstacles.push({ type: 'barrier', x: x + 30, y: this.groundY - h, w, h, passed: false });
      this._spawnShardArc(x + 27, this.groundY - 94, 4);
      this.lastObstacleType = 'double';
    }
  }

  _spawnShardArc(cx, peakY, count) {
    const spread = 34;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      this.shards.push({ x: cx + t * spread * (count * 0.45), y: peakY + t * t * 30, r: 8, got: false, phase: i * 0.4 });
    }
  }

  _spawnDust(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      this.particles.push({ x: x + rand(-10, 10), y: y + rand(-4, 2), vx: rand(-130, -30), vy: rand(-90, -20), life: rand(0.22, 0.42), maxLife: 0.42, r: rand(2.2, 4.6), color });
    }
  }

  _spawnBurst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + rand(-0.2, 0.2);
      const sp = rand(80, 260);
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.28, 0.52), maxLife: 0.52, r: rand(2.5, 5.2), color });
    }
  }

  _spawnPopup(x, y, text, color = '#facc15') {
    this.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  _emitHud() {
    this.cb.onHud({
      score: Math.floor(this.score),
      combo: this.combo,
      shards: this.shardsCollected,
      hearts: this.hearts,
      maxHearts: CONFIG.maxHearts,
      shield: this.shieldActive,
      magnetTimer: this.magnetTimer,
      slowTimer: this.slowTimer,
      doubleTimer: this.doubleTimer,
      speedPct: Math.round(((this.speed - CONFIG.startSpeed) / (CONFIG.maxSpeed - CONFIG.startSpeed)) * 100),
      paceZone: this._paceZone(),
    });
  }

  _updateScarf(dt, step) {
    const p = this.player;
    const sliding = p.slideTimer > 0;
    p.scarf[0].x = p.x - (sliding ? 12 : 8);
    p.scarf[0].y = p.y - (sliding ? 15 : 34);
    for (let i = 1; i < p.scarf.length; i++) {
      const prev = p.scarf[i - 1];
      const cur = p.scarf[i];
      cur.x -= step * 0.42;
      cur.x = lerp(cur.x, prev.x - 8, clamp(dt * 20, 0, 1));
      cur.y = lerp(cur.y, prev.y + Math.sin(this.time * 16 + i * 0.9) * 3.5, clamp(dt * 16, 0, 1));
    }
  }

  _checkTourTriggers() {
    if (!this.tourActive) return;
    const p = this.player;
    for (const o of this.obstacles) {
      const dist = o.x - p.x;
      if (o.tourTag === 'jump' && this.tourStep === 0 && dist < 115 && dist > 10) {
        this.tourPausedForPrompt = true;
      } else if (o.tourTag === 'double' && this.tourStep === 1 && dist < 135 && dist > 10) {
        this.tourPausedForPrompt = true;
      } else if (o.tourTag === 'slide' && this.tourStep === 2 && dist < 135 && dist > 10) {
        this.tourPausedForPrompt = true;
      }
    }
  }

  update(dt) {
    this.time += dt;

    for (const hz of this.haze) {
      hz.x -= hz.sp * dt;
      if (hz.x + hz.w < -20) hz.x = this.width + rand(20, 90);
    }

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.hitStop > 0) { this.hitStop -= dt; return; }

    if (this.mode === 'title') {
      this.scrollX += 140 * dt;
      this.player.runPhase += dt * 10.5;
      this.player.y = this.groundY;
      this._updateScarf(dt, 140 * dt);
      return;
    }

    if (this.mode !== 'playing') {
      this._updateParticles(dt);
      return;
    }

    // Interactive Tour slow-motion hold (smooth, never jarring)
    this._checkTourTriggers();
    const tourTimeScale = this.tourPausedForPrompt ? 0.08 : 1.0;
    const effDt = dt * tourTimeScale;

    this.elapsedRun += effDt;

    // REGULATED SPEED CURVE — smooth asymptotic rise toward maxSpeed (no runaway spikes!)
    const progress = 1 - Math.exp(-this.elapsedRun / CONFIG.speedHalfLifeSec);
    this.baseSpeed = lerp(CONFIG.startSpeed, CONFIG.maxSpeed, progress);

    let targetSpeed = this.baseSpeed;
    if (this.tourActive) targetSpeed = CONFIG.startSpeed; // calm teaching pace!
    if (this.slowTimer > 0) targetSpeed *= CONFIG.slowMoFactor;
    if (this.hitDipTimer > 0) targetSpeed *= CONFIG.hitSpeedDip;

    // Smoothly interpolate speed up or down (no sudden jumps or drops!)
    this.speed = lerp(this.speed, targetSpeed, clamp(effDt * CONFIG.speedLerpRate, 0, 1));
    this.sound.setMusicRate(this.slowTimer > 0 ? 0.86 : 1.0);

    const step = this.speed * effDt;
    this.scrollX += step;
    this.distance += step;
    const mult = this.doubleTimer > 0 ? 2 : 1;
    this.score += step * CONFIG.distanceScoreRate * mult;

    if (this.comboTimer > 0) {
      this.comboTimer -= effDt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - effDt);
    if (this.hitDipTimer > 0) this.hitDipTimer = Math.max(0, this.hitDipTimer - effDt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - effDt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - effDt);
    if (this.doubleTimer > 0) this.doubleTimer = Math.max(0, this.doubleTimer - effDt);

    const p = this.player;
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.coyote = p.grounded ? CONFIG.coyoteTime : Math.max(0, p.coyote - effDt);
    if (p.slideTimer > 0) p.slideTimer = Math.max(0, p.slideTimer - effDt);

    if (p.jumpBuffer > 0 && !this.tourPausedForPrompt) {
      if (p.coyote > 0) this._executeJump(false);
      else if (p.jumpsLeft > 0) this._executeJump(true);
    }

    if (!p.grounded) {
      p.vy += CONFIG.gravity * effDt;
      p.y += p.vy * effDt;
      if (p.y >= this.groundY) {
        p.y = this.groundY;
        p.vy = 0;
        p.grounded = true;
        p.jumpsLeft = 2;
        p.spin = 0;
        p.squash = 1.24;
        p.stretch = 0.78;
        this._spawnDust(p.x, this.groundY, 7, 'rgba(248,250,252,0.65)');
      }
    } else {
      p.runPhase += effDt * (8.2 + this.speed * 0.01);
    }

    if (p.spin > 0) p.spin = Math.max(0, p.spin - effDt * 15);
    p.squash = lerp(p.squash, p.slideTimer > 0 ? 1.2 : 1, clamp(effDt * 14, 0, 1));
    p.stretch = lerp(p.stretch, p.slideTimer > 0 ? 0.65 : 1, clamp(effDt * 14, 0, 1));

    p.trail.unshift({ x: p.x, y: p.y - (p.slideTimer > 0 ? 12 : 24) });
    if (p.trail.length > 9) p.trail.pop();
    for (let i = 0; i < p.trail.length; i++) p.trail[i].x -= step * 0.55;
    this._updateScarf(effDt, step);

    // Distance-guaranteed fair obstacle spawning
    if (!this.tourActive) {
      this.spawnTimer -= effDt;
      const last = this.obstacles[this.obstacles.length - 1];
      const safeRight = !last || (this.width + 60 - (last.x + last.w)) >= CONFIG.minPixelGap;
      if (this.spawnTimer <= 0 && safeRight) {
        this._spawnObstacle();
        const extra = this.lastObstacleType === 'laser' || this.lastObstacleType === 'drone' ? 0.16 : 0;
        this.spawnTimer = rand(CONFIG.minReactionSec, CONFIG.maxReactionSec) + extra;
      }

      this.powerupTimer -= effDt;
      if (this.powerupTimer <= 0) {
        this._spawnPowerup();
        this.powerupTimer = rand(CONFIG.powerupMinGap, CONFIG.powerupMaxGap);
      }
    }

    const ph = p.slideTimer > 0 ? CONFIG.playerSlideH : CONFIG.playerH;
    const px = p.x - p.w * 0.5 + 6;
    const py = p.y - ph + 5;
    const pw = p.w - 12;
    const boxH = ph - 7;
    const ins = CONFIG.hitboxInset;

    // Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= step;
      const oy = o.type === 'drone' ? o.y + Math.sin(this.time * 4.5 + o.bobPhase) * 3.5 : o.y;

      const hit =
        px < o.x + o.w - ins &&
        px + pw > o.x + ins &&
        py < oy + o.h - ins &&
        py + boxH > oy + ins;

      if (hit && this.graceTimer <= 0 && !this.tourActive) {
        if (this.shieldActive) {
          this.shieldActive = false;
          this.graceTimer = CONFIG.shieldGraceSec;
          this.hitDipTimer = 1.4;
          this.hitStop = 0.05;
          this.shake = 10;
          this.sound.shieldBreak();
          this._spawnBurst(p.x, p.y - ph * 0.5, 18, '#38bdf8');
          this._spawnPopup(p.x, p.y - ph - 14, 'SHIELD SAVED!', '#38bdf8');
          this.obstacles.splice(i, 1);
          continue;
        }
        // 3-Heart Forgiving Hit!
        this.hearts--;
        this.obstacles.splice(i, 1);
        if (this.hearts <= 0) {
          this._triggerGameOver();
          return;
        }
        this.combo = 1;
        this.graceTimer = CONFIG.hitGraceSec;
        this.hitDipTimer = CONFIG.hitSpeedRecoverSec;
        this.hitStop = 0.06;
        this.shake = 11;
        this.sound.hurt();
        this._spawnBurst(p.x, p.y - ph * 0.5, 16, '#fb7185');
        this._spawnPopup(p.x, p.y - ph - 14, `${this.hearts} ♥ LEFT`, '#fb7185');
        continue;
      }

      if (!o.passed && o.x + o.w < px) {
        o.passed = true;
        if ((o.type === 'drone' || o.type === 'laser') && p.slideTimer > 0) this.dronesSlid++;
        const verticalClear = Math.abs((py + boxH) - oy) < 28 || Math.abs(py - (oy + o.h)) < 26;
        if (verticalClear) {
          this.nearMisses++;
          this.score += CONFIG.nearMissPoints * mult;
          this.sound.nearMiss();
          this._spawnPopup(p.x + 12, p.y - ph - 12, `+${CONFIG.nearMissPoints * mult} CLOSE!`, '#38bdf8');
        }
      }

      if (o.x + o.w < -90) this.obstacles.splice(i, 1);
    }

    // Power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      pu.x -= step;
      const puy = pu.y + Math.sin(this.time * 4.5 + pu.phase) * 6;
      const dx = p.x - pu.x;
      const dy = (p.y - ph * 0.5) - puy;
      if (dx * dx + dy * dy < 40 * 40) {
        this.powerupsGot++;
        this.sound.powerup(pu.type);
        const meta = POWERUP_META[pu.type];
        if (pu.type === 'shield') this.shieldActive = true;
        else if (pu.type === 'magnet') this.magnetTimer = CONFIG.magnetDuration;
        else if (pu.type === 'slow') this.slowTimer = CONFIG.slowDuration;
        else if (pu.type === 'double') this.doubleTimer = CONFIG.doubleScoreDuration;
        else if (pu.type === 'heart') this.hearts = Math.min(CONFIG.maxHearts, this.hearts + 1);
        this._spawnBurst(pu.x, puy, 16, meta.color);
        this._spawnPopup(pu.x, puy - 14, meta.toast, meta.color);
        this.powerups.splice(i, 1);
        continue;
      }
      if (pu.x < -50) this.powerups.splice(i, 1);
    }

    // Shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.x -= step;
      let sy = s.y + Math.sin(this.time * 5 + s.phase) * 4;

      if (this.magnetTimer > 0) {
        const mdx = p.x - s.x;
        const mdy = (p.y - ph * 0.5) - sy;
        const dist = Math.hypot(mdx, mdy);
        if (dist < CONFIG.magnetRadius && dist > 1) {
          const pull = clamp((1 - dist / CONFIG.magnetRadius) * 1.15 + 0.35, 0.35, 1.35) * 700 * effDt;
          s.x += (mdx / dist) * pull;
          s.y += (mdy / dist) * pull;
          sy = s.y;
        }
      }

      const dx = p.x - s.x;
      const dy = (p.y - ph * 0.5) - sy;
      if (!s.got && dx * dx + dy * dy < 36 * 36) {
        s.got = true;
        this.shardsCollected++;
        this.comboTimer = CONFIG.comboDecaySec;
        const pts = CONFIG.shardPoints * this.combo * mult;
        this.score += pts;
        this.sound.shard(this.combo);
        this._spawnBurst(s.x, sy, 8, '#facc15');
        this._spawnPopup(s.x, sy - 8, `+${pts}`, '#facc15');
        if (this.combo < CONFIG.maxCombo) this.combo++;
        this.shards.splice(i, 1);
        continue;
      }
      if (s.x < -40) this.shards.splice(i, 1);
    }

    this._updateParticles(dt);
    this._emitHud();
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _triggerGameOver() {
    this.mode = 'gameover';
    this.hitStop = 0.08;
    this.shake = 14;
    this.sound.hit();
    this.sound.setMusicRate(1.0);
    this.sound.setMusicDuck(true);
    this._spawnBurst(this.player.x, this.player.y - 24, 22, '#fb923c');
    this.cb.onGameOver({
      score: Math.floor(this.score),
      shards: this.shardsCollected,
      dronesSlid: this.dronesSlid,
      nearMisses: this.nearMisses,
      powerupsGot: this.powerupsGot,
    });
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const gY = this.groundY;
    const t = this._theme();
    const accentStr = rgb(t.accent);

    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake));

    const sky = ctx.createLinearGradient(0, 0, 0, gY);
    sky.addColorStop(0, rgb(t.skyTop));
    sky.addColorStop(0.62, rgb(t.skyMid));
    sky.addColorStop(1, rgb(t.skyLow));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, gY);

    for (const st of this.stars) {
      const tw = 0.4 + 0.6 * Math.sin(this.time * 2.1 + st.phase);
      ctx.fillStyle = `rgba(248, 250, 252, ${(tw * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * gY, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const hz of this.haze) {
      ctx.fillStyle = rgb(t.sun, 0.08);
      ctx.beginPath();
      ctx.roundRect(hz.x, hz.y, hz.w, hz.h, 999);
      ctx.fill();
    }

    const sunR = Math.min(w, h) * 0.16;
    const sunX = w * 0.68;
    const sunY = gY - sunR * 0.35;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 1.9);
    sunGrad.addColorStop(0, rgb(t.sun));
    sunGrad.addColorStop(0.45, rgb(t.sun, 0.34));
    sunGrad.addColorStop(1, rgb(t.sun, 0));
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    this._drawBuildings(this.farBuildings, 0.16, t.far, gY, false, t.accent);
    this._drawBuildings(this.midBuildings, 0.36, t.mid, gY, true, t.accent);

    ctx.fillStyle = rgb(t.ground);
    ctx.fillRect(0, gY, w, h - gY);

    ctx.strokeStyle = rgb(t.accent, 0.25);
    ctx.lineWidth = 1.5;
    const spacing = 48;
    const off = this.scrollX % spacing;
    for (let x = -off; x < w + spacing; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, gY);
      ctx.lineTo(x - 56, h);
      ctx.stroke();
    }
    ctx.strokeStyle = this.slowTimer > 0 ? '#2dd4bf' : accentStr;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, gY);
    ctx.lineTo(w, gY);
    ctx.stroke();

    // Subtle slow-mo tint veil
    if (this.slowTimer > 0) {
      ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.fillRect(0, 0, w, h);
    }

    // Power-ups
    for (const pu of this.powerups) {
      const puy = pu.y + Math.sin(this.time * 4.5 + pu.phase) * 6;
      const meta = POWERUP_META[pu.type];
      ctx.save();
      ctx.translate(pu.x, puy);
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = meta.bg;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = pu.type === 'double' ? '900 11px system-ui, sans-serif' : '900 14px system-ui, sans-serif';
      ctx.fillText(meta.glyph, 0, 1);
      ctx.restore();
    }

    // Shards
    for (const s of this.shards) {
      const sy = s.y + Math.sin(this.time * 5 + s.phase) * 4;
      ctx.save();
      ctx.translate(s.x, sy);
      ctx.rotate(this.time * 3 + s.phase);
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Obstacles
    for (const o of this.obstacles) {
      const oy = o.type === 'drone' ? o.y + Math.sin(this.time * 4.5 + o.bobPhase) * 3.5 : o.y;
      if (o.type === 'barrier') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(o.x, oy, o.w, o.h);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(o.x + 1, oy + 1, o.w - 2, o.h - 2);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(o.x + 4, oy + 6, o.w - 8, 5);
      } else if (o.type === 'laser') {
        const pulse = 0.72 + 0.28 * Math.sin(this.time * 16 + o.pulse);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(o.x, oy, 10, o.h);
        ctx.fillRect(o.x + o.w - 10, oy, 10, o.h);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x, oy, 10, o.h);
        ctx.strokeRect(o.x + o.w - 10, oy, 10, o.h);
        ctx.save();
        ctx.fillStyle = `rgba(244, 63, 94, ${pulse.toFixed(2)})`;
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 14;
        ctx.fillRect(o.x + 9, oy + 5, o.w - 18, 6);
        ctx.fillRect(o.x + 9, oy + o.h - 11, o.w - 18, 6);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(o.x, oy, o.w, o.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(o.x + 14, oy + o.h * 0.5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Tour spotlight pulse around runner
    if (this.tourPausedForPrompt) {
      const r = 42 + Math.sin(this.time * 8) * 6;
      ctx.save();
      ctx.strokeStyle = this.tourStep === 2 ? '#4ade80' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y - 26, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this._drawPlayer();

    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.font = '800 13px system-ui, sans-serif';
    for (const pop of this.popups) {
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawBuildings(list, parallax, color, gY, withWindows, accent) {
    const loopW = 960;
    const off = (this.scrollX * parallax) % loopW;
    const ctx = this.ctx;
    const colStr = rgb(color);
    const winStr = rgb(accent, 0.2);
    for (let copy = 0; copy < Math.ceil(this.width / loopW) + 2; copy++) {
      const base = copy * loopW - off;
      for (const b of list) {
        const bx = base + b.x;
        if (bx + b.w < -20 || bx > this.width + 20) continue;
        ctx.fillStyle = colStr;
        ctx.fillRect(bx, gY - b.h, b.w, b.h);
        if (withWindows && b.lit) {
          ctx.fillStyle = winStr;
          for (let wy = gY - b.h + 12; wy < gY - 14; wy += 18) ctx.fillRect(bx + 8, wy, b.w - 16, 4);
        }
        if (b.beacon) {
          const blink = 0.25 + 0.75 * (Math.sin(this.time * 3 + b.phase) > 0.2 ? 1 : 0);
          ctx.fillStyle = `rgba(244, 63, 94, ${blink.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bx + b.w * 0.5, gY - b.h - 4, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (b.antenna) {
          ctx.fillStyle = colStr;
          ctx.fillRect(bx + b.w * 0.7, gY - b.h - 14, 2, 14);
        }
      }
    }
  }

  _drawPlayer() {
    const ctx = this.ctx;
    const p = this.player;
    const skin = this.skin;
    const sliding = p.slideTimer > 0;
    const ph = sliding ? CONFIG.playerSlideH : CONFIG.playerH;

    if (this.graceTimer > 0 && Math.floor(this.time * 16) % 2 === 0) ctx.globalAlpha = 0.45;

    for (let i = 0; i < p.trail.length; i++) {
      const tr = p.trail[i];
      const a = (1 - i / p.trail.length) * 0.26;
      const trailCol = this.doubleTimer > 0 ? [250, 204, 21] : skin.trail;
      ctx.fillStyle = rgb(trailCol, a);
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 12 * (1 - i / p.trail.length), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = this.doubleTimer > 0 ? '#facc15' : skin.scarf;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.scarf[0].x, p.scarf[0].y);
    for (let i = 1; i < p.scarf.length; i++) ctx.lineTo(p.scarf[i].x, p.scarf[i].y);
    ctx.stroke();
    ctx.restore();

    const airRatio = clamp((this.groundY - p.y) / 180, 0, 1);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.38 * (1 - airRatio * 0.65)).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, this.groundY + 3, 18 * (1 - airRatio * 0.35), 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.magnetTimer > 0) {
      const r = 34 + Math.sin(this.time * 10) * 4;
      ctx.save();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.58)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y - ph * 0.5, r, this.time * 3, this.time * 3 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.shieldActive) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y - ph * 0.5, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y - ph * 0.5);
    if (p.spin > 0) ctx.rotate(p.spin);
    ctx.scale(p.squash, p.stretch);

    ctx.fillStyle = skin.body;
    ctx.shadowColor = skin.visor;
    ctx.shadowBlur = 14;
    const bodyW = sliding ? 42 : 24;
    const bodyH = sliding ? 20 : 34;
    ctx.beginPath();
    ctx.roundRect(-bodyW * 0.5, -bodyH * 0.5 - (sliding ? 0 : 4), bodyW, bodyH, 9);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = skin.visor;
    if (sliding) ctx.fillRect(6, -6, 11, 6);
    else ctx.fillRect(1, -13, 11, 7);

    if (!sliding) {
      const swing = p.grounded ? Math.sin(p.runPhase) * 9 : 7;
      ctx.strokeStyle = skin.leg;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(-4 + swing, 24);
      ctx.moveTo(4, 12);
      ctx.lineTo(4 - swing, 24);
      ctx.stroke();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
