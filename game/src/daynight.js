// Day / night and weather: the clock that decides what is safe.
// A day is DAY_LENGTH seconds. t in [0,1): 0 = dawn, 0.25 = noon,
// 0.5 = dusk, 0.75 = midnight. Night (t in [0.55, 0.95)) is when the
// Mist Stalkers come; the campfire light circle is the safe zone.
import { DAY_LENGTH } from './config.js';

export function createDayNight() {
  return {
    timeOfDay: 0.08, // start just after dawn
    day: 1,
    fog: 0.35,
    rain: 0,
    wind: 0.2,
    weatherName: '薄雾',
    weatherTimer: 18,
  };
}

// The clock starts at 06:00: t = 0 is dawn, 0.25 noon, 0.5 dusk, 0.75 midnight.
export function isNight(dayNight) {
  const t = dayNight.timeOfDay;
  return t >= 0.56 && t < 0.98;
}

export function isDusk(dayNight) {
  const t = dayNight.timeOfDay;
  return t >= 0.48 && t < 0.58;
}

export function daylightFactor(dayNight) {
  // 1 at noon, 0 at midnight; smooth so the light fades, it never snaps.
  const t = dayNight.timeOfDay;
  const angle = (t - 0.25) * Math.PI * 2;
  return Math.max(0, Math.min(1, 0.5 + 0.5 * Math.cos(angle)));
}

export function clockLabel(dayNight) {
  const totalHours = (6 + dayNight.timeOfDay * 24) % 24;
  const hours = Math.floor(totalHours);
  const mins = Math.floor((totalHours - hours) * 60);
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const phase = isNight(dayNight) ? '夜' : isDusk(dayNight) ? '黄昏' : '白天';
  return { text: `第 ${dayNight.day} 天 ${hh}:${mm}`, phase };
}

const WEATHERS = [
  { name: '薄雾', fog: 0.35, rain: 0, wind: 0.2 },
  { name: '浓雾', fog: 0.75, rain: 0, wind: 0.1 },
  { name: '细雨', fog: 0.45, rain: 0.55, wind: 0.5 },
  { name: '大风', fog: 0.25, rain: 0.1, wind: 0.9 },
  { name: '晴', fog: 0.12, rain: 0, wind: 0.3 },
];

export function advanceDayNight(dayNight, dt, random) {
  dayNight.timeOfDay += dt / DAY_LENGTH;
  if (dayNight.timeOfDay >= 1) {
    dayNight.timeOfDay -= 1;
    dayNight.day += 1;
  }
  dayNight.weatherTimer -= dt;
  if (dayNight.weatherTimer <= 0) {
    dayNight.weatherTimer = 16 + random() * 22;
    const w = WEATHERS[Math.floor(random() * WEATHERS.length)];
    dayNight.weatherName = w.name;
    dayNight.fog = w.fog;
    dayNight.rain = w.rain;
    dayNight.wind = w.wind;
  }
}
