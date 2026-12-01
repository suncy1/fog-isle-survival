// Inventory and crafting: gathering leads to crafting, crafting answers danger.
// The trade-offs are the game: eat a berry now for a little hunger, or roast it
// by the fire for a lot; spend fibre on a bandage (heal) or a torch (stay alive
// at night); spend wood on a fire (safety) or on spikes (defence).
import { RECIPES } from './config.js';

export function createInventory() {
  return { wood: 0, stone: 0, fiber: 0, berry: 0, bandage: 0, torch: 0, ember: 0, core: 0 };
}

export const ITEM_NAMES = {
  wood: '木材',
  stone: '石材',
  fiber: '纤维',
  berry: '浆果',
  bandage: '绷带',
  torch: '火把',
  ember: '余烬',
  core: '雾核',
};

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

/**
 * Try to craft / build `key` ('campfire' | 'spear' | 'bandage' | 'torch' | 'spike' | 'armor' | 'beacon').
 * Returns a message for the HUD, or null when it cannot be done.
 * Campfire, spike and beacon are placed in the world by the caller (world.js), the
 * rest go straight into the inventory.
 */
export function tryCraft(state, key) {
  const recipe = RECIPES[key];
  if (!recipe) return null;
  if (!canAfford(state.inv, recipe.cost)) return `材料不够：${recipe.label}需要 ${costText(recipe.cost)}`;
  if (key === 'spear' && state.player.hasSpear) return '已经有木矛了';
  if (key === 'torch' && state.player.hasTorch) return '已经有火把了';
  if (key === 'armor' && state.player.hasArmor) return '已经穿着木甲了';
  payCost(state.inv, recipe.cost);
  if (key === 'spear') {
    state.player.hasSpear = true;
    return '打造了木矛！点击攻击更痛了';
  }
  if (key === 'armor') {
    state.player.hasArmor = true;
    return '穿上了木甲！受到的伤害减半';
  }
  if (key === 'torch') {
    state.player.hasTorch = true;
    state.inv.torch = 0;
    return '点起了火把！夜晚有了移动光源';
  }
  if (key === 'bandage') {
    state.inv.bandage += 1;
    return '搓好了绷带，按 Q 使用回血';
  }
  return null; // campfire / spike / beacon: caller places the build
}

export function costText(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${ITEM_NAMES[k]}×${v}`)
    .join(' + ');
}

export function eatBerry(state) {
  if (state.inv.berry <= 0) return '没有浆果可吃';
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 14);
  return '吃了浆果，饥饿 +14';
}

export function roastBerries(state) {
  // Only by a campfire: raw 14 hunger becomes 30, but it costs a moment by the fire.
  if (state.inv.berry <= 0) return '没有浆果可烤';
  const nearFire = state.builds.some(
    (b) => b.kind === 'campfire' && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 150,
  );
  if (!nearFire) return '要靠近营火才能烤浆果';
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 30);
  state.player.hp = Math.min(100, state.player.hp + 4);
  return '烤浆果真香！饥饿 +30，生命 +4';
}

export function useBandage(state) {
  if (state.inv.bandage <= 0) return '没有绷带';
  if (state.player.hp >= 100) return '生命已满，不用绷带';
  state.inv.bandage -= 1;
  state.player.hp = Math.min(100, state.player.hp + 35);
  return '用了绷带，生命 +35';
}
