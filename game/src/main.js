// The frame loop and the wiring between input, the farm's rules and the renderer. A
// screenshot scene (?shot=start|play|end&seed=1) stages one fixed frame and holds it.
import { BEST_KEY, CROP_ORDER, FIELD, STEP } from './config.js';
import { endFrame, makeInput, moveDirection, wasPressed } from './input.js';
import {
  EVENT_MORNING, EVENT_OVER, EVENT_WIN, buySeed, buyUpgrade, collectEgg, endDay,
  makeState, plotAtPoint, resetWorld, sellHarvest, stepWorld, useTool,
} from './world.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, SEED_BUTTONS, SIDEBAR_BUTTONS,
  TOOLBAR, drawGame, shopRows,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);

/** The live farm plus its helpers, in one object the shot stager can reset. */
const world = {
  state: makeState(1),
  step(dt, moveX, moveY, quiet) {
    const events = stepWorld(this.state, dt, moveX, moveY);
    if (!quiet) this.applyEvents(events);
    return events;
  },
  reset() {
    this.state = resetWorld(this.state, this.state.seed);
  },
  applyEvents(events) {
    if (events & EVENT_WIN) {
      this.state.screen = SCREEN_WIN;
      this.state.best = Math.max(this.state.best, this.state.earned);
      saveBest();
      blip(880, 0.25);
      blip(1320, 0.35);
    } else if (events & EVENT_OVER) {
      this.state.screen = SCREEN_OVER;
      this.state.best = Math.max(this.state.best, this.state.earned);
      saveBest();
    } else if (events & EVENT_MORNING) {
      blip(660, 0.12);
    }
  },
};

function loadBest() {
  try {
    world.state.best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    world.state.best = 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem(BEST_KEY, String(world.state.best));
  } catch {
    // A browser that blocks storage still plays; the best score just does not persist.
  }
}

let audio = null;
/** A short synth blip; created only after the player interacts, never on load. */
function blip(freq, seconds) {
  if (world.state.muted || !input.interacted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // Sound is garnish; a browser without audio still plays.
  }
}

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function startGame() {
  world.state.screen = SCREEN_PLAY;
  blip(520, 0.12);
}

function restartGame() {
  world.reset();
  world.state.screen = SCREEN_PLAY;
  loadBest();
  world.state.best = Math.max(world.state.best, 0);
}

/** Handle one click, depending on the screen and on what it lands on. */
function handleClick() {
  const state = world.state;
  const x = input.clickX;
  const y = input.clickY;
  if (state.screen === SCREEN_TITLE) {
    if (inside(x, y, { x: 520, y: 480, w: 240, h: 52 })) startGame();
    return;
  }
  if (state.screen === SCREEN_WIN || state.screen === SCREEN_OVER) {
    if (inside(x, y, { x: 520, y: 440, w: 240, h: 52 })) restartGame();
    return;
  }
  if (state.shopOpen) {
    for (const row of shopRows(state)) {
      if (!inside(x, y, row)) continue;
      if (row.id === 'close-shop') state.shopOpen = false;
      else if (row.id.startsWith('buy-')) buySeed(state, row.kind);
      else buyUpgrade(state, row.kind);
      blip(660, 0.08);
      return;
    }
    return;
  }
  for (const button of SIDEBAR_BUTTONS) {
    if (!inside(x, y, button)) continue;
    if (button.id === 'sleep') world.applyEvents(endDay(state));
    if (button.id === 'sell') world.applyEvents(sellHarvest(state));
    if (button.id === 'shop') state.shopOpen = true;
    if (button.id === 'mute') state.muted = !state.muted;
    blip(600, 0.08);
    return;
  }
  for (const button of TOOLBAR) {
    if (inside(x, y, button)) {
      state.farmer.tool = button.id;
      blip(440, 0.06);
      return;
    }
  }
  for (const button of SEED_BUTTONS) {
    if (inside(x, y, button)) {
      state.farmer.seedKind = button.id;
      state.farmer.tool = 'seeds';
      blip(440, 0.06);
      return;
    }
  }
  for (const egg of [...state.eggs]) {
    if (Math.hypot(egg.x - x, egg.y - y) < 16) {
      collectEgg(state, egg);
      blip(760, 0.08);
      return;
    }
  }
  const plot = plotAtPoint(state, x, y);
  if (plot) {
    state.farmer.facing = plot.col * 130 + 60 > state.farmer.x ? 1 : -1;
    if (useTool(state, plot)) {
      state.farmer.swing = 1;
      blip(state.farmer.tool === 'sickle' ? 760 : 520, 0.1);
    }
  }
}

/** One frame of the live game: keys, clicks, the world step, then the draw. */
function frame(dt) {
  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Space')) startGame();
    if (input.clicked) handleClick();
  } else if (state.screen === SCREEN_WIN || state.screen === SCREEN_OVER) {
    if (wasPressed(input, 'KeyR')) restartGame();
    if (input.clicked) handleClick();
  } else {
    if (wasPressed(input, 'Digit1')) state.farmer.tool = 'hoe';
    if (wasPressed(input, 'Digit2')) state.farmer.tool = 'seeds';
    if (wasPressed(input, 'Digit3')) state.farmer.tool = 'water';
    if (wasPressed(input, 'Digit4')) state.farmer.tool = 'sickle';
    if (wasPressed(input, 'KeyQ')) {
      const i = CROP_ORDER.indexOf(state.farmer.seedKind);
      state.farmer.seedKind = CROP_ORDER[(i + 1) % CROP_ORDER.length];
      state.farmer.tool = 'seeds';
    }
    if (wasPressed(input, 'KeyB')) state.shopOpen = !state.shopOpen;
    if (wasPressed(input, 'KeyN') && !state.shopOpen) world.applyEvents(endDay(state));
    if (wasPressed(input, 'KeyS') && !state.shopOpen) world.applyEvents(sellHarvest(state));
    if (wasPressed(input, 'KeyM')) state.muted = !state.muted;
    if (input.clicked) handleClick();
    const move = moveDirection(input);
    world.step(dt, move.x, move.y, false);
  }
  const hoverPlot = state.screen === SCREEN_PLAY && !state.shopOpen
    ? plotAtPoint(state, input.mouseX, input.mouseY)
    : null;
  drawGame(ctx, state, hoverPlot);
  statusLine.textContent = `Day ${state.day}, ${state.coins} coins, earned ${state.earned} of 500.`;
  endFrame(input);
}

/** Fit the 1280x720 field to the window, keeping its shape. */
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

window.addEventListener('resize', resize);
resize();
loadBest();

/** Debug handle: lets a play-test read the farm's live state. */
window.__farm = world;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  world.state = makeState(seed);
  loadBest();
  stageShot(shot, world);
  drawGame(ctx, world.state, null);
  statusLine.textContent = `Screenshot scene: ${shot}.`;
} else {
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      frame(STEP);
      acc -= STEP;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
