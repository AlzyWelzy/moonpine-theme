# Moonpine Theme

A calm, free and open source theme for Visual Studio Code, with matching file, folder and toolbar icons.

![Moonpine Night](media/night.png)

## What you get

- **Eight themes**, each with a high contrast version
- **Eight accent colors** in three strengths, or any color you like
- **1,200+ file and folder icons**, with filled or outlined folders and darker copies for light themes
- **300+ toolbar icons**, in line or solid style
- **Readable by design:** syntax colors meet WCAG AA contrast (4.5:1), and AAA (7:1) in the high contrast versions
- **Light on resources:** it starts after VS Code has loaded, then only waits for a theme change or a Moonpine command

| Onyx | Forest | Lagoon |
| --- | --- | --- |
| ![Onyx](media/onyx.png) | ![Forest](media/forest.png) | ![Lagoon](media/lagoon.png) |
| **Plum** | **Ember** | **Night High Contrast** |
| ![Plum](media/plum.png) | ![Ember](media/ember.png) | ![Night High Contrast](media/night-high-contrast.png) |
| **Dawn** | **Parchment** | **Dawn High Contrast** |
| ![Dawn](media/dawn.png) | ![Parchment](media/parchment.png) | ![Dawn High Contrast](media/dawn-high-contrast.png) |

## Use it

Open the Command Palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on a Mac) and run:

| To | Run |
| --- | --- |
| Choose a theme | **Preferences: Color Theme** |
| Turn on the matching icons | **Moonpine: Use Matching Icons** |
| Change the look | **Moonpine: Customize** |
| Go back to the defaults | **Moonpine: Reset Customizations** |

**Customize** lets you change:

- Accent color and strength
- Active tab line at the top or bottom
- Contrasting tab bar
- Borders between areas
- A solid highlight on the current line
- Shadows and italics
- **Folders follow accent:** plain folders use your accent color
- **Switch icons with theme:** Moonpine icons come on with a Moonpine theme, and your old ones return when you leave

Your choices are saved in VS Code's own color settings, for Moonpine themes only. Colors you set yourself are kept, also after a reset.

## Install from source

You need Node.js 22 or newer.

```sh
npm install
npm run package
code --install-extension moonpine-theme-1.0.1.vsix
```

## Change the colors

Every color comes from [`src/palettes.mjs`](src/palettes.mjs), written as lightness, chroma and hue. Change a number, then run `npm run check` to rebuild everything and test the contrast. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[0BSD](LICENSE): use, change and share Moonpine for anything, with no credit needed. The file icon shapes (Material Icon Theme) and toolbar icons (Phosphor Icons) are MIT, so keep their notices when you share them. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
