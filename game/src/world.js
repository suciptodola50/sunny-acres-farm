// The farm's state and rules: plots and crops, the farmer, chickens and eggs, the day and
// season calendar, coins and the shop. Nothing here draws; render.js reads this state.
import {
  CHICKEN, CROP_ORDER, CROPS, DAYS_PER_SEASON, DAY_SECONDS, EGG_SELL, FARMER,
  GOAL_EARNED, LAST_DAY, PLOT, SEASONS, UPGRADES,
} from './config.js';
import { makeRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_WIN = 1 << 0;
export const EVENT_OVER = 1 << 1;
export const EVENT_MORNING = 1 << 2;

export const PLOT_GRASS = 0;
export const PLOT_TILLED = 1;

/** A plot's crop: which crop it is and how far along it has grown (0..3). */
export function makeCrop(kind) {
  return { kind, stage: 0, watered: false, grown: 0 };
}

/** A fresh farm: a field of grass, a farmer, two chickens, starter seeds and coins. */
export function makeState(seed) {
  const next = makeRandom(seed);
  const plots = [];
  for (let row = 0; row < PLOT.baseRows; row += 1) {
    for (let col = 0; col < PLOT.cols; col += 1) {
      plots.push({ row, col, kind: PLOT_GRASS, crop: null });
    }
  }
  const chickens = [];
  for (let i = 0; i < CHICKEN.count; i += 1) {
    chickens.push({
      x: 200 + next() * 500, y: 200 + next() * 300,
      tx: 200 + next() * 500, ty: 200 + next() * 300,
      layIn: CHICKEN.layEvery * (0.5 + next() * 0.5), bob: next() * 6,
    });
  }
  return {
    seed,
    next,
    plots,
    rows: PLOT.baseRows,
    farmer: { x: 420, y: 560, facing: 1, swing: 0, tool: 'hoe', seedKind: 'wheat', moving: false },
    chickens,
    eggs: [],
    day: 1,
    dayTime: 0,
    coins: 40,
    earned: 0,
    seeds: { wheat: 5, tomato: 3, pumpkin: 1 },
    harvest: { wheat: 0, tomato: 0, pumpkin: 0 },
    eggsCollected: 0,
    upgrades: { field: false, sprinkler: false },
    log: ['Welcome to Sunny Acres!', 'Till grass, plant seeds, water them, harvest.'],
    screen: 'title',
    best: 0,
    muted: false,
    shopOpen: false,
    message: '',
    messageTime: 0,
    clouds: [
      { x: 120, y: 60, speed: 6 }, { x: 620, y: 40, speed: 9 }, { x: 1020, y: 80, speed: 5 },
    ],
  };
}

/** The season name for a day number (1-based). */
export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

/** The plot at grid position (col, row), or null when the field has no such plot. */
export function plotAt(state, col, row) {
  if (col < 0 || col >= PLOT.cols || row < 0 || row >= state.rows) return null;
  return state.plots[row * PLOT.cols + col];
}

/** The plot under a point in field pixels, or null. */
export function plotAtPoint(state, x, y) {
  const col = Math.floor((x - PLOT.x) / (PLOT.width + PLOT.gap));
  const row = Math.floor((y - PLOT.y) / (PLOT.height + PLOT.gap));
  if (col < 0 || col >= PLOT.cols || row < 0 || row >= state.rows) return null;
  const px = PLOT.x + col * (PLOT.width + PLOT.gap);
  const py = PLOT.y + row * (PLOT.height + PLOT.gap);
  if (x < px || x > px + PLOT.width || y < py || y > py + PLOT.height) return null;
  return state.plots[row * PLOT.cols + col];
}

function say(state, text) {
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
  state.message = text;
  state.messageTime = 3;
}

function earn(state, amount, text) {
  state.coins += amount;
  state.earned += amount;
  say(state, text);
  if (state.earned >= GOAL_EARNED) return EVENT_WIN;
  return EVENT_NONE;
}

/** Till a grass plot into soil. Returns true when the tool did something. */
export function useHoe(state, plot) {
  if (!plot || plot.kind !== PLOT_GRASS) return false;
  plot.kind = PLOT_TILLED;
  say(state, 'Tilled a fresh plot of soil.');
  return true;
}

/** Plant the farmer's chosen seed on a tilled, empty plot. */
export function useSeeds(state, plot) {
  if (!plot || plot.kind !== PLOT_TILLED || plot.crop) return false;
  const kind = state.farmer.seedKind;
  if (state.seeds[kind] <= 0) {
    say(state, `No ${CROPS[kind].name} seeds left — buy more in the shop (B).`);
    return false;
  }
  state.seeds[kind] -= 1;
  plot.crop = makeCrop(kind);
  say(state, `Planted ${CROPS[kind].name}. Water it to help it grow.`);
  return true;
}

/** Water a planted plot so it grows at the next morning. */
export function useWater(state, plot) {
  if (!plot || !plot.crop) return false;
  if (plot.crop.watered) return false;
  plot.crop.watered = true;
  say(state, 'Watered. It will grow by morning.');
  return true;
}

/** Harvest a mature crop into the basket. */
export function useSickle(state, plot) {
  if (!plot || !plot.crop || plot.crop.stage < 3) return false;
  const kind = plot.crop.kind;
  state.harvest[kind] += 1;
  plot.crop = null;
  say(state, `Harvested ${CROPS[kind].name}! Sell it (S) or keep growing.`);
  return true;
}

/** Use the farmer's current tool on a plot; returns true when it did something. */
export function useTool(state, plot) {
  const tool = state.farmer.tool;
  if (tool === 'hoe') return useHoe(state, plot);
  if (tool === 'seeds') return useSeeds(state, plot);
  if (tool === 'water') return useWater(state, plot);
  return useSickle(state, plot);
}

/** Sell every harvested crop and egg for coins. */
export function sellHarvest(state) {
  let total = 0;
  for (const kind of CROP_ORDER) {
    total += state.harvest[kind] * CROPS[kind].sell;
    state.harvest[kind] = 0;
  }
  total += state.eggsCollected * EGG_SELL;
  state.eggsCollected = 0;
  if (total <= 0) {
    say(state, 'Nothing to sell yet — harvest a ripe crop first.');
    return EVENT_NONE;
  }
  return earn(state, total, `Sold the harvest for ${total} coins!`);
}

/** Buy one seed of a kind, when the player can afford it. */
export function buySeed(state, kind) {
  if (state.coins < CROPS[kind].seed) {
    say(state, `Not enough coins for a ${CROPS[kind].name} seed.`);
    return false;
  }
  state.coins -= CROPS[kind].seed;
  state.seeds[kind] += 1;
  say(state, `Bought a ${CROPS[kind].name} seed.`);
  return true;
}

/** Buy a farm upgrade once, when the player can afford it. */
export function buyUpgrade(state, key) {
  const upgrade = UPGRADES[key];
  if (state.upgrades[key]) return false;
  if (state.coins < upgrade.cost) {
    say(state, `Not enough coins for ${upgrade.name}.`);
    return false;
  }
  state.coins -= upgrade.cost;
  state.upgrades[key] = true;
  if (key === 'field') {
    for (let row = state.rows; row < state.rows + PLOT.extraRows; row += 1) {
      for (let col = 0; col < PLOT.cols; col += 1) {
        state.plots.push({ row, col, kind: PLOT_GRASS, crop: null });
      }
    }
    state.rows += PLOT.extraRows;
    say(state, 'Extra Field bought! Two new rows of land to till.');
  } else {
    say(state, 'Sprinkler bought! Every plot is watered each morning.');
  }
  return true;
}

/** Pick up an egg lying in the field. */
export function collectEgg(state, egg) {
  state.eggs = state.eggs.filter((e) => e !== egg);
  state.eggsCollected += 1;
  say(state, 'Collected an egg! Eggs sell for 8 coins each.');
  return true;
}

/** Grow every watered crop one stage; withered crops die when the season turns. */
function growCrops(state, newSeason) {
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (newSeason) {
      plot.crop = null;
      continue;
    }
    if (plot.crop.watered && plot.crop.stage < 3) {
      plot.crop.stage += 1;
      plot.crop.grown += 1;
    }
    plot.crop.watered = false;
  }
}

/** Chickens wander toward a target, then pick a new one; a chicken lays an egg in time. */
function stepChickens(state, dt) {
  for (const chicken of state.chickens) {
    const dx = chicken.tx - chicken.x;
    const dy = chicken.ty - chicken.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      chicken.tx = 140 + state.next() * 640;
      chicken.ty = 140 + state.next() * 420;
    } else {
      chicken.x += (dx / dist) * CHICKEN.speed * dt;
      chicken.y += (dy / dist) * CHICKEN.speed * dt;
    }
    chicken.bob += dt * 6;
    chicken.layIn -= dt;
    if (chicken.layIn <= 0) {
      chicken.layIn = CHICKEN.layEvery * (0.7 + state.next() * 0.6);
      state.eggs.push({ x: chicken.x + 14, y: chicken.y + 16 });
      if (state.eggs.length > 6) state.eggs.shift();
    }
  }
}

/** End the day: crops grow, a new morning begins, and the season may turn. */
export function endDay(state) {
  const oldSeason = seasonOf(state.day);
  state.day += 1;
  state.dayTime = 0;
  const newSeason = seasonOf(state.day) !== oldSeason;
  if (state.upgrades.sprinkler) {
    for (const plot of state.plots) if (plot.crop) plot.crop.watered = true;
  }
  growCrops(state, newSeason);
  if (state.day > LAST_DAY) return EVENT_OVER;
  if (newSeason) say(state, `A new season — ${seasonOf(state.day)}! Unpicked crops withered.`);
  else say(state, `Day ${state.day}, ${seasonOf(state.day)}. The crops grew overnight.`);
  return EVENT_MORNING;
}

/** Move the farmer, run the clock and the chickens; returns events (win/over/morning). */
export function stepWorld(state, dt, moveX, moveY) {
  let events = EVENT_NONE;
  state.dayTime += dt;
  if (state.dayTime >= DAY_SECONDS) {
    events |= endDay(state);
    if (events & EVENT_OVER) return events;
  }
  const farmer = state.farmer;
  farmer.moving = moveX !== 0 || moveY !== 0;
  if (farmer.moving) {
    const len = Math.hypot(moveX, moveY);
    farmer.x += (moveX / len) * FARMER.speed * dt;
    farmer.y += (moveY / len) * FARMER.speed * dt;
    farmer.x = Math.max(50, Math.min(860, farmer.x));
    farmer.y = Math.max(90, Math.min(650, farmer.y));
    if (moveX !== 0) farmer.facing = moveX > 0 ? 1 : -1;
  }
  if (farmer.swing > 0) farmer.swing = Math.max(0, farmer.swing - dt * 4);
  if (state.messageTime > 0) state.messageTime -= dt;
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > 1300) cloud.x = -140;
  }
  stepChickens(state, dt);
  return events;
}

/** Reset the farm for a new game, keeping the best result. */
export function resetWorld(state, seed) {
  const best = state.best;
  const fresh = makeState(seed);
  fresh.best = best;
  return fresh;
}
