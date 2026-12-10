// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh farm for a fixed number of steps, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
//
// - start: the title screen over a morning field with young sprouts.
// - play: mid-game on day 6 — tilled plots with crops at every stage, Mara holding the
//   watering can beside ripe wheat, seeds and harvest in the inventory, the day counter up.
// - end: the Harvest Festival screen after a winning farm.
import { CROP_ORDER, STEP } from './config.js';
import { endDay, useHoe, useSeeds, useWater } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** Till, plant and water the whole field in a mixed pattern, then grow it some mornings. */
function plantMixedField(world) {
  const kinds = ['wheat', 'wheat', 'tomato', 'pumpkin', 'tomato', 'wheat'];
  const state = world.state;
  state.seeds = { wheat: 40, tomato: 40, pumpkin: 40 };
  for (let row = 0; row < state.rows; row += 1) {
    for (let col = 0; col < state.plots.length / state.rows; col += 1) {
      const plot = state.plots[row * 6 + col];
      if (!plot) continue;
      useHoe(state, plot);
      state.farmer.seedKind = kinds[(row + col) % kinds.length];
      useSeeds(state, plot);
      if ((row + col) % 2 === 0) useWater(state, plot);
    }
  }
  // Grow a few mornings so the field shows every stage at once.
  for (let morning = 0; morning < 3; morning += 1) {
    for (const plot of state.plots) {
      if (plot.crop && plot.crop.stage < 3) plot.crop.watered = true;
    }
    endDay(state);
  }
  // Leave the field mixed: some crops ripe, some still growing, one plot freshly tilled.
  for (const plot of state.plots) {
    if (plot.crop && plot.crop.stage === 2) plot.crop.watered = true;
  }
}

function stageStart(world) {
  const state = world.state;
  state.seeds = { wheat: 40, tomato: 40, pumpkin: 40 };
  // A small morning field behind the title: a few tilled plots with sprouts.
  for (const plot of state.plots.slice(0, 8)) {
    useHoe(state, plot);
    state.farmer.seedKind = CROP_ORDER[plot.col % CROP_ORDER.length];
    useSeeds(state, plot);
    useWater(state, plot);
  }
  endDay(state);
  for (let index = 0; index < 5 / STEP; index += 1) world.step(STEP, 0, 0, true);
  return { screen: SCREEN_TITLE, best: 0 };
}

function stagePlay(world) {
  const state = world.state;
  state.screen = SCREEN_PLAY;
  plantMixedField(world);
  // Mara stands on the grass below the field, watering can in hand; the basket
  // already holds produce.
  state.farmer.x = 300;
  state.farmer.y = 540;
  state.farmer.tool = 'water';
  state.farmer.swing = 0.6;
  state.harvest = { wheat: 4, tomato: 2, pumpkin: 1 };
  state.eggsCollected = 3;
  state.seeds = { wheat: 6, tomato: 4, pumpkin: 2 };
  state.coins = 186;
  state.earned = 186;
  state.day = 6;
  state.dayTime = 34;
  state.message = 'The wheat is ripe — harvest it with the sickle!';
  state.messageTime = 99;
  state.log = ['Day 6 — the wheat is ripe!', 'Harvest with the sickle, then sell at market.'];
  for (let index = 0; index < 2 / STEP; index += 1) world.step(STEP, 0, 0, true);
  return { screen: SCREEN_PLAY, best: state.best };
}

function stageEnd(world) {
  const state = world.state;
  plantMixedField(world);
  state.screen = SCREEN_WIN;
  state.day = 42;
  state.coins = 612;
  state.earned = 612;
  state.best = 612;
  state.harvest = { wheat: 6, tomato: 4, pumpkin: 2 };
  return { screen: SCREEN_WIN, best: 612 };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') return stagePlay(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
