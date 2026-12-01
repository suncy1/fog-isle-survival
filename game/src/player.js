// The survivor: movement, gathering, fighting and hunger.
// Gathering is a short channelled action — stand by a tree, rock, berry bush
// or fibre plant and hold the click (or press E) until it gives up its yield.
import { PLAYER, WORLD } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y,
    hp: PLAYER.maxHp,
    hunger: PLAYER.maxHunger,
    facing: 0, // aim angle, radians
    moving: false,
    hasSpear: false,
    hasTorch: false,
    hasArmor: false,
    attackCooldown: 0,
    gatherProgress: 0,
    gatherTarget: null,
    dashCooldown: 0,
    invulnerable: 0,
    swing: 0, // attack swing animation 0..1
    walkPhase: 0,
  };
}

export function nearestNode(player, nodes, kind) {
  let best = null;
  let bestD = Infinity;
  for (const n of nodes) {
    if (n.hp <= 0) continue;
    if (kind && n.kind !== kind) continue;
    const d = Math.hypot(n.x - player.x, n.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best ? { node: best, dist: bestD } : null;
}

export function movePlayer(player, vec, dt, dashing) {
  const speed = dashing ? PLAYER.dashSpeed : PLAYER.speed;
  player.x = Math.max(24, Math.min(WORLD.width - 24, player.x + vec.x * speed * dt));
  player.y = Math.max(24, Math.min(WORLD.height - 24, player.y + vec.y * speed * dt));
  player.moving = vec.x !== 0 || vec.y !== 0;
  if (player.moving) player.walkPhase += dt * 11;
}

export function updatePlayerTimers(player, dt) {
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.swing = Math.max(0, player.swing - dt * 3.2);
}

export function drainHunger(player, dt, night) {
  const rate = night ? PLAYER.hungerPerSecond + PLAYER.nightHungerPerSecond : PLAYER.hungerPerSecond;
  player.hunger = Math.max(0, player.hunger - rate * dt);
  if (player.hunger <= 0) player.hp = Math.max(0, player.hp - 2.2 * dt);
}

/** Swing at what the mouse points at. Returns the creature hit, if any. */
export function attackSwing(state, aimX, aimY) {
  const p = state.player;
  if (p.attackCooldown > 0) return null;
  p.attackCooldown = PLAYER.attackCooldown;
  p.swing = 1;
  p.facing = Math.atan2(aimY - p.y, aimX - p.x);
  const dmg = p.hasSpear ? PLAYER.spearDamage : PLAYER.fistDamage;
  let hit = null;
  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > PLAYER.attackRange + c.radius) continue;
    const ang = Math.atan2(c.y - p.y, c.x - p.x);
    let diff = Math.abs(ang - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < PLAYER.attackArc) {
      c.hp -= dmg;
      c.flash = 0.18;
      c.kx = Math.cos(ang) * 130;
      c.ky = Math.sin(ang) * 130;
      hit = c;
      break;
    }
  }
  return hit;
}

/** Channel gathering on the nearest node in range. Returns the node when it breaks. */
export function gatherTick(state, dt) {
  const p = state.player;
  const found = nearestNode(p, state.nodes);
  if (!found || found.dist > PLAYER.gatherRange) {
    p.gatherProgress = 0;
    p.gatherTarget = null;
    return null;
  }
  const node = found.node;
  p.gatherTarget = node;
  p.gatherProgress += dt / PLAYER.gatherTime;
  p.facing = Math.atan2(node.y - p.y, node.x - p.x);
  if (p.gatherProgress >= 1) {
    p.gatherProgress = 0;
    p.gatherTarget = null;
    node.hp -= 1;
    const yields = { tree: 'wood', rock: 'stone', berry: 'berry', fiber: 'fiber' };
    const item = yields[node.kind];
    state.inv[item] += node.kind === 'berry' ? 2 : 1;
    state.gathered += 1;
    if (node.hp <= 0) {
      state.inv[item] += 1; // bonus when the node is fully cleared
      state.floaters.push({ x: node.x, y: node.y - 20, text: `+${node.kind === 'berry' ? 3 : 2} ${item}`, t: 1 });
    }
    return node;
  }
  return null;
}
