// Fog Isle — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: title, play, paused, game over.
//
// ?seed=N fixes the island. ?shot=day|night|craft|dawn (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, stepWorld, placeBuild, setMessage, EVENT_HURT, EVENT_OVER, EVENT_KILL, EVENT_WIN } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_DASH, ACTION_EAT, ACTION_ROAST, ACTION_USE_BANDAGE, ACTION_CRAFT_MENU } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { tryCraft, eatBerry, roastBerries, useBandage } from './items.js';
import { unlockAudio, playGather, playHit, playHurt, playCraft, playEat, playNight, playKill, playDash } from './audio.js';
import { isNight } from './daynight.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
let wasNight = false;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function runShot(name) {
  resetWorld(world);
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    world.seed = seed;
    accumulator = 0;
    screen = SCREEN_PLAY;
    wasNight = false;
    announce('Playing Fog Isle. Gather by day, guard the fire by night.');
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    if (world.dayNight.day > best) {
      best = world.dayNight.day;
      saveBest(best);
    }
    announce(won
      ? `Victory! The beacon is lit and the fog lifts. Survived ${world.dayNight.day} days, ${world.kills} kills. Best ${best}.`
      : `Game over. Survived ${world.dayNight.day} days, ${world.kills} kills. Best ${best}.`);
  }

  function doCraft(key) {
    const msg = tryCraft(world, key);
    if (msg) {
      setMessage(world, msg);
      playCraft();
      return;
    }
    if (key === 'campfire' || key === 'spike' || key === 'beacon') {
      placeBuild(world, key);
      setMessage(world, key === 'campfire' ? '营火点起来了！夜晚待在光圈里' : key === 'beacon' ? '灯塔点亮了！雾开始散了……' : '尖刺栅栏立好了');
      playCraft();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      unlockAudio();
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) {
      if ((actions & ACTION_PAUSE) && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_CRAFT_MENU) {
      world.showCraft = !world.showCraft;
      return;
    }
    const craftKey = input.takeCraftKey();
    if (craftKey) {
      const map = { 1: 'campfire', 2: 'spear', 3: 'bandage', 4: 'torch', 5: 'spike', 6: 'armor', 7: 'beacon' };
      if (map[craftKey]) doCraft(map[craftKey]);
      return;
    }
    if (actions & ACTION_EAT) {
      setMessage(world, eatBerry(world));
      playEat();
    }
    if (actions & ACTION_ROAST) {
      setMessage(world, roastBerries(world));
      playEat();
    }
    if (actions & ACTION_USE_BANDAGE) {
      setMessage(world, useBandage(world));
      playEat();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const mouse = input.mouse();
    const cam = world.camera;
    const ctl = {
      move: input.moveVector(),
      dash: input.dashHeld(),
      attack: false,
      gathering: false,
      aimX: cam.x + mouse.x,
      aimY: cam.y + mouse.y,
    };
    if (input.takeAttack()) ctl.attack = true;
    if (mouse.down && !ctl.attack) ctl.gathering = true;
    const night = isNight(world.dayNight);
    if (night && !wasNight) {
      playNight();
      setMessage(world, '夜幕降临——雾行者来了！回到营火边！');
    }
    wasNight = night;
    const events = stepWorld(world, STEP, ctl);
    if (events & EVENT_HURT) playHurt();
    if (events & EVENT_KILL) playKill();
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best);
  }

  // Clicking the canvas on the title screen starts the game; the loop's
  // confirm handler picks it up, and audio unlocks on that gesture.
  canvas.addEventListener('pointerdown', () => unlockAudio(), { once: true });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
