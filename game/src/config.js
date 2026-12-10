// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of daylight in one day; the day ends early when the player sleeps. */
export const DAY_SECONDS = 75;

/** Days in one season; the farm runs Spring, Summer, Autumn, then the festival. */
export const DAYS_PER_SEASON = 14;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const LAST_DAY = 42;

/** Coins the player must have earned by the end of day 42 to win the Harvest Festival. */
export const GOAL_EARNED = 500;

/** The field grid: columns are fixed, rows grow by one upgrade. */
export const PLOT = { cols: 6, baseRows: 4, extraRows: 2, width: 120, height: 88, gap: 10, x: 60, y: 92 };

/** Growth stages every crop passes through: seed, sprout, growing, mature. */
export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'mature'];

/** One entry per crop: seed price, sell price, days of watering to mature, colour. */
export const CROPS = {
  wheat: { name: 'Wheat', seed: 5, sell: 12, days: 2, sprout: '#7ec850', mature: '#e8b93a', fruit: '#f2c94c' },
  tomato: { name: 'Tomato', seed: 12, sell: 30, days: 3, sprout: '#4fae4f', mature: '#3f9e4d', fruit: '#e5534b' },
  pumpkin: { name: 'Pumpkin', seed: 20, sell: 55, days: 4, sprout: '#5aa843', mature: '#4c9440', fruit: '#e8821e' },
};
export const CROP_ORDER = ['wheat', 'tomato', 'pumpkin'];

export const EGG_SELL = 8;

export const UPGRADES = {
  field: { name: 'Extra Field', cost: 120, blurb: '+2 rows of plots' },
  sprinkler: { name: 'Sprinkler', cost: 150, blurb: 'waters every plot each morning' },
};

export const FARMER = { width: 34, height: 52, speed: 260 };

export const CHICKEN = { count: 2, speed: 34, layEvery: 22 };

export const TOOLS = {
  hoe: { name: 'Hoe', key: '1', blurb: 'till grass into soil' },
  seeds: { name: 'Seeds', key: '2', blurb: 'plant the chosen seed' },
  water: { name: 'Watering Can', key: '3', blurb: 'water a planted plot' },
  sickle: { name: 'Sickle', key: '4', blurb: 'harvest a ripe crop' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'water', 'sickle'];

export const PALETTE = {
  sky: '#8ec9e8',
  skyTop: '#a8d8f0',
  grass: '#69b455',
  grassDark: '#57a047',
  soil: '#8a5a33',
  soilWet: '#6e4525',
  soilTilled: '#a4713f',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  text: '#2f2416',
  muted: '#7a6a52',
  gold: '#f2c94c',
  red: '#e5534b',
  blue: '#3f7fd0',
  green: '#4c9440',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-acres.best';
