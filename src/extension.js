// Starts after VS Code has finished loading and then only waits. The theme data and the
// file work load when a command is used or an option needs them.
const path = require('node:path');
const vscode = require('vscode');
const { DEFAULTS, accentFor, iconsForTheme, isHex, updateColors, updateTokens } = require('./customize.js');

const STATE = 'options', ICONS = 'icons', PREVIOUS = 'previousIcons', FOLDERS = 'folders';
const GLOBAL = vscode.ConfigurationTarget.Global;
const THEME_SETTINGS = ['workbench.colorTheme', 'workbench.preferredDarkColorTheme', 'workbench.preferredLightColorTheme', 'window.autoDetectColorScheme'];
const onOff = (value) => (value ? 'On' : 'Off');
const title = (text) => text[0].toUpperCase() + text.slice(1);

exports.activate = (context) => {
  const { version, contributes } = context.extension.packageJSON;
  const data = () => require('./data.json');
  const options = () => ({ ...DEFAULTS, ...context.globalState.get(STATE) });
  context.globalState.setKeysForSync([STATE, ICONS]);

  async function update(section, key, change) {
    const config = vscode.workspace.getConfiguration(section);
    const current = config.inspect(key)?.globalValue ?? {};
    const next = change(current);
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    await config.update(key, Object.keys(next).length ? next : undefined, GLOBAL);
  }

  /** Name of the color theme in use. Arrow-key previews are ignored, because they are not saved. */
  function activeTheme() {
    const workbench = vscode.workspace.getConfiguration('workbench');
    if (!vscode.workspace.getConfiguration('window').get('autoDetectColorScheme')) return workbench.get('colorTheme');
    const { Dark, HighContrast } = vscode.ColorThemeKind;
    return workbench.get([Dark, HighContrast].includes(vscode.window.activeColorTheme.kind) ? 'preferredDarkColorTheme' : 'preferredLightColorTheme');
  }

  async function updateFolders() {
    const o = options(), done = context.globalState.get(FOLDERS);
    if (!o.folderAccent && !done?.color) return;
    const label = activeTheme();
    if (o.folderAccent && !label?.startsWith('Moonpine ')) return;
    const color = o.folderAccent ? accentFor(data()[label], o) : null;
    if (done?.color === color && done.version === version) return;
    const { colorFolders } = require('./folders.js');
    await colorFolders(path.join(context.extensionPath, 'icons'), contributes.iconThemes.map((t) => path.basename(t.path)), require('./folder-colors.json'), color);
    await context.globalState.update(FOLDERS, { color, version });
  }

  async function updateIcons() {
    if (!options().syncIcons) return;
    const config = vscode.workspace.getConfiguration('workbench');
    const change = iconsForTheme({
      isMoonpine: Boolean(activeTheme()?.startsWith('Moonpine ')),
      current: { icon: config.inspect('iconTheme')?.globalValue, ui: config.inspect('productIconTheme')?.globalValue },
      ours: context.globalState.get(ICONS) ?? { icon: 'moonpine-icons', ui: 'moonpine-ui' },
      previous: context.globalState.get(PREVIOUS),
    });
    if (!change) return;
    await context.globalState.update(PREVIOUS, change.previous);
    await config.update('iconTheme', change.icon, GLOBAL);
    await config.update('productIconTheme', change.ui, GLOBAL);
  }

  async function followTheme() { await updateIcons(); await updateFolders(); }

  async function save(changes) {
    const last = options(), next = { ...last, ...changes };
    await update('workbench', 'colorCustomizations', (c) => updateColors(c, data(), next, last));
    await update('editor', 'tokenColorCustomizations', (c) => updateTokens(c, data(), next));
    await context.globalState.update(STATE, next);
    await followTheme();
  }

  async function chooseAccent() {
    const now = options().accent;
    const accents = Object.keys(Object.values(data())[0].accents.normal);
    const items = ['default', ...accents].map((id) => ({ id, label: title(id), description: id === now ? 'Current' : id === 'default' ? "Each theme's own accent" : '' }));
    items.push({ id: 'custom', label: 'Custom…', description: isHex(now) ? `Current: ${now}` : 'Enter any color' });
    const pick = await vscode.window.showQuickPick(items, { title: 'Moonpine: Accent Color' });
    if (!pick) return;
    if (pick.id !== 'custom') return save({ accent: pick.id });
    const hex = await vscode.window.showInputBox({ title: 'Moonpine: Custom Accent', prompt: 'A 6-digit hex color', value: isHex(now) ? now : '#', validateInput: (v) => (isHex(v) ? undefined : 'Use this format: #7aa2f7') });
    if (hex) await save({ accent: hex.toLowerCase() });
  }

  async function matchIcons() {
    const files = await vscode.window.showQuickPick([
      { label: 'Filled folders', id: 'moonpine-icons' }, { label: 'Outlined folders', id: 'moonpine-icons-outlined' },
      { label: 'Filled folders, no arrows', id: 'moonpine-icons-no-arrows' }, { label: 'Outlined folders, no arrows', id: 'moonpine-icons-outlined-no-arrows' },
    ], { title: 'Moonpine: File Icons' });
    if (!files) return;
    const ui = await vscode.window.showQuickPick([
      { label: 'Line', id: 'moonpine-ui' }, { label: 'Solid', id: 'moonpine-ui-solid' }, { label: 'Keep current toolbar icons' },
    ], { title: 'Moonpine: Toolbar Icons' });
    if (!ui) return;
    const config = vscode.workspace.getConfiguration('workbench');
    const current = { icon: config.inspect('iconTheme')?.globalValue, ui: config.inspect('productIconTheme')?.globalValue };
    if (!current.icon?.startsWith('moonpine-')) await context.globalState.update(PREVIOUS, current);
    await context.globalState.update(ICONS, { icon: files.id, ui: ui.id });
    await config.update('iconTheme', files.id, GLOBAL);
    if (ui.id) await config.update('productIconTheme', ui.id, GLOBAL);
  }

  async function customize() {
    for (;;) {
      const o = options();
      const pick = await vscode.window.showQuickPick([
        { label: 'Accent color', description: title(o.accent), run: chooseAccent },
        { label: 'Accent strength', description: title(o.strength), run: async () => {
          const s = await vscode.window.showQuickPick(['Soft', 'Normal', 'Vivid'], { title: 'Moonpine: Accent Strength' });
          if (s) await save({ strength: s.toLowerCase() });
        } },
        { label: 'Active tab line', description: title(o.tabs), run: () => save({ tabs: o.tabs === 'top' ? 'bottom' : 'top' }) },
        { label: 'Contrasting tab bar', description: onOff(o.tabContrast), run: () => save({ tabContrast: !o.tabContrast }) },
        { label: 'Borders', description: onOff(o.borders), run: () => save({ borders: !o.borders }) },
        { label: 'Solid current line', description: onOff(o.solidLine), run: () => save({ solidLine: !o.solidLine }) },
        { label: 'Shadows', description: onOff(!o.noShadows), run: () => save({ noShadows: !o.noShadows }) },
        { label: 'Italics', description: onOff(!o.noItalics), run: () => save({ noItalics: !o.noItalics }) },
        { label: 'Folders follow accent', description: onOff(o.folderAccent), run: () => save({ folderAccent: !o.folderAccent }) },
        { label: 'Switch icons with theme', description: onOff(o.syncIcons), run: () => save({ syncIcons: !o.syncIcons }) },
        { label: 'Matching icons…', description: 'Files, folders and toolbar', run: matchIcons },
        { label: 'Reset everything', description: 'Keeps your own color settings', run: () => save(DEFAULTS) },
      ], { title: 'Moonpine: Customize', placeHolder: 'Choose an option to change it, or press Esc when done' });
      if (!pick) return;
      await pick.run();
    }
  }

  // One change at a time, so quick theme switches can't overlap
  let queue = Promise.resolve();
  const inTurn = (action) => (queue = queue.then(action).catch((error) => console.error('Moonpine:', error)));
  const command = (id, action) => vscode.commands.registerCommand(id, async () => {
    try { await action(); } catch (error) { vscode.window.showErrorMessage(`Moonpine could not make that change: ${error.message}`); }
  });
  context.subscriptions.push(
    command('moonpine.customize', customize), command('moonpine.selectAccent', chooseAccent),
    command('moonpine.matchIcons', matchIcons), command('moonpine.reset', () => save(DEFAULTS)),
    vscode.workspace.onDidChangeConfiguration((e) => { if (THEME_SETTINGS.some((s) => e.affectsConfiguration(s))) inTurn(followTheme); }),
    vscode.window.onDidChangeActiveColorTheme(() => { if (vscode.workspace.getConfiguration('window').get('autoDetectColorScheme')) inTurn(followTheme); }),
  );
  inTurn(followTheme);
};
exports.deactivate = () => {};
