// Tunable gameplay constants — edit freely in iCode to rebalance Pulse Runner.
export const CONFIG = {
  // Physics (virtual pixels/sec)
  gravity: 2450,
  fastDropBoost: 1850,
  jumpVelocity: -790,
  doubleJumpVelocity: -710,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  slideDuration: 0.52,

  // Speed curve
  startSpeed: 360,
  maxSpeed: 840,
  speedRampPerSec: 10.5,

  // Ground layout (fraction of viewport height)
  groundRatio: 0.78,

  // Player hitbox dimensions (base)
  playerW: 34,
  playerH: 52,
  playerSlideH: 26,
  playerXRatio: 0.22,

  // Scoring
  distanceScoreRate: 0.032,
  shardPoints: 25,
  nearMissPoints: 15,
  comboDecaySec: 3.2,
  maxCombo: 6,

  // Power-ups
  magnetDuration: 7.5,
  magnetRadius: 210,
  shieldGraceSec: 1.0,
  powerupMinGap: 8.5,
  powerupMaxGap: 14.5,

  // Spawner
  minSpawnGap: 0.72,
  maxSpawnGap: 1.48,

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

  // Unlockable runner skins (purchased with banked shards)
  skins: [
    {
      id: 'pulse',
      name: 'Pulse',
      cost: 0,
      body: '#f8fafc',
      leg: '#cbd5e1',
      visor: '#38bdf8',
      scarf: '#38bdf8',
      trail: [56, 189, 248],
    },
    {
      id: 'solar',
      name: 'Solar',
      cost: 40,
      body: '#fff7ed',
      leg: '#fed7aa',
      visor: '#fb923c',
      scarf: '#f97316',
      trail: [251, 146, 60],
    },
    {
      id: 'viper',
      name: 'Viper',
      cost: 75,
      body: '#ecfdf5',
      leg: '#a7f3d0',
      visor: '#10b981',
      scarf: '#34d399',
      trail: [52, 211, 153],
    },
    {
      id: 'nova',
      name: 'Nova',
      cost: 120,
      body: '#fdf2f8',
      leg: '#fbcfe8',
      visor: '#ec4899',
      scarf: '#f472b6',
      trail: [244, 114, 182],
    },
    {
      id: 'gold',
      name: 'Aurum',
      cost: 200,
      body: '#1e1b2e',
      leg: '#facc15',
      visor: '#facc15',
      scarf: '#fde047',
      trail: [250, 204, 21],
    },
  ],

  // Rotating micro-missions (progress resets per run unless cumulative)
  missions: [
    { id: 'shards_12', label: 'Collect 12 shards in one run', key: 'shards', target: 12, reward: 20 },
    { id: 'score_350', label: 'Score 350 pts in one run', key: 'score', target: 350, reward: 25 },
    { id: 'slide_3', label: 'Slide under 3 drones', key: 'dronesSlid', target: 3, reward: 30 },
    { id: 'power_2', label: 'Grab 2 power-ups in one run', key: 'powerupsGot', target: 2, reward: 25 },
    { id: 'close_3', label: 'Score 3 close calls', key: 'nearMisses', target: 3, reward: 35 },
    { id: 'score_700', label: 'Reach 700 pts in one run', key: 'score', target: 700, reward: 50 },
    { id: 'shards_25', label: 'Collect 25 shards in one run', key: 'shards', target: 25, reward: 40 },
  ],
};
