// Gathering: what one axe swing takes from a node, and the floating labels
// and particles that make a pickup read instantly. A swing hits the nearest
// node inside its arc first, then the nearest enemy; nodes deplete and regrow.
import { SCORE } from './config.js';
import { damageEnemy, enemyDrops } from './enemies.js';
import { swingArc, swingDamage } from './player.js';

/** A short-lived floating label such as "+1 Wood". */
export function addLabel(state, x, y, text, color) {
  state.labels.push({ x, y, text, color: color || '#ffe9b0', life: 1.1, maxLife: 1.1 });
}

/** A burst of small chips when a node is struck. */
export function addBurst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 40 + state.rng() * 90;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0.5 + state.rng() * 0.3,
      maxLife: 0.8,
      size: 2 + state.rng() * 3,
      color,
    });
  }
}

function nodeLabel(node) {
  if (node.yield === 'wood') return '+1 Wood';
  if (node.yield === 'stone') return '+1 Stone';
  if (node.yield === 'berry') return '+1 Berry';
  return '+1 Fibre';
}

function nodeColor(node) {
  if (node.yield === 'wood') return '#c98f4e';
  if (node.yield === 'stone') return '#b9bcc4';
  if (node.yield === 'berry') return '#e0707f';
  return '#d9c25e';
}

/** True when a point lies inside the swing's arc. */
function inArc(arc, x, y, radius) {
  const dx = x - arc.x;
  const dy = y - arc.y;
  const distance = Math.hypot(dx, dy);
  if (distance > arc.range + radius) return false;
  let difference = Math.atan2(dy, dx) - arc.angle;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  return Math.abs(difference) < arc.halfArc + 0.25;
}

/** Resolve one swing: gather from a node, or hit an enemy, or hit nothing. */
export function resolveSwing(state) {
  const { player, world } = state;
  const arc = swingArc(player);
  let nearestNode = null;
  let nearestDistance = Infinity;
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    if (!inArc(arc, node.x, node.y, node.radius)) continue;
    const distance = Math.hypot(node.x - player.x, node.y - player.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestNode = node;
    }
  }
  if (nearestNode) {
    nearestNode.amount -= 1;
    nearestNode.regrowTimer = 0;
    state.inventory[nearestNode.yield] += 1;
    state.gathered += 1;
    state.score += SCORE.perGather;
    addLabel(state, nearestNode.x, nearestNode.y - nearestNode.radius - 6, nodeLabel(nearestNode), nodeColor(nearestNode));
    addBurst(state, nearestNode.x, nearestNode.y, nodeColor(nearestNode), 6);
    return 'gather';
  }
  let nearestEnemy = null;
  let nearestEnemyDistance = Infinity;
  for (const enemy of state.enemies) {
    if (!inArc(arc, enemy.x, enemy.y, enemy.radius)) continue;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < nearestEnemyDistance) {
      nearestEnemyDistance = distance;
      nearestEnemy = enemy;
    }
  }
  if (nearestEnemy) {
    const damage = swingDamage(player);
    const died = damageEnemy(nearestEnemy, damage);
    addBurst(state, nearestEnemy.x, nearestEnemy.y, '#ff6b5e', 8);
    if (died) {
      const drops = enemyDrops(nearestEnemy);
      for (const [item, count] of Object.entries(drops)) {
        state.inventory[item] = (state.inventory[item] || 0) + count;
      }
      state.kills += 1;
      state.score += SCORE.perKill;
      addLabel(state, nearestEnemy.x, nearestEnemy.y - 24, `+${SCORE.perKill}  ${nearestEnemy.kind === 'wolf' ? 'Wolf down!' : 'Slime popped!'}`, '#ffd23c');
      addBurst(state, nearestEnemy.x, nearestEnemy.y, '#ffd23c', 10);
    } else {
      addLabel(state, nearestEnemy.x, nearestEnemy.y - 24, `-${damage}`, '#ff6b5e');
    }
    return 'hit';
  }
  return 'miss';
}

/** Advance the floating labels and particles one frame. */
export function updateEffects(state, dt) {
  for (const label of state.labels) {
    label.y -= 34 * dt;
    label.life -= dt;
  }
  state.labels = state.labels.filter((label) => label.life > 0);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 160 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

/** The name shown for an inventory item. */
export function itemName(item) {
  if (item === 'wood') return 'Wood';
  if (item === 'stone') return 'Stone';
  if (item === 'berry') return 'Berries';
  if (item === 'fibre') return 'Fibre';
  if (item === 'meat') return 'Meat';
  return 'Hide';
}
