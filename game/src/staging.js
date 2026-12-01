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
function placeWolf(state, dx, dy, mode, modeTimer) {
  state.enemies.push({
    kind: 'wolf',
    x: state.player.x + dx,
    y: state.player.y + dy,
    health: 3,
    radius: 17,
    mode: mode || 'stalk',
    modeTimer: modeTimer === undefined ? 1 : modeTimer,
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

/** A long-lived "+1 Wood" label over a nearby tree, as if just gathered.
 * The tree is picked in the clear lower part of the screen, away from the
 * HUD bars and the toast pills, so the label reads at a glance. */
function addGatherLabel(state) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const node of state.world.nodes) {
    if (node.kind !== 'tree' || node.amount <= 0) continue;
    const distance = Math.hypot(node.x - state.player.x, node.y - state.player.y);
    if (distance > 420) continue;
    const screenX = node.x - state.player.x + 640;
    const screenY = node.y - state.player.y + 400;
    if (screenX < 80 || screenX > 1200 || screenY < 220 || screenY > 620) continue;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = node;
    }
  }
  if (!nearest) return;
  state.labels.push({ x: nearest.x, y: nearest.y - 30, text: '+1 Wood', color: '#ffe9b0', life: 30, maxLife: 30 });
}

/** Set up the named scene on a fresh state. Returns the screen to show. */
export function stageScene(state, name) {
  const { player, world } = state;
  if (name === 'night') {
    world.day = 2;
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
    state.score = 260;
    state.gathered = 58;
    state.kills = 5;
    state.crafted = 4;
    placeCampfireNear(state, 120, 60);
    state.structures.push({ kind: 'trap', x: player.x + 200, y: player.y + 140, health: 30 });
    placeWolf(state, -260, -140);
    placeWolf(state, 300, -90);
    placeWolf(state, 180, 200, 'windup', 5);
    state.toasts = [];
    state.hintStage = 2;
    return 'play';
  }
  if (name === 'craft') {
    world.time = DAY.lengthSeconds * 0.28;
    world.raining = false;
    player.health = 92;
    player.hunger = 81;
    player.stamina = 90;
    player.hasAxe = true;
    player.hasTorch = true;
    state.inventory.wood = 14;
    state.inventory.stone = 9;
    state.inventory.berry = 6;
    state.inventory.fibre = 8;
    state.inventory.meat = 3;
    state.score = 96;
    placeCampfireNear(state, 360, 90);
    state.structures.push({ kind: 'wall', x: player.x - 380, y: player.y - 120, health: 40 });
    state.structures.push({ kind: 'trap', x: player.x + 200, y: player.y + 160, health: 30 });
    chopNearbyTrees(state, 3);
    placeSlime(state, 320, -60);
    state.craftOpen = true;
    state.toasts = [];
    state.hintStage = 2;
    return 'play';
  }
  if (name === 'end') {
    world.day = 4;
    world.time = DAY.lengthSeconds * 0.8;
    player.health = 0;
    player.hunger = 12;
    player.stamina = 20;
    state.kills = 11;
    state.crafted = 7;
    state.gathered = 68;
    state.score = 68 * 2 + 11 * 15 + 7 * 10;
    state.deathCause = 'Slain by a shadow wolf on Night 4';
    state.bestDays = 4;
    state.toasts = [];
    return 'over';
  }
  // The default scene is a bright midday in the clearing, on Day 2, with a
  // campfire, a wall and a trap already built and a torch in hand.
  world.day = 2;
  world.time = DAY.lengthSeconds * 0.25;
  world.raining = false;
  player.health = 88;
  player.hunger = 76;
  player.stamina = 95;
  player.hasAxe = true;
  player.hasTorch = true;
  state.inventory.wood = 14;
  state.inventory.stone = 10;
  state.inventory.berry = 6;
  state.inventory.fibre = 8;
  state.inventory.meat = 2;
  state.score = 210;
  state.gathered = 58;
  state.kills = 3;
  state.crafted = 3;
  placeCampfireNear(state, 130, 80);
  state.structures.push({ kind: 'wall', x: player.x + 220, y: player.y - 70, health: 40 });
  state.structures.push({ kind: 'trap', x: player.x + 70, y: player.y + 150, health: 30 });
  chopNearbyTrees(state, 3);
  placeSlime(state, 330, -120);
  addGatherLabel(state);
  state.toasts = [{ text: 'Gather wood and stone before nightfall', life: 5 }];
  state.hintStage = 2;
  return 'play';
}
