// config.js — Sunpatch Garden tuning constants, seasons, weather and layout.
// Everything the simulation and renderer agree on lives here so the other
// modules stay focused on their own jobs.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Garden grid: 6 columns x 4 rows of raised beds = 24 plots.
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const PLOT_W = 118;
export const PLOT_H = 108;
export const PLOT_GAP_X = 14;
export const PLOT_GAP_Y = 14;
export const GARDEN_X = 36;
export const GARDEN_Y = 118;

export const SIDEBAR_X = 868;
export const SIDEBAR_W = 376;

// One year = 4 seasons x 28 days. Growth stages: 0 seed, 1 sprout,
// 2 young, 3 mature, 4 ready to harvest.
export const DAYS_PER_SEASON = 28;
export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#a8d8f0', grass: '#7fae56', accent: '#ffb7d5' },
  { id: 'summer', name: 'Summer', sky: '#8fd0f5', grass: '#6fa544', accent: '#ffd94d' },
  { id: 'autumn', name: 'Autumn', sky: '#f0c9a0', grass: '#9a9a4e', accent: '#e07b39' },
  { id: 'winter', name: 'Winter', sky: '#d9e8f2', grass: '#c8d8c8', accent: '#8fb8d8' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', evap: 1.25, rain: 0, growth: 1.15 },
  { id: 'cloudy', name: 'Cloudy', evap: 0.9, rain: 0, growth: 1.0 },
  { id: 'rainy', name: 'Rainy', evap: 0.4, rain: 0.45, growth: 1.05 },
  { id: 'dry', name: 'Dry wind', evap: 1.6, rain: 0, growth: 0.85 },
];

// Tool ids. Keys 1-5 select the first five; seeds are chosen per crop.
export const TOOLS = [
  { id: 'water', name: 'Watering can', key: '1' },
  { id: 'seed', name: 'Sow seed', key: '2' },
  { id: 'harvest', name: 'Harvest', key: '3' },
  { id: 'feed', name: 'Compost', key: '4' },
  { id: 'shovel', name: 'Clear plot', key: '5' },
];

export const START_COINS = 60;
export const COMPOST_PRICE = 4;
export const MAX_LEVEL = 5;

// XP needed to reach each level (index = level). Level unlocks new crops
// and a bonus for selling.
export const LEVEL_XP = [0, 0, 40, 110, 220, 380];

// Season economy: favourite-season crops sell for SEASON_SELL_BONUS times
// the base price and grow SEASON_GROWTH_BONUS times as fast. The sell bonus
// is meant to be felt (+30%) while the growth bonus stays gentle (+35%) so
// level progression is not skipped; each level above 1 adds a small
// permanent sell bonus on top.
export const SEASON_SELL_BONUS = 1.30;
export const SEASON_GROWTH_BONUS = 1.35;
export const LEVEL_SELL_BONUS_PER_LEVEL = 0.04;

export const COLORS = {
  ink: '#2b2417',
  panel: '#fdf6e0',
  panelEdge: '#8a6d3b',
  soilDry: '#a0713f',
  soilWet: '#5d3f22',
  soilMid: '#7d5530',
  wood: '#8a5a33',
  woodDark: '#6b4423',
  coin: '#f5c542',
  good: '#3e8e41',
  bad: '#c0392b',
  waterBlue: '#3a9ad9',
};
