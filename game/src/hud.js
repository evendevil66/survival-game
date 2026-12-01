// The HUD and the screens: health, hunger and stamina bars, the day and
// clock dial, the score, the inventory strip, hint toasts, and the title,
// craft, help, pause and game-over screens. Drawn in the same flat art as
// the world, on the same canvas.
import { COLORS, DAY, PLAYER, RECIPES, SCORE, VIEW } from './config.js';
import { canAfford } from './craft.js';
import { dayFraction, isNight } from './world.js';
import { itemName } from './gather.js';

const SLOTS = ['wood', 'stone', 'berry', 'fibre', 'meat', 'hide'];

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, width, height, fraction, color, icon) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(height, width * Math.max(0, Math.min(1, fraction))), height, height / 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, x - 20, y + height / 2 + 1);
}

function drawBars(ctx, state) {
  const { player } = state;
  panel(ctx, 28, 14, 250, 86);
  bar(ctx, 58, 26, 200, 14, player.health / PLAYER.maxHealth, COLORS.barHealth, '♥');
  bar(ctx, 58, 48, 200, 14, player.hunger / PLAYER.maxHunger, COLORS.barHunger, '◐');
  bar(ctx, 58, 70, 200, 14, player.stamina / PLAYER.maxStamina, COLORS.barStamina, '»');
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(player.health)}`, 262, 33);
  ctx.fillText(`${Math.ceil(player.hunger)}`, 262, 55);
  ctx.fillText(`${Math.ceil(player.stamina)}`, 262, 77);
  if (player.hunger <= 0) {
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Starving! Eat berries or meat (E)', 28, 116);
  }
}

function drawClock(ctx, state) {
  const cx = VIEW.width / 2;
  const cy = 46;
  panel(ctx, cx - 110, 12, 220, 68);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${state.world.day}`, cx - 52, 30);
  const fraction = dayFraction(state.world);
  const label = fraction < DAY.dawnEnd ? 'Dawn' : fraction < DAY.dayEnd ? 'Day' : fraction < DAY.duskEnd ? 'Dusk' : 'Night';
  ctx.fillStyle = isNight(state.world) ? '#b9c8ff' : COLORS.hudMuted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(label, cx - 52, 56);
  circleDial(ctx, cx + 62, 46, 24, fraction);
}

/** The sun/moon dial: a small circle with the sun or moon riding around it. */
function circleDial(ctx, cx, cy, radius, fraction) {
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 235, 190, 0.5)';
  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.stroke();
  const angle = -Math.PI / 2 + fraction * Math.PI * 2;
  const x = cx + Math.cos(angle) * radius;
  const y = cy + Math.sin(angle) * radius;
  if (fraction >= DAY.nightStart) {
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.hudPanel;
    ctx.beginPath();
    ctx.arc(x + 3, y - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScore(ctx, state) {
  panel(ctx, VIEW.width - 238, 14, 210, 68);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Score ${finalScore(state)}`, VIEW.width - 44, 30);
  const wolves = state.enemies.filter((enemy) => enemy.kind === 'wolf').length;
  ctx.fillStyle = wolves > 0 ? '#ffb347' : COLORS.hudMuted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(wolves > 0 ? `⚠ ${wolves} ${wolves === 1 ? 'wolf' : 'wolves'} near` : 'No wolves near', VIEW.width - 44, 56);
}

function drawInventory(ctx, state) {
  const slotSize = 52;
  const gap = 8;
  const total = SLOTS.length * (slotSize + gap) - gap;
  const startX = (VIEW.width - total) / 2;
  const y = VIEW.height - slotSize - 14;
  panel(ctx, startX - 12, y - 12, total + 24, slotSize + 30);
  SLOTS.forEach((item, index) => {
    const x = startX + index * (slotSize + gap);
    const selected = state.selectedSlot === index;
    ctx.fillStyle = selected ? 'rgba(255, 210, 60, 0.25)' : 'rgba(0, 0, 0, 0.4)';
    ctx.strokeStyle = selected ? '#ffd23c' : COLORS.hudBorder;
    ctx.lineWidth = selected ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, slotSize, slotSize, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.inventory[item] || 0), x + slotSize / 2, y + slotSize / 2 + 2);
    ctx.fillStyle = COLORS.hudMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(itemName(item), x + slotSize / 2, y + slotSize + 10);
    ctx.fillStyle = COLORS.hudMuted;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(index + 1), x + 5, y + 11);
  });
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Click swing · C craft · E eat · H help', VIEW.width - 16, VIEW.height - 18);
}

function drawToasts(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = 104;
  for (const toast of state.toasts) {
    ctx.globalAlpha = Math.min(1, toast.life);
    const width = ctx.measureText(toast.text).width + 28;
    panel(ctx, (VIEW.width - width) / 2, y - 15, width, 30);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(toast.text, VIEW.width / 2, y);
    y += 36;
  }
  ctx.globalAlpha = 1;
}

function drawCraftMenu(ctx, state) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const width = 520;
  const height = 88 + RECIPES.length * 64;
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  panel(ctx, x, y, width, height);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Crafting', VIEW.width / 2, y + 34);
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click a recipe or press its number · C to close', VIEW.width / 2, y + 60);
  RECIPES.forEach((recipe, index) => {
    const rowY = y + 84 + index * 64;
    const afford = canAfford(state.inventory, recipe);
    const owned = (recipe.id === 'axe' && state.player.hasAxe) || (recipe.id === 'torch' && state.player.hasTorch);
    ctx.fillStyle = afford && !owned ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.roundRect(x + 16, rowY, width - 32, 54, 8);
    ctx.fill();
    ctx.fillStyle = afford && !owned ? COLORS.hudText : COLORS.hudMuted;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${index + 1}. ${recipe.name}`, x + 30, rowY + 20);
    ctx.fillStyle = COLORS.hudMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(recipe.hint, x + 30, rowY + 40);
    const cost = Object.entries(recipe.cost).map(([item, count]) => `${count} ${itemName(item)}`).join(' + ');
    ctx.fillStyle = afford ? '#ffd23c' : '#ff9a8a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'Owned' : cost, x + width - 30, rowY + 27);
  });
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const width = 480;
  const height = 340;
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  panel(ctx, x, y, width, height);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('How to survive', VIEW.width / 2, y + 36);
  const lines = [
    ['WASD / Arrows', 'Move'],
    ['Mouse + Click / Space', 'Swing the axe: chop, mine, pick, fight'],
    ['Shift', 'Sprint (drains hunger faster)'],
    ['C', 'Craft: campfire, torch, axe, wall, bandage, spike trap, cooked meat'],
    ['1–6', 'Select inventory slot · E eats berries or meat'],
    ['P / Esc', 'Pause'],
    ['H', 'This help'],
  ];
  ctx.font = '14px system-ui, sans-serif';
  lines.forEach(([keys, what], index) => {
    const rowY = y + 76 + index * 32;
    ctx.fillStyle = '#ffd23c';
    ctx.textAlign = 'left';
    ctx.fillText(keys, x + 30, rowY);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(what, x + 200, rowY);
  });
  ctx.fillStyle = COLORS.hudMuted;
  ctx.textAlign = 'center';
  ctx.fillText('Gather by day. Wolves hunt at night — a campfire keeps them back.', VIEW.width / 2, y + height - 26);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#1d2b1a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % VIEW.width;
    const y = (i * 89.3) % VIEW.height;
    ctx.fillStyle = i % 3 === 0 ? COLORS.treeLeaf : COLORS.grassDark;
    ctx.beginPath();
    ctx.arc(x, y, 14 + (i % 4) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(8, 12, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERWILD', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A tiny survival game: gather by day, outlast the night.', VIEW.width / 2, 310);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 18px system-ui, sans-serif';
  const pulse = 0.65 + Math.sin(state.elapsed * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('Click to play', VIEW.width / 2, 380);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD move · Mouse aim · Click swing · C craft · E eat · H help', VIEW.width / 2, 440);
  if (state.bestDays > 0) {
    ctx.fillText(`Best run: ${state.bestDays} ${state.bestDays === 1 ? 'day' : 'days'} survived`, VIEW.width / 2, 472);
  }
  ctx.fillText('Chop wood, mine stone, pick berries — craft a campfire before dark.', VIEW.width / 2, 510);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2 - 20);
  ctx.fillStyle = COLORS.hudMuted;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press P or Esc to keep playing', VIEW.width / 2, VIEW.height / 2 + 24);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(12, 8, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ff9a8a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('The wild claims you', VIEW.width / 2, 220);
  if (state.deathCause) {
    ctx.fillStyle = '#ffb347';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(state.deathCause, VIEW.width / 2, 258);
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '20px system-ui, sans-serif';
  const lines = [
    `Days survived: ${state.world.day}`,
    `Score: ${finalScore(state)}`,
    `Enemies defeated: ${state.kills}`,
    `Items crafted: ${state.crafted}`,
    `Resources gathered: ${state.gathered}`,
  ];
  if (state.bestDays > 0) lines.push(`Best run: ${state.bestDays} ${state.bestDays === 1 ? 'day' : 'days'} survived`);
  lines.forEach((line, index) => {
    ctx.fillText(line, VIEW.width / 2, 300 + index * 36);
  });
  const pulse = 0.65 + Math.sin(state.elapsed * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW.width / 2, 540);
  ctx.globalAlpha = 1;
}

/** Draw the HUD and whichever screen sits on top of the world. */
export function renderHud(ctx, state) {
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawBars(ctx, state);
  drawClock(ctx, state);
  drawScore(ctx, state);
  drawInventory(ctx, state);
  drawToasts(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
  else if (state.screen === 'pause') drawPaused(ctx);
  else if (state.craftOpen) drawCraftMenu(ctx, state);
  else if (state.helpOpen) drawHelp(ctx);
}

/** The score an entry earns from one run, for the game-over screen. */
export function finalScore(state) {
  return state.score + state.world.day * SCORE.perDay;
}
