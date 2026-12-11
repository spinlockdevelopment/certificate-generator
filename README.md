# Certificate Generator

An HTML certificate of recognition generator. All default text, logos, colors, fonts and presets come from one file, `defaults.json`. No build tools; Alpine.js is vendored in `js/vendor/`, so the only outside requests are Google Fonts.

**Live:** https://spinlockdevelopment.github.io/certificate-generator/ (GitHub Pages, deployed from `main`)

## Usage

Use the live link above, or run it locally:

1. Serve the folder over HTTP, e.g. `python3 -m http.server 8765`. Opening `index.html` as a file does not work, because it loads `defaults.json` and ES modules.
2. Open http://localhost:8765 in Chrome or Edge.
3. Edit any field directly on the certificate — all text is click-to-edit.
4. Adjust card stock color, number of signatures, and print size using the toolbar.
5. Print when ready.

All edits are saved automatically to `localStorage` and restored on next open.

## Editing the Certificate

| Field | How to edit |
|---|---|
| Recipient name | Click the name and type |
| Body text | Click the paragraph; wrap words in `*asterisks*` for italic emphasis. Line breaks and blank lines are kept |
| Org name, title, date, signatures | Click any field and type |
| Logo | Hover the logo and click **Change Logo** to upload a file |

To start over, open the menu beside **Print Certificate** and pick **Reset to Fire** (Classic font and border, Crimson & Gold, fire logo, portrait) or **Reset to EMS** (Modern font and border, EMS Blue & Gold, EMS logo, landscape). Both reset all text too.

## Style Options

In the **Style** tab of the side panel:

| Setting | Options |
|---|---|
| Logo | Fire Department, EMS Service (an uploaded image shows as "Uploaded image"). Switching applies that logo's style, the same as its reset below, but keeps your text and sizes |
| Color Palette | Crimson & Gold (fire), EMS Blue & Gold |
| Font Style | Classic (Cinzel + EB Garamond), Modern (Jost), Formal (Bodoni Moda + Crimson Pro) |
| Border Style | Classic (double border, corner brackets, ornaments), Lite (corner brackets only), Modern (bold frame, flat paper), None |
| Orientation | Portrait, Landscape (logo sits beside the heading to save height) |

## Print Sizes

Use **Print Size** in the side panel to choose between two modes (either orientation):

| Mode | Output | Intended use |
|---|---|---|
| **8.5 × 11** | Fills the full page, no margin | Frameless or trim-to-edge |
| **8 × 10** | Centered on 8.5×11 paper (0.25in sides, 0.5in top/bottom) | Standard mat-framed presentation |

The selected size is saved and restored automatically.

## Printing

**Chrome or Edge recommended.**

1. Select the desired print size in the toolbar.
2. Click **Print Certificate** (or Ctrl+P).
3. In the print dialog: **More settings** → uncheck **Headers and footers** → Margins: **None**.
4. Print onto cream/ivory card stock.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure; lists and text are filled from `defaults.json` |
| `card.html` | Folded cards (default: Thank You): two per letter sheet, cut in half, fold to 4.25 × 5.5 in (A2 envelope). Print two-sided (the lower card prints upside down so either flip works). The two cards can share one text or differ. Default text is `cards` in `defaults.json` |
| `defaults.json` | The single source of defaults: title, text, logos, palettes, fonts, card stocks, presets, sizes and spacing |
| `js/`, `css/` | Logic and styles |
| `logos/vfd_logo.png` | Fire Department logo (default) |
| `logos/ems_logo.png` | EMS Service logo |
| `tests/validate-defaults.mjs` | `node tests/validate-defaults.mjs` checks `defaults.json` |

## Customizing for a Tenant

Edit `defaults.json`; no code changes are needed. To add a logo, put the file in `logos/` (or use a full URL) and append it to `logos`. Append to `palettes`, `fontPairs` and `logos` rather than reordering them, because saved certificates refer to them by position. `presets` sets the "Reset to …" menu items and the style each logo switches to; `defaultPreset` picks the one used on first load. Leave `content.date` empty to default to tomorrow.

For a hosted tenant (e.g. Cloudflare), serve a different, complete `defaults.json` at the same path, such as one merged from KV values, and serve logos from R2. If the file is missing or invalid, the page shows what is wrong.

Set `app.back` (`{ "href": "/", "label": "Back" }`) to show a link back to a host app in the toolbar; on a phone it floats at the bottom left. Crouse VFD serves this repo as a git submodule at `work.spindev-apps.com/certificate/` behind its sign-in, with `defaults.json` merged from KV.

## Design Notes

- Palettes and font pairs are defined in `defaults.json` and applied as CSS variables at runtime.
- Fonts are loaded from Google Fonts via `fontsUrl` in `defaults.json`.
- The parchment texture is a pure-CSS SVG `feTurbulence` filter — it is suppressed automatically on print.
