// Fog Isle — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical view; the world is bigger and the
// camera follows the survivor, so danger can arrive from off-screen.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2560, height: 1760 };
export const STEP = 1 / 60;
export const DAY_LENGTH = 90; // seconds per full day; night is the dangerous half

export const PLAYER = {
  radius: 16,
  speed: 215,
  dashSpeed: 430,
  dashCost: 6, // hunger spent per dash
  maxHp: 100,
  maxHunger: 100,
  hungerPerSecond: 0.55,
  nightHungerPerSecond: 0.35,
  attackRange: 62,
  attackArc: 1.15,
  attackCooldown: 0.38,
  spearDamage: 34,
  fistDamage: 12,
  gatherRange: 74,
  gatherTime: 0.55,
  invulnerable: 0.9,
};

export const CREATURE = {
  stalkerHp: 55,
  stalkerSpeed: 118,
  stalkerNightSpeed: 148,
  stalkerDamage: 14,
  stalkerRadius: 18,
  wispHp: 22,
  wispSpeed: 165,
  wispDamage: 7,
  wispRadius: 11,
  houndHp: 30,
  houndSpeed: 205,
  houndDamage: 8,
  houndRadius: 13,
};

export const NODE = {
  treeHp: 3,
  rockHp: 3,
  berryHp: 2,
  fiberHp: 2,
};

// Crafting recipes: what each build / item costs, in inventory units.
export const RECIPES = {
  campfire: { label: '营火', cost: { wood: 4 }, key: '1', blurb: '夜晚光圈 = 安全区，可烤浆果' },
  spear: { label: '木矛', cost: { wood: 2, stone: 1 }, key: '2', blurb: '攻击 +22，可打雾行者' },
  bandage: { label: '绷带', cost: { fiber: 2 }, key: '3', blurb: '立刻回血 35' },
  torch: { label: '火把', cost: { wood: 1, fiber: 1 }, key: '4', blurb: '移动光源，夜晚保命' },
  spike: { label: '尖刺栅栏', cost: { wood: 3 }, key: '5', blurb: '挡住雾行者，扎伤它们' },
  armor: { label: '木甲', cost: { wood: 3, fiber: 2 }, key: '6', blurb: '穿上后受到的伤害减半' },
  beacon: { label: '灯塔', cost: { wood: 6, core: 5 }, key: '7', blurb: '点亮灯塔，驱散迷雾，赢得生存' },
};

export const PALETTE = {
  grassA: '#527c43',
  grassB: '#4c7440',
  sand: '#c9b078',
  water: '#2e6f8e',
  deepWater: '#245a75',
  tree: '#2c5a2e',
  treeTop: '#3f8a3a',
  rock: '#8a8d94',
  rockDark: '#6b6e75',
  berry: '#c94f6d',
  fiber: '#d8c95a',
  player: '#f2c94c',
  playerCoat: '#b4552d',
  stalker: '#8f7fd8',
  stalkerEye: '#ff5a5a',
  wisp: '#a8e6ff',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  hudPanel: 'rgba(12, 20, 16, 0.72)',
  hudText: '#f2ead8',
  hudMuted: '#b8c4a8',
  danger: '#ff6b5e',
  night: 'rgba(8, 12, 38, 0.55)',
  fog: 'rgba(200, 210, 215, 0.16)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'fog-isle.best-days';
