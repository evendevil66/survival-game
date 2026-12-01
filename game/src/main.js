// Emberwild: the game loop and the state machine (title, playing, paused,
// game over) that wires the modules together. One canvas, one state object,
// no network, no sound files.
import { VIEW, WORLD } from './config.js';
import { makeRng } from './random.js';
import { attachInput, endFrame, keyDown, keyPressed, mouseClicked, mousePosition } from './input.js';
import { createWorld, spawnPoint, updateWorld } from './world.js';
import { campfireRegen, createPlayer, damagePlayer, eatFromInventory, isDead, startSwing, updateAim, updatePlayer } from './player.js';
import { removeDeadEnemies, updateEnemies, updateSpawns } from './enemies.js';
import { resolveSwing, updateEffects } from './gather.js';
import { craftRecipe, recipes } from './craft.js';
import { renderWorld } from './render.js';
import { renderHud } from './hud.js';
import { stageScene } from './staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function readBestDays() {
  try {
    return Number(window.localStorage.getItem('emberwild-best-days') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBestDays(days) {
  try {
    window.localStorage.setItem('emberwild-best-days', String(days));
  } catch {
    // Private mode or a blocked store: the best-days line simply stays hidden.
  }
}

/** The whole game in one object, built from a seed. */
function createState(seed) {
  const world = createWorld(seed);
  const spawn = spawnPoint();
  return {
    screen: 'title',
    seed,
    rng: makeRng(seed * 7919 + 13),
    world,
    player: createPlayer(spawn.x, spawn.y),
    inventory: { wood: 0, stone: 0, berry: 0, fibre: 0, meat: 0, hide: 0 },
    structures: [],
    enemies: [],
    particles: [],
    labels: [],
    toasts: [],
    camera: { x: spawn.x - VIEW.width / 2, y: spawn.y - VIEW.height / 2 },
    elapsed: 0,
    score: 0,
    kills: 0,
    crafted: 0,
    gathered: 0,
    spawnTimer: 4,
    craftOpen: false,
    helpOpen: false,
    selectedSlot: 0,
    bestDays: readBestDays(),
    deathCause: '',
    view: { width: VIEW.width, height: VIEW.height },
    hintStage: 0,
    staged: false,
  };
}

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 100000) + 1;
const state = createState(seed);
const shot = params.get('shot');
if (shot) {
  state.screen = stageScene(state, shot);
  state.staged = true;
}

attachInput(canvas);

/** Keep the canvas at the window size; the HUD lays out for 1280x800. */
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.view.width = window.innerWidth;
  state.view.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

/** Show a hint toast for a few seconds. */
function toast(text, seconds) {
  state.toasts.push({ text, life: seconds || 4 });
  if (state.toasts.length > 3) state.toasts.shift();
}

/** The first-run hints, one at a time as the player gathers. */
function updateHints() {
  if (state.hintStage === 0 && state.gathered >= 1) {
    toast('Wood, stone, berries, fibre — everything is useful', 4);
    state.hintStage = 1;
  } else if (state.hintStage === 1 && state.gathered >= 6) {
    toast('Press C to craft — a campfire before nightfall', 5);
    state.hintStage = 2;
  }
}

/** The camera follows the player and stays inside the island. */
function updateCamera() {
  const targetX = state.player.x - state.view.width / 2;
  const targetY = state.player.y - state.view.height / 2;
  state.camera.x += (targetX - state.camera.x) * 0.12;
  state.camera.y += (targetY - state.camera.y) * 0.12;
  state.camera.x = Math.min(WORLD.width - state.view.width, Math.max(0, state.camera.x));
  state.camera.y = Math.min(WORLD.height - state.view.height, Math.max(0, state.camera.y));
}

/** A craft result the player needs to hear about, as a toast. */
function craftResultToast(result) {
  if (result === 'blocked') toast('No room to build there — step aside', 3);
  else if (result === 'nocamp') toast('Stand by a lit campfire to cook', 3);
  else if (result === null) toast('Not enough resources for that', 3);
}

/** A click on a craft-menu row, or a number key, crafts that recipe. */
function craftMenuClick() {
  const mouse = mousePosition();
  const width = 520;
  const height = 88 + recipes().length * 64;
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  recipes().forEach((recipe, index) => {
    const rowY = y + 84 + index * 64;
    if (mouse.x >= x + 16 && mouse.x <= x + width - 16 && mouse.y >= rowY && mouse.y <= rowY + 54) {
      craftResultToast(craftRecipe(state, recipe.id));
    }
  });
}

function updatePlaying(dt) {
  const { player } = state;
  if (keyPressed('KeyC')) {
    state.craftOpen = !state.craftOpen;
    state.helpOpen = false;
  }
  if (keyPressed('KeyH')) {
    state.helpOpen = !state.helpOpen;
    state.craftOpen = false;
  }
  if (keyPressed('KeyP', 'Escape')) {
    state.screen = 'pause';
    state.craftOpen = false;
    state.helpOpen = false;
    return;
  }
  if (state.craftOpen) {
    // The menu pauses the world, but the player can still re-aim so a
    // second structure lands somewhere new instead of on the first.
    updateAim(player, state.camera);
    if (mouseClicked()) craftMenuClick();
    for (let i = 0; i < recipes().length; i += 1) {
      if (keyPressed(`Digit${i + 1}`)) {
        craftResultToast(craftRecipe(state, recipes()[i].id));
      }
    }
    return;
  }
  if (state.helpOpen) return;
  updateWorld(state.world, dt, state.rng);
  updatePlayer(player, state.world, state.structures, state.camera, dt);
  if (isDead(player)) {
    if (player.hunger <= 0 && !state.deathCause) state.deathCause = 'Starved with an empty belly';
    endGame();
    return;
  }
  campfireRegen(player, state.structures, dt);
  if (mouseClicked() || keyPressed('Space')) {
    if (startSwing(player)) resolveSwing(state);
  }
  updateSpawns(state, dt);
  updateEnemies(state, dt, (damage, kind) => {
    const died = damagePlayer(player, damage);
    state.particles.push({
      x: player.x, y: player.y, vx: 0, vy: -40, life: 0.4, maxLife: 0.4, size: 4, color: '#ff6b5e',
    });
    if (died) {
      if (!state.deathCause) state.deathCause = kind === 'wolf' ? 'Slain by a shadow wolf' : 'Slain by a slime';
      endGame();
    }
  });
  if (state.screen !== 'play') return;
  removeDeadEnemies(state);
  updateEffects(state, dt);
  updateCamera();
  updateHints();
  for (let i = 0; i < 6; i += 1) {
    if (keyPressed(`Digit${i + 1}`)) state.selectedSlot = i;
  }
  if (keyPressed('KeyE')) {
    const slots = ['wood', 'stone', 'berry', 'fibre', 'meat', 'hide'];
    const item = slots[state.selectedSlot];
    if (eatFromInventory(player, state.inventory, item)) {
      toast(item === 'berry' ? 'Ate berries — hunger restored' : 'Ate meat — hunger restored', 2.5);
    }
  }
  for (const toastItem of state.toasts) toastItem.life -= dt;
  state.toasts = state.toasts.filter((toastItem) => toastItem.life > 0);
  if (isDead(player)) {
    if (player.hunger <= 0 && !state.deathCause) state.deathCause = 'Starved with an empty belly';
    endGame();
  }
}

/** The run is over: record the best days and show the ending screen. */
function endGame() {
  if (!state.deathCause) state.deathCause = 'The wild claims another';
  state.screen = 'over';
  if (state.world.day > state.bestDays) {
    state.bestDays = state.world.day;
    saveBestDays(state.world.day);
  }
}

/** Start a fresh run from the title screen. */
function restart() {
  const fresh = createState(Math.floor(Math.random() * 100000) + 1);
  fresh.bestDays = state.bestDays;
  Object.assign(state, fresh);
  state.screen = 'play';
  toast('Gather wood and stone before nightfall', 5);
}

let lastTime = performance.now();

/** One frame: update the state machine, draw the world and the HUD. */
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.elapsed += dt;
  if (state.screen === 'title') {
    if (mouseClicked() || keyPressed('Enter', 'Space')) {
      state.screen = 'play';
      toast('Gather wood and stone before nightfall', 5);
    }
  } else if (state.screen === 'play') {
    updatePlaying(dt);
  } else if (state.screen === 'pause') {
    if (keyPressed('KeyP', 'Escape')) state.screen = 'play';
  } else if (state.screen === 'over') {
    if (keyPressed('KeyR') || mouseClicked()) restart();
  }
  ctx.clearRect(0, 0, state.view.width, state.view.height);
  if (state.screen !== 'title') renderWorld(ctx, state);
  renderHud(ctx, state);
  endFrame();
  requestAnimationFrame(frame);
}

// A small hook for automated play-testing: the page's own state, read-only
// except for the helpers that force time of day and damage for verification.
window.__ember = {
  state,
  damage: (amount) => damagePlayer(state.player, amount),
  setNight: () => { state.world.time = 0.78 * 180; },
  setDay: () => { state.world.time = 0.25 * 180; },
  give: (item, count) => { state.inventory[item] = (state.inventory[item] || 0) + count; },
};
requestAnimationFrame(frame);
