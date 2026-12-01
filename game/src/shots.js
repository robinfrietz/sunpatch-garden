// shots.js — deterministic screenshot states for Sunpatch Garden.
// The harness loads ?shot=start|play|end&seed=1; each state arranges a fixed
// garden with the seeded RNG so screenshots are reproducible byte-for-byte
// in spirit: start = early spring beds, play = mid-summer with every growth
// stage on show and the watering can in hand, end = the year-end summary
// after a rich harvest.

import { CROPS } from './crops.js';
import { createWorld, endDay } from './world.js';

function plantAt(world, index, cropId, growth, moisture) {
  const plot = world.plots[index];
  plot.cropId = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fertility = 0.7;
  plot.dryDays = 0;
  plot.wilted = false;
}

export function shotState(name, seed) {
  const world = createWorld(seed);
  const ui = {
    tool: 'water',
    seedCrop: 'carrot',
    hover: null,
    selected: null,
    mouse: { x: 640, y: 400, inside: false },
    particles: [],
    floaters: [],
    pouringUntil: 0,
  };

  if (name === 'start') {
    world.day = 3;
    world.seasonIndex = 0;
    world.coins = 52;
    plantAt(world, 0, 'carrot', 2, 0.8);
    plantAt(world, 1, 'carrot', 1, 0.6);
    plantAt(world, 2, 'tomato', 0, 0.5);
    plantAt(world, 6, 'carrot', 4, 0.7);
    plantAt(world, 7, 'tomato', 2, 0.55);
    world.seeds = { carrot: 3, tomato: 2, strawberry: 0, pumpkin: 0, sunflower: 0 };
    world.message = 'Spring, day 3. Sow seeds, then water the beds so they grow.';
    ui.tool = 'seed';
    ui.seedCrop = 'carrot';
    ui.mouse = { x: 300, y: 260, inside: true };
    ui.selected = { col: 0, row: 0 };
    ui.hover = { col: 2, row: 0 };
  } else if (name === 'play') {
    world.day = 14;
    world.seasonIndex = 1; // summer
    world.level = 4;
    world.xp = 260;
    world.coins = 184;
    // A bed for every stage of every crop, watered and thriving.
    const layout = [
      ['carrot', 6], ['carrot', 4], ['carrot', 1], ['tomato', 10], ['tomato', 7], ['tomato', 2],
      ['strawberry', 12], ['strawberry', 5], ['pumpkin', 11], ['pumpkin', 3], ['sunflower', 14], ['sunflower', 6],
      ['carrot', 0], ['tomato', 4], ['strawberry', 8], ['pumpkin', 16], ['sunflower', 10], ['carrot', 2],
      [null, 0], ['tomato', 0], [null, 0], ['strawberry', 2], [null, 0], ['sunflower', 3],
    ];
    layout.forEach(([cropId, growth], i) => {
      if (cropId) plantAt(world, i, cropId, growth, 0.55 + (i % 4) * 0.12);
    });
    world.seeds = { carrot: 5, tomato: 3, strawberry: 2, pumpkin: 1, sunflower: 2 };
    world.harvest = { carrot: 4, tomato: 2, strawberry: 3, pumpkin: 0, sunflower: 1 };
    world.compost = 3;
    world.message = 'Summer, day 14. Water the dry beds, harvest the gold ! crops.';
    ui.tool = 'water';
    ui.seedCrop = 'tomato';
    ui.mouse = { x: 430, y: 300, inside: true };
    ui.selected = { col: 3, row: 1 };
    ui.hover = { col: 3, row: 1 };
    // Frozen water droplets under the can so the action reads in a still.
    for (let i = 0; i < 10; i++) {
      ui.particles.push({
        type: 'water', x: 452 + (i % 5) * 7, y: 318 + Math.floor(i / 5) * 16,
        vx: 0, vy: 0, life: 30, maxLife: 30,
      });
    }
  } else if (name === 'end') {
    world.seasonIndex = 3;
    world.day = 28;
    world.level = 5;
    world.xp = 430;
    world.coins = 642;
    world.seeds = { carrot: 2, tomato: 1, strawberry: 1, pumpkin: 2, sunflower: 0 };
    world.harvest = { carrot: 6, tomato: 4, strawberry: 5, pumpkin: 2, sunflower: 3 };
    world.stats = { planted: 86, harvested: 132, sold: 118, earned: 2140, spent: 690, watered: 210 };
    plantAt(world, 0, 'pumpkin', 16, 0.6);
    plantAt(world, 1, 'pumpkin', 11, 0.5);
    plantAt(world, 2, 'carrot', 6, 0.7);
    plantAt(world, 6, 'sunflower', 14, 0.55);
    plantAt(world, 7, 'tomato', 10, 0.6);
    plantAt(world, 8, 'strawberry', 12, 0.65);
    // Roll the final day so the year-end summary modal is on screen.
    endDay(world);
    world.daySummary = null;
    world.seasonSummary = null;
    world.message = 'The year is complete. Final score ' + world.finalScore + ' — a rich harvest in the basket.';
    ui.tool = 'harvest';
    ui.mouse = { x: 640, y: 400, inside: false };
  }

  return { world, ui };
}

export function parseShotQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1') || 1;
  if (shot === 'start' || shot === 'play' || shot === 'end') return { shot, seed };
  return null;
}

export { CROPS };
