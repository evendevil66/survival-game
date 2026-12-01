// The island: terrain generation, resource nodes and their regrowth, the
// day/night clock and the weather. Everything here is a pure function of the
// seed, so the same seed always grows the same island.
import { COLORS, DAY, NODES, WORLD } from './config.js';
import { makeRng, range, rangeInt, smoothstep } from './random.js';

const SPAWN = { x: WORLD.width / 2, y: WORLD.height / 2 };

/** A patch of ground colour so the clearing reads as one meadow, not flat paint. */
function makeGroundPatches(rng) {
  const patches = [];
  for (let i = 0; i < 72; i += 1) {
    patches.push({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 0, WORLD.height),
      radius: range(rng, 60, 190),
      color: rng() < 0.5 ? COLORS.grassDark : COLORS.grassDry,
    });
  }
  return patches;
}

/** Scattered tufts, flowers, dirt patches and pebbles: decoration only, never gathered. */
function makeDecor(rng, pond) {
  const decor = [];
  for (let i = 0; i < 400; i += 1) {
    const x = range(rng, 30, WORLD.width - 30);
    const y = range(rng, 30, WORLD.height - 30);
    if (Math.hypot(x - pond.x, y - pond.y) < pond.radius + 30) continue;
    if (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 90) continue;
    const roll = rng();
    const kind = roll < 0.45 ? 'tuft' : roll < 0.68 ? 'flower' : roll < 0.85 ? 'dirt' : 'pebble';
    decor.push({
      kind,
      x,
      y,
      size: kind === 'dirt' ? range(rng, 10, 26) : range(rng, 4, 9),
      hue: rangeInt(rng, 0, 3),
    });
  }
  return decor;
}

/** Place `count` nodes of one kind, kept apart and clear of the spawn and pond. */
function scatterNodes(rng, def, pond) {
  const nodes = [];
  let guard = 0;
  while (nodes.length < def.count && guard < def.count * 40) {
    guard += 1;
    const x = range(rng, 60, WORLD.width - 60);
    const y = range(rng, 60, WORLD.height - 60);
    if (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 130) continue;
    if (Math.hypot(x - pond.x, y - pond.y) < pond.radius + def.radius + 10) continue;
    let crowded = false;
    for (const other of nodes) {
      if (Math.hypot(x - other.x, y - other.y) < def.radius * 2 + 26) {
        crowded = true;
        break;
      }
    }
    if (crowded) continue;
    nodes.push({
      kind: def.kind,
      yield: def.yield,
      x,
      y,
      radius: def.radius,
      amount: def.amount,
      maxAmount: def.amount,
      regrowSeconds: def.regrowSeconds,
      regrowTimer: 0,
      wobble: range(rng, 0, Math.PI * 2),
    });
  }
  return nodes;
}

/** Build a fresh world from a seed. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const pond = {
    x: range(rng, 420, WORLD.width - 420),
    y: range(rng, 380, WORLD.height - 380),
    radius: range(rng, 120, 170),
  };
  const nodes = [
    ...scatterNodes(rng, NODES.tree, pond),
    ...scatterNodes(rng, NODES.rock, pond),
    ...scatterNodes(rng, NODES.bush, pond),
    ...scatterNodes(rng, NODES.grass, pond),
  ];
  return {
    seed,
    pond,
    groundPatches: makeGroundPatches(rng),
    decor: makeDecor(rng, pond),
    nodes,
    day: 1,
    // Seconds into the current day; 0 is dawn.
    time: 0,
    // Rain comes and goes on its own slow schedule.
    weatherTimer: range(rng, 25, 60),
    raining: false,
    rainDrops: [],
    rainSeed: rangeInt(rng, 1, 99999),
  };
}

/** Fraction of the day elapsed, 0 at dawn and 1 at the next dawn. */
export function dayFraction(world) {
  return world.time / DAY.lengthSeconds;
}

/** True while the sun is down. */
export function isNight(world) {
  const fraction = dayFraction(world);
  return fraction >= DAY.nightStart || fraction < 0.005;
}

/**
 * Daylight from 0 (deep night) to 1 (midday), eased through dawn and dusk.
 * The sky tint, the darkness overlay and the spawn rules all read this.
 */
export function daylight(world) {
  const fraction = dayFraction(world);
  if (fraction < DAY.dawnEnd) return smoothstep(0, DAY.dawnEnd, fraction) * 0.85;
  if (fraction < DAY.dayEnd) return 0.85 + smoothstep(DAY.dawnEnd, DAY.dayEnd, fraction) * 0.15;
  if (fraction < DAY.duskEnd) return 1 - smoothstep(DAY.dayEnd, DAY.duskEnd, fraction) * 0.9;
  return 0.1;
}

/** Advance the clock, regrow depleted nodes and roll the weather. */
export function updateWorld(world, dt, rng) {
  world.time += dt;
  if (world.time >= DAY.lengthSeconds) {
    world.time -= DAY.lengthSeconds;
    world.day += 1;
  }
  for (const node of world.nodes) {
    if (node.amount < node.maxAmount) {
      node.regrowTimer += dt;
      if (node.regrowTimer >= node.regrowSeconds) {
        node.amount = Math.min(node.maxAmount, node.amount + 1);
        node.regrowTimer = 0;
      }
    }
  }
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    world.raining = !world.raining;
    world.weatherTimer = world.raining ? range(rng, 18, 40) : range(rng, 30, 80);
  }
}

/** The nearest living node of any kind within reach of a point, if one is there. */
export function nearestNode(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    const distance = Math.hypot(node.x - x, node.y - y) - node.radius;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = node;
    }
  }
  return best;
}

/** True when a point is inside the pond (no building, no walking there). */
export function inPond(world, x, y, margin) {
  return Math.hypot(x - world.pond.x, y - world.pond.y) < world.pond.radius + margin;
}

/** The spawn clearing at the island's centre. */
export function spawnPoint() {
  return { x: SPAWN.x, y: SPAWN.y };
}
