// Recolors the MIT licensed Material Icon Theme shapes into Moonpine's softer range.
import { oklch, toOklch } from './color.mjs';

const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** Soften one color. `light` picks darker shades that show up on light themes. */
export function soften(hex, role, light = false) {
  let h = hex.slice(1).toLowerCase(), opacity = '';
  if (h.length < 5) h = [...h].map((x) => x + x).join('');
  if (h.length === 8) { opacity = h.slice(6); h = h.slice(0, 6); }
  const c = toOklch('#' + h), grey = c.c < 0.035;
  let out;
  if (light && role === 'symbol') out = oklch(0.47, grey ? 0.02 : 0.11, c.h);
  else if (light && role === 'file') {
    if (grey) out = oklch(clamp(c.l, 0.4, 0.62), 0.015, 285);
    else if (c.l > 0.87 && c.c < 0.1) out = oklch(0.8, 0.06, c.h);
    else out = oklch(clamp(0.58 + (c.l - 0.65) * 0.35, 0.47, 0.66), clamp(c.c, 0.09, 0.16), c.h);
  } else if (role === 'folder') out = oklch(0.63, grey ? 0.02 : 0.1, c.h);
  else if (role === 'motive' || role === 'symbol') out = oklch(0.92, grey ? 0.01 : 0.045, c.h);
  else if (grey) out = oklch(clamp(c.l, 0.5, 0.88), 0.015, 285);
  else if (c.l > 0.87 && c.c < 0.1) out = oklch(0.9, 0.045, c.h);
  else out = oklch(clamp(0.74 + (c.l - 0.65) * 0.45, 0.6, 0.83), clamp(c.c * 0.78, 0.07, 0.135), c.h);
  return out + opacity;
}

export function recolor(name, svg, folderColor, light = false) {
  if (/^folder(-root)?(-open)?\.svg$/.test(name)) return svg.replace(HEX, folderColor);
  const isFolder = name.startsWith('folder-');
  return svg
    .replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(HEX, (c) => soften(c, isFolder ? (tag.includes('id="folder"') ? 'folder' : 'motive') : 'file', light)))
    .replace(/(<style[^>]*>)([^]*?)(<\/style>)/gi, (_, a, css, b) => a + css.replace(HEX, (c) => soften(c, 'file', light)) + b);
}

const FOLDER = /<path[^>]*id="folder"[^>]*\/>/;
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const line = (color) => `stroke="${color}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"`;
// The open folder is drawn by hand: outlining the filled shape makes its thin back edge look solid.
const OPEN_BACK = 'M1.75 11.9V4.1a.6.6 0 0 1 .6-.6h3.1a1 1 0 0 1 .64.23l.75.62a1 1 0 0 0 .64.23h5.1a.7.7 0 0 1 .7.7v1.2';
const OPEN_FRONT = 'M4.75 6.5h9.6a.5.5 0 0 1 .46.7l-2.25 5.3H2.2l2.07-5.67a.5.5 0 0 1 .48-.33z';
const frame = (name, d, color, extra = '') => (name.endsWith('-open.svg')
  ? `<g${extra}><path d="${OPEN_BACK}" fill="none" ${line(color)}/><path d="${OPEN_FRONT}" fill="${color}" fill-opacity=".12" ${line(color)}/></g>`
  : `<path d="${d}" fill="${color}" fill-opacity=".12" ${line(color)}${extra}/>`);

/** Draw a folder as an outline, with a clear gap around the symbol in front of it. */
export function outline(name, svg, folderColor, light = false) {
  if (/^folder-root(-open)?\.svg$/.test(name)) return recolor(name, svg, folderColor, light); // already an outline
  if (/^folder(-open)?\.svg$/.test(name)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${frame(name, svg.match(/\sd="([^"]+)"/)[1], folderColor)}</svg>`;
  }
  const folder = svg.match(FOLDER)?.[0];
  if (!name.startsWith('folder-') || !folder) return recolor(name, svg, folderColor, light);
  const open = svg.match(/<svg[^>]*>/)[0];
  const symbol = svg.slice(open.length, svg.lastIndexOf('</svg>')).replace(FOLDER, '');
  const color = soften(attr(folder, 'fill')?.match(HEX)?.[0] ?? '#90a4ae', 'file', light);
  const colored = symbol.replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(HEX, (c) => soften(c, 'symbol', light)));
  const cut = symbol.replace(/<defs>[^]*?<\/defs>/g, '').replace(/\s(id|fill|stroke|stroke-width|style|opacity)="[^"]*"/g, '');
  const mask = `<mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16"><path fill="#fff" d="M0 0h16v16H0z"/><g fill="#000" stroke="#000" stroke-width="1.5">${cut}</g></mask>`;
  return `${open}${mask}${frame(name, attr(folder, 'd'), color, ' mask="url(#gap)"')}${colored}</svg>`;
}
