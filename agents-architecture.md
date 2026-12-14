# Certificate architecture

Detail for the certificate page (`index.html`): layout, design tokens, defaults, logos and tenant deploys.

## Layout and sizing
- `position: absolute` inside the fixed `.cert` container; screen dimensions come from `--w`/`--h`, set by JS.
- `SIZE_MODES` in `js/config.js`: `85x11` (816×1056px) and `8x10` (768×960px). `applyMode()` in `js/store.js` handles CSS and scaling; `setSizeMode()` adds persistence.
- Orientation (`portrait`/`landscape`) swaps dimensions via `certDims()`. Border style and orientation are `.border-modern` / `.landscape` classes on `.cert`.
- Format panel: always-visible 240px left rail on desktop (≥769px); bottom sheet toggled by the Format button on mobile (<769px). `scaleCert()` subtracts the panel width on desktop.

## Design tokens
- Palettes and font pairs live in `defaults.json`. `applyCSSVars()` / `applyFontPair()` write them to `--accent`, `--accent-lt`, `--gold`, `--cream`, `--ink`, `--ink-mid`, `--ink-muted`, `--font-heading`, `--font-body-ff`.
- `css/base.css` `:root` holds all design tokens; its colors are only fallbacks shown until the config loads.
- Format panel sliders write `--font-scale`, `--spacing-scale`, `--border-margin` via `applyCSSVars()` in `js/cert-render.js`; derived `--fs-*` and `--mb-*` tokens follow through `calc()`.

## Defaults and presets
- `defaults.json` holds app title, Google Fonts URL, font pairs, palettes, card stocks, logos, presets, default text, new-signature text and default format.
- Fonts, palettes and logos are saved by index, so append only. `SIZE_MODES`, `ORIENTATIONS`, `BORDER_STYLES` and `FONT_SIZE_BASES` stay in `js/config.js` because they are tied to CSS.
- Presets: array in `defaults.json`; `defaultPreset` names the startup one. `resetAll(id)` applies one over the default format; one "Reset to …" menu item per preset. `setLogo()` applies the preset whose `logoIndex` matches (style only; text and sizes kept). The default format's style fields come from `defaultPreset`; an empty `content.date` means tomorrow.
- Style tab order: Logo, Color Palette, Font Style, Border Style, Orientation, Print Size, Signatures.

## Body text
- The store's raw string (`*em*` markup, `\n` line breaks) is the source of truth; never parse the element's HTML back to text.
- `.body-text` uses `white-space: pre-wrap`; all editable fields are `contenteditable="plaintext-only"`.

## Print
- Static `@media print` block in `css/print.css`. `applyMode()` writes `@page` and cert print dimensions to `<style id="print-size">` on each toggle.
- `print-color-adjust: exact` on borders and corners for color-critical printing.
- Parchment texture: inline SVG `feTurbulence` data URIs; shown on screen, stripped on print via `background-image: none !important`.
- No external images except the logos.

## Logos
- Built-in logos are the `logos` list in `defaults.json`: `logos/vfd_logo.png` (default) and `logos/ems_logo.png` (512px, 256-color PNG, transparent background, under 200KB).
- Picked in the Style tab and saved as `format.logoIndex` (append only). An upload via the logo overlay is stored in localStorage `cert_default_logo` and overrides the pick until a built-in logo is chosen again.
- The logo is mostly circular, with some elements past the circle edge. Adjust `margin-bottom` on `.cross-wrap` for more room.

## Tenant deploys (Cloudflare)
- The override seam is one URL, `defaults.json`, plus logo `src` values. A tenant Worker can answer `/defaults.json` from KV, with this repo's file as the fallback, and serve `/logos/*` from R2 or point `src` at absolute R2 URLs.
- The page validates the whole object, so the Worker must return a complete document (this file merged with the tenant's values), not single keys.
- No code change is needed for a tenant; anything a tenant varies goes into `defaults.json`, not code.
- Built: Crouse VFD (github.com/Crouse-VFD/shift-manager) has this repo as the submodule `public/certificate`, served at `/certificate/` to signed-in members only. Its Worker merges this `defaults.json`, the department's values and KV `defaults`, and serves `logos/<file>` from KV first.
- Keep every path relative (the page lives under a folder there). Optional `app.back` `{ href, label }` (validated: `/path` or `https://`) adds a link back to the host app in the toolbar.
