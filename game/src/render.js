// All canvas drawing: the island, the forager, the wolves and slimes, the
// campfire glow, the night overlay with its pools of light, and the rain.
// Nothing here changes game state; it only reads it.
import { COLORS, PLAYER, STRUCTURES } from './config.js';
import { daylight, isNight } from './world.js';

let lightCanvas = null;

/** Draw a circle. */
function circle(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw a filled polygon from [x, y] points. */
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, state, camera) {
  ctx.fillStyle = COLORS.grassLight;
  ctx.fillRect(0, 0, state.view.width, state.view.height);
  for (const patch of state.world.groundPatches) {
    const x = patch.x - camera.x;
    const y = patch.y - camera.y;
    if (x < -patch.radius || x > state.view.width + patch.radius) continue;
    if (y < -patch.radius || y > state.view.height + patch.radius) continue;
    circle(ctx, x, y, patch.radius, patch.color);
  }
  const pond = state.world.pond;
  circle(ctx, pond.x - camera.x, pond.y - camera.y, pond.radius, COLORS.pondDeep);
  circle(ctx, pond.x - camera.x, pond.y - camera.y, pond.radius - 12, COLORS.pond);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - camera.x, pond.y - camera.y, pond.radius * 0.55, pond.radius * 0.3, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  for (const decor of state.world.decor) {
    const x = decor.x - camera.x;
    const y = decor.y - camera.y;
    if (x < -20 || x > state.view.width + 20 || y < -20 || y > state.view.height + 20) continue;
    if (decor.kind === 'tuft') {
      ctx.strokeStyle = COLORS.grassDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x - 6, y - decor.size);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - decor.size - 2);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 6, y - decor.size);
      ctx.stroke();
    } else if (decor.kind === 'flower') {
      const petals = ['#e8a0b4', '#f2d06b', '#ffffff', '#c9a0e8'][decor.hue];
      circle(ctx, x, y, 3, petals);
      circle(ctx, x, y, 1.5, '#e8b13c');
    } else if (decor.kind === 'dirt') {
      ctx.fillStyle = 'rgba(122, 94, 60, 0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y, decor.size, decor.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      circle(ctx, x, y, decor.size * 0.4, '#9a9aa2');
      circle(ctx, x + 3, y + 2, decor.size * 0.3, '#7f7f88');
    }
  }
}

function drawTree(ctx, node, x, y) {
  if (node.amount <= 0) {
    circle(ctx, x, y, 12, COLORS.treeTrunk);
    circle(ctx, x, y, 8, '#8a6b48');
    return;
  }
  ctx.fillStyle = COLORS.treeTrunk;
  ctx.fillRect(x - 4, y - 6, 8, 16);
  circle(ctx, x, y - 26, 20, COLORS.treeLeafDark);
  circle(ctx, x - 12, y - 14, 15, COLORS.treeLeaf);
  circle(ctx, x + 12, y - 14, 15, COLORS.treeLeafLight);
  circle(ctx, x, y - 34, 14, COLORS.treeLeafLight);
}

function drawRock(ctx, node, x, y) {
  const size = node.amount <= 0 ? 10 : 17;
  polygon(ctx, [[x - size, y + 8], [x - size * 0.7, y - size * 0.8], [x + size * 0.5, y - size], [x + size, y + 2], [x + size * 0.6, y + 9]], COLORS.rock);
  polygon(ctx, [[x - size * 0.5, y - size * 0.5], [x + size * 0.4, y - size * 0.7], [x + size * 0.5, y], [x - size * 0.3, y + 2]], COLORS.rockDark);
}

function drawBush(ctx, node, x, y) {
  circle(ctx, x - 9, y - 4, 11, COLORS.bushLeaf);
  circle(ctx, x + 9, y - 4, 11, COLORS.bushLeaf);
  circle(ctx, x, y - 10, 12, '#568c46');
  if (node.amount > 0) {
    for (let i = 0; i < node.amount; i += 1) {
      const angle = node.wobble + (i * Math.PI * 2) / 3;
      circle(ctx, x + Math.cos(angle) * 9, y - 6 + Math.sin(angle) * 5, 3.5, COLORS.berry);
    }
  }
}

function drawGrassNode(ctx, node, x, y) {
  ctx.strokeStyle = node.amount > 0 ? COLORS.fibre : '#8a9a58';
  ctx.lineWidth = 2;
  const height = node.amount > 0 ? 16 : 7;
  ctx.beginPath();
  for (let i = -2; i <= 2; i += 1) {
    ctx.moveTo(x + i * 4, y);
    ctx.lineTo(x + i * 5, y - height - Math.abs(i));
  }
  ctx.stroke();
}

function drawCampfire(ctx, structure, x, y, elapsed) {
  circle(ctx, x, y, 20, COLORS.rockDark);
  circle(ctx, x, y, 15, COLORS.rock);
  ctx.strokeStyle = '#5d4126';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 4);
  ctx.lineTo(x + 9, y + 4);
  ctx.moveTo(x + 9, y - 4);
  ctx.lineTo(x - 9, y + 4);
  ctx.stroke();
  const flicker = Math.sin(elapsed * 9 + x) * 3 + Math.sin(elapsed * 13) * 2;
  polygon(ctx, [[x - 9, y - 2], [x, y - 24 - flicker], [x + 9, y - 2]], COLORS.fire);
  polygon(ctx, [[x - 5, y - 2], [x, y - 16 - flicker * 0.6], [x + 5, y - 2]], COLORS.fireCore);
}

function drawWall(ctx, structure, x, y) {
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(x - 18, y - 14, 36, 26);
  ctx.strokeStyle = '#5d4126';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 12, y - 14);
    ctx.lineTo(x + i * 12, y + 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6b48';
  ctx.fillRect(x - 20, y - 16, 40, 5);
}

function drawPlayer(ctx, player, x, y, elapsed) {
  const bob = player.moving ? Math.sin(elapsed * 11) * 2 : 0;
  if (player.swinging) {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER.swingRange - 12, player.angle - 0.95, player.angle + 0.95);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  polygon(ctx, [[x, y - 16 + bob], [x - 13, y + 12 + bob], [x + 13, y + 12 + bob]], COLORS.playerCloak);
  circle(ctx, x, y - 12 + bob, 10, COLORS.playerHood);
  circle(ctx, x + Math.cos(player.angle) * 3, y - 11 + bob + Math.sin(player.angle) * 3, 6, COLORS.playerSkin);
  ctx.fillStyle = COLORS.playerCloakDark;
  ctx.fillRect(x - 12, y + 2 + bob, 8, 7);
  if (player.hasAxe) {
    const ax = x + Math.cos(player.angle) * 20;
    const ay = y + Math.sin(player.angle) * 20 + bob;
    ctx.strokeStyle = '#6d4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(player.angle) * 10, y + Math.sin(player.angle) * 10);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    polygon(ctx, [[ax, ay - 6], [ax + 8, ay], [ax, ay + 6]], '#b9bcc4');
  }
  if (player.hasTorch) {
    circle(ctx, x - 14, y - 18 + bob, 4, COLORS.fireCore);
  }
}

function drawTrap(ctx, structure, x, y) {
  circle(ctx, x, y, 15, '#5d4126');
  circle(ctx, x, y, 12, '#3d2b18');
  ctx.fillStyle = '#d8d8de';
  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const bx = x + Math.cos(angle) * 9;
    const by = y + Math.sin(angle) * 9;
    const tx = x + Math.cos(angle) * 3;
    const ty = y + Math.sin(angle) * 3;
    polygon(ctx, [[bx - 2.5, by], [bx + 2.5, by], [tx, ty]], '#d8d8de');
  }
  circle(ctx, x, y, 3, '#8d8d94');
}

function drawWolf(ctx, wolf, x, y, elapsed) {
  const winding = wolf.mode === 'windup';
  const flash = wolf.flash > 0;
  const body = winding ? '#ff5a3c' : flash ? '#ff8a7a' : COLORS.wolf;
  const wobble = Math.sin(elapsed * 8 + wolf.wobble) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const hx = Math.cos(wolf.angle);
  const hy = Math.sin(wolf.angle);
  const px = -hy;
  const py = hx;
  // Tail, wagging behind the body.
  const tailWag = Math.sin(elapsed * 6 + wolf.wobble) * 4;
  polygon(ctx, [
    [x - hx * 14 + px * 4, y - hy * 14 + py * 4],
    [x - hx * 30 + px * 6 + tailWag * px, y - hy * 30 + py * 6 + tailWag * py],
    [x - hx * 14 - px * 4, y - hy * 14 - py * 4],
  ], COLORS.wolfDark);
  // Body, with a pale back highlight so the shape reads at night.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y + wobble * 0.4, 18, 11, wolf.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(x - hx * 2, y - 3 + wobble * 0.4, 12, 5, wolf.angle, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears and snout.
  const headX = x + hx * 16;
  const headY = y + hy * 16;
  circle(ctx, headX, headY, 10, body);
  for (const side of [-1, 1]) {
    polygon(ctx, [
      [headX + px * side * 4 - hx * 3, headY + py * side * 4 - hy * 3],
      [headX + px * side * 11 - hx * 7, headY + py * side * 11 - hy * 7],
      [headX + px * side * 8 + hx * 2, headY + py * side * 8 + hy * 2],
    ], body);
  }
  polygon(ctx, [
    [headX + px * 5, headY + py * 5],
    [headX + hx * 12, headY + hy * 12],
    [headX - px * 5, headY - py * 5],
  ], body);
  // Glowing eyes, each with a soft halo; they flare while winding up.
  const eyeX = headX + hx * 4;
  const eyeY = headY + hy * 4;
  for (const side of [-1, 1]) {
    const ex = eyeX + px * side * 4;
    const ey = eyeY + py * side * 4;
    const halo = ctx.createRadialGradient(ex, ey, 0, ex, ey, winding ? 9 : 6);
    halo.addColorStop(0, 'rgba(255, 179, 71, 0.9)');
    halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ex, ey, winding ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, ex, ey, winding ? 2.8 : 2.2, COLORS.wolfEye);
  }
  // The lunge telegraph: a pulsing red ring while the wolf winds up.
  if (winding) {
    ctx.strokeStyle = 'rgba(255, 80, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 26 + Math.sin(elapsed * 18) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSlime(ctx, slime, x, y, elapsed) {
  const squash = 1 + Math.sin(slime.hop * 6) * 0.12;
  const flash = slime.flash > 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 11, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ff8a7a' : COLORS.slime;
  ctx.beginPath();
  ctx.ellipse(x, y, 15, 12 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.slimeDark;
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x - 5, y - 3, 2.5, '#1c2b12');
  circle(ctx, x + 5, y - 3, 2.5, '#1c2b12');
}

function drawNight(ctx, state, camera) {
  const light = daylight(state.world);
  const darkness = Math.max(0, 1 - light);
  if (darkness <= 0.02) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
  }
  if (lightCanvas.width !== state.view.width || lightCanvas.height !== state.view.height) {
    lightCanvas.width = state.view.width;
    lightCanvas.height = state.view.height;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, state.view.width, state.view.height);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(10, 16, 38, ${0.82 * darkness})`;
  lctx.fillRect(0, 0, state.view.width, state.view.height);
  lctx.globalCompositeOperation = 'destination-out';
  const flicker = Math.sin(state.elapsed * 7) * 6;
  const holes = [];
  const playerRadius = state.player.hasTorch ? 170 : 120;
  holes.push({ x: state.player.x - camera.x, y: state.player.y - camera.y, r: playerRadius });
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    holes.push({
      x: structure.x - camera.x,
      y: structure.y - camera.y,
      r: STRUCTURES.campfire.lightRadius + flicker,
    });
  }
  for (const hole of holes) {
    const gradient = lctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gradient;
    lctx.beginPath();
    lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.drawImage(lightCanvas, 0, 0);
}

function drawStars(ctx, state) {
  const darkness = Math.max(0, 1 - daylight(state.world));
  if (darkness < 0.3) return;
  const rngSeed = state.world.rainSeed;
  let seed = rngSeed;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  ctx.fillStyle = `rgba(255, 255, 230, ${0.8 * darkness})`;
  for (let i = 0; i < 70; i += 1) {
    const x = next() * state.view.width;
    const y = next() * state.view.height * 0.7;
    const size = next() < 0.85 ? 1 : 2;
    ctx.fillRect(x, y, size, size);
  }
}

function drawRain(ctx, state) {
  if (!state.world.raining) return;
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  let seed = state.world.rainSeed + Math.floor(state.elapsed * 30);
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 60; i += 1) {
    const x = next() * (state.view.width + 40) - 20;
    const y = (next() * state.view.height + state.elapsed * 500) % state.view.height;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

/** Draw the whole world for one frame. */
export function renderWorld(ctx, state) {
  const { camera } = state;
  drawGround(ctx, state, camera);
  if (isNight(state.world)) drawStars(ctx, state);
  const drawables = [];
  for (const node of state.world.nodes) {
    const x = node.x - camera.x;
    const y = node.y - camera.y;
    if (x < -50 || x > state.view.width + 50 || y < -60 || y > state.view.height + 50) continue;
    drawables.push({ y: node.y, draw: () => {
      if (node.kind === 'tree') drawTree(ctx, node, x, y);
      else if (node.kind === 'rock') drawRock(ctx, node, x, y);
      else if (node.kind === 'bush') drawBush(ctx, node, x, y);
      else drawGrassNode(ctx, node, x, y);
    } });
  }
  for (const structure of state.structures) {
    const x = structure.x - camera.x;
    const y = structure.y - camera.y;
    drawables.push({ y: structure.y, draw: () => {
      if (structure.kind === 'campfire') drawCampfire(ctx, structure, x, y, state.elapsed);
      else if (structure.kind === 'trap') drawTrap(ctx, structure, x, y);
      else drawWall(ctx, structure, x, y);
    } });
  }
  for (const enemy of state.enemies) {
    const x = enemy.x - camera.x;
    const y = enemy.y - camera.y;
    drawables.push({ y: enemy.y, draw: () => {
      if (enemy.kind === 'wolf') drawWolf(ctx, enemy, x, y, state.elapsed);
      else drawSlime(ctx, enemy, x, y, state.elapsed);
    } });
  }
  drawables.push({ y: state.player.y + 1, draw: () => drawPlayer(ctx, state.player, state.player.x - camera.x, state.player.y - camera.y, state.elapsed) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    circle(ctx, particle.x - camera.x, particle.y - camera.y, particle.size, particle.color);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const label of state.labels) {
    ctx.globalAlpha = Math.max(0, label.life / label.maxLife);
    ctx.fillStyle = label.color;
    ctx.fillText(label.text, label.x - camera.x, label.y - camera.y);
  }
  ctx.globalAlpha = 1;
  drawNight(ctx, state, camera);
  drawRain(ctx, state);
}
