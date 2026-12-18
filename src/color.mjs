// Small OKLCH toolkit, so palettes can be written as lightness / chroma / hue.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function toLinear(l, c, h) {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

/** OKLCH to hex. Lowers chroma until the color fits in sRGB, so hue never shifts. */
export function oklch(l, c, h) {
  let out = toLinear(l, c, h);
  while (c > 0 && out.some((x) => x < -0.0005 || x > 1.0005)) {
    c -= 0.002;
    out = toLinear(l, Math.max(c, 0), h);
  }
  return '#' + out.map((x) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, x)))) * 255).toString(16).padStart(2, '0')).join('');
}

export function toOklch(hex) {
  const [r, g, b] = rgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(A, B),
    h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  };
}

/** Add an opacity (0 to 1) to a hex color. */
export const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

/** Blend `top` over `bottom` with opacity `a`. */
export const over = (top, bottom, a) => {
  const t = rgb(top), b = rgb(bottom);
  return '#' + t.map((x, i) => Math.round((x * a + b[i] * (1 - a)) * 255).toString(16).padStart(2, '0')).join('');
};

/** WCAG contrast ratio. */
export function contrast(x, y) {
  const lum = (hex) => { const [r, g, b] = rgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [a, b] = [lum(x), lum(y)].sort((m, n) => n - m);
  return (a + 0.05) / (b + 0.05);
}
