// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule depends on screen size.
export const FIELD = { width: 1280, height: 720, groundY: 640, topY: 120 };

export const STEP = 1 / 60;

/** The run: 1200 metres of escape, then the woods and freedom. */
export const GOAL_DISTANCE = 1200;
export const PX_PER_METRE = 10;

export const PLAYER = {
  radius: 26,
  speed: 350,
  dashSpeed: 720,
  dashTime: 0.28,
  dashCost: 34,
  staminaMax: 100,
  staminaRegen: 26,
  invulnerable: 1.6,
  minX: 70,
  maxX: 920,
};

/** Farmer Jed's temper thresholds: alert is 100 minus your lead over him. */
export const FARMER = {
  suspiciousAt: 35,
  chaseAt: 62,
};

export const LIVES = 3;

export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 400, scroll: 132, farmer: 1.0, knifeEvery: 99, ovenEvery: 99 },
  { name: 'CORNFIELD', from: 400, to: 800, scroll: 158, farmer: 1.14, knifeEvery: 99, ovenEvery: 99 },
  { name: 'KITCHEN', from: 800, to: 1200, scroll: 178, farmer: 1.26, knifeEvery: 2.1, ovenEvery: 5.5 },
];

export const PICKUP = { cornPoints: 10, piePoints: 25, comboWindow: 4 };

export const KNIFE = { width: 14, height: 52, fallSpeed: 430, rollSpeed: 380 };

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fc9a4a',
  skyBot: '#e2703a',
  fieldGreen: '#7da65c',
  fieldDark: '#5d8446',
  dirt: '#a9713f',
  dirtDark: '#8a5730',
  barn: '#a33327',
  barnRoof: '#6e2018',
  fence: '#7a5230',
  hay: '#e8c25a',
  hayDark: '#c99b34',
  cornGreen: '#4d7a35',
  cornYellow: '#f2c94c',
  kitchenWall: '#cfd6dd',
  kitchenTile: '#b7c2cc',
  kitchenFloor: '#8d7d6b',
  oven: '#3d4450',
  ovenGlow: '#ff7a2e',
  steel: '#c9ced6',
  steelDark: '#7d838d',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a4a26'],
  turkeyHead: '#c9d2e3',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2f4d7d',
  farmerHat: '#d9b36c',
  farmerSkin: '#e8b98a',
  panel: 'rgba(24, 14, 6, 0.78)',
  panelEdge: '#f2c94c',
  text: '#fff6e6',
  muted: '#ffd9a0',
  danger: '#ff5346',
  good: '#7ee081',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best escape distance is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best-distance';
