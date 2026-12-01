// Crafting: the recipes, what the player can afford, and placing what is
// built. A campfire is the answer to the night, a wall blocks wolves, a torch
// is light you carry, an axe gathers faster, a bandage spends food to buy
// health back.
import { RECIPES, SCORE, STRUCTURES } from './config.js';
import { inPond } from './world.js';
import { healPlayer } from './player.js';
import { addLabel } from './gather.js';

/** The recipe list, in menu order. */
export function recipes() {
  return RECIPES;
}

/** True when the inventory covers a recipe's cost. */
export function canAfford(inventory, recipe) {
  for (const [item, count] of Object.entries(recipe.cost)) {
    if ((inventory[item] || 0) < count) return false;
  }
  return true;
}

/** Spend a recipe's cost from the inventory. */
function spend(inventory, recipe) {
  for (const [item, count] of Object.entries(recipe.cost)) {
    inventory[item] -= count;
  }
}

/** Where a built thing lands: just ahead of the player, in the aim direction. */
function placePoint(player) {
  return {
    x: player.x + Math.cos(player.angle) * 62,
    y: player.y + Math.sin(player.angle) * 62,
  };
}

/** True when a structure may stand at a point. */
function placeable(world, structures, x, y) {
  if (inPond(world, x, y, 4)) return false;
  for (const structure of structures) {
    if (Math.hypot(x - structure.x, y - structure.y) < 56) return false;
  }
  return true;
}

/**
 * Craft a recipe. Campfires, walls and traps are placed in the world;
 * torches and axes are carried; a bandage heals at once; cooked meat needs
 * a lit campfire nearby and restores hunger and health at once. Returns a
 * short result for the toast line, or null when the craft cannot happen.
 */
export function craftRecipe(state, recipeId) {
  const recipe = RECIPES.find((entry) => entry.id === recipeId);
  if (!recipe) return null;
  if (!canAfford(state.inventory, recipe)) return null;
  const { player, world, structures } = state;
  if (recipeId === 'axe' && player.hasAxe) return null;
  if (recipeId === 'torch' && player.hasTorch) return null;
  if (recipeId === 'cook') {
    let nearFire = false;
    for (const structure of structures) {
      if (structure.kind === 'campfire' && Math.hypot(player.x - structure.x, player.y - structure.y) < 150) {
        nearFire = true;
        break;
      }
    }
    if (!nearFire) return 'nocamp';
    spend(state.inventory, recipe);
    player.hunger = Math.min(100, player.hunger + 40);
    healPlayer(player, 15);
  } else if (recipeId === 'campfire' || recipeId === 'wall' || recipeId === 'trap') {
    const point = placePoint(player);
    if (!placeable(world, structures, point.x, point.y)) return 'blocked';
    spend(state.inventory, recipe);
    if (recipeId === 'campfire') {
      structures.push({ kind: 'campfire', x: point.x, y: point.y, health: STRUCTURES.campfire.health, lit: true });
    } else if (recipeId === 'wall') {
      structures.push({ kind: 'wall', x: point.x, y: point.y, health: STRUCTURES.wall.health });
    } else {
      structures.push({ kind: 'trap', x: point.x, y: point.y, health: STRUCTURES.trap.health });
    }
  } else if (recipeId === 'torch') {
    spend(state.inventory, recipe);
    player.hasTorch = true;
  } else if (recipeId === 'axe') {
    spend(state.inventory, recipe);
    player.hasAxe = true;
  } else if (recipeId === 'bandage') {
    spend(state.inventory, recipe);
    player.health = Math.min(100, player.health + 30);
  }
  state.crafted += 1;
  state.score += SCORE.perCraft;
  addLabel(state, player.x, player.y - 30, `${recipe.name} crafted!`, '#ffd23c');
  return recipeId;
}

/** The nearest campfire to the player, for the HUD's warmth hint. */
export function nearestCampfire(structures, x, y) {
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
