// Tunable gameplay constants — Pulse Runner v0.3 (balanced pace, 3 hearts, 5 power-ups, tour).
export const CONFIG = {
  // Physics (virtual pixels/sec)
  gravity: 2380,
  fastDropBoost: 1750,
  jumpVelocity: -790,
  doubleJumpVelocity: -720,
  coyoteTime: 0.13,        // extra forgiving ledge grace
  jumpBufferTime: 0.14,    // extra forgiving early-tap grace
  slideDuration: 0.58,     // slightly longer safe slide window

  // Regulated speed curve (smooth eased ramp — no sudden spikes!)
  startSpeed: 310,
  maxSpeed: 650,
  speedHalfLifeSec: 52,    // takes ~52s to reach halfway to max (much gentler than linear)
  speedLerpRate: 2.6,      // smoothly eases speed up/down (prevents whiplash)
  slowMoFactor: 0.64,      // Time Slow power-up speed multiplier
  hitSpeedDip: 0.78,       // brief pace dip after taking a hit so player recovers cleanly
  hitSpeedRecoverSec: 2.2,

  // Forgiving survival system
  maxHearts: 3,
  hitGraceSec: 1.45,       // invulnerability after losing a heart
  shieldGraceSec: 1.15,    // invulnerability after shield break
  hitboxInset: 7,          // generous forgiveness inset inside obstacles

  // Ground layout
  groundRatio: 0.78,

  // Player dimensions
  playerW: 34,
  playerH: 52,
  playerSlideH: 26,
  playerXRatio: 0.22,

  // Scoring
  distanceScoreRate: 0.032,
  shardPoints: 25,
  nearMissPoints: 18,
  comboDecaySec: 3.6,
  maxCombo: 6,

  // Power-ups (5 distinct types!)
  magnetDuration: 8.0,
  magnetRadius: 230,
  slowDuration: 6.5,
  doubleScoreDuration: 8.0,
  firstPowerupDelay: 4.5,
  powerupMinGap: 6.5,
  powerupMaxGap: 10.5,

  // Fair distance-based spawner (guaranteed physical reaction & landing room)
  minReactionSec: 0.92,
  maxReactionSec: 1.55,
  minPixelGap: 320,

  // Speed Zone labels (shown smoothly on HUD pace indicator)
  paceZones: [
    { name: 'CRUISE', max: 390 },
    { name: 'FLOW', max: 470 },
    { name: 'RUSH', max: 550 },
    { name: 'APEX', max: 999 },
  ],

  // Biome phases cycled & cross-faded smoothly every 450 pts
  themeStepScore: 450,
  themes: [
    {
      skyTop: [11, 18, 41],
      skyMid: [27, 42, 78],
      skyLow: [49, 79, 124],
      sun: [56, 189, 248],
      far: [20, 32, 59],
      mid: [14, 23, 44],
      ground: [11, 16, 32],
      accent: [56, 189, 248],
    },
    {
      skyTop: [28, 16, 46],
      skyMid: [76, 29, 82],
      skyLow: [180, 79, 77],
      sun: [251, 146, 60],
      far: [43, 20, 56],
      mid: [28, 14, 40],
      ground: [18, 9, 28],
      accent: [251, 146, 60],
    },
    {
      skyTop: [8, 29, 34],
      skyMid: [15, 60, 66],
      skyLow: [29, 122, 111],
      sun: [52, 211, 153],
      far: [12, 44, 48],
      mid: [8, 31, 36],
      ground: [5, 20, 23],
      accent: [52, 211, 153],
    },
    {
      skyTop: [24, 15, 38],
      skyMid: [58, 26, 79],
      skyLow: [118, 52, 128],
      sun: [244, 114, 182],
      far: [36, 18, 52],
      mid: [23, 12, 36],
      ground: [14, 8, 24],
      accent: [244, 114, 182],
    },
  ],

  // Unlockable runner skins
  skins: [
    { id: 'pulse', name: 'Pulse', cost: 0, body: '#f8fafc', leg: '#cbd5e1', visor: '#38bdf8', scarf: '#38bdf8', trail: [56, 189, 248] },
    { id: 'solar', name: 'Solar', cost: 40, body: '#fff7ed', leg: '#fed7aa', visor: '#fb923c', scarf: '#f97316', trail: [251, 146, 60] },
    { id: 'viper', name: 'Viper', cost: 75, body: '#ecfdf5', leg: '#a7f3d0', visor: '#10b981', scarf: '#34d399', trail: [52, 211, 153] },
    { id: 'nova', name: 'Nova', cost: 120, body: '#fdf2f8', leg: '#fbcfe8', visor: '#ec4899', scarf: '#f472b6', trail: [244, 114, 182] },
    { id: 'gold', name: 'Aurum', cost: 200, body: '#1e1b2e', leg: '#facc15', visor: '#facc15', scarf: '#fde047', trail: [250, 204, 21] },
  ],

  // Rotating micro-missions
  missions: [
    { id: 'shards_12', label: 'Collect 12 shards in one run', key: 'shards', target: 12, reward: 20 },
    { id: 'score_350', label: 'Score 350 pts in one run', key: 'score', target: 350, reward: 25 },
    { id: 'slide_3', label: 'Slide under 3 drones or lasers', key: 'dronesSlid', target: 3, reward: 30 },
    { id: 'power_3', label: 'Grab 3 power-ups in one run', key: 'powerupsGot', target: 3, reward: 30 },
    { id: 'close_3', label: 'Score 3 close calls', key: 'nearMisses', target: 3, reward: 35 },
    { id: 'score_700', label: 'Reach 700 pts in one run', key: 'score', target: 700, reward: 50 },
    { id: 'shards_25', label: 'Collect 25 shards in one run', key: 'shards', target: 25, reward: 40 },
  ],
};
