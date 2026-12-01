// Emberwild tuning: every number the game balances on lives here, so a
// balance change never means hunting through the other modules.
export const WORLD = {
  width: 2600,
  height: 1900,
  seedDefault: 20261201,
};

export const DAY = {
  // One full game day, in seconds: dawn, day, dusk, then a long night.
  lengthSeconds: 180,
  dawnEnd: 0.08,
  dayEnd: 0.5,
  duskEnd: 0.6,
  nightStart: 0.6,
};

export const PLAYER = {
  radius: 16,
  walkSpeed: 175,
  sprintSpeed: 265,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  swingRange: 78,
  swingArc: 1.9,
  swingCooldown: 0.45,
  axeSwingCooldown: 0.3,
  swingDamage: 1,
  axeSwingDamage: 2,
  hungerDrainPerSecond: 0.42,
  sprintHungerMultiplier: 2.4,
  staminaDrainPerSecond: 26,
  staminaRegenPerSecond: 18,
  starveDamagePerSecond: 2.5,
  campfireRegenPerSecond: 2.5,
};

export const NODES = {
  tree: { kind: 'tree', yield: 'wood', amount: 4, regrowSeconds: 50, radius: 22, count: 120 },
  rock: { kind: 'rock', yield: 'stone', amount: 3, regrowSeconds: 70, radius: 20, count: 52 },
  bush: { kind: 'bush', yield: 'berry', amount: 3, regrowSeconds: 45, radius: 18, count: 44 },
  grass: { kind: 'grass', yield: 'fibre', amount: 2, regrowSeconds: 30, radius: 12, count: 180 },
};

export const ENEMIES = {
  wolf: { kind: 'wolf', health: 3, speed: 118, lungeSpeed: 330, damage: 9, radius: 17, nightCap: 6, spawnEverySeconds: 7 },
  slime: { kind: 'slime', health: 2, speed: 52, damage: 5, radius: 15, dayCap: 3, spawnEverySeconds: 14 },
};

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, hint: 'Light that scares wolves; heals you nearby' },
  { id: 'torch', name: 'Torch', cost: { wood: 2, fibre: 2 }, hint: 'Portable light you carry at night' },
  { id: 'axe', name: 'Stone Axe', cost: { wood: 3, stone: 2 }, hint: 'Chop faster, hit harder' },
  { id: 'wall', name: 'Wooden Wall', cost: { wood: 4 }, hint: 'Blocks wolves; place it in their path' },
  { id: 'bandage', name: 'Bandage', cost: { fibre: 2, berry: 2 }, hint: 'Heals 30 health right away' },
  { id: 'trap', name: 'Spike Trap', cost: { wood: 3, stone: 2 }, hint: 'Wolves that step on it take 2 damage' },
  { id: 'cook', name: 'Cooked Meat', cost: { meat: 1 }, hint: 'Cook meat at a campfire; restores 40 hunger and 15 health' },
];

export const STRUCTURES = {
  campfire: { lightRadius: 240, scareRadius: 210, radius: 20, health: 60 },
  wall: { radius: 18, health: 40 },
  trap: { radius: 20, health: 30, damage: 2 },
};

export const SCORE = {
  perDay: 100,
  perGather: 2,
  perKill: 15,
  perCraft: 10,
};

export const VIEW = {
  width: 1280,
  height: 800,
};

// Palette: one flat, warm set of colours shared by the world and the HUD.
export const COLORS = {
  grassLight: '#7fae56',
  grassDark: '#6b9a48',
  grassDry: '#a8b25e',
  dirt: '#8a6b48',
  dirtDark: '#77593c',
  pond: '#4f8fa8',
  pondDeep: '#3d7389',
  treeTrunk: '#6d4a2f',
  treeLeaf: '#3f7a34',
  treeLeafLight: '#4f8f3e',
  treeLeafDark: '#356b2b',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f5e',
  bushLeaf: '#4a7d3a',
  fibre: '#c9b458',
  playerCloak: '#4a6b8a',
  playerCloakDark: '#3a556e',
  playerHood: '#5d7f9e',
  playerSkin: '#e8c39a',
  wolf: '#464652',
  wolfDark: '#33333d',
  wolfEye: '#ffb347',
  slime: '#7ec850',
  slimeDark: '#5da83a',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  night: '#0d1526',
  hudPanel: 'rgba(20, 28, 20, 0.72)',
  hudBorder: 'rgba(255, 235, 190, 0.35)',
  hudText: '#f5ecd7',
  hudMuted: '#c9bd9f',
  barHealth: '#e05252',
  barHunger: '#e8a13c',
  barStamina: '#5da8e0',
};
