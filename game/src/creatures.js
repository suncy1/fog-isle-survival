// Mist Stalkers and wisps: the night threat.
// Stalkers drift in from the fog at night and hunt the survivor; they slow
// and hesitate inside a campfire's light, and spikes hurt them. Wisps are
// fast, weak, and drift in even at dusk. Killing a stalker drops an ember,
// which the survivor can trade for rest — or just keep score with.
import { CREATURE, WORLD } from './config.js';

export function createCreature(kind, x, y) {
  const base = {
    kind,
    x, y,
    kx: 0, ky: 0,
    flash: 0,
    attackCooldown: 0,
    wobble: Math.random() * Math.PI * 2,
  };
  if (kind === 'stalker') {
    return { ...base, hp: CREATURE.stalkerHp, radius: CREATURE.stalkerRadius, speed: CREATURE.stalkerSpeed };
  }
  if (kind === 'hound') {
    return { ...base, hp: CREATURE.houndHp, radius: CREATURE.houndRadius, speed: CREATURE.houndSpeed };
  }
  return { ...base, hp: CREATURE.wispHp, radius: 15, speed: CREATURE.wispSpeed };
}

export function spawnEdgeCreature(state, kind) {
  // Appear just outside the camera view, from the fog, so the player sees
  // them arrive instead of popping in on top of them.
  const cam = state.camera;
  const side = Math.floor(state.random() * 4);
  const m = 60;
  let x;
  let y;
  if (side === 0) { x = cam.x - m; y = cam.y + state.random() * 720; }
  else if (side === 1) { x = cam.x + 1280 + m; y = cam.y + state.random() * 720; }
  else if (side === 2) { x = cam.x + state.random() * 1280; y = cam.y - m; }
  else { x = cam.x + state.random() * 1280; y = cam.y + 720 + m; }
  x = Math.max(30, Math.min(WORLD.width - 30, x));
  y = Math.max(30, Math.min(WORLD.height - 30, y));
  state.creatures.push(createCreature(kind, x, y));
}

function inFirelight(state, x, y) {
  for (const b of state.builds) {
    if (b.kind === 'campfire' && Math.hypot(b.x - x, b.y - y) < 170) return true;
    if (b.kind === 'beacon' && Math.hypot(b.x - x, b.y - y) < 260) return true;
  }
  return false;
}

/** One creature's step: chase, hesitate in firelight, bite, bleed on spikes. */
export function updateCreature(state, c, dt, night) {
  const p = state.player;
  c.flash = Math.max(0, c.flash - dt);
  c.attackCooldown = Math.max(0, c.attackCooldown - dt);
  c.wobble += dt * 2.4;
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const dist = Math.hypot(dx, dy) || 1;
  const lit = inFirelight(state, c.x, c.y);
  let speed = c.speed * (night && c.kind === 'stalker' ? 1.25 : 1);
  if (lit) speed *= 0.45; // firelight makes them hesitate
  const wob = Math.sin(c.wobble) * 0.35;
  const nx = dx / dist;
  const ny = dy / dist;
  c.x += (nx + -ny * wob * 0.4) * speed * dt + c.kx * dt;
  c.y += (ny + nx * wob * 0.4) * speed * dt + c.ky * dt;
  c.kx *= 0.82;
  c.ky *= 0.82;
  c.x = Math.max(20, Math.min(WORLD.width - 20, c.x));
  c.y = Math.max(20, Math.min(WORLD.height - 20, c.y));

  // Spikes: standing on one hurts.
  for (const b of state.builds) {
    if (b.kind !== 'spike' || b.hp <= 0) continue;
    if (Math.hypot(b.x - c.x, b.y - c.y) < 42) {
      c.hp -= 26 * dt;
      c.flash = Math.max(c.flash, 0.08);
      b.hp -= 6 * dt;
    }
  }

  // Bite when close.
  if (dist < c.radius + 20 && c.attackCooldown <= 0 && p.invulnerable <= 0) {
    let dmg = c.kind === 'stalker' ? CREATURE.stalkerDamage : c.kind === 'hound' ? CREATURE.houndDamage : CREATURE.wispDamage;
    if (p.hasArmor) dmg = Math.ceil(dmg / 2);
    p.hp -= dmg;
    p.invulnerable = 0.9;
    c.attackCooldown = 1.1;
    state.floaters.push({ x: p.x, y: p.y - 30, text: `-${dmg}`, t: 1, hurt: true });
    return 'hurt';
  }
  return null;
}

export function creatureDrops(state, c) {
  state.kills += 1;
  if (c.kind === 'stalker') {
    state.inv.ember += 1;
    state.inv.core += 1;
    state.floaters.push({ x: c.x, y: c.y - 20, text: '+1 余烬 · +1 雾核', t: 1.2 });
  }
}
