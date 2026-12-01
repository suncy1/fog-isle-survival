// Canvas rendering: the island, its light and fog, and every creature in it.
// Everything is drawn with canvas shapes — no image files, no network — in
// the same flat, warm palette as the HUD, so the two read as one game.
import { VIEW, WORLD, PALETTE, FONT } from './config.js';
import { daylightFactor, isNight } from './daynight.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  return { draw(state, screen, best) { drawScene(ctx, state, screen, best); } };
}

// Deterministic decoration: the same tile always draws the same tufts,
// flowers and pebbles, so staged screenshots reproduce exactly.
function hash2(x, y) {
  let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295);
}

function groundTile(ctx, wx, wy, light) {
  // Checker of two greens, darkened by night light.
  const tx = Math.floor(wx / 80);
  const ty = Math.floor(wy / 80);
  const base = (tx + ty) % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
  ctx.fillStyle = base;
  ctx.globalAlpha = 0.85 + light * 0.15;
  ctx.fillRect(wx, wy, 80, 80);
  ctx.globalAlpha = 1;
  // Meadow detail: grass tufts, the odd flower and pebble, fixed per tile.
  const h = hash2(tx, ty);
  ctx.strokeStyle = 'rgba(30, 70, 30, 0.5)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const gx = wx + 12 + hash2(tx * 3 + i, ty) * 56;
    const gy = wy + 12 + hash2(tx, ty * 3 + i) * 56;
    ctx.beginPath();
    ctx.moveTo(gx - 3, gy + 4); ctx.lineTo(gx - 4, gy - 4);
    ctx.moveTo(gx, gy + 4); ctx.lineTo(gx, gy - 6);
    ctx.moveTo(gx + 3, gy + 4); ctx.lineTo(gx + 4, gy - 4);
    ctx.stroke();
  }
  if (h > 0.78) {
    const fx = wx + 16 + hash2(tx, ty + 7) * 48;
    const fy = wy + 16 + hash2(tx + 7, ty) * 48;
    ctx.fillStyle = h > 0.9 ? '#e8a0b4' : '#f2ead8';
    for (let p = 0; p < 4; p += 1) {
      const a = (p / 4) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8c832';
    ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
  } else if (h < 0.14) {
    ctx.fillStyle = 'rgba(120, 120, 110, 0.55)';
    ctx.beginPath();
    ctx.ellipse(wx + 18 + h * 200, wy + 20 + hash2(tx + 3, ty + 5) * 40, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWorld(ctx, state, light) {
  const cam = state.camera;
  const x0 = Math.max(0, Math.floor(cam.x / 80) * 80);
  const y0 = Math.max(0, Math.floor(cam.y / 80) * 80);
  ctx.save();
  // Screen shake on hurt: a quick jolt, gone in a third of a second.
  if (state.shake > 0) {
    ctx.translate(Math.sin(state.elapsed * 91) * state.shake * 0.6, Math.cos(state.elapsed * 113) * state.shake * 0.6);
  }
  ctx.translate(-cam.x, -cam.y);
  // Ground.
  for (let y = y0; y < cam.y + 720 + 80 && y < WORLD.height; y += 80) {
    for (let x = x0; x < cam.x + 1280 + 80 && x < WORLD.width; x += 80) {
      groundTile(ctx, x, y, light);
    }
  }
  // Drifting cloud shadows: slow, faint, day only — the ground feels alive.
  if (light > 0.4) {
    ctx.fillStyle = `rgba(16, 40, 20, ${0.07 * light})`;
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 977 + state.elapsed * (9 + i * 4)) % (WORLD.width + 700)) - 350;
      ctx.beginPath();
      ctx.ellipse(cx, 300 + i * 520, 280, 95, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Beach (south-west) and sea along the west and south edges.
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, WORLD.height - 260, 620, 260);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(0, WORLD.height - 90, WORLD.width, 90);
  ctx.fillStyle = PALETTE.deepWater;
  ctx.fillRect(0, 0, 46, WORLD.height);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 8; i += 1) {
    const wy = WORLD.height - 70 + ((i * 53) % 60);
    ctx.fillRect(((i * 311) % WORLD.width), wy, 70, 3);
  }
  // Sand speckles and shells, foam breathing on the waterline.
  for (let i = 0; i < 42; i += 1) {
    const sx = hash2(i, 11) * 600;
    const sy = WORLD.height - 250 + hash2(i, 23) * 230;
    ctx.fillStyle = hash2(i, 31) > 0.85 ? 'rgba(255, 240, 220, 0.8)' : 'rgba(90, 70, 40, 0.45)';
    ctx.beginPath(); ctx.arc(sx, sy, hash2(i, 31) > 0.85 ? 3 : 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 24; i += 1) {
    const fx = i * 110 + 20;
    const fy = WORLD.height - 92 + Math.sin(fx * 0.01 + state.elapsed * 0.8) * 3;
    ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Resource nodes.
  for (const n of state.nodes) {
    if (n.hp <= 0) continue;
    drawNode(ctx, n, light);
  }
  // Builds: campfire and beacon first (under the player), then spikes.
  for (const b of state.builds) {
    if (b.kind === 'campfire') drawCampfire(ctx, b, state.elapsed);
    if (b.kind === 'beacon') drawBeacon(ctx, b, state.elapsed);
  }
  // Creatures.
  for (const c of state.creatures) drawCreature(ctx, c, state.elapsed);
  // Player.
  drawPlayer(ctx, state);
  // Spikes on top.
  for (const b of state.builds) {
    if (b.kind === 'spike') drawSpike(ctx, b);
  }
  // Particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.t * 1.6);
    ctx.fillStyle = pt.colour;
    ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  // Floating text.
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = f.hurt ? '#ff8a7a' : '#ffe9a8';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawNode(ctx, n, light) {
  ctx.save();
  ctx.translate(n.x, n.y);
  // Soft ground shadow under every node, so things sit on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 16, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  const vary = 0.9 + hash2(n.x, n.y) * 0.25;
  if (n.kind === 'tree') {
    ctx.scale(vary, vary);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(-5, -6, 10, 22);
    // Layered canopy: dark base, mid green, sunlit top.
    ctx.fillStyle = '#2a5230';
    ctx.beginPath();
    ctx.arc(0, -12, 26, 0, Math.PI * 2);
    ctx.arc(-17, -2, 15, 0, Math.PI * 2);
    ctx.arc(17, -2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeTop;
    ctx.beginPath();
    ctx.arc(-3, -18, 22, 0, Math.PI * 2);
    ctx.arc(-17, -6, 13, 0, Math.PI * 2);
    ctx.arc(14, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(-9, -24, 9, 0, Math.PI * 2);
    ctx.arc(4, -28, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(-22, 12); ctx.lineTo(-14, -14); ctx.lineTo(8, -18); ctx.lineTo(22, 6); ctx.lineTo(12, 14); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(-14, -12); ctx.lineTo(6, -16); ctx.lineTo(16, 2); ctx.lineTo(-4, 8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(-6, -8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(8, 6, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'berry') {
    ctx.fillStyle = '#2c5a2e';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f7a34';
    ctx.beginPath(); ctx.arc(-8, -6, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + n.sway;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 12, Math.sin(a) * 10, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-5, -9, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -11, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // fibre grass
    ctx.strokeStyle = PALETTE.fiber;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 7, 12);
      ctx.quadraticCurveTo(i * 9, -6, i * 11, -16 - Math.abs(i) * 2);
      ctx.stroke();
    }
  }
  // Remaining hits as small dots under the node.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < n.hp; i += 1) {
    ctx.beginPath(); ctx.arc(-10 + i * 10, 24, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCampfire(ctx, b, t) {
  const fl = 1 + Math.sin(t * 7 + b.flicker) * 0.12;
  ctx.save();
  ctx.translate(b.x, b.y);
  // Warm glow pooling on the ground around the stones.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 160, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a7d84';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 16, Math.sin(a) * 10, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-14, -2, 28, 6);
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath();
  ctx.moveTo(0, -30 * fl);
  ctx.quadraticCurveTo(12, -8, 0, 4);
  ctx.quadraticCurveTo(-12, -8, 0, -30 * fl);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(0, -18 * fl);
  ctx.quadraticCurveTo(7, -4, 0, 4);
  ctx.quadraticCurveTo(-7, -4, 0, -18 * fl);
  ctx.fill();
  // Rising embers, deterministic in time so stills reproduce.
  for (let i = 0; i < 5; i += 1) {
    const ph = (t * 0.35 + i * 0.2 + b.flicker * 0.05) % 1;
    const ex = Math.sin(i * 2.4 + b.flicker) * 10 * (1 - ph);
    const ey = -8 - ph * 34;
    ctx.globalAlpha = (1 - ph) * 0.9;
    ctx.fillStyle = i % 2 ? '#ffd23c' : '#ff9a3c';
    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBeacon(ctx, b, t) {
  const pulse = 1 + Math.sin(t * 3 + b.flicker) * 0.08;
  ctx.save();
  ctx.translate(b.x, b.y);
  // Halo on the ground.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 60);
  glow.addColorStop(0, 'rgba(255, 220, 90, 0.4)');
  glow.addColorStop(1, 'rgba(255, 220, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
  // Stone base, timber pole, bright lamp.
  ctx.fillStyle = '#7a7d84';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 15, Math.sin(a) * 9, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-4, -52, 8, 52);
  ctx.fillStyle = '#8a6b3f';
  ctx.fillRect(-10, -56, 20, 6);
  const lamp = ctx.createRadialGradient(0, -64, 2, 0, -64, 20 * pulse);
  lamp.addColorStop(0, 'rgba(255, 246, 180, 0.95)');
  lamp.addColorStop(0.5, 'rgba(255, 210, 60, 0.6)');
  lamp.addColorStop(1, 'rgba(255, 210, 60, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(0, -64, 20 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6b4';
  ctx.beginPath(); ctx.arc(0, -64, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSpike(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = '#8a6b3f';
  ctx.fillRect(-20, -4, 40, 8);
  ctx.fillStyle = '#d8c9a0';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 13 - 5, 2); ctx.lineTo(i * 13, -18); ctx.lineTo(i * 13 + 5, 2); ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCreature(ctx, c, t) {
  ctx.save();
  ctx.translate(c.x, c.y);
  const bob = Math.sin(t * 5 + c.wobble) * 3;
  if (c.kind === 'stalker') {
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = c.flash > 0 ? '#ffffff' : PALETTE.stalker;
    ctx.beginPath();
    ctx.moveTo(0, -26 + bob);
    ctx.quadraticCurveTo(20, -6, 16, 16);
    ctx.lineTo(10, 10); ctx.lineTo(5, 18); ctx.lineTo(0, 10); ctx.lineTo(-5, 18); ctx.lineTo(-10, 10);
    ctx.lineTo(-16, 16);
    ctx.quadraticCurveTo(-20, -6, 0, -26 + bob);
    ctx.fill();
    // Eye glow.
    const eg = ctx.createRadialGradient(0, -8 + bob, 1, 0, -8 + bob, 14);
    eg.addColorStop(0, 'rgba(255, 90, 90, 0.5)');
    eg.addColorStop(1, 'rgba(255, 90, 90, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(0, -8 + bob, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.stalkerEye;
    ctx.beginPath(); ctx.arc(-6, -8 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -8 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === 'hound') {
    // Mist Hound: low, fast, four legs and a tail, amber eyes.
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = c.flash > 0 ? '#ffffff' : '#5a4a8a';
    ctx.beginPath(); ctx.ellipse(0, 2 + bob * 0.4, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -6 + bob * 0.4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -12 + bob * 0.4); ctx.lineTo(10, -20 + bob * 0.4); ctx.lineTo(14, -12 + bob * 0.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(15, -12 + bob * 0.4); ctx.lineTo(18, -19 + bob * 0.4); ctx.lineTo(20, -11 + bob * 0.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c.flash > 0 ? '#ffffff' : '#5a4a8a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-22, -8 + bob, -20, -14 + bob); ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(15, -7 + bob * 0.4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -7 + bob * 0.4, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.globalAlpha = 0.85;
    // Fading tail behind the wisp.
    for (let i = 3; i >= 1; i -= 1) {
      ctx.globalAlpha = 0.22 * (4 - i) / 3;
      ctx.fillStyle = PALETTE.wisp;
      ctx.beginPath(); ctx.arc(-i * 9, bob + i * 3, 11 - i * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = c.flash > 0 ? '#ffffff' : PALETTE.wisp;
    ctx.beginPath(); ctx.arc(0, bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#123';
    ctx.beginPath(); ctx.arc(-3.5, bob - 1, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3.5, bob - 1, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // HP pips.
  const max = c.kind === 'stalker' ? 55 : c.kind === 'hound' ? 30 : 22;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(-16, -34, 32, 4);
  ctx.fillStyle = '#ff6b5e';
  ctx.fillRect(-16, -34, 32 * Math.max(0, c.hp / max), 4);
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  // Cloak: flares behind the body and swings with the walk.
  const sway = p.moving ? Math.sin(p.walkPhase) * 3 : 0;
  ctx.fillStyle = '#8a3d22';
  ctx.beginPath();
  ctx.moveTo(-10, -4 + bob * 0.3);
  ctx.quadraticCurveTo(-20 + sway, 8, -13, 16 + bob * 0.3);
  ctx.quadraticCurveTo(0, 20 + bob * 0.3, 13, 16 + bob * 0.3);
  ctx.quadraticCurveTo(20 + sway, 8, 10, -4 + bob * 0.3);
  ctx.closePath();
  ctx.fill();
  // Boots.
  ctx.fillStyle = '#4a2e1a';
  ctx.beginPath(); ctx.ellipse(-6, 14 + bob * 0.3, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, 14 - bob * 0.3, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // Body: coat, belt, head, hat.
  ctx.fillStyle = PALETTE.playerCoat;
  ctx.beginPath(); ctx.arc(0, 2 + bob * 0.3, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a2e18';
  ctx.fillRect(-12, 4 + bob * 0.3, 24, 3.5);
  // Wooden armor: shoulder plates.
  if (p.hasArmor) {
    ctx.fillStyle = '#8a8d94';
    ctx.beginPath(); ctx.arc(-11, -4 + bob * 0.3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4 + bob * 0.3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b6e75';
    ctx.beginPath(); ctx.arc(-11, -5 + bob * 0.3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -5 + bob * 0.3, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -8 + bob * 0.3, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.arc(0, -11 + bob * 0.3, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11, -12 + bob * 0.3, 22, 3);
  // Spear / swing arc.
  const swing = p.swing > 0 ? (1 - p.swing) * 1.4 : 0;
  const ang = p.facing + swing;
  ctx.strokeStyle = p.hasSpear ? '#c9a86a' : '#e8e0c8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.cos(ang) * 10, Math.sin(ang) * 10 + bob * 0.3);
  ctx.lineTo(Math.cos(ang) * (p.hasSpear ? 44 : 30), Math.sin(ang) * (p.hasSpear ? 44 : 30) + bob * 0.3);
  ctx.stroke();
  if (p.hasSpear) {
    ctx.fillStyle = '#d8d8d8';
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 52, Math.sin(ang) * 52);
    ctx.lineTo(Math.cos(ang + 0.25) * 42, Math.sin(ang + 0.25) * 42);
    ctx.lineTo(Math.cos(ang - 0.25) * 42, Math.sin(ang - 0.25) * 42);
    ctx.closePath(); ctx.fill();
  }
  // Torch glow dot when carried.
  if (p.hasTorch) {
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 26, Math.sin(p.facing) * 26, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Gather progress ring.
  if (p.gatherTarget && p.gatherProgress > 0) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLighting(ctx, state, light) {
  const night = isNight(state.dayNight);
  // Fog drift in two layers — slow high mist, faster low wisps — kept faint
  // so it reads as atmosphere, never as blobs.
  const fog = state.dayNight.fog * (night ? 1.3 : 1);
  ctx.fillStyle = `rgba(205, 214, 220, ${Math.min(0.06, fog * 0.045)})`;
  for (let i = 0; i < 5; i += 1) {
    const fx = ((i * 397 + state.elapsed * (6 + i * 3) * (1 + state.dayNight.wind)) % 1500) - 100;
    ctx.beginPath();
    ctx.ellipse(fx, 120 + i * 130, 220, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(220, 228, 232, ${Math.min(0.09, fog * 0.07)})`;
  for (let i = 0; i < 4; i += 1) {
    const fx = ((i * 523 + state.elapsed * (14 + i * 5) * (1 + state.dayNight.wind)) % 1600) - 160;
    ctx.beginPath();
    ctx.ellipse(fx, 200 + i * 150, 150, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!night && light > 0.75) return;
  // Darkness over everything, then warm light added back around fires and
  // the torch with 'lighter' — the fire circle is visibly the safe zone.
  ctx.save();
  const dark = night ? 0.55 : 0.22 * (1 - light);
  ctx.fillStyle = `rgba(6, 10, 34, ${dark})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.globalCompositeOperation = 'lighter';
  const cam = state.camera;
  for (const b of state.builds) {
    if (b.kind !== 'campfire' && b.kind !== 'beacon') continue;
    const sx = b.x - cam.x;
    const sy = b.y - cam.y;
    const r = b.kind === 'beacon' ? 260 : 185;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, b.kind === 'beacon' ? 'rgba(255, 220, 90, 0.6)' : 'rgba(255, 170, 60, 0.55)');
    g.addColorStop(0.5, b.kind === 'beacon' ? 'rgba(255, 210, 60, 0.25)' : 'rgba(255, 140, 50, 0.22)');
    g.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  if (state.player.hasTorch) {
    const sx = state.player.x - cam.x;
    const sy = state.player.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
    g.addColorStop(0, 'rgba(255, 180, 70, 0.5)');
    g.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 130, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Vignette: the frame's corners fall away, day and night.
  const vg = ctx.createRadialGradient(640, 360, 320, 640, 360, 760);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, night ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.12)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Ground mist pooling at night.
  if (night) {
    ctx.fillStyle = `rgba(190, 205, 220, ${Math.min(0.08, fog * 0.06)})`;
    for (let i = 0; i < 3; i += 1) {
      const mx = ((i * 611 + state.elapsed * 10) % 1500) - 100;
      ctx.beginPath();
      ctx.ellipse(mx, 640 - i * 40, 260, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rain.
  if (state.dayNight.rain > 0.1) {
    ctx.strokeStyle = 'rgba(180, 200, 220, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 46; i += 1) {
      const rx = (i * 173 + state.elapsed * 420) % 1280;
      const ry = (i * 97 + state.elapsed * 640) % 720;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
  }
}

function drawScene(ctx, state, screen, best) {
  const light = daylightFactor(state.dayNight);
  // Sky-tinted backdrop behind the world edges: a vertical gradient, warm
  // low light at dawn and dusk, cool dark blue at night.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (light > 0.5) {
    sky.addColorStop(0, '#8fb573');
    sky.addColorStop(1, '#6a9a58');
  } else if (light > 0.15) {
    sky.addColorStop(0, '#5a5a78');
    sky.addColorStop(1, '#c98a5a');
  } else {
    sky.addColorStop(0, '#101838');
    sky.addColorStop(1, '#232c52');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, state, light);
  drawLighting(ctx, state, light);
  // HUD is drawn by hud.js through the shared drawHud (imported lazily here
  // to keep render.js about the world, not the interface).
  drawHudOverlay(ctx, state, screen, best);
}

// Hud lives in hud.js; this indirection keeps the file graph acyclic in the
// dossier outline (hud imports config/daynight only).
import { drawHud as drawHudOverlay } from './hud.js';
