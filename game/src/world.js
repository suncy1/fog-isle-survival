// The island itself: terrain, resource nodes, the simulation step, and
// the camera. world.js is the conductor — player.js moves and gathers,
// creatures.js hunts, items.js crafts, daynight.js turns the clock.
import { WORLD, PLAYER, DAY_LENGTH } from './config.js';
import { createRandom, rangeRandom } from './random.js';
import { createDayNight, advanceDayNight, isNight } from './daynight.js';
import { createInventory } from './items.js';
import { createPlayer, movePlayer, updatePlayerTimers, drainHunger, attackSwing, gatherTick } from './player.js';
import { updateCreature, spawnEdgeCreature, creatureDrops } from './creatures.js';

export const EVENT_HURT = 1;
export const EVENT_OVER = 2;
export const EVENT_KILL = 4;
export const EVENT_WIN = 8;

function scatterNodes(random) {
  const nodes = [];
  const kinds = ['tree', 'tree', 'tree', 'rock', 'rock', 'berry', 'berry', 'fiber', 'fiber'];
  for (let i = 0; i < 46; i += 1) {
    const kind = kinds[i % kinds.length];
    let x = 120 + random() * (WORLD.width - 240);
    let y = 120 + random() * (WORLD.height - 240);
    // Keep the landing beach (south-west) clear so the opening reads.
    if (x < 560 && y > WORLD.height - 420) { x += 420; y -= 260; }
    const hp = kind === 'tree' || kind === 'rock' ? 3 : 2;
    nodes.push({ kind, x, y, hp, maxHp: hp, sway: random() * Math.PI * 2 });
  }
  return nodes;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const world = {
    seed,
    random,
    dayNight: createDayNight(),
    player: createPlayer(420, WORLD.height - 300),
    inv: createInventory(),
    nodes: scatterNodes(random),
    builds: [],
    creatures: [],
    particles: [],
    floaters: [],
    camera: { x: 0, y: WORLD.height - 720 },
    spawnTimer: 6,
    kills: 0,
    gathered: 0,
    built: 0,
    message: '漂流到了雾屿。白天采集，夜晚守火。',
    messageTimer: 6,
    gameOver: false,
    won: false,
    shake: 0,
    elapsed: 0,
  };
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
}

function updateCamera(world) {
  const p = world.player;
  const tx = Math.max(0, Math.min(WORLD.width - 1280, p.x - 640));
  const ty = Math.max(0, Math.min(WORLD.height - 720, p.y - 360));
  // The camera leads the player's aim slightly, so danger shows before it arrives.
  world.camera.x += (tx - world.camera.x) * 0.12;
  world.camera.y += (ty - world.camera.y) * 0.12;
}

function burst(world, x, y, colour, n) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x, y,
      vx: (world.random() - 0.5) * 160,
      vy: (world.random() - 0.5) * 160 - 40,
      t: 0.5 + world.random() * 0.4,
      colour,
    });
  }
}

export function placeBuild(world, kind) {
  const p = world.player;
  const a = p.facing;
  const x = p.x + Math.cos(a) * 56;
  const y = p.y + Math.sin(a) * 56;
  const hp = kind === 'campfire' || kind === 'beacon' ? 999 : 60;
  world.builds.push({ kind, x, y, hp, flicker: world.random() * 10 });
  world.built += 1;
  burst(world, x, y, kind === 'campfire' ? '#ff9a3c' : kind === 'beacon' ? '#ffd23c' : '#c9a86a', 10);
}

/** Advance the simulation one fixed step. `ctl` carries the frame's input. */
export function stepWorld(world, dt, ctl) {
  if (world.gameOver) return 0;
  let events = 0;
  world.elapsed += dt;
  const night = isNight(world.dayNight);
  advanceDayNight(world.dayNight, dt, world.random);

  const p = world.player;
  updatePlayerTimers(p, dt);
  drainHunger(p, dt, night);

  // Movement + dash (dash spends hunger — speed for food, the core trade-off).
  let dashing = false;
  if (ctl.dash && p.dashCooldown <= 0 && p.hunger > PLAYER.dashCost) {
    p.hunger -= PLAYER.dashCost;
    p.dashCooldown = 0.9;
    dashing = true;
    burst(world, p.x, p.y, '#d8e6c8', 6);
  }
  movePlayer(p, ctl.move, dt, dashing);

  // Aim follows the mouse in world space.
  p.facing = Math.atan2(ctl.aimY - p.y, ctl.aimX - p.x);

  // Attack or gather: click attacks when a creature is near the aim, else gathers.
  if (ctl.attack) {
    const hit = attackSwing(world, ctl.aimX, ctl.aimY);
    if (hit) {
      burst(world, hit.x, hit.y, '#e8d8ff', 8);
      if (hit.hp <= 0) {
        creatureDrops(world, hit);
        events |= EVENT_KILL;
        burst(world, hit.x, hit.y, '#ff9a3c', 14);
      }
    } else {
      // No creature in the arc: try to gather the node under the aim instead.
      gatherTick(world, dt * 4);
    }
  }
  if (ctl.gathering) gatherTick(world, dt);

  // Night spawns: stalkers at night, a wisp or two at dusk. From day 2 the
  // fog also sends fast Mist Hounds in packs.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    if (night) {
      const want = world.dayNight.day >= 2 ? 2 : 1;
      for (let i = 0; i < want; i += 1) spawnEdgeCreature(world, 'stalker');
      if (world.dayNight.day >= 2) {
        spawnEdgeCreature(world, 'hound');
        if (world.dayNight.day >= 3) spawnEdgeCreature(world, 'hound');
      }
      world.spawnTimer = 7 + world.random() * 5;
    } else if (world.dayNight.timeOfDay > 0.45) {
      spawnEdgeCreature(world, 'wisp');
      world.spawnTimer = 14 + world.random() * 8;
    } else {
      world.spawnTimer = 5;
    }
  }

  // Creatures.
  for (const c of world.creatures) {
    if (c.hp <= 0) continue;
    if (updateCreature(world, c, dt, night) === 'hurt') {
      events |= EVENT_HURT;
      world.shake = 10;
    }
  }
  world.creatures = world.creatures.filter((c) => c.hp > 0);
  world.builds = world.builds.filter((b) => b.hp > 0);
  world.shake = Math.max(0, world.shake - dt * 26);

  // Lighting the beacon wins the game: the fog lifts.
  if (!world.won && world.builds.some((b) => b.kind === 'beacon')) {
    world.won = true;
    events |= EVENT_WIN;
  }

  // Warmth: standing in firelight at night slowly heals and steadies hunger.
  const nearFire = world.builds.some(
    (b) => (b.kind === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 170)
      || (b.kind === 'beacon' && Math.hypot(b.x - p.x, b.y - p.y) < 260),
  );
  if (nearFire && night) {
    p.hp = Math.min(100, p.hp + 1.6 * dt);
    if (world.random() < dt * 2) {
      world.particles.push({ x: p.x + (world.random() - 0.5) * 30, y: p.y - 10, vx: 0, vy: -26, t: 0.9, colour: '#ffb347' });
    }
  }

  // Particles and floating text.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.t -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.t > 0);
  for (const f of world.floaters) {
    f.y -= 26 * dt;
    f.t -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.t > 0);
  world.messageTimer = Math.max(0, world.messageTimer - dt);

  updateCamera(world);

  if (p.hp <= 0) {
    p.hp = 0;
    world.gameOver = true;
    events |= EVENT_OVER;
  }
  return events;
}

export function setMessage(world, text) {
  world.message = text;
  world.messageTimer = 4;
}

export { DAY_LENGTH };
