import { oklch } from './color.mjs';

// Hues shared by every variant. Change one here and all themes follow.
export const HUES = { rose: 10, coral: 38, amber: 78, leaf: 145, mint: 182, sky: 235, iris: 290, orchid: 330 };
export const STRENGTHS = { soft: 0.6, normal: 1, vivid: 1.4 };

const DARK_SHIFT = { rose: [-0.03, 0.02], amber: [0.04, 0], leaf: [0.01, 0], mint: [0.01, -0.01] };
const LIGHT_SHIFT = { amber: [0.01, 0], mint: [-0.01, 0] };

function ramp(l, c, shift, k = 1) {
  return Object.fromEntries(Object.entries(HUES).map(([name, hue]) => {
    const [dl, dc] = shift[name] ?? [0, 0];
    return [name, oklch(l + dl, (c + dc) * k, hue)];
  }));
}
const strengths = (l, c, shift) => Object.fromEntries(Object.entries(STRENGTHS).map(([name, k]) => [name, ramp(l, c, shift, k)]));

function dark(label, accent, { hue, chroma, base }, hc = false) {
  const b = hc ? base - 0.07 : base;
  const s = (l, k = 1) => oklch(l, chroma * k, hue);
  const l = hc ? 0.84 : 0.79, c = hc ? 0.12 : 0.112;
  return {
    label, accent, type: 'dark', hc, accents: strengths(l, c, DARK_SHIFT), colors: ramp(l, c, DARK_SHIFT),
    sunken: s(b - 0.025), bg: s(b), raised: s(b + 0.03), overlay: s(b + 0.055),
    line: s(b + (hc ? 0.22 : 0.075)), muted: s(b + (hc ? 0.3 : 0.2)),
    comment: s(hc ? 0.76 : 0.63, 1.5), subtle: s(hc ? 0.84 : 0.72, 1.3), text: s(hc ? 0.97 : 0.88, 0.8), bright: s(hc ? 0.99 : 0.95, 0.5),
    onAccent: s(0.18),
  };
}

function light(label, accent, { hue, chroma, base }, hc = false) {
  const b = hc ? 0.995 : base;
  const s = (l, k = 1) => oklch(l, chroma * k, hue);
  const l = hc ? 0.41 : 0.505, c = hc ? 0.14 : 0.145;
  return {
    label, accent, type: 'light', hc, accents: strengths(l, c, LIGHT_SHIFT), colors: ramp(l, c, LIGHT_SHIFT),
    sunken: s(b - 0.025), bg: s(b), raised: s(b - 0.03, 1.3), overlay: s(Math.min(b + 0.012, 1)),
    line: s(b - (hc ? 0.35 : 0.085), 1.6), muted: s(b - (hc ? 0.4 : 0.27), 2),
    comment: s(hc ? 0.43 : 0.52, 3), subtle: s(hc ? 0.38 : 0.48, 3), text: s(hc ? 0.18 : 0.33, 4), bright: s(hc ? 0.1 : 0.22, 4),
    onAccent: s(0.99),
  };
}

const FAMILIES = [
  ['night', 'Night', dark, 'iris', { hue: 283, chroma: 0.022, base: 0.215 }],
  ['onyx', 'Onyx', dark, 'mint', { hue: 285, chroma: 0.003, base: 0.195 }],
  ['forest', 'Forest', dark, 'leaf', { hue: 175, chroma: 0.016, base: 0.225 }],
  ['lagoon', 'Lagoon', dark, 'sky', { hue: 228, chroma: 0.028, base: 0.235 }],
  ['plum', 'Plum', dark, 'orchid', { hue: 325, chroma: 0.02, base: 0.22 }],
  ['ember', 'Ember', dark, 'coral', { hue: 50, chroma: 0.011, base: 0.21 }],
  ['dawn', 'Dawn', light, 'iris', { hue: 290, chroma: 0.006, base: 0.98 }],
  ['parchment', 'Parchment', light, 'coral', { hue: 85, chroma: 0.011, base: 0.97 }],
];

export const VARIANTS = Object.fromEntries(FAMILIES.flatMap(([id, name, make, accent, tone]) => [
  [id, make(`Moonpine ${name}`, accent, tone)],
  [`${id}-high-contrast`, make(`Moonpine ${name} High Contrast`, accent, tone, true)],
]));
