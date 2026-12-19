// One place for every tuning number, mission marker and palette colour.
// The playfield is a fixed 1280x720 logical area scaled to the browser window.

export const FIELD = { width: 1280, height: 720, horizon: 292 };

export const STEP = 1 / 60;

export const CAMERA = { height: 18, back: 120, focal: 720, near: 26 };

export const FLIGHT = {
  minSpeed: 86,
  maxSpeed: 190,
  throttleRate: 0.55,
  bankResponse: 4.2,
  pitchResponse: 3.4,
  headingGain: 0.82,
  climbGain: 0.44,
  maxAltitude: 980,
  fuelIdle: 0.19,
  fuelThrottle: 0.42,
  fuelClimb: 0.24,
  gateRadius: 118,
  terrainClearance: 14,
  gateScore: 1200,
  gateFuelBonus: 0.09,
  missDamage: 26,
};

export const GATES = [
  { x: -260, y: 250, z: 1080, label: 'COPPER CANYON' },
  { x: 310, y: 330, z: 2180, label: 'BLUE RIDGE' },
  { x: -120, y: 205, z: 3220, label: 'LOW PASS' },
];

export const RUNWAY = { x: 0, y: 0, z: 4560, halfWidth: 62, halfLength: 280, heading: 0 };

export const PALETTE = {
  backdrop: '#080d16',
  skyTop: '#0b1b37',
  skyMid: '#285078',
  skyLow: '#d58a5b',
  sun: '#ffd9a0',
  groundNear: '#1d3a30',
  groundFar: '#345b4c',
  groundHigh: '#607b6a',
  snow: '#c8d4cd',
  river: '#3d86a6',
  runway: '#303842',
  runwayEdge: '#e9eef2',
  hud: '#b9ffe2',
  hudDim: '#5b9b8a',
  amber: '#ffc857',
  danger: '#ff5f57',
  panel: 'rgba(9,17,28,0.82)',
  text: '#eef5f4',
  muted: '#9bb4b1',
};

export const FONT = 'ui-monospace, "SFMono-Regular", Consolas, monospace';

export const BEST_KEY = 'skyward-courier.best';
