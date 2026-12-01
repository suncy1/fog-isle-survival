// HUD and screens: health + hunger, the day clock, the little backpack,
// crafting hints and the title / pause / game-over screens — all in the same
// flat warm palette as the world, so the two read as one game.
import { PALETTE, FONT, RECIPES } from './config.js';
import { clockLabel, isNight } from './daynight.js';
import { ITEM_NAMES, costText } from './items.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, colour, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, w * Math.max(0, Math.min(1, frac)), h, 6); ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 8, y + h - 5);
}

export function drawHud(ctx, state, screen, best) {
  const p = state.player;
  const clock = clockLabel(state.dayNight);
  // Top-left: health + hunger.
  panel(ctx, 14, 12, 268, 66);
  bar(ctx, 26, 22, 244, 18, p.hp / 100, '#e5534b', '生命', Math.ceil(p.hp));
  bar(ctx, 26, 48, 244, 18, p.hunger / 100, '#f2a93c', '饥饿', Math.ceil(p.hunger));
  // Top-right: day clock + weather + score + objective.
  panel(ctx, 1280 - 282, 12, 268, 88);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(clock.text, 1280 - 26, 36);
  ctx.fillStyle = isNight(state.dayNight) ? '#ffb3a8' : PALETTE.hudMuted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText(`${clock.phase} · ${state.dayNight.weatherName} · 击杀 ${state.kills} · 建造 ${state.built}`, 1280 - 26, 60);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`目标：雾核 ${state.inv.core || 0}/5 · 点亮灯塔获胜`, 1280 - 26, 84);
  // Bottom: backpack — wood / stone / fibre / berry / bandage / torch / ember / core.
  const items = ['wood', 'stone', 'fiber', 'berry', 'bandage', 'torch', 'ember', 'core'];
  const bw = 62;
  const totalW = items.length * (bw + 6) - 6;
  const bx = (1280 - totalW) / 2;
  panel(ctx, bx - 10, 720 - 66, totalW + 20, 54);
  ctx.textAlign = 'center';
  items.forEach((key, i) => {
    const x = bx + i * (bw + 6) + bw / 2;
    ctx.font = '20px sans-serif';
    ctx.fillText(itemIcon(key), x, 720 - 34);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`${ITEM_NAMES[key]} ×${state.inv[key] || 0}`, x, 720 - 20);
  });
  // Crafting strip, left-bottom.
  panel(ctx, 14, 720 - 132, 430, 54);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('合成：1 营火  2 木矛  3 绷带  4 火把  5 尖刺  6 木甲  7 灯塔', 26, 720 - 112);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('E 吃浆果 · R 靠火烤浆果 · Q 用绷带 · Shift 冲刺', 26, 720 - 92);
  // Message line.
  if (state.messageTimer > 0 && state.message) {
    ctx.fillStyle = 'rgba(12,20,16,0.72)';
    const w = ctx.measureText(state.message).width + 28;
    ctx.beginPath(); ctx.roundRect((1280 - w) / 2, 92, w, 32, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, 640, 113);
  }
  // Craft menu overlay.
  if (state.showCraft) {
    ctx.fillStyle = 'rgba(8, 14, 10, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    panel(ctx, 390, 120, 500, 470);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('合成 / 建造', 640, 172);
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText('按 1–7 选择，按 C 或 Esc 关闭', 640, 196);
    let y = 228;
    for (const [key, r] of Object.entries(RECIPES)) {
      const afford = Object.entries(r.cost).every(([k, v]) => (state.inv[k] || 0) >= v);
      ctx.fillStyle = afford ? PALETTE.hudText : '#8a8a7a';
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${r.key} · ${r.label} — ${costText(r.cost)}`, 430, y);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(r.blurb, 430, y + 20);
      y += 44;
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('取舍：浆果生吃 +14，烤熟 +30；纤维做绷带回血，或做火把保命', 640, 556);
  }
  if (screen === 'title') drawTitle(ctx, state, best);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'over') drawOver(ctx, state, best);
}

export function itemIcon(key) {
  return { wood: '🪵', stone: '🪨', fiber: '🌾', berry: '🫐', bandage: '🩹', torch: '🔥', ember: '✨', core: '🔮' }[key] || '•';
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(8, 16, 12, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('雾屿求生', 640, 250);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `24px ${FONT}`;
  ctx.fillText('FOG ISLE — 白天采集，夜晚守火', 640, 296);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('WASD 移动 · 鼠标瞄准，点击攻击 / 采集 · E 吃浆果 · 1–7 合成建造', 640, 340);
  ctx.fillText('营火的光圈是夜晚唯一的安全区；雾行者怕火，怕尖刺，不怕你。', 640, 370);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('目标：击杀雾行者夺取雾核，集齐 5 颗点亮灯塔，雾散即胜。', 640, 402);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('按 空格 或 点击 开始', 640, 452);
  if (best > 0) {
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`最好成绩：存活 ${best} 天`, 640, 488);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 12, 0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('暂停', 640, 360);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('按 P 继续', 640, 396);
}

function drawOver(ctx, state, best) {
  const won = state.won;
  ctx.fillStyle = won ? 'rgba(20, 18, 6, 0.72)' : 'rgba(20, 6, 8, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd23c' : '#ff8a7a';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(won ? '雾散了，你赢了' : '雾吞没了你', 640, 270);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `21px ${FONT}`;
  ctx.fillText(`存活 ${state.dayNight.day} 天 · 击杀 ${state.kills} · 采集 ${state.gathered} · 建造 ${state.built}`, 640, 322);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `16px ${FONT}`;
  ctx.fillText(`最好成绩：${Math.max(best, state.dayNight.day)} 天`, 640, 356);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText('按 空格 再来一次', 640, 410);
}
