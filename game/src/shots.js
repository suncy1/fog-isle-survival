// Screenshot scenes behind ?shot=day|night|craft|dawn.
// Each one stages a real game state — inventory, builds and creatures placed
// by the same rules the game uses — then lets the renderer paint it, so the
// frame is what a real session looks like and the same seed gives the same frame.
// ?shot=day is the cover: character, day light, health + hunger, backpack,
// gathered goods, a built campfire and spikes, and a threat at the edge.
import { SCREEN_PLAY } from './render.js';
import { placeBuild } from './world.js';

function armPlayer(world, opts) {
  const p = world.player;
  Object.assign(world.inv, { wood: 6, stone: 3, fiber: 4, berry: 5, bandage: 1, torch: 0, ember: 2 });
  if (opts.spear) p.hasSpear = true;
  if (opts.torch) p.hasTorch = true;
  if (opts.hp) p.hp = opts.hp;
  if (opts.hunger) p.hunger = opts.hunger;
  world.gathered = opts.gathered ?? 9;
  world.kills = opts.kills ?? 0;
  world.built = 0;
}

function putStalker(world, dx, dy, hp) {
  const p = world.player;
  world.creatures.push({
    kind: 'stalker',
    x: p.x + dx, y: p.y + dy,
    hp: hp ?? 55, radius: 18, speed: 118,
    kx: 0, ky: 0, flash: 0, attackCooldown: 0, wobble: 1.2,
  });
}

function putWisp(world, dx, dy) {
  const p = world.player;
  world.creatures.push({
    kind: 'wisp',
    x: p.x + dx, y: p.y + dy,
    hp: 22, radius: 11, speed: 165,
    kx: 0, ky: 0, flash: 0, attackCooldown: 0, wobble: 2.1,
  });
}

function putHound(world, dx, dy) {
  const p = world.player;
  world.creatures.push({
    kind: 'hound',
    x: p.x + dx, y: p.y + dy,
    hp: 30, radius: 13, speed: 205,
    kx: 0, ky: 0, flash: 0, attackCooldown: 0, wobble: 0.7,
  });
}

export function stageShot(name, world) {
  // Stage the scene on top of a fresh island.
  world.dayNight.timeOfDay = 0.3;
  world.dayNight.day = 1;
  world.dayNight.weatherName = '薄雾';
  world.dayNight.fog = 0.35;
  world.dayNight.rain = 0;
  world.dayNight.wind = 0.2;
  world.creatures = [];
  world.builds = [];
  world.particles = [];
  world.floaters = [];
  const p = world.player;
  p.x = 1280;
  p.y = 880;
  p.facing = 0.5;

  if (name === 'night') {
    world.dayNight.timeOfDay = 0.78; // deep night
    world.dayNight.day = 2;
    world.dayNight.weatherName = '浓雾';
    world.dayNight.fog = 0.7;
    armPlayer(world, { spear: true, torch: true, hp: 72, hunger: 54, kills: 3 });
    p.facing = -0.4;
    placeBuild(world, 'campfire');
    world.builds[0].x = p.x - 40;
    world.builds[0].y = p.y + 30;
    placeBuild(world, 'spike');
    world.builds[1].x = p.x + 150;
    world.builds[1].y = p.y - 60;
    putStalker(world, 320, -140);
    putStalker(world, 380, 120);
    putStalker(world, -260, 220);
    putWisp(world, 240, 180);
    putHound(world, -300, -100);
    world.message = '夜晚：雾行者来了！待在火光里。';
    world.messageTimer = 99;
  } else if (name === 'craft') {
    world.dayNight.timeOfDay = 0.32;
    world.dayNight.day = 1;
    armPlayer(world, { spear: false, hp: 88, hunger: 71 });
    placeBuild(world, 'campfire');
    world.builds[0].x = p.x - 90;
    world.builds[0].y = p.y - 40;
    placeBuild(world, 'spike');
    world.builds[1].x = p.x + 120;
    world.builds[1].y = p.y + 80;
    placeBuild(world, 'spike');
    world.builds[2].x = p.x + 190;
    world.builds[2].y = p.y + 110;
    putStalker(world, 420, -180);
    world.showCraft = true;
    world.message = '合成：营火已建，尖刺已立两段。';
    world.messageTimer = 99;
  } else if (name === 'dawn') {
    world.dayNight.timeOfDay = 0.04; // first light
    world.dayNight.day = 3;
    world.dayNight.weatherName = '晴';
    world.dayNight.fog = 0.12;
    armPlayer(world, { spear: true, torch: true, hp: 46, hunger: 38, kills: 7, gathered: 24 });
    p.facing = 0.2;
    p.swing = 0.6;
    p.hasArmor = true;
    world.inv.core = 4;
    placeBuild(world, 'campfire');
    world.builds[0].x = p.x - 70;
    world.builds[0].y = p.y + 60;
    placeBuild(world, 'beacon');
    world.builds[1].x = p.x + 190;
    world.builds[1].y = p.y - 90;
    putStalker(world, 120, -30, 18); // almost dead, one swing from done
    putStalker(world, 380, 160);
    putWisp(world, -220, -140);
    putHound(world, 300, 60);
    world.floaters.push({ x: p.x + 120, y: p.y - 50, text: '-34', t: 99, hurt: true });
    world.message = '黎明：第 3 天，最后一只雾行者！';
    world.messageTimer = 99;
  } else {
    // 'day' — the cover.
    world.dayNight.timeOfDay = 0.3; // late morning, warm light
    world.dayNight.day = 1;
    armPlayer(world, { spear: true, hp: 92, hunger: 78, gathered: 11 });
    p.facing = 0.6;
    placeBuild(world, 'campfire');
    world.builds[0].x = p.x - 110;
    world.builds[0].y = p.y + 50;
    placeBuild(world, 'spike');
    world.builds[1].x = p.x + 140;
    world.builds[1].y = p.y - 70;
    placeBuild(world, 'spike');
    world.builds[2].x = p.x + 200;
    world.builds[2].y = p.y - 20;
    putStalker(world, 430, -190);
    putWisp(world, -300, 150);
    world.message = '目标：夺取 5 颗雾核，点亮灯塔。白天采集，夜晚守火。';
    world.messageTimer = 99;
  }
  // Centre the camera on the staged player at once (no easing in a still).
  world.camera.x = Math.max(0, Math.min(2560 - 1280, p.x - 640));
  world.camera.y = Math.max(0, Math.min(1760 - 720, p.y - 360));
  return { screen: SCREEN_PLAY, best: 2 };
}
