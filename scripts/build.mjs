import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recolor, outline } from '../src/icons.mjs';
import { VARIANTS } from '../src/palettes.mjs';
import { ITALIC_SCOPES, semanticTokenColors, tokenColors } from '../src/tokens.mjs';
import { ALWAYS_LINE, UI_ICONS } from '../src/ui-icons.mjs';
import { accentColors, looks, workbench } from '../src/workbench.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...path) => join(root, ...path);
const read = (...path) => readFileSync(at(...path), 'utf8');
const save = (path, data, space = 2) => writeFileSync(at(path), JSON.stringify(data, null, space) + '\n');
const fresh = (dir) => { rmSync(at(dir), { recursive: true, force: true }); mkdirSync(at(dir), { recursive: true }); };

// Color themes
fresh('themes');
for (const [id, p] of Object.entries(VARIANTS)) {
  save(`themes/moonpine-${id}.json`, {
    $schema: 'vscode://schemas/color-theme', name: p.label, type: p.type, semanticHighlighting: true,
    colors: workbench(p), tokenColors: tokenColors(p), semanticTokenColors: semanticTokenColors(p),
  });
}

// Data for the Customize menu. Two marker colors reveal which keys use the accent or the text on it.
const ACCENT = '#010203', ON = '#040506';
save('src/data.json', Object.fromEntries(Object.values(VARIANTS).map((p) => [p.label, {
  accent: p.accent, accents: p.accents, onAccent: p.onAccent, looks: looks(p), italicScopes: ITALIC_SCOPES,
  accentKeys: Object.fromEntries(Object.entries(accentColors({ ...p, onAccent: ON }, ACCENT)).map(([k, v]) => [k, [v.startsWith(ON) ? 'on' : 'accent', v.slice(7)]])),
}])), 0);

// File icons: filled and outlined folders, with and without explorer arrows, plus darker copies for light themes
fresh('icons');
const material = 'node_modules/material-icon-theme';
const svgs = readdirSync(at(material, 'icons')).filter((f) => f.endsWith('.svg'));
const folderColors = { '': VARIANTS.night.colors.iris, '-light': VARIANTS.dawn.accents.soft.iris };
save('src/folder-colors.json', Object.values(folderColors), 0); // the colors src/folders.js replaces
for (const [suffix, color] of Object.entries(folderColors)) {
  for (const dir of ['svg', 'outlined']) mkdirSync(at('icons', dir + suffix));
  for (const file of svgs) {
    const svg = read(material, 'icons', file);
    writeFileSync(at('icons', 'svg' + suffix, file), recolor(file, svg, color, suffix !== ''));
    if (file.startsWith('folder')) writeFileSync(at('icons', 'outlined' + suffix, file), outline(file, svg, color, suffix !== ''));
  }
}
const MAPS = ['folderNames', 'folderNamesExpanded', 'rootFolderNames', 'rootFolderNamesExpanded', 'fileExtensions', 'fileNames', 'languageIds'];
const SINGLES = ['file', 'folder', 'folderExpanded', 'rootFolder', 'rootFolderExpanded'];
for (const outlined of [false, true]) {
  const { iconDefinitions: source, light = {}, highContrast, ...theme } = JSON.parse(read(material, 'dist/material-icons.json'));
  const iconDefinitions = {}, forLight = {}, lightId = (id) => `${id}~light`;
  for (const [id, { iconPath }] of Object.entries(source)) {
    const file = iconPath.split('/').pop(), dir = outlined && file.startsWith('folder') ? 'outlined' : 'svg';
    iconDefinitions[id] = { iconPath: `./${dir}/${file}` };
    iconDefinitions[lightId(id)] = { iconPath: `./${dir}-light/${file}` };
  }
  for (const key of MAPS) forLight[key] = Object.fromEntries(Object.entries({ ...theme[key], ...light[key] }).map(([name, id]) => [name, lightId(id)]));
  for (const key of SINGLES) if (light[key] ?? theme[key]) forLight[key] = lightId(light[key] ?? theme[key]);
  for (const arrows of [true, false]) {
    save(`icons/moonpine-icons${outlined ? '-outlined' : ''}${arrows ? '' : '-no-arrows'}.json`, { iconDefinitions, ...theme, light: forLight, hidesExplorerArrows: !arrows }, 0);
  }
}

// Toolbar icons
fresh('product-icons');
const phosphor = 'node_modules/@phosphor-icons/web/src';
copyFileSync(at(phosphor, 'regular/Phosphor.woff2'), at('product-icons/line.woff2'));
copyFileSync(at(phosphor, 'fill/Phosphor-Fill.woff2'), at('product-icons/solid.woff2'));
const glyphs = Object.fromEntries([...read(phosphor, 'regular/style.css').matchAll(/\.ph-([a-z0-9-]+):before \{\s*content: "\\([0-9a-f]+)"/g)].map((m) => [m[1], m[2]]));
const aliases = Object.values(JSON.parse(read('node_modules/@vscode/codicons/src/template/mapping.json')));
for (const solid of [false, true]) {
  const iconDefinitions = {};
  for (const [name, glyph] of Object.entries(UI_ICONS)) {
    if (!glyphs[glyph]) throw new Error(`Phosphor has no icon called ${glyph}`);
    const group = aliases.find((names) => names.includes(name));
    if (!group) throw new Error(`VS Code has no icon called ${name}`);
    const definition = { fontCharacter: `\\${glyphs[glyph]}`, fontId: solid && !ALWAYS_LINE.test(glyph) ? 'moonpine-solid' : 'moonpine-line' };
    for (const alias of group) iconDefinitions[alias] = UI_ICONS[alias] && alias !== name ? iconDefinitions[alias] ?? definition : definition;
  }
  const font = (id, file) => ({ id, src: [{ path: `./${file}.woff2`, format: 'woff2' }], weight: 'normal', style: 'normal' });
  save(`product-icons/moonpine-ui${solid ? '-solid' : ''}.json`, { fonts: [font('moonpine-line', 'line'), ...(solid ? [font('moonpine-solid', 'solid')] : [])], iconDefinitions });
}

// Keep the theme lists in package.json in step with the palettes
const pkg = JSON.parse(read('package.json'));
pkg.contributes.themes = Object.entries(VARIANTS).map(([id, p]) => ({ label: p.label, uiTheme: p.type === 'dark' ? 'vs-dark' : 'vs', path: `./themes/moonpine-${id}.json` }));
save('package.json', pkg);

console.log(`Built ${Object.keys(VARIANTS).length} themes, ${svgs.length} file icons and ${Object.keys(UI_ICONS).length} toolbar icons.`);
