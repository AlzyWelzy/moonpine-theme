import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import test from 'node:test';
import { contrast } from '../src/color.mjs';
import { VARIANTS } from '../src/palettes.mjs';
import { roles } from '../src/tokens.mjs';

const root = join(import.meta.dirname, '..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const { contributes } = json('package.json');
const data = json('src/data.json');
const load = createRequire(import.meta.url);
const { DEFAULTS, colorsFor, iconsForTheme, readableOn, updateColors, updateTokens } = load('../src/customize.js');
const { colorFolders } = load('../src/folders.js');

test('every contributed file exists', () => {
  for (const { path } of [...contributes.themes, ...contributes.iconThemes, ...contributes.productIconThemes]) assert.ok(existsSync(join(root, path)), path);
});

test('the package includes everything the extension needs', () => {
  const included = readFileSync(join(root, '.vscodeignore'), 'utf8');
  const code = readFileSync(join(root, 'src/extension.js'), 'utf8');
  const files = ['src/extension.js', ...[...code.matchAll(/require\('\.\/([^']+)'\)/g)].map((m) => `src/${m[1]}`)];
  for (const file of files) assert.ok(included.includes(`!${file}\n`), file);
  for (const { path } of [...contributes.themes, ...contributes.iconThemes, ...contributes.productIconThemes]) assert.ok(included.includes(`!${path.split('/')[1]}/**`), path);
});

test('all theme colors are valid hex', () => {
  for (const { path } of contributes.themes) {
    const theme = json(path);
    for (const v of [...Object.values(theme.colors), ...theme.tokenColors.map((t) => t.settings.foreground).filter(Boolean)]) assert.match(v, /^#([0-9a-f]{6}|[0-9a-f]{8})$/);
  }
});

for (const p of Object.values(VARIANTS)) {
  test(`${p.label}: text is easy to read (WCAG ${p.hc ? 'AAA' : 'AA'})`, () => {
    const min = p.hc ? 7 : 4.5;
    for (const bg of [p.bg, p.sunken]) {
      assert.ok(contrast(p.text, bg) >= (p.hc ? 12 : 7), `text: ${contrast(p.text, bg).toFixed(2)}`);
      for (const [role, color] of Object.entries(roles(p))) assert.ok(contrast(color, bg) >= min, `${role} ${color} on ${bg}: ${contrast(color, bg).toFixed(2)}`);
    }
    for (const [strength, accents] of Object.entries(p.accents)) {
      for (const [name, color] of Object.entries(accents)) assert.ok(contrast(p.onAccent, color) >= 4.5, `button text on ${strength} ${name}: ${contrast(p.onAccent, color).toFixed(2)}`);
    }
  });
}

test('every file icon exists and folders have an outlined version', () => {
  for (const { path } of contributes.iconThemes) {
    for (const [name, { iconPath }] of Object.entries(json(path).iconDefinitions)) assert.ok(existsSync(join(root, 'icons', iconPath)), `${path}: ${name}`);
  }
  assert.ok(readdirSync(join(root, 'icons/outlined')).length > 500);
  for (const { path } of contributes.iconThemes) {
    const theme = json(path);
    for (const set of [theme, theme.light]) for (const id of [set.file, set.folder, ...Object.values(set.fileExtensions), ...Object.values(set.folderNames)]) assert.ok(theme.iconDefinitions[id], id);
    assert.deepEqual(Object.keys(theme.light.fileNames).filter((n) => !theme.light.fileNames[n].endsWith('~light')), []);
  }
});

test('toolbar icons use fonts that are included', () => {
  for (const { path } of contributes.productIconThemes) {
    const theme = json(path), fonts = theme.fonts.map((f) => f.id);
    for (const font of theme.fonts) assert.ok(existsSync(join(root, 'product-icons', font.src[0].path)));
    for (const [name, d] of Object.entries(theme.iconDefinitions)) { assert.ok(fonts.includes(d.fontId), name); assert.match(d.fontCharacter, /^\\[0-9a-f]{4,5}$/); }
  }
});

test('no customization means no settings are written', () => {
  assert.deepEqual(updateColors({}, data, DEFAULTS), {});
  assert.deepEqual(updateTokens({}, data, DEFAULTS), {});
});

test('customizing keeps user settings, and reset removes only ours', () => {
  const user = { 'editor.background': '#000000', '[Moonpine Night]': { 'editor.foreground': '#ffffff' }, '[Other Theme]': { 'tab.border': '#123456' } };
  const before = structuredClone(user);
  const all = { ...DEFAULTS, borders: true, tabContrast: true, solidLine: true, noShadows: true, tabs: 'top' };
  const steps = [{ accent: 'rose' }, { ...all, accent: 'mint', strength: 'vivid' }, { ...all, accent: '#ff8800' }, { accent: '#00ccaa', tabs: 'top' }];
  let now = user, last;
  for (const step of steps) {
    now = updateColors(now, data, step, last); last = step;
    assert.equal(now['[Moonpine Night]']['editor.foreground'], '#ffffff');
    assert.equal(now['editor.background'], '#000000');
  }
  assert.deepEqual(user, before, 'input is not modified');
  assert.deepEqual(updateColors(now, data, DEFAULTS, last), before);
});

test('turning one option off leaves the others on', () => {
  const on = updateColors({}, data, { borders: true, accent: 'sky' });
  const off = updateColors(on, data, { accent: 'sky' }, { borders: true, accent: 'sky' });
  assert.equal(off['[Moonpine Night]']['sideBar.border'], undefined);
  assert.equal(off['[Moonpine Night]']['focusBorder'], on['[Moonpine Night]']['focusBorder']);
});

test('custom accents get readable button text', () => {
  for (const hex of ['#ffee00', '#101040', '#ff0000', '#777777']) {
    assert.ok(contrast(readableOn(hex), hex) >= 4.5, hex);
    assert.equal(colorsFor(data['Moonpine Night'], { accent: hex })['button.foreground'], readableOn(hex));
  }
});

test('the italics option can be switched on and off', () => {
  const user = { '[Moonpine Night]': { textMateRules: [{ scope: 'string', settings: { foreground: '#ffffff' } }] } };
  const off = updateTokens(user, data, { noItalics: true });
  assert.equal(off['[Moonpine Night]'].textMateRules.length, 2);
  assert.deepEqual(updateTokens(off, data, { noItalics: false }), user);
});

test('plain folders can follow the accent, change color and go back', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'moonpine-'));
  try {
    cpSync(join(root, 'icons'), dir, { recursive: true });
    const files = contributes.iconThemes.map((t) => basename(t.path)), colors = json('src/folder-colors.json');
    const before = files.map((f) => readFileSync(join(dir, f), 'utf8'));
    for (const hex of ['#ff8800', '#00ccaa']) {
      await colorFolders(dir, files, colors, hex);
      for (const file of files) {
        const { iconDefinitions, folder, folderExpanded, light } = JSON.parse(readFileSync(join(dir, file), 'utf8'));
        for (const id of [folder, folderExpanded, light.folder, light.folderExpanded]) {
          const svg = readFileSync(join(dir, iconDefinitions[id].iconPath), 'utf8');
          assert.ok(svg.includes(hex) && !colors.some((c) => svg.includes(c)), `${file} ${id}`);
        }
        assert.doesNotMatch(iconDefinitions['folder-src'].iconPath, /accent/, 'special folders keep their color');
      }
    }
    await colorFolders(dir, files, colors, null);
    assert.deepEqual(files.map((f) => readFileSync(join(dir, f), 'utf8')), before);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('icons switch with the theme and come back', () => {
  const ours = { icon: 'moonpine-icons', ui: 'moonpine-ui' }, theirs = { icon: 'material-icon-theme', ui: 'Default' };
  const enter = iconsForTheme({ isMoonpine: true, current: theirs, ours });
  assert.deepEqual(enter, { ...ours, previous: theirs });
  assert.equal(iconsForTheme({ isMoonpine: true, current: ours, ours, previous: theirs }), null, 'already right');
  assert.deepEqual(iconsForTheme({ isMoonpine: false, current: ours, ours, previous: theirs }), { ...theirs, previous: undefined });
  assert.equal(iconsForTheme({ isMoonpine: false, current: theirs, ours }), null, 'leaves other icons alone');
  assert.equal(iconsForTheme({ isMoonpine: true, current: theirs, ours: { icon: 'moonpine-icons' } }).ui, 'Default', 'keeps toolbar icons when asked');
});
