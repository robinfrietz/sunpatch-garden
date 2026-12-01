// crops.js — the five Sunpatch Garden crops: growth schedule, water thirst,
// seed and harvest prices, season affinity and the procedural drawing recipe
// each crop uses in render.js. Stage thresholds are in "growth points":
// a watered plant gains points every day, faster in its favourite season.

export const CROPS = [
  {
    id: 'carrot',
    name: 'Carrot',
    seedPrice: 5,
    sellPrice: 14,
    thirst: 0.30,
    stages: [0, 1, 2, 4, 6],
    favourite: 'spring',
    yieldMin: 2, yieldMax: 3,
    unlockLevel: 1,
    blurb: 'Fast and forgiving. Loves spring.',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seedPrice: 9,
    sellPrice: 26,
    thirst: 0.45,
    stages: [0, 2, 4, 7, 10],
    favourite: 'summer',
    yieldMin: 2, yieldMax: 4,
    unlockLevel: 1,
    blurb: 'Thirsty but profitable in summer sun.',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    seedPrice: 12,
    sellPrice: 34,
    thirst: 0.40,
    stages: [0, 2, 5, 8, 12],
    favourite: 'spring',
    yieldMin: 3, yieldMax: 5,
    unlockLevel: 2,
    blurb: 'Sweet berries, steady spring earner.',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedPrice: 16,
    sellPrice: 58,
    thirst: 0.50,
    stages: [0, 3, 6, 11, 16],
    favourite: 'autumn',
    yieldMin: 1, yieldMax: 2,
    unlockLevel: 3,
    blurb: 'Slow giant. Autumn pays handsomely.',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    seedPrice: 14,
    sellPrice: 46,
    thirst: 0.35,
    stages: [0, 3, 6, 10, 14],
    favourite: 'summer',
    yieldMin: 1, yieldMax: 3,
    unlockLevel: 4,
    blurb: 'Tall summer showpiece, rich seeds.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth stage 0..4 for a crop with the given growth points.
export function stageOf(crop, points) {
  let stage = 0;
  for (let i = 0; i < crop.stages.length; i++) {
    if (points >= crop.stages[i]) stage = i;
  }
  return stage;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Mature', 'Ready'];
