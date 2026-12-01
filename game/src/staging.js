// Screenshot staging: ?shot=day|night|craft|end&seed=N sets the game to a
// fixed, reproducible scene so every screenshot is a real render of the
// game's own code at a fixed seed. Live play never uses these paths.
import { DAY } from './config.js';

/** Place a campfire just ahead of the player, as a player would build one. */
function placeCampfireNear(state, dx, dy) {
  state.structures.push({
    kind: 'campfire',
    x: state.player.x + dx,
    y: state.player.y + dy,
    health: 60,
    lit: true,
  });
}

/** Turn a few nearby trees into freshly chopped stumps. */
function chopNearbyTrees(state, count) {
  let chopped = 0;
  const trees = state.world.nodes.filter((node) => node.kind === 'tree');
  trees.sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
  for (const tree of trees) {
    if (chopped >= count) break;
    if (Math.hypot(tree.x - state.player.x, tree.y - state.player.y) > 320) continue;
    tree.amount = 0;
    chopped += 1;
  }
}

/** Put one wolf at a fixed offset from the player, mid-stalk. */
function placeWolf(state, dx, dy) {
  state.enemies.push({
    kind: 'wolf',
    x: state.player.x + dx,
    y: state.player.y + dy,
    health: 3,
    radius: 17,
    mode: 'stalk',
    modeTimer: 1,
    angle: Math.atan2(-dy, -dx),
    lungeX: 0,
    lungeY: 0,
    biteCooldown: 0,
    flash: 0,
    wobble: 0.5,
  });
}

/** Put one slime at a fixed offset from the player. */
function placeSlime(state, dx, dy) {
  state.enemies.push({
    kind: 'slime',
    x: state.player.x + dx,
    y: state.player.y + dy,
    health: 2,
    radius: 15,
    mode: 'wander',
    modeTimer: 2,
    angle: 0.6,
    hop: 0,
    biteCooldown: 0,
    flash: 0,
    wobble: 1.2,
  });
}

/** Set up the named scene on a fresh state. Returns the screen to show. */
export function stageScene(state, name) {
  const { player, world } = state;
  if (name === 'night') {
    world.time = DAY.lengthSeconds * 0.78;
    world.raining = false;
    player.health = 78;
    player.hunger = 64;
    player.stamina = 82;
    player.hasTorch = true;
    state.inventory.wood = 9;
    state.inventory.stone = 6;
    state.inventory.berry = 4;
    state.inventory.fibre = 5;
    state.inventory.meat = 2;
    state.score = 145;
    placeCampfireNear(state, 120, 60);
    placeWolf(state, -260, -140);
    placeWolf(state, 300, -90);
    placeWolf(state, 180, 200);
    state.toasts = [];
    return 'play';
  }
  if (name === 'craft') {
    world.time = DAY.lengthSeconds * 0.28;
    world.raining = false;
    player.health = 92;
    player.hunger = 81;
    player.stamina = 90;
    player.hasAxe = true;
    state.inventory.wood = 14;
    state.inventory.stone = 9;
    state.inventory.berry = 6;
    state.inventory.fibre = 8;
    state.score = 96;
    placeCampfireNear(state, 360, 90);
    state.structures.push({ kind: 'wall', x: player.x - 380, y: player.y - 120, health: 40 });
    chopNearbyTrees(state, 3);
    placeSlime(state, 320, -60);
    state.craftOpen = true;
    state.toasts = [];
    return 'play';
  }
  if (name === 'end') {
    world.day = 3;
    world.time = DAY.lengthSeconds * 0.8;
    player.health = 0;
    player.hunger = 12;
    player.stamina = 20;
    state.kills = 6;
    state.crafted = 4;
    state.gathered = 41;
    state.score = 41 * 2 + 6 * 15 + 4 * 10;
    state.toasts = [];
    return 'over';
  }
  // The default scene is a bright midday in the clearing.
  world.time = DAY.lengthSeconds * 0.25;
  world.raining = false;
  player.health = 88;
  player.hunger = 76;
  player.stamina = 95;
  player.hasAxe = true;
  state.inventory.wood = 12;
  state.inventory.stone = 8;
  state.inventory.berry = 5;
  state.inventory.fibre = 6;
  state.score = 120;
  placeCampfireNear(state, 130, 80);
  chopNearbyTrees(state, 3);
  placeSlime(state, 330, -120);
  state.toasts = [{ text: 'Gather wood and stone before nightfall', life: 5 }];
  return 'play';
}
