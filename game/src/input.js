// input.js — mouse and keyboard handling for Sunpatch Garden. Translates
// raw events into game actions through callbacks supplied by main.js, and
// hit-tests the button list that render.js produced for the current frame.

import { GARDEN_X, GARDEN_Y, GRID_COLS, GRID_ROWS, PLOT_GAP_X, PLOT_GAP_Y, PLOT_H, PLOT_W, TOOLS, VIEW_H, VIEW_W } from './config.js';
import { CROPS } from './crops.js';

export function plotFromPoint(x, y) {
  const relX = x - GARDEN_X;
  const relY = y - GARDEN_Y;
  if (relX < 0 || relY < 0) return null;
  const col = Math.floor(relX / (PLOT_W + PLOT_GAP_X));
  const row = Math.floor(relY / (PLOT_H + PLOT_GAP_Y));
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return null;
  const localX = relX - col * (PLOT_W + PLOT_GAP_X);
  const localY = relY - row * (PLOT_H + PLOT_GAP_Y);
  if (localX > PLOT_W || localY > PLOT_H) return null;
  return { col, row };
}

export function buttonAt(buttons, x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function attachInput(canvas, ui, actions) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    ui.mouse.x = p.x;
    ui.mouse.y = p.y;
    ui.mouse.inside = true;
    ui.hover = plotFromPoint(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse.inside = false;
    ui.hover = null;
  });
  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    actions.onClick(p.x, p.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      actions.onSpace();
      return;
    }
    const toolIndex = ['1', '2', '3', '4', '5'].indexOf(key);
    if (toolIndex >= 0) {
      actions.onTool(TOOLS[toolIndex].id);
      return;
    }
    const seedKeys = ['q', 'w', 'e', 'r', 't'];
    const seedIndex = seedKeys.indexOf(key);
    if (seedIndex >= 0 && CROPS[seedIndex]) {
      actions.onSeed(CROPS[seedIndex].id);
      return;
    }
    if (key === 'n') actions.onSleep();
    else if (key === 'b') actions.onBuySeed();
    else if (key === 'v') actions.onSell();
    else if (key === 'm') actions.onMute();
    else if (key === 'enter') actions.onConfirm();
    else if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
      event.preventDefault();
      actions.onMoveSelection(key);
    }
  });
}
