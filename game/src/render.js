// render.js — all Sunpatch Garden drawing: sky, beds, procedural plants at
// five growth stages, the watering can at the cursor, particles, the sidebar
// (calendar, coins, tools, seed inventory, harvest basket, shop) and the
// day / season / game-over summaries. Returns the clickable button list so
// input.js can hit-test without duplicating layout math.

import { CROPS, STAGE_NAMES, stageOf } from './crops.js';
import {
  COLORS, COMPOST_PRICE, DAYS_PER_SEASON, GARDEN_X, GARDEN_Y, GRID_COLS, GRID_ROWS,
  PLOT_GAP_X, PLOT_GAP_Y, PLOT_H, PLOT_W, SEASON_SELL_BONUS, SEASONS, SIDEBAR_W, SIDEBAR_X, TOOLS, VIEW_H, VIEW_W,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return 'rgb(' + mix[0] + ',' + mix[1] + ',' + mix[2] + ')';
}

function drawPanel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,36,23,0.18)';
  roundRect(ctx, x + 3, y + 4, w, h, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 24);
  }
  ctx.restore();
}

function drawButton(ctx, buttons, id, x, y, w, h, label, opts) {
  const o = opts || {};
  buttons.push({ id, x, y, w, h, data: o.data });
  ctx.save();
  ctx.fillStyle = o.active ? '#ffe9a8' : (o.disabled ? '#e3d9c2' : '#fffdf4');
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = o.active ? '#c9930a' : COLORS.panelEdge;
  ctx.lineWidth = o.active ? 3 : 1.5;
  ctx.stroke();
  ctx.fillStyle = o.disabled ? '#9a8c6a' : COLORS.ink;
  ctx.font = (o.bold ? 'bold ' : '') + (o.fontSize || 13) + 'px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// ---- Sky, grass, weather dressing ------------------------------------------

function drawSky(ctx, world, t) {
  const season = SEASONS[world.seasonIndex];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, 96);
  // Sun or cloud depending on weather.
  const w = world.weather.id;
  if (w === 'sunny' || w === 'dry') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1180, 44, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f5b921'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.0002;
      ctx.beginPath();
      ctx.moveTo(1180 + Math.cos(a) * 32, 44 + Math.sin(a) * 32);
      ctx.lineTo(1180 + Math.cos(a) * 42, 44 + Math.sin(a) * 42);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = w === 'rainy' ? '#9fb4c4' : '#e8f2f8';
    for (const [cx, cy, r] of [[1140, 46, 24], [1172, 38, 30], [1204, 48, 22]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    if (w === 'rainy') {
      ctx.strokeStyle = '#5b8fc4'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const rx = 1124 + i * 16 + ((t * 0.05 + i * 13) % 8);
        ctx.beginPath(); ctx.moveTo(rx, 66); ctx.lineTo(rx - 4, 78); ctx.stroke();
      }
    }
  }
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 96, VIEW_W, VIEW_H - 96);
  // Path strip under the beds.
  ctx.fillStyle = 'rgba(222,199,150,0.85)';
  ctx.fillRect(0, 600, VIEW_W, 200);
  // Title + calendar line.
  ctx.fillStyle = '#274018';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Sunpatch Garden', 36, 46);
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#3d5a2a';
  ctx.fillText(season.name + ' · Day ' + world.day + ' of ' + DAYS_PER_SEASON + ' · Year ' + world.year + ' · ' + world.weather.name, 36, 72);
  // Season progress dots.
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const x = 36 + (d - 1) * 13;
    ctx.fillStyle = d < world.day ? '#3e8e41' : (d === world.day ? '#f5c542' : 'rgba(39,64,24,0.25)');
    ctx.beginPath(); ctx.arc(x, 86, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Season accents: petals / leaves / snow drifting.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = season.accent;
  for (let i = 0; i < 14; i++) {
    const px = ((i * 97 + t * 0.012 * (1 + (i % 3) * 0.4)) % (VIEW_W + 20)) - 10;
    const py = 110 + ((i * 53) % 420) + Math.sin(t * 0.001 + i) * 8;
    ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- Procedural plants ------------------------------------------------------

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Four-point twinkle star used for ready-plant sparkles and harvest bursts.
function drawSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawSeedStage(ctx, cx, baseY) {
  ctx.fillStyle = '#e8dcc0';
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath(); ctx.ellipse(cx + dx, baseY - 4, 5, 3.5, 0.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSprout(ctx, cx, baseY, sway) {
  ctx.strokeStyle = '#4a9e3f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + sway * 2, baseY - 10, cx + sway * 3, baseY - 16); ctx.stroke();
  leaf(ctx, cx + sway * 3, baseY - 16, 16, -0.7, '#5cb85c');
  leaf(ctx, cx + sway * 3, baseY - 16, 16, Math.PI + 0.7, '#4da34d');
}

function drawPlant(ctx, plot, crop, stage, cx, baseY, t) {
  const sway = Math.sin(t * 0.002 + plot.sway) * (plot.wilted ? 0.2 : 1);
  const greens = plot.wilted ? ['#8a7a3a', '#77682f'] : ['#3e8e41', '#57a64b'];
  if (stage === 0) { drawSeedStage(ctx, cx, baseY); return; }
  if (stage === 1) { drawSprout(ctx, cx, baseY, sway); return; }
  const big = stage >= 3;
  const scale = stage === 2 ? 0.7 : 1;

  if (crop.id === 'carrot') {
    for (let i = -2; i <= 2; i++) {
      leaf(ctx, cx, baseY - 4, (big ? 46 : 32) * scale, -Math.PI / 2 + i * 0.35 + sway * 0.05, i % 2 ? greens[0] : greens[1]);
    }
    if (stage === 4) {
      ctx.fillStyle = '#e67e22';
      ctx.beginPath(); ctx.ellipse(cx, baseY - 3, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f39c3d';
      ctx.beginPath(); ctx.ellipse(cx - 3, baseY - 5, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'tomato') {
    ctx.fillStyle = greens[0];
    ctx.beginPath(); ctx.arc(cx, baseY - 30 * scale, 30 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = greens[1];
    ctx.beginPath(); ctx.arc(cx - 14 * scale, baseY - 18 * scale, 16 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 14 * scale, baseY - 20 * scale, 17 * scale, 0, Math.PI * 2); ctx.fill();
    if (stage >= 3) {
      const fruit = stage === 4 ? '#d93b2b' : '#a8c256';
      for (const [fx, fy] of [[-12, -22], [10, -30], [2, -14], [-4, -36]]) {
        ctx.fillStyle = fruit;
        ctx.beginPath(); ctx.arc(cx + fx * scale + sway, baseY + fy * scale, 6 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(cx + fx * scale - 2 + sway, baseY + fy * scale - 2, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === 'strawberry') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      leaf(ctx, cx, baseY - 6, 26 * scale, a + sway * 0.03, i % 2 ? greens[0] : greens[1]);
    }
    ctx.fillStyle = greens[1];
    ctx.beginPath(); ctx.arc(cx, baseY - 10 * scale, 12 * scale, 0, Math.PI * 2); ctx.fill();
    if (stage >= 3) {
      const berry = stage === 4 ? '#e0334f' : '#d98a9a';
      for (const [fx, fy] of [[-14, -8], [12, -12], [0, -4], [-6, -16]]) {
        ctx.fillStyle = berry;
        ctx.beginPath(); ctx.ellipse(cx + fx * scale, baseY + fy * scale, 5 * scale, 6.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath(); ctx.arc(cx + fx * scale, baseY + fy * scale - 2, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === 'pumpkin') {
    ctx.strokeStyle = greens[0]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 26 * scale, baseY - 4);
    ctx.quadraticCurveTo(cx, baseY - 16 * scale, cx + 26 * scale, baseY - 4); ctx.stroke();
    leaf(ctx, cx - 18 * scale, baseY - 8, 24 * scale, -2.4, greens[1]);
    leaf(ctx, cx + 18 * scale, baseY - 8, 24 * scale, -0.7, greens[0]);
    leaf(ctx, cx, baseY - 12 * scale, 22 * scale, -1.5, greens[1]);
    if (stage >= 3) {
      const r = (stage === 4 ? 17 : 10) * scale;
      ctx.fillStyle = stage === 4 ? '#e07b1f' : '#c9a44a';
      ctx.beginPath(); ctx.ellipse(cx + 6, baseY - r * 0.7, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140,70,10,0.55)'; ctx.lineWidth = 2;
      for (const off of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.ellipse(cx + 6 + off * r, baseY - r * 0.7, r * 0.35, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#5a7d2a';
      ctx.fillRect(cx + 3, baseY - r * 1.6, 6, 7);
    }
  } else if (crop.id === 'sunflower') {
    const h = (stage === 4 ? 74 : 52) * scale;
    ctx.strokeStyle = greens[0]; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 4, baseY - h / 2, cx + sway * 6, baseY - h); ctx.stroke();
    leaf(ctx, cx, baseY - h * 0.35, 24 * scale, 0.5, greens[1]);
    leaf(ctx, cx, baseY - h * 0.55, 22 * scale, Math.PI - 0.5, greens[0]);
    if (stage >= 3) {
      const hx = cx + sway * 6, hy = baseY - h - 6;
      ctx.fillStyle = stage === 4 ? '#f7c948' : '#cdbb6a';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(hx + Math.cos(a) * 13 * scale, hy + Math.sin(a) * 13 * scale, 8 * scale, 4 * scale, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.beginPath(); ctx.arc(hx, hy, 9 * scale, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (stage === 4 && !plot.wilted) {
    // Ready sparkle badge.
    const bx = cx + 34, by = baseY - 58;
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5200';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 1);
    // Twinkling sparkles orbit the ripe plant so "ready" reads at a glance.
    // Positions derive from t and the plot's fixed sway seed only, so the
    // underlying shot state is unchanged.
    for (let i = 0; i < 3; i++) {
      const phase = t * 0.0022 + plot.sway + i * 2.1;
      const sx = cx + Math.cos(phase) * 30;
      const sy = baseY - 34 + Math.sin(phase * 1.3) * 12;
      const sr = 4 + 2.5 * (0.5 + 0.5 * Math.sin(t * 0.008 + i * 1.7 + plot.sway));
      drawSparkle(ctx, sx, sy, sr, '#ffe066');
    }
  }
  if (plot.wilted) {
    ctx.fillStyle = '#8a5a2a';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wilted', cx, baseY - 56);
  }
}

// ---- Beds -------------------------------------------------------------------

function drawPlot(ctx, world, plot, col, row, ui, t) {
  const x = GARDEN_X + col * (PLOT_W + PLOT_GAP_X);
  const y = GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y);
  // Wooden frame.
  ctx.fillStyle = COLORS.woodDark;
  roundRect(ctx, x - 4, y - 4, PLOT_W + 8, PLOT_H + 8, 10); ctx.fill();
  ctx.fillStyle = COLORS.wood;
  roundRect(ctx, x - 2, y - 2, PLOT_W + 4, PLOT_H + 4, 9); ctx.fill();
  // Soil colour follows moisture; rich soil reads darker.
  const soil = lerpColor(COLORS.soilDry, COLORS.soilWet, Math.min(1, plot.moisture * 0.85 + plot.fertility * 0.15));
  ctx.fillStyle = soil;
  roundRect(ctx, x + 3, y + 3, PLOT_W - 6, PLOT_H - 6, 7); ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + 8, y + i * 26); ctx.lineTo(x + PLOT_W - 8, y + i * 26); ctx.stroke();
  }
  if (world.seasonIndex === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, x + 3, y + 3, PLOT_W - 6, 16, 7); ctx.fill();
  }
  const cx = x + PLOT_W / 2;
  const baseY = y + PLOT_H - 22;
  if (plot.cropId) {
    const crop = CROPS.find((c) => c.id === plot.cropId);
    drawPlant(ctx, plot, crop, stageOf(crop, plot.growth), cx, baseY, t);
  }
  // Moisture + fertility mini-bars.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 8, y + PLOT_H - 13, 44, 5);
  ctx.fillRect(x + PLOT_W - 52, y + PLOT_H - 13, 44, 5);
  ctx.fillStyle = COLORS.waterBlue;
  ctx.fillRect(x + 8, y + PLOT_H - 13, 44 * plot.moisture, 5);
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(x + PLOT_W - 52, y + PLOT_H - 13, 44 * plot.fertility, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '8px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('water', x + 8, y + PLOT_H - 16);
  ctx.textAlign = 'right';
  ctx.fillText('soil', x + PLOT_W - 8, y + PLOT_H - 16);
  // Hover / selection outline.
  if (ui.hover && ui.hover.col === col && ui.hover.row === row) {
    ctx.strokeStyle = '#fff7cc'; ctx.lineWidth = 3;
    roundRect(ctx, x - 5, y - 5, PLOT_W + 10, PLOT_H + 10, 11); ctx.stroke();
  }
  if (ui.selected && ui.selected.col === col && ui.selected.row === row) {
    ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3;
    roundRect(ctx, x - 6, y - 6, PLOT_W + 12, PLOT_H + 12, 12); ctx.stroke();
  }
}

// ---- Watering can cursor + particles ----------------------------------------

export function drawWateringCan(ctx, x, y, pouring, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : -0.15);
  ctx.fillStyle = '#3a9ad9';
  roundRect(ctx, -16, -14, 34, 26, 6); ctx.fill();
  ctx.fillStyle = '#2f7fb3';
  ctx.fillRect(-16, -14, 34, 6);
  // Spout.
  ctx.beginPath();
  ctx.moveTo(16, -6); ctx.lineTo(38, 4); ctx.lineTo(34, 12); ctx.lineTo(16, 4);
  ctx.closePath(); ctx.fillStyle = '#2f7fb3'; ctx.fill();
  ctx.fillStyle = '#1f5f85';
  ctx.beginPath(); ctx.ellipse(37, 8, 5, 7, 0.6, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f7fb3'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-18, -2, 9, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, -14); ctx.quadraticCurveTo(2, -26, 16, -14); ctx.stroke();
  // While pouring, a clear arc of droplets streams from the spout tip.
  if (pouring) {
    for (let i = 0; i < 6; i++) {
      const p = ((t * 0.0016 + i * 0.17) % 1 + 1) % 1;
      const dx = 37 + p * 28;
      const dy = 10 + p * p * 36;
      ctx.save();
      ctx.globalAlpha = 0.95 - p * 0.45;
      ctx.fillStyle = '#57b6e8';
      ctx.beginPath(); ctx.ellipse(dx, dy, 2.6, 4.4, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(dx - 0.8, dy - 1.4, 0.9, 1.6, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.type === 'water') {
      ctx.fillStyle = '#57b6e8';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.8, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(p.x - 0.8, p.y - 1.4, 0.9, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'spark') {
      drawSparkle(ctx, p.x, p.y, 5, '#ffd94d');
    } else if (p.type === 'sparkle') {
      drawSparkle(ctx, p.x, p.y, 6.5, '#ffe066');
    } else if (p.type === 'coin') {
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(p.x - 2, p.y - 2, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5200';
      ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('c', p.x, p.y + 0.5);
    } else if (p.type === 'leaf') {
      ctx.fillStyle = '#57a64b';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 5, 2.5, p.rot || 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// Rising "+N" reward labels spawned by harvest and sell actions. Each
// floater is {x, y, text, color, born, life} in performance.now() time.
function drawFloaters(ctx, floaters, t) {
  if (!floaters) return;
  for (const f of floaters) {
    const p = (t - f.born) / f.life;
    if (p < 0 || p >= 1) continue;
    const y = f.y - p * 48;
    ctx.save();
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(253,246,224,0.95)';
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
}

// ---- Sidebar -----------------------------------------------------------------

function drawSidebar(ctx, world, ui, buttons) {
  const x = SIDEBAR_X, w = SIDEBAR_W;
  let y = 110;

  drawPanel(ctx, x, y, w, 86, 'Calendar');
  ctx.fillStyle = COLORS.ink;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  const season = SEASONS[world.seasonIndex];
  ctx.fillText(season.name + ' — Day ' + world.day + ' / ' + DAYS_PER_SEASON, x + 14, y + 48);
  ctx.fillText('Weather today: ' + world.weather.name, x + 14, y + 70);
  // Season tabs.
  SEASONS.forEach((s, i) => {
    const tx = x + 196 + i * 42;
    ctx.fillStyle = i === world.seasonIndex ? s.accent : '#e3d9c2';
    roundRect(ctx, tx, y + 34, 38, 40, 7); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name.slice(0, 3), tx + 19, y + 58);
  });
  y += 96;

  drawPanel(ctx, x, y, w, 64, 'Purse & level');
  ctx.fillStyle = '#f5c542';
  ctx.beginPath(); ctx.arc(x + 26, y + 44, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5200';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x + 26, y + 45);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(world.coins + ' coins', x + 44, y + 50);
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Level ' + world.level + ' · ' + world.xp + ' XP', x + 196, y + 50);
  y += 74;

  drawPanel(ctx, x, y, w, 78, 'Tools  (keys 1-5)');
  TOOLS.forEach((tool, i) => {
    const tx = x + 12 + i * 71;
    drawButton(ctx, buttons, 'tool:' + tool.id, tx, y + 34, 66, 34, tool.key + ' ' + tool.name.split(' ')[0], {
      active: ui.tool === tool.id, fontSize: 12,
    });
  });
  y += 88;

  drawPanel(ctx, x, y, w, 196, 'Seeds — click to select, + buys one');
  CROPS.forEach((crop, i) => {
    const ry = y + 36 + i * 31;
    const locked = world.level < crop.unlockLevel;
    const fav = crop.favourite === season.id;
    const effPrice = fav ? Math.round(crop.sellPrice * SEASON_SELL_BONUS) : crop.sellPrice;
    drawButton(ctx, buttons, 'seed:' + crop.id, x + 12, ry, 232, 26,
      crop.name + (locked ? ' (Lv' + crop.unlockLevel + ')' : '') + '  x' + (world.seeds[crop.id] || 0) + (fav ? '  ★+' + Math.round((SEASON_SELL_BONUS - 1) * 100) + '%' : ''),
      { active: ui.seedCrop === crop.id && ui.tool === 'seed', disabled: locked, fontSize: 12 });
    if (fav && !locked) {
      // Green season dot: this crop is in its favourite season right now.
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(x + 24, ry + 13, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8e6c9';
      ctx.beginPath(); ctx.arc(x + 22.5, ry + 11.5, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    drawButton(ctx, buttons, 'buy:' + crop.id, x + 252, ry, 52, 26, '+ ' + crop.seedPrice + 'c', {
      disabled: locked || world.coins < crop.seedPrice, fontSize: 12,
    });
    ctx.fillStyle = fav ? '#2e7d32' : '#5a4a28';
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('sell ' + effPrice + 'c' + (fav ? ' ★' : ''), x + 312, ry + 17);
  });
  y += 206;

  drawPanel(ctx, x, y, w, 118, 'Harvest basket');
  let line = 0;
  CROPS.forEach((crop) => {
    const n = world.harvest[crop.id] || 0;
    if (n <= 0) return;
    ctx.fillStyle = COLORS.ink;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name + ' x' + n, x + 14 + (line % 3) * 118, y + 48 + Math.floor(line / 3) * 18);
    line++;
  });
  if (line === 0) {
    ctx.fillStyle = '#8a7a55';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Basket is empty — harvest ready crops (gold !).', x + 14, y + 50);
  }
  drawButton(ctx, buttons, 'sell', x + 12, y + 80, 168, 30, 'Sell all harvest (V)', { bold: true, fontSize: 13 });
  drawButton(ctx, buttons, 'buycompost', x + 190, y + 80, 174, 30, 'Compost x' + world.compost + ' · buy ' + COMPOST_PRICE + 'c', { fontSize: 12 });
  y += 128;

  drawButton(ctx, buttons, 'sleep', x, y, w, 52, 'Sleep — next day  (N)', { bold: true, fontSize: 17 });
  ctx.fillStyle = '#fdf6e0';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Plants grow overnight if watered. Dry beds wilt after 3 days.', x + w / 2, y + 72);
}

// ---- Message bar + selection info --------------------------------------------

function drawMessageBar(ctx, world, ui) {
  const x = 36, y = 612, w = 800, h = 78;
  drawPanel(ctx, x, y, w, h, null);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(world.message, x + 14, y + 28);
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#6b5a33';
  let info = 'Tool: ' + TOOLS.find((t) => t.id === ui.tool).name;
  if (ui.tool === 'seed') {
    const crop = CROPS.find((c) => c.id === ui.seedCrop);
    info += ' — ' + crop.name + ' (' + (world.seeds[crop.id] || 0) + ' seeds). ' + crop.blurb;
  }
  if (ui.selected) {
    const plot = world.plots[ui.selected.row * GRID_COLS + ui.selected.col];
    if (plot.cropId) {
      const crop = CROPS.find((c) => c.id === plot.cropId);
      info += ' | Bed: ' + crop.name + ', ' + STAGE_NAMES[stageOf(crop, plot.growth)] + (plot.wilted ? ' (wilted)' : '') + ', water ' + Math.round(plot.moisture * 100) + '%, soil ' + Math.round(plot.fertility * 100) + '%.';
    } else {
      info += ' | Bed: empty, water ' + Math.round(plot.moisture * 100) + '%, soil ' + Math.round(plot.fertility * 100) + '%.';
    }
  }
  ctx.fillText(info, x + 14, y + 52);
  ctx.fillStyle = '#8a7a55';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Keys: 1-5 tool · Q/W/E/R/T seed · B buy seed · V sell · Space context action · N next day · M mute', x + 14, y + 70);
}

// ---- Modals ------------------------------------------------------------------

function drawModal(ctx, buttons, title, lines, buttonId, buttonLabel) {
  ctx.save();
  ctx.fillStyle = 'rgba(29,43,26,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 520, h = 120 + lines.length * 26;
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  drawPanel(ctx, x, y, w, h, null);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, y + 44);
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 78 + i * 26));
  drawButton(ctx, buttons, buttonId, VIEW_W / 2 - 110, y + h - 58, 220, 40, buttonLabel, { bold: true, fontSize: 15 });
  ctx.restore();
}

function drawModals(ctx, world, buttons) {
  if (world.gameOver) {
    drawModal(ctx, buttons, 'Year complete — final score ' + world.finalScore, [
      'Planted ' + world.stats.planted + ' · Harvested ' + world.stats.harvested + ' · Sold ' + world.stats.sold + ' items',
      'Earned ' + world.stats.earned + ' coins · Spent ' + world.stats.spent + ' · Watered ' + world.stats.watered + ' times',
      'Level ' + world.level + ' · ' + world.xp + ' XP · Purse ' + world.coins + ' coins',
      world.finalScore >= 1200 ? 'Master gardener! The valley will talk about this year.' :
        world.finalScore >= 700 ? 'A fine harvest year. Try pumpkins next autumn.' :
          'A quiet year. Water daily and chase the season bonus.',
    ], 'restart', 'Start a new year');
    return true;
  }
  if (world.seasonSummary) {
    const s = world.seasonSummary;
    drawModal(ctx, buttons, s.season + ' is over', [
      'Harvested this season: ' + s.harvested + ' items',
      'Earned this season: ' + s.earned + ' coins',
      'Purse: ' + s.coins + ' coins · Level ' + s.level,
      'Next season bonus crops fetch +' + Math.round((SEASON_SELL_BONUS - 1) * 100) + '% when sold in season.',
    ], 'dismiss', 'Continue');
    return true;
  }
  if (world.daySummary) {
    const s = world.daySummary;
    drawModal(ctx, buttons, 'Night falls on day ' + s.day, [
      'Weather was ' + s.weather + ' in ' + s.season + '.',
      s.grew + ' plants grew · ' + s.readyNow + ' became ready to harvest',
      s.thirsty + ' plants were thirsty · ' + s.wiltedNow + ' wilted',
      'Purse: ' + s.coins + ' coins',
    ], 'dismiss', 'Start the new day');
    return true;
  }
  return false;
}

// ---- Main render -------------------------------------------------------------

export function render(ctx, world, ui, t) {
  const buttons = [];
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, world, t);
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      drawPlot(ctx, world, world.plots[row * GRID_COLS + col], col, row, ui, t);
    }
  }
  drawSidebar(ctx, world, ui, buttons);
  drawMessageBar(ctx, world, ui);
  drawParticles(ctx, ui.particles);
  drawFloaters(ctx, ui.floaters, t);
  const modalOpen = drawModals(ctx, world, buttons);
  // Cursor tool icon (hidden while a modal is open).
  if (!modalOpen && ui.mouse.inside) {
    if (ui.tool === 'water') {
      drawWateringCan(ctx, ui.mouse.x, ui.mouse.y, ui.pouringUntil > t, t);
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(253,246,224,0.92)';
      ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ui.mouse.x, ui.mouse.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const glyph = ui.tool === 'seed' ? 'S' : ui.tool === 'harvest' ? 'H' : ui.tool === 'feed' ? 'C' : 'X';
      ctx.fillText(glyph, ui.mouse.x, ui.mouse.y + 1);
      ctx.restore();
    }
  }
  return buttons;
}
