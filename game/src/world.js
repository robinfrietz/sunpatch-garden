// world.js — Sunpatch Garden simulation state and rules: plots, moisture and
// fertility carried across days, the calendar, weather, economy, levels and
// the end-of-day / end-of-season flow. Pure logic, no drawing, no DOM.

import { CROPS, cropById, stageOf } from './crops.js';
import { DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, LEVEL_SELL_BONUS_PER_LEVEL, LEVEL_XP, MAX_LEVEL, SEASON_GROWTH_BONUS, SEASON_SELL_BONUS, SEASONS, START_COINS, WEATHERS, COMPOST_PRICE } from './config.js';

// Deterministic RNG (mulberry32) so screenshot states and replays are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyPlot(rng) {
  return {
    cropId: null,
    growth: 0,
    moisture: 0.25 + rng() * 0.2,
    fertility: 0.55 + rng() * 0.3,
    dryDays: 0,
    wilted: false,
    sway: rng() * Math.PI * 2,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) plots.push(emptyPlot(rng));
  const world = {
    rng,
    seed,
    day: 1,               // day within the season, 1..28
    seasonIndex: 0,       // 0 spring .. 3 winter
    year: 1,
    weather: WEATHERS[0],
    coins: START_COINS,
    xp: 0,
    level: 1,
    plots,
    seeds: { carrot: 4, tomato: 2, strawberry: 0, pumpkin: 0, sunflower: 0 },
    harvest: { carrot: 0, tomato: 0, strawberry: 0, pumpkin: 0, sunflower: 0 },
    compost: 2,
    stats: { planted: 0, harvested: 0, sold: 0, earned: 0, spent: 0, watered: 0 },
    seasonHarvest: 0,
    seasonEarned: 0,
    message: 'Welcome to Sunpatch Garden. Pick a seed and click a bed to sow.',
    daySummary: null,     // filled by endDay(), shown as a modal
    seasonSummary: null,  // filled at season end
    gameOver: false,
    finalScore: 0,
  };
  world.weather = rollWeather(world);
  return world;
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

function rollWeather(world) {
  const r = world.rng();
  const season = SEASONS[world.seasonIndex].id;
  // Seasonal weather weights: rainy springs, dry summers, calm winters.
  let weights;
  if (season === 'spring') weights = [0.35, 0.30, 0.30, 0.05];
  else if (season === 'summer') weights = [0.50, 0.20, 0.10, 0.20];
  else if (season === 'autumn') weights = [0.30, 0.35, 0.30, 0.05];
  else weights = [0.30, 0.45, 0.20, 0.05];
  let acc = 0;
  for (let i = 0; i < WEATHERS.length; i++) {
    acc += weights[i];
    if (r <= acc) return WEATHERS[i];
  }
  return WEATHERS[1];
}

export function plotAt(world, col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return null;
  return world.plots[row * GRID_COLS + col];
}

export function addXp(world, amount) {
  world.xp += amount;
  let level = 1;
  for (let l = 2; l <= MAX_LEVEL; l++) {
    if (world.xp >= LEVEL_XP[l]) level = l;
  }
  if (level > world.level) {
    world.level = level;
    const unlocked = CROPS.filter((c) => c.unlockLevel === level).map((c) => c.name).join(', ');
    world.message = 'Level ' + level + ' reached!' + (unlocked ? ' Unlocked: ' + unlocked + '.' : '');
    return true;
  }
  return false;
}

// ---- Actions ---------------------------------------------------------------

export function sowSeed(world, plot, cropId) {
  const crop = cropById(cropId);
  if (!crop || plot.cropId) return false;
  if (world.level < crop.unlockLevel) {
    world.message = crop.name + ' unlocks at level ' + crop.unlockLevel + '.';
    return false;
  }
  if ((world.seeds[cropId] || 0) <= 0) {
    world.message = 'No ' + crop.name + ' seeds left. Buy more with B or the shop panel.';
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  world.stats.planted += 1;
  addXp(world, 2);
  world.message = 'Sowed ' + crop.name + '. Water it so it can grow.';
  return true;
}

export function waterPlot(world, plot) {
  plot.moisture = Math.min(1, plot.moisture + 0.55);
  plot.dryDays = 0;
  world.stats.watered += 1;
  if (plot.cropId) world.message = 'Watered the ' + cropById(plot.cropId).name + '. Soil is dark and damp.';
  else world.message = 'Watered bare soil. It will stay damp for a while.';
  return true;
}

export function compostPlot(world, plot) {
  if (world.compost <= 0) {
    world.message = 'Out of compost. Buy a bag in the shop panel.';
    return false;
  }
  world.compost -= 1;
  plot.fertility = Math.min(1, plot.fertility + 0.45);
  world.message = 'Worked compost into the bed. Fertility up.';
  return true;
}

export function clearPlot(world, plot) {
  if (!plot.cropId) {
    world.message = 'That bed is already empty.';
    return false;
  }
  const name = cropById(plot.cropId).name;
  plot.cropId = null;
  plot.growth = 0;
  plot.wilted = false;
  plot.dryDays = 0;
  world.message = 'Cleared the ' + name + ' from the bed.';
  return true;
}

// Returns {crop, amount} on success, null otherwise.
export function harvestPlot(world, plot) {
  if (!plot.cropId) return null;
  const crop = cropById(plot.cropId);
  if (stageOf(crop, plot.growth) < 4 || plot.wilted) {
    world.message = 'The ' + crop.name + ' is not ready yet. Stage: ' + ['Seed', 'Sprout', 'Young', 'Mature', 'Ready'][stageOf(crop, plot.growth)] + '.';
    return null;
  }
  const span = crop.yieldMax - crop.yieldMin;
  const amount = crop.yieldMin + Math.floor(world.rng() * (span + 1));
  world.harvest[crop.id] = (world.harvest[crop.id] || 0) + amount;
  world.stats.harvested += amount;
  world.seasonHarvest += amount;
  plot.fertility = Math.max(0.05, plot.fertility - 0.18);
  plot.cropId = null;
  plot.growth = 0;
  plot.dryDays = 0;
  addXp(world, 6);
  world.message = 'Harvested ' + amount + ' x ' + crop.name + '. Sell the basket for coins.';
  return { crop, amount };
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (world.level < crop.unlockLevel) {
    world.message = crop.name + ' unlocks at level ' + crop.unlockLevel + '.';
    return false;
  }
  if (world.coins < crop.seedPrice) {
    world.message = 'Not enough coins for ' + crop.name + ' seed (' + crop.seedPrice + 'c).';
    return false;
  }
  world.coins -= crop.seedPrice;
  world.stats.spent += crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.message = 'Bought 1 ' + crop.name + ' seed for ' + crop.seedPrice + 'c.';
  return true;
}

export function buyCompost(world) {
  if (world.coins < COMPOST_PRICE) {
    world.message = 'Not enough coins for compost (' + COMPOST_PRICE + 'c).';
    return false;
  }
  world.coins -= COMPOST_PRICE;
  world.stats.spent += COMPOST_PRICE;
  world.compost += 1;
  world.message = 'Bought 1 bag of compost for ' + COMPOST_PRICE + 'c.';
  return true;
}

// Sell every harvested item. In-season crops fetch a 30% bonus; level adds
// a small permanent bonus. Returns coins gained.
export function sellAllHarvest(world) {
  let total = 0;
  let items = 0;
  const seasonId = SEASONS[world.seasonIndex].id;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id] || 0;
    if (n <= 0) continue;
    let price = crop.sellPrice;
    if (crop.favourite === seasonId) price = Math.round(price * SEASON_SELL_BONUS);
    price = Math.round(price * (1 + (world.level - 1) * LEVEL_SELL_BONUS_PER_LEVEL));
    total += price * n;
    items += n;
    world.harvest[crop.id] = 0;
  }
  if (items === 0) {
    world.message = 'The harvest basket is empty. Grow something first.';
    return 0;
  }
  world.coins += total;
  world.stats.sold += items;
  world.stats.earned += total;
  world.seasonEarned += total;
  addXp(world, 4);
  world.message = 'Sold ' + items + ' items for ' + total + ' coins.';
  return total;
}

// ---- Day / season flow -----------------------------------------------------

export function endDay(world) {
  const weather = world.weather;
  const seasonId = SEASONS[world.seasonIndex].id;
  let grew = 0, thirsty = 0, wiltedNow = 0, readyNow = 0;

  for (const plot of world.plots) {
    // Rain soaks every bed; sun and wind dry them out.
    plot.moisture = Math.max(0, Math.min(1, plot.moisture + weather.rain - 0.16 * weather.evap));
    if (!plot.cropId || plot.wilted) continue;
    const crop = cropById(plot.cropId);
    const before = stageOf(crop, plot.growth);
    if (plot.moisture >= crop.thirst * 0.55) {
      let gain = 1 * weather.growth;
      if (crop.favourite === seasonId) gain *= SEASON_GROWTH_BONUS;
      gain *= 0.6 + plot.fertility * 0.7;
      plot.growth += gain;
      plot.dryDays = 0;
      grew++;
    } else {
      plot.dryDays += 1;
      thirsty++;
      if (plot.dryDays >= 3) {
        plot.wilted = true;
        wiltedNow++;
      }
    }
    if (before < 4 && stageOf(crop, plot.growth) >= 4) readyNow++;
  }

  const summary = {
    day: world.day,
    season: SEASONS[world.seasonIndex].name,
    weather: weather.name,
    grew, thirsty, wiltedNow, readyNow,
    coins: world.coins,
  };
  world.daySummary = summary;

  world.day += 1;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      world.seasonIndex = 0;
      world.year += 1;
      world.gameOver = true;
      world.finalScore = computeScore(world);
    }
    world.seasonSummary = {
      season: summary.season,
      harvested: world.seasonHarvest,
      earned: world.seasonEarned,
      coins: world.coins,
      level: world.level,
    };
    world.seasonHarvest = 0;
    world.seasonEarned = 0;
    // Winter frost wilts anything still growing when the year turns.
    if (world.gameOver) {
      for (const plot of world.plots) {
        if (plot.cropId) plot.wilted = true;
      }
    }
  }
  world.weather = rollWeather(world);
  if (!world.gameOver) {
    world.message = 'Day ' + world.day + ' of ' + SEASONS[world.seasonIndex].name + '. ' + world.weather.name + ' today.';
  }
  return summary;
}

export function computeScore(world) {
  const basketValue = CROPS.reduce((sum, c) => sum + (world.harvest[c.id] || 0) * c.sellPrice, 0);
  return world.coins + basketValue + world.stats.harvested * 3 + world.level * 50 + world.xp;
}

export function dismissSummary(world) {
  world.daySummary = null;
  world.seasonSummary = null;
}

export function restartYear(world) {
  const fresh = createWorld(world.seed + world.year * 7919);
  Object.assign(world, fresh);
  world.message = 'A new year begins in Sunpatch Garden. Spring, day 1.';
}
