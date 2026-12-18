# Contributing

Thanks for helping. Bug reports, color fixes and new language support are all welcome.

## Set up

```sh
npm install
npm run check   # builds everything, then runs the tests
```

## Where things live

| File | What it holds |
| --- | --- |
| `src/palettes.mjs` | The hues and every theme |
| `src/workbench.mjs` | Colors of the VS Code interface |
| `src/tokens.mjs` | Syntax highlighting |
| `src/icons.mjs` | How file icons are recolored and outlined |
| `src/ui-icons.mjs` | Which toolbar icon stands for what |
| `src/extension.js`, `src/customize.js` | The Customize menu |
| `src/folders.js` | Plain folders that follow the accent |

`themes/`, `icons/`, `product-icons/`, `src/data.json` and `src/folder-colors.json` are generated. Don't edit them by hand.

## Releases

Push a tag such as `v1.0.1` that matches the version in `package.json`. GitHub then tests it, creates a release, and publishes to each store whose token (`VSCE_PAT`, `OVSX_PAT`) is set in the repository secrets.

## Ground rules

- Keep `npm test` passing. It checks that text stays readable.
- Only submit work you made yourself or that has a compatible open source license. Don't copy colors, code or icons from paid themes.
- For a color change, add a before and after screenshot.
