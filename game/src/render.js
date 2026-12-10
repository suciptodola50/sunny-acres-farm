// Everything the player sees: the field and its crops, Mara the farmer with her tool, the
// chickens, the farmhouse sidebar, the day counter, the inventory strip and the screens.
// All drawing is plain canvas shapes in a warm palette; the game has no image assets.
import {
  CROP_ORDER, CROPS, DAY_SECONDS, EGG_SELL, FIELD, FONT, GOAL_EARNED, PALETTE, PLOT,
  STAGE_NAMES, TOOL_ORDER, TOOLS, UPGRADES,
} from './config.js';
import { seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** Sidebar buttons, in field pixels; main.js hit-tests clicks against these. */
export const SIDEBAR_BUTTONS = [
  { id: 'sleep', label: 'Sleep (N)', x: 884, y: 330, w: 150, h: 40 },
  { id: 'sell', label: 'Sell Harvest (S)', x: 1046, y: 330, w: 150, h: 40 },
  { id: 'shop', label: 'Shop (B)', x: 884, y: 380, w: 150, h: 40 },
  { id: 'mute', label: 'Sound: On (M)', x: 1046, y: 380, w: 150, h: 40 },
];

/** Toolbar buttons along the bottom strip, in field pixels. */
export const TOOLBAR = TOOL_ORDER.map((tool, i) => ({
  id: tool, x: 60 + i * 118, y: 676, w: 110, h: 38,
}));
export const SEED_BUTTONS = CROP_ORDER.map((kind, i) => ({
  id: kind, x: 560 + i * 104, y: 676, w: 96, h: 38,
}));

/** Shop rows (seeds, then upgrades, then close), in field pixels. */
export function shopRows(state) {
  const rows = [];
  let y = 210;
  for (const kind of CROP_ORDER) {
    rows.push({ id: `buy-${kind}`, kind, x: 340, y, w: 600, h: 44 });
    y += 54;
  }
  for (const key of Object.keys(UPGRADES)) {
    rows.push({ id: `upgrade-${key}`, kind: key, x: 340, y, w: 600, h: 44 });
    y += 54;
  }
  rows.push({ id: 'close-shop', kind: null, x: 540, y, w: 200, h: 44 });
  return rows;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, y - 8 * scale, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 44 * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, crop, x, y, w, h) {
  const cx = x + w / 2;
  const base = y + h - 12;
  const def = CROPS[crop.kind];
  if (crop.stage === 0) {
    ctx.fillStyle = '#5a3d22';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 24 + i * 36, base - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.strokeStyle = def.sprout;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (crop.stage === 1) {
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, base);
      ctx.quadraticCurveTo(cx + off, base - 16, cx + off + 6, base - 24);
      ctx.stroke();
    }
    return;
  }
  if (crop.stage === 2) {
    for (const off of [-22, -7, 8, 22]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, base);
      ctx.quadraticCurveTo(cx + off, base - 22, cx + off + 5, base - 38);
      ctx.stroke();
    }
    ctx.fillStyle = def.mature;
    ctx.beginPath();
    ctx.arc(cx, base - 40, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: each crop reads differently at a glance.
  if (crop.kind === 'wheat') {
    ctx.strokeStyle = '#d9a521';
    ctx.lineWidth = 4;
    for (const off of [-28, -14, 0, 14, 28]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, base);
      ctx.lineTo(cx + off, base - 44);
      ctx.stroke();
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + off, base - 48, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.kind === 'tomato') {
    ctx.fillStyle = def.mature;
    ctx.beginPath();
    ctx.ellipse(cx, base - 22, 42, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.fruit;
    for (const [fx, fy] of [[-24, -18], [0, -28], [24, -16], [-8, -12], [14, -30]]) {
      ctx.beginPath();
      ctx.arc(cx + fx, base + fy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = def.mature;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 34, base);
    ctx.quadraticCurveTo(cx, base - 30, cx + 34, base - 6);
    ctx.stroke();
    ctx.fillStyle = def.fruit;
    for (const [fx, fy, r] of [[-22, -12, 13], [12, -16, 15], [30, -6, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + fx, base + fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlot(ctx, plot) {
  const x = PLOT.x + plot.col * (PLOT.width + PLOT.gap);
  const y = PLOT.y + plot.row * (PLOT.height + PLOT.gap);
  const w = PLOT.width;
  const h = PLOT.height;
  if (plot.kind === 0) {
    ctx.fillStyle = (plot.row + plot.col) % 2 === 0 ? PALETTE.grass : PALETTE.grassDark;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const gx = x + 16 + i * 28;
      ctx.beginPath();
      ctx.moveTo(gx, y + h - 14);
      ctx.lineTo(gx + 4, y + h - 26);
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = plot.crop && plot.crop.watered ? PALETTE.soilWet : PALETTE.soilTilled;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + (h / 4) * i);
    ctx.lineTo(x + w - 8, y + (h / 4) * i);
    ctx.stroke();
  }
  if (plot.crop) drawCrop(ctx, plot.crop, x, y, w, h);
  if (plot.crop && plot.crop.watered) {
    ctx.fillStyle = '#5db7e8';
    ctx.beginPath();
    ctx.arc(x + w - 14, y + 14, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.crop && plot.crop.stage === 3) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 7);
    ctx.stroke();
  }
}

function drawFarmer(ctx, farmer) {
  const { x, y, facing, swing } = farmer;
  const bob = farmer.moving ? Math.sin(Date.now() / 90) * 2 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  // Legs and overalls.
  ctx.fillStyle = '#3f7fd0';
  ctx.fillRect(-11, -22, 10, 22);
  ctx.fillRect(1, -22, 10, 22);
  // Shirt.
  ctx.fillStyle = '#d94f3d';
  roundRect(ctx, -14, -40, 28, 20, 6);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -48, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(0, -54, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -64, 18, 10);
  // The tool in hand, swinging when it is used.
  ctx.save();
  ctx.translate(14, -30);
  ctx.rotate(-0.5 - swing * 1.1);
  if (farmer.tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, -22);
    ctx.stroke();
    ctx.fillStyle = '#b8c4cc';
    ctx.fillRect(12, -30, 12, 9);
  } else if (farmer.tool === 'water') {
    ctx.fillStyle = '#3f7fd0';
    roundRect(ctx, -2, -14, 22, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#3f7fd0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, -8);
    ctx.lineTo(30, 2);
    ctx.stroke();
  } else if (farmer.tool === 'sickle') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, -18);
    ctx.stroke();
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, -20, 9, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c9a86a';
    roundRect(ctx, -2, -12, 20, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(8, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawChicken(ctx, chicken) {
  const bob = Math.sin(chicken.bob) * 1.5;
  ctx.save();
  ctx.translate(chicken.x, chicken.y + bob);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11, -9, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.arc(11, -16, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a93b';
  ctx.beginPath();
  ctx.moveTo(18, -9);
  ctx.lineTo(24, -7);
  ctx.lineTo(18, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFarmhouse(ctx, x, y, w, h) {
  ctx.fillStyle = '#b5533c';
  ctx.fillRect(x + 20, y + 60, w - 40, h - 60);
  ctx.fillStyle = '#7a3a2a';
  ctx.beginPath();
  ctx.moveTo(x, y + 66);
  ctx.lineTo(x + w / 2, y + 10);
  ctx.lineTo(x + w, y + 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(x + w / 2 - 16, y + h - 44, 32, 44);
  ctx.fillStyle = '#8ec9e8';
  ctx.fillRect(x + 34, y + 84, 30, 26);
  ctx.fillRect(x + w - 64, y + 84, 30, 26);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 54);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 54, FIELD.width, 3);
  text(ctx, 'SUNNY ACRES', 20, 28, 24, PALETTE.text, 'left', true);
  text(ctx, `Day ${state.day} · ${seasonOf(state.day)}`, 300, 28, 22, PALETTE.text, 'left', true);
  text(ctx, `🪙 ${state.coins} coins`, 560, 28, 20, PALETTE.text, 'left', true);
  text(ctx, `Earned ${state.earned} / ${GOAL_EARNED} for the festival`, 760, 28, 18, PALETTE.muted);
  const pct = Math.min(1, state.earned / GOAL_EARNED);
  ctx.fillStyle = '#e5d9bd';
  roundRect(ctx, 1080, 20, 140, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  if (pct > 0) {
    roundRect(ctx, 1080, 20, Math.max(14, 140 * pct), 14, 7);
    ctx.fill();
  }
  const dayPct = state.dayTime / DAY_SECONDS;
  ctx.fillStyle = '#d8ecf7';
  ctx.fillRect(0, 57, FIELD.width, 5);
  ctx.fillStyle = '#f2a93b';
  ctx.fillRect(0, 57, FIELD.width * dayPct, 5);
}

function drawSidebar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 864, 70, 352, 596, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 864, 70, 352, 596, 12);
  ctx.stroke();
  drawFarmhouse(ctx, 900, 84, 280, 150);
  text(ctx, 'Sunny Acres Farmhouse', 1040, 250, 16, PALETTE.muted, 'center');
  for (const button of SIDEBAR_BUTTONS) {
    const label = button.id === 'mute' ? `Sound: ${state.muted ? 'Off' : 'On'} (M)` : button.label;
    ctx.fillStyle = '#3f7fd0';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    text(ctx, label, button.x + button.w / 2, button.y + button.h / 2 + 1, 15, '#ffffff', 'center', true);
  }
  text(ctx, 'Field notes', 884, 452, 16, PALETTE.text, 'left', true);
  state.log.slice(-4).forEach((line, i) => {
    text(ctx, line, 884, 476 + i * 20, 13, PALETTE.muted);
  });
  text(ctx, `Best festival haul: ${state.best} coins`, 884, 580, 13, PALETTE.muted);
  text(ctx, 'WASD move · 1-4 tools · Q seed · B shop', 884, 606, 13, PALETTE.muted);
  text(ctx, 'N sleep · S sell · click a plot to work it', 884, 630, 13, PALETTE.muted);
}

function drawToolbar(ctx, state, hoverPlot) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 670, FIELD.width, 50);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 670, FIELD.width, 2);
  for (const button of TOOLBAR) {
    const active = state.farmer.tool === button.id;
    ctx.fillStyle = active ? '#3f7fd0' : '#e5d9bd';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    text(ctx, `${TOOLS[button.id].key} ${TOOLS[button.id].name}`, button.x + button.w / 2, button.y + 19, 14, active ? '#fff' : PALETTE.text, 'center', active);
  }
  for (const button of SEED_BUTTONS) {
    const active = state.farmer.seedKind === button.id;
    const def = CROPS[button.id];
    ctx.fillStyle = active ? def.mature : '#e5d9bd';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    text(ctx, `${def.name} ×${state.seeds[button.id]}`, button.x + button.w / 2, button.y + 19, 13, active ? '#fff' : PALETTE.text, 'center', active);
  }
  const hx = 900;
  text(ctx, `Harvest: 🌾 ${state.harvest.wheat}  🍅 ${state.harvest.tomato}  🎃 ${state.harvest.pumpkin}  🥚 ${state.eggsCollected}`, hx, 695, 15, PALETTE.text);
  if (hoverPlot && hoverPlot.crop) {
    const crop = hoverPlot.crop;
    text(ctx, `${CROPS[crop.kind].name} — ${STAGE_NAMES[crop.stage]}${crop.watered ? ' · watered' : ''}`, 60, 664, 13, PALETTE.muted);
  } else if (state.message && state.messageTime > 0) {
    text(ctx, state.message, 60, 664, 13, PALETTE.muted);
  }
}

function drawField(ctx, state) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const sky = ctx.createLinearGradient(0, 62, 0, 670);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 62, FIELD.width, 608);
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(1180, 120, 30, 0, Math.PI * 2);
  ctx.fill();
  for (const cloud of state.clouds) drawCloud(ctx, cloud.x, cloud.y, 1);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 78, FIELD.width, 592);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 173) % 1280;
    const gy = 100 + ((i * 97) % 540);
    ctx.fillRect(gx, gy, 5, 8);
  }
  for (const plot of state.plots) drawPlot(ctx, plot);
  for (const egg of state.eggs) {
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.ellipse(egg.x, egg.y, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  for (const chicken of state.chickens) drawChicken(ctx, chicken);
  drawFarmer(ctx, state.farmer);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(47,36,22,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 300, 150, 680, 440, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 300, 150, 680, 440, 14);
  ctx.stroke();
  text(ctx, 'Farm Shop', 640, 182, 26, PALETTE.text, 'center', true);
  text(ctx, `Your coins: ${state.coins}`, 640, 210, 16, PALETTE.muted, 'center');
  for (const row of shopRows(state)) {
    if (row.id === 'close-shop') {
      ctx.fillStyle = '#3f7fd0';
      roundRect(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      text(ctx, 'Close (B)', row.x + row.w / 2, row.y + 23, 16, '#fff', 'center', true);
      continue;
    }
    ctx.fillStyle = '#f3ead2';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (row.id.startsWith('buy-')) {
      const def = CROPS[row.kind];
      text(ctx, `${def.name} seed — ${def.seed} coins (own ${state.seeds[row.kind]})`, row.x + 16, row.y + 23, 16, PALETTE.text, 'left', true);
      text(ctx, 'Buy', row.x + row.w - 40, row.y + 23, 16, '#3f7fd0', 'center', true);
    } else {
      const up = UPGRADES[row.kind];
      const owned = state.upgrades[row.kind];
      text(ctx, `${up.name} — ${owned ? 'owned' : `${up.cost} coins`} · ${up.blurb}`, row.x + 16, row.y + 23, 16, PALETTE.text, 'left', true);
      text(ctx, owned ? 'Owned' : 'Buy', row.x + row.w - 40, row.y + 23, 16, owned ? PALETTE.muted : '#3f7fd0', 'center', true);
    }
  }
}

function drawTitle(ctx, state) {
  drawField(ctx, state);
  ctx.fillStyle = 'rgba(47,36,22,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 130, 700, 440, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 130, 700, 440, 16);
  ctx.stroke();
  text(ctx, '🌻 SUNNY ACRES 🌻', 640, 190, 46, PALETTE.text, 'center', true);
  text(ctx, 'A little farming game', 640, 232, 20, PALETTE.muted, 'center');
  text(ctx, 'Till the grass, plant seeds, water them every day,', 640, 290, 17, PALETTE.text, 'center');
  text(ctx, 'harvest ripe crops and sell them at market.', 640, 316, 17, PALETTE.text, 'center');
  text(ctx, `Earn ${GOAL_EARNED} coins before the end of Autumn (Day ${42})`, 640, 352, 17, PALETTE.text, 'center');
  text(ctx, 'and the whole village comes to your Harvest Festival.', 640, 378, 17, PALETTE.text, 'center');
  text(ctx, 'WASD move · 1-4 tools · Q change seed · B shop', 640, 424, 15, PALETTE.muted, 'center');
  text(ctx, 'N sleep to grow crops · S sell the harvest', 640, 448, 15, PALETTE.muted, 'center');
  ctx.fillStyle = '#4c9440';
  roundRect(ctx, 520, 480, 240, 52, 10);
  ctx.fill();
  text(ctx, '▶  Start farming', 640, 507, 20, '#ffffff', 'center', true);
  text(ctx, 'Click or press Enter', 640, 550, 14, PALETTE.muted, 'center');
}

function drawEnding(ctx, state, won) {
  drawField(ctx, state);
  ctx.fillStyle = 'rgba(47,36,22,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 150, 700, 400, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 150, 700, 400, 16);
  ctx.stroke();
  if (won) {
    text(ctx, '🎉 HARVEST FESTIVAL! 🎉', 640, 210, 40, PALETTE.text, 'center', true);
    text(ctx, 'The village feasts on your harvest.', 640, 262, 19, PALETTE.muted, 'center');
  } else {
    text(ctx, 'The season has ended', 640, 210, 40, PALETTE.text, 'center', true);
    text(ctx, 'The festival needed a bigger harvest.', 640, 262, 19, PALETTE.muted, 'center');
  }
  text(ctx, `Coins earned: ${state.earned} / ${GOAL_EARNED}`, 640, 320, 22, PALETTE.text, 'center', true);
  text(ctx, `Coins in pocket: ${state.coins} · Days farmed: ${Math.min(state.day, 42)}`, 640, 358, 17, PALETTE.muted, 'center');
  text(ctx, `Best festival haul: ${state.best} coins`, 640, 394, 17, PALETTE.muted, 'center');
  ctx.fillStyle = '#4c9440';
  roundRect(ctx, 520, 440, 240, 52, 10);
  ctx.fill();
  text(ctx, '↻  Farm again (R)', 640, 467, 20, '#ffffff', 'center', true);
}

/** Draw the whole game for the current screen. `hoverPlot` is the plot under the mouse. */
export function drawGame(ctx, state, hoverPlot) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === SCREEN_WIN || state.screen === SCREEN_OVER) {
    drawEnding(ctx, state, state.screen === SCREEN_WIN);
    return;
  }
  drawField(ctx, state);
  drawTopBar(ctx, state);
  drawSidebar(ctx, state);
  drawToolbar(ctx, state, hoverPlot);
  if (state.shopOpen) drawShop(ctx, state);
}
