// The night's wolves and the day's slimes: how they spawn, approach, telegraph
// a lunge and bite, and what they drop. Wolves keep clear of campfire light,
// which is what makes a campfire a real answer to the night.
import { ENEMIES, SCORE, STRUCTURES, WORLD } from './config.js';
import { range } from './random.js';
import { isNight } from './world.js';

/** A fresh wolf, already stalking. */
function makeWolf(rng, x, y) {
  return {
    kind: 'wolf',
    x,
    y,
    health: ENEMIES.wolf.health,
    radius: ENEMIES.wolf.radius,
    mode: 'stalk',
    modeTimer: range(rng, 0.4, 1.2),
    angle: 0,
    lungeX: 0,
    lungeY: 0,
    biteCooldown: 0,
    flash: 0,
    wobble: range(rng, 0, Math.PI * 2),
  };
}

/** A fresh slime, hopping about. */
function makeSlime(rng, x, y) {
  return {
    kind: 'slime',
    x,
    y,
    health: ENEMIES.slime.health,
    radius: ENEMIES.slime.radius,
    mode: 'wander',
    modeTimer: range(rng, 1, 3),
    angle: range(rng, 0, Math.PI * 2),
    hop: 0,
    biteCooldown: 0,
    flash: 0,
    wobble: range(rng, 0, Math.PI * 2),
  };
}

/** How many of one kind are alive right now. */
function countKind(enemies, kind) {
  let count = 0;
  for (const enemy of enemies) if (enemy.kind === kind) count += 1;
  return count;
}

/** Spawn wolves after dark and slimes by day, just outside the camera's view. */
export function updateSpawns(state, dt) {
  const { world, enemies, player, rng } = state;
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  if (isNight(world)) {
    state.spawnTimer = ENEMIES.wolf.spawnEverySeconds;
    if (countKind(enemies, 'wolf') < ENEMIES.wolf.nightCap) {
      const angle = range(rng, 0, Math.PI * 2);
      const distance = range(rng, 520, 720);
      const x = player.x + Math.cos(angle) * distance;
      const y = player.y + Math.sin(angle) * distance;
      if (x > 40 && x < WORLD.width - 40 && y > 40 && y < WORLD.height - 40) {
        enemies.push(makeWolf(rng, x, y));
      }
    }
    return;
  }
  state.spawnTimer = ENEMIES.slime.spawnEverySeconds;
  if (countKind(enemies, 'slime') < ENEMIES.slime.dayCap) {
    const angle = range(rng, 0, Math.PI * 2);
    const distance = range(rng, 480, 680);
    const x = player.x + Math.cos(angle) * distance;
    const y = player.y + Math.sin(angle) * distance;
    if (x > 40 && x < WORLD.width - 40 && y > 40 && y < WORLD.height - 40) {
      enemies.push(makeSlime(rng, x, y));
    }
  }
}

/** The nearest campfire structure to a point, or null when there is none. */
function nearestCampfire(structures, x, y) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const structure of structures) {
    if (structure.kind !== 'campfire') continue;
    const distance = Math.hypot(x - structure.x, y - structure.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = structure;
    }
  }
  return nearest;
}

/** Push an enemy out of walls and the world edge. */
function collideEnemy(enemy, structures) {
  enemy.x = Math.min(WORLD.width - enemy.radius, Math.max(enemy.radius, enemy.x));
  enemy.y = Math.min(WORLD.height - enemy.radius, Math.max(enemy.radius, enemy.y));
  for (const structure of structures) {
    if (structure.kind !== 'wall') continue;
    const dx = enemy.x - structure.x;
    const dy = enemy.y - structure.y;
    const distance = Math.hypot(dx, dy);
    const min = enemy.radius + STRUCTURES.wall.radius - 4;
    if (distance < min && distance > 0) {
      enemy.x += (dx / distance) * (min - distance);
      enemy.y += (dy / distance) * (min - distance);
    }
  }
}

/** One wolf's frame: stalk, wind up with a flash, lunge, then recover. */
function updateWolf(wolf, state, dt) {
  const { player, structures } = state;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const distance = Math.hypot(dx, dy) || 1;
  wolf.angle = Math.atan2(dy, dx);
  if (wolf.flash > 0) wolf.flash -= dt;
  if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
  wolf.modeTimer -= dt;

  const fire = nearestCampfire(structures, wolf.x, wolf.y);
  const fireDistance = fire ? Math.hypot(wolf.x - fire.x, wolf.y - fire.y) : Infinity;
  if (wolf.mode === 'stalk') {
    const speed = ENEMIES.wolf.speed;
    if (fire && fireDistance < STRUCTURES.campfire.scareRadius) {
      // A lit campfire turns the wolf away: it circles the glow, never through it.
      const away = Math.atan2(wolf.y - fire.y, wolf.x - fire.x);
      wolf.x += Math.cos(away) * speed * 0.7 * dt;
      wolf.y += Math.sin(away) * speed * 0.7 * dt;
    } else {
      wolf.x += (dx / distance) * speed * dt;
      wolf.y += (dy / distance) * speed * dt;
    }
    if (wolf.modeTimer <= 0) {
      if (distance < 190) {
        wolf.mode = 'windup';
        wolf.modeTimer = 0.45;
      } else {
        wolf.modeTimer = range(state.rng, 0.4, 1.2);
      }
    }
  } else if (wolf.mode === 'windup') {
    wolf.flash = 0.1;
    if (wolf.modeTimer <= 0) {
      wolf.mode = 'lunge';
      wolf.modeTimer = 0.32;
      wolf.lungeX = dx / distance;
      wolf.lungeY = dy / distance;
    }
  } else if (wolf.mode === 'lunge') {
    wolf.x += wolf.lungeX * ENEMIES.wolf.lungeSpeed * dt;
    wolf.y += wolf.lungeY * ENEMIES.wolf.lungeSpeed * dt;
    if (wolf.modeTimer <= 0) {
      wolf.mode = 'recover';
      wolf.modeTimer = 0.9;
    }
  } else {
    if (wolf.modeTimer <= 0) {
      wolf.mode = 'stalk';
      wolf.modeTimer = range(state.rng, 0.4, 1.2);
    }
  }
  collideEnemy(wolf, structures);
}

/** One slime's frame: wander, hop toward the player when close, bump to bite. */
function updateSlime(slime, state, dt) {
  const { player } = state;
  const dx = player.x - slime.x;
  const dy = player.y - slime.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (slime.flash > 0) slime.flash -= dt;
  if (slime.biteCooldown > 0) slime.biteCooldown -= dt;
  slime.modeTimer -= dt;
  slime.hop += dt;
  if (distance < 260) {
    slime.angle = Math.atan2(dy, dx);
    const hopSpeed = ENEMIES.slime.speed * (Math.sin(slime.hop * 6) > 0 ? 1.6 : 0.4);
    slime.x += Math.cos(slime.angle) * hopSpeed * dt;
    slime.y += Math.sin(slime.angle) * hopSpeed * dt;
  } else if (slime.modeTimer <= 0) {
    slime.angle = range(state.rng, 0, Math.PI * 2);
    slime.modeTimer = range(state.rng, 1, 3);
    slime.x += Math.cos(slime.angle) * 20 * dt;
    slime.y += Math.sin(slime.angle) * 20 * dt;
  }
  collideEnemy(slime, state.structures);
}

/** Move every enemy one frame, resolve bites on the player, and let spike traps bite back. */
export function updateEnemies(state, dt, onBite) {
  for (const enemy of state.enemies) {
    if (enemy.kind === 'wolf') updateWolf(enemy, state, dt);
    else updateSlime(enemy, state, dt);
    const distance = Math.hypot(state.player.x - enemy.x, state.player.y - enemy.y);
    if (distance < enemy.radius + 16 && enemy.biteCooldown <= 0) {
      enemy.biteCooldown = 1.1;
      onBite(enemy.kind === 'wolf' ? ENEMIES.wolf.damage : ENEMIES.slime.damage, enemy.kind);
    }
    // A spike trap fires once when an enemy steps on it, then breaks.
    for (const trap of state.structures) {
      if (trap.kind !== 'trap') continue;
      if (Math.hypot(enemy.x - trap.x, enemy.y - trap.y) >= STRUCTURES.trap.radius + enemy.radius) continue;
      trap.health = 0;
      const died = damageEnemy(enemy, STRUCTURES.trap.damage);
      state.labels.push({ x: trap.x, y: trap.y - 22, text: 'Spike trap! -2', color: '#ffd23c', life: 1.1, maxLife: 1.1 });
      for (let i = 0; i < 8; i += 1) {
        state.particles.push({
          x: trap.x, y: trap.y,
          vx: (state.rng() - 0.5) * 160, vy: -40 - state.rng() * 80,
          life: 0.5, maxLife: 0.5, size: 2 + state.rng() * 2, color: '#ff6b5e',
        });
      }
      if (died) {
        const drops = enemyDrops(enemy);
        for (const [item, count] of Object.entries(drops)) {
          state.inventory[item] = (state.inventory[item] || 0) + count;
        }
        state.kills += 1;
        state.score += SCORE.perKill;
        state.labels.push({ x: enemy.x, y: enemy.y - 24, text: `+${SCORE.perKill}  Wolf down!`, color: '#ffd23c', life: 1.1, maxLife: 1.1 });
      }
      break;
    }
  }
  state.structures = state.structures.filter((structure) => !(structure.kind === 'trap' && structure.health <= 0));
}

/** Hurt one enemy; returns true when it dies. */
export function damageEnemy(enemy, amount) {
  enemy.health -= amount;
  enemy.flash = 0.15;
  return enemy.health <= 0;
}

/** What a defeated enemy leaves behind: meat, and hide from wolves. */
export function enemyDrops(enemy) {
  if (enemy.kind === 'wolf') return { meat: 2, hide: 1 };
  return { meat: 1 };
}

/** Remove the dead from the list. */
export function removeDeadEnemies(state) {
  state.enemies = state.enemies.filter((enemy) => enemy.health > 0);
}
