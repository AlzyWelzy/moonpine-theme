// Recolors the plain folder icons inside the installed extension, so they can follow the accent.
// VS Code reloads an icon theme when its file changes, because package.json marks it with `_watch`.
const fs = require('node:fs/promises');
const path = require('node:path');

const PLAIN = /\/(?:accent\/)?((?:svg|outlined)(?:-light)?)(?:\/|~)(folder(?:-root)?(?:-open)?)(?:~[0-9a-f]{6})?\.svg$/;

/** Point the plain folder icons at files in `hex`, or back at the originals when `hex` is null. */
function pointFolders(iconTheme, hex) {
  const needed = [];
  const iconDefinitions = Object.fromEntries(Object.entries(iconTheme.iconDefinitions).map(([id, definition]) => {
    const match = definition.iconPath.match(PLAIN);
    if (!match) return [id, definition];
    const [, dir, name] = match;
    const original = `./${dir}/${name}.svg`;
    if (!hex) return [id, { iconPath: original }];
    const iconPath = `./accent/${dir}~${name}~${hex.slice(1)}.svg`;
    needed.push({ from: original, to: iconPath });
    return [id, { iconPath }];
  }));
  return { iconTheme: { ...iconTheme, iconDefinitions }, needed };
}

/** Apply a folder color to every icon theme in `iconsDir`. `originals` are the colors to replace. */
async function colorFolders(iconsDir, files, originals, hex) {
  const find = new RegExp(originals.join('|'), 'gi');
  if (hex) await fs.mkdir(path.join(iconsDir, 'accent'), { recursive: true });
  for (const file of files) {
    const target = path.join(iconsDir, file);
    const before = await fs.readFile(target, 'utf8');
    const { iconTheme, needed } = pointFolders(JSON.parse(before), hex);
    for (const { from, to } of needed) {
      const svg = await fs.readFile(path.join(iconsDir, from), 'utf8');
      await fs.writeFile(path.join(iconsDir, to), svg.replace(find, hex));
    }
    const after = JSON.stringify(iconTheme) + '\n';
    if (after !== before) await fs.writeFile(target, after);
  }
}

module.exports = { colorFolders, pointFolders };
