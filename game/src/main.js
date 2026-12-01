// main.js — Sunpatch Garden bootstrap and game loop. Wires the world
// simulation, renderer and input together, owns the UI state (active tool,
// selected seed, particles) and dispatches every click and key to the
// matching world action with sound and particle feedback.

import { CROPS, cropById, stageOf } from './crops.js';
import { GRID_COLS, GRID_ROWS, GARDEN_X, GARDEN_Y, PLOT_GAP_X, PLOT_GAP_Y, PLOT_H, PLOT_W } from './config.js';
import { render } from './render.js';
import { attachInput, buttonAt, plotFromPoint } from './input.js';
import {
  buyCompost, buySeed, clearPlot, compostPlot, createWorld, dismissSummary,
  endDay, harvestPlot, restartYear, sellAllHarvest, sowSeed, waterPlot,
} from './world.js';
import {
  isMuted, setMuted, soundClick, soundCoin, soundError, soundHarvest,
  soundNewDay, soundSow, soundWater,
} from './audio.js';
import { parseShotQuery, shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shot = parseShotQuery(window.location.search);
let world;
let ui;
if (shot) {
  const state = shotState(shot.shot, shot.seed);
  world = state.world;
  ui = state.ui;
} else {
  world = createWorld((Date.now() % 100000) + 1);
  ui = {
    tool: 'seed',
    seedCrop: 'carrot',
    hover: null,
    selected: { col: 0, row: 0 },
    mouse: { x: 640, y: 400, inside: false },
    particles: [],
    floaters: [],
    pouringUntil: 0,
  };
}

let buttons = [];
let lastTime = performance.now();

function plotCenter(col, row) {
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X) + PLOT_W / 2,
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y) + PLOT_H / 2,
  };
}

function burst(type, x, y, count, spread) {
  for (let i = 0; i < count; i++) {
    ui.particles.push({
      type,
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread * 0.5,
      vx: (Math.random() - 0.5) * 1.6,
      vy: type === 'water' ? 1.5 + Math.random() * 1.5 : -0.5 - Math.random(),
      life: 34 + Math.random() * 18,
      maxLife: 50,
      rot: Math.random() * Math.PI,
    });
  }
}

function updateParticles(dt) {
  const step = dt / 16.7;
  ui.particles = ui.particles.filter((p) => {
    p.life -= step;
    p.x += (p.vx || 0) * step;
    p.y += (p.vy || 0) * step;
    if (p.type === 'water') p.vy += 0.08 * step;
    return p.life > 0;
  });
}

// Rising reward label ("+3 Carrot", "+120 coins") rendered by render.js.
function pushFloater(x, y, text, color) {
  if (!ui.floaters) ui.floaters = [];
  ui.floaters.push({ x, y, text, color, born: performance.now(), life: 1500 });
}

function updateFloaters(now) {
  if (!ui.floaters) return;
  ui.floaters = ui.floaters.filter((f) => now - f.born < f.life);
}

function modalOpen() {
  return Boolean(world.gameOver || world.seasonSummary || world.daySummary);
}

function applyToolToPlot(col, row) {
  const plot = world.plots[row * GRID_COLS + col];
  const center = plotCenter(col, row);
  ui.selected = { col, row };
  if (ui.tool === 'water') {
    waterPlot(world, plot);
    ui.pouringUntil = performance.now() + 450;
    burst('water', center.x + 18, center.y - 30, 18, 46);
    soundWater();
  } else if (ui.tool === 'seed') {
    if (sowSeed(world, plot, ui.seedCrop)) {
      burst('leaf', center.x, center.y + 10, 6, 30);
      soundSow();
    } else soundError();
  } else if (ui.tool === 'harvest') {
    const result = harvestPlot(world, plot);
    if (result) {
      burst('spark', center.x, center.y - 16, 12, 44);
      burst('sparkle', center.x, center.y - 20, 6, 52);
      pushFloater(center.x, center.y - 34, '+' + result.amount + ' ' + result.crop.name, '#2e7d32');
      soundHarvest();
    } else soundError();
  } else if (ui.tool === 'feed') {
    if (compostPlot(world, plot)) {
      burst('leaf', center.x, center.y + 8, 8, 36);
      soundSow();
    } else soundError();
  } else if (ui.tool === 'shovel') {
    if (clearPlot(world, plot)) soundClick();
    else soundError();
  }
}

function contextAction() {
  if (modalOpen()) { confirmModal(); return; }
  const target = ui.hover || ui.selected;
  if (!target) return;
  const plot = world.plots[target.row * GRID_COLS + target.col];
  // Space does the sensible thing: harvest if ready, else water.
  if (plot.cropId) {
    const crop = cropById(plot.cropId);
    if (stageOf(crop, plot.growth) >= 4 && !plot.wilted) {
      const prev = ui.tool;
      ui.tool = 'harvest';
      applyToolToPlot(target.col, target.row);
      ui.tool = prev;
      return;
    }
  }
  const prev = ui.tool;
  ui.tool = 'water';
  applyToolToPlot(target.col, target.row);
  ui.tool = prev;
}

function confirmModal() {
  if (world.gameOver) {
    restartYear(world);
    soundNewDay();
  } else if (world.seasonSummary || world.daySummary) {
    dismissSummary(world);
    soundClick();
  }
}

function sleep() {
  if (modalOpen()) { confirmModal(); return; }
  endDay(world);
  soundNewDay();
}

const actions = {
  onClick(x, y) {
    const button = buttonAt(buttons, x, y);
    if (button) {
      const id = button.id;
      if (id.startsWith('tool:')) {
        ui.tool = id.slice(5);
        soundClick();
      } else if (id.startsWith('seed:')) {
        ui.seedCrop = id.slice(5);
        ui.tool = 'seed';
        soundClick();
      } else if (id.startsWith('buy:')) {
        if (buySeed(world, id.slice(4))) soundCoin();
        else soundError();
      } else if (id === 'buycompost') {
        if (buyCompost(world)) soundCoin();
        else soundError();
      } else if (id === 'sell') {
        const gained = sellAllHarvest(world);
        if (gained > 0) {
          burst('coin', 950, 640, 10, 60);
          pushFloater(990, 252, '+' + gained + ' coins', '#b8860b');
          soundCoin();
        } else soundError();
      } else if (id === 'sleep') {
        sleep();
      } else if (id === 'dismiss' || id === 'restart') {
        confirmModal();
      }
      return;
    }
    if (modalOpen()) return;
    const plot = plotFromPoint(x, y);
    if (plot) applyToolToPlot(plot.col, plot.row);
  },
  onSpace() { contextAction(); },
  onTool(toolId) {
    ui.tool = toolId;
    soundClick();
  },
  onSeed(cropId) {
    ui.seedCrop = cropId;
    ui.tool = 'seed';
    soundClick();
  },
  onSleep() { sleep(); },
  onBuySeed() {
    if (buySeed(world, ui.seedCrop)) soundCoin();
    else soundError();
  },
  onSell() {
    const gained = sellAllHarvest(world);
    if (gained > 0) {
      burst('coin', 950, 640, 10, 60);
      pushFloater(990, 252, '+' + gained + ' coins', '#b8860b');
      soundCoin();
    } else soundError();
  },
  onMute() {
    setMuted(!isMuted());
    world.message = isMuted() ? 'Sound off.' : 'Sound on.';
  },
  onConfirm() { confirmModal(); },
  onMoveSelection(key) {
    if (!ui.selected) ui.selected = { col: 0, row: 0 };
    if (key === 'arrowleft') ui.selected.col = Math.max(0, ui.selected.col - 1);
    if (key === 'arrowright') ui.selected.col = Math.min(GRID_COLS - 1, ui.selected.col + 1);
    if (key === 'arrowup') ui.selected.row = Math.max(0, ui.selected.row - 1);
    if (key === 'arrowdown') ui.selected.row = Math.min(GRID_ROWS - 1, ui.selected.row + 1);
    ui.hover = { col: ui.selected.col, row: ui.selected.row };
  },
};

attachInput(canvas, ui, actions);

function frame(now) {
  const dt = Math.min(100, now - lastTime);
  lastTime = now;
  updateParticles(dt);
  updateFloaters(now);
  buttons = render(ctx, world, ui, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Keep CROPS referenced for tree clarity in the outline.
void CROPS;
