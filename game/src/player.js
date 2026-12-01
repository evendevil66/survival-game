// The forager: movement, the axe swing, health, hunger and stamina, and
// eating. The player never knows about enemies or nodes directly; the other
// modules ask it for its position, its aim and its swing.
import { PLAYER, STRUCTURES, WORLD } from './config.js';
import { inPond } from './world.js';
import { keyDown, mousePosition, moveVector } from './input.js';

/** A fresh player standing in the spawn clearing. */
export function createPlayer(x, y) {
  return {
    x,
    y,
    angle: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    stamina: PLAYER.maxStamina,
    swingTimer: 0,
    swingCooldown: 0,
    swinging: false,
    sprinting: false,
    moving: false,
    hasAxe: false,
    hasTorch: false,
    stepTimer: 0,
  };
}

/** Keep a circle out of the pond, the world edge and the solid structures. */
function collide(player, world, structures) {
  const margin = PLAYER.radius;
  player.x = Math.min(WORLD.width - margin, Math.max(margin, player.x));
  player.y = Math.min(WORLD.height - margin, Math.max(margin, player.y));
  if (inPond(world, player.x, player.y, -6)) {
    const dx = player.x - world.pond.x;
    const dy = player.y - world.pond.y;
    const distance = Math.hypot(dx, dy) || 1;
    const push = world.pond.radius + 2 - distance;
    player.x += (dx / distance) * push;
    player.y += (dy / distance) * push;
  }
  for (const structure of structures) {
    if (structure.kind !== 'wall') continue;
    const dx = player.x - structure.x;
    const dy = player.y - structure.y;
    const distance = Math.hypot(dx, dy);
    const min = PLAYER.radius + STRUCTURES.wall.radius - 4;
    if (distance < min && distance > 0) {
      player.x += (dx / distance) * (min - distance);
      player.y += (dy / distance) * (min - distance);
    }
  }
}

/** Aim at the mouse; the swing arc and the build point both follow this. */
export function updateAim(player, camera) {
  const mouse = mousePosition();
  const worldMouseX = mouse.x + camera.x;
  const worldMouseY = mouse.y + camera.y;
  player.angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);
}

/** Move, sprint, aim and swing one frame. Returns true while the player swings. */
export function updatePlayer(player, world, structures, camera, dt) {
  const move = moveVector();
  player.moving = move.x !== 0 || move.y !== 0;
  const wantSprint = keyDown('ShiftLeft', 'ShiftRight') && player.moving && player.stamina > 1;
  player.sprinting = wantSprint;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  player.x += move.x * speed * dt;
  player.y += move.y * speed * dt;
  collide(player, world, structures);

  updateAim(player, camera);

  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.swingTimer > 0) {
    player.swingTimer -= dt;
    if (player.swingTimer <= 0) player.swinging = false;
  }

  if (wantSprint) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrainPerSecond * dt);
  } else {
    player.stamina = Math.min(PLAYER.maxStamina, player.stamina + PLAYER.staminaRegenPerSecond * dt);
  }

  const hungerRate = PLAYER.hungerDrainPerSecond * (wantSprint ? PLAYER.sprintHungerMultiplier : 1);
  player.hunger = Math.max(0, player.hunger - hungerRate * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - PLAYER.starveDamagePerSecond * dt);
  }
  return player.swinging;
}

/** Start a swing if the cooldown allows it. */
export function startSwing(player) {
  if (player.swingCooldown > 0) return false;
  player.swinging = true;
  player.swingTimer = 0.22;
  player.swingCooldown = player.hasAxe ? PLAYER.axeSwingCooldown : PLAYER.swingCooldown;
  return true;
}

/** The arc the swing covers right now, for hit tests. */
export function swingArc(player) {
  return {
    x: player.x,
    y: player.y,
    angle: player.angle,
    range: PLAYER.swingRange,
    halfArc: PLAYER.swingArc / 2,
  };
}

/** Damage dealt by one swing hit. */
export function swingDamage(player) {
  return player.hasAxe ? PLAYER.axeSwingDamage : PLAYER.swingDamage;
}

/** Hurt the player; returns true when the hit kills them. */
export function damagePlayer(player, amount) {
  player.health = Math.max(0, player.health - amount);
  return player.health <= 0;
}

/** Heal, capped at full health. */
export function healPlayer(player, amount) {
  player.health = Math.min(PLAYER.maxHealth, player.health + amount);
}

/** Eat one item from the inventory; berries and meat restore hunger. */
export function eatFromInventory(player, inventory, item) {
  if (inventory[item] <= 0) return false;
  if (item === 'berry') {
    inventory.berry -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 26);
    healPlayer(player, 2);
    return true;
  }
  if (item === 'meat') {
    inventory.meat -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 42);
    healPlayer(player, 6);
    return true;
  }
  return false;
}

/** Slow health recovery while standing in a campfire's glow. Never revives the dead. */
export function campfireRegen(player, structures, dt) {
  if (player.health <= 0) return false;
  for (const structure of structures) {
    if (structure.kind !== 'campfire') continue;
    const distance = Math.hypot(player.x - structure.x, player.y - structure.y);
    if (distance < STRUCTURES.campfire.lightRadius * 0.75) {
      healPlayer(player, PLAYER.campfireRegenPerSecond * dt);
      return true;
    }
  }
  return false;
}

/** True when the player has no health left. */
export function isDead(player) {
  return player.health <= 0;
}
