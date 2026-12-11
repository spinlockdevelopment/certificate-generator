# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A single-file HTML certificate of recognition for Jimmy Smith of the Springfield Volunteer Fire Department. Presentation date: **March 18, 2026**. Print target: **8.5" × 11"** (full-page) or **8" × 10"** (centered on 8.5×11 for mat framing), selectable via toolbar toggle.

**Deliverables:** `index.html` + `card.html` + `defaults.json` + `css/` + `js/` + `logos/` — no build step, no dependencies except Google Fonts CDN; Alpine.js is vendored (`js/vendor/alpine.esm.min.js`, 3.14.9, MIT): no third-party script runs on a host that serves this page beside its sign-in.

## Viewing & Printing

Serve the folder over HTTP (ES modules and the `defaults.json` fetch do not work from `file://`), e.g. `python3 -m http.server`, then open it. `.claude/launch.json` has a `static` server on port 8765.

**To print:** Select print size in toolbar → Chrome or Edge → Ctrl+P → More Settings → uncheck Headers and Footers → Margins: **None** → Print.

## Design System

Palettes and font pairs are defined in `defaults.json` and written to CSS variables (`--accent`, `--accent-lt`, `--gold`, `--cream`, `--ink`, `--ink-mid`, `--ink-muted`, `--font-heading`, `--font-body-ff`) by `applyCSSVars()` / `applyFontPair()`. The values in `css/base.css` `:root` are only fallbacks shown until the config loads.

## Architecture

- Layout: `position: absolute` inside fixed `.cert` container — screen dimensions driven by `--w`/`--h` CSS variables set by JS
- Two size modes in `SIZE_MODES` (`js/config.js`): `85x11` (816×1056px) and `8x10` (768×960px); `applyMode()` in `js/store.js` handles CSS/scaling; `setSizeMode()` adds persistence
- **CSS variables:** All design tokens in `css/base.css` `:root`. Format panel sliders write `--font-scale`, `--spacing-scale`, `--border-margin` directly via `applyCSSVars()` in `js/cert-render.js`; derived `--fs-*` and `--mb-*` tokens update via `calc()` automatically
- **Alpine.js v3** (vendored): `Alpine.store('cert')` in `js/store.js` is the single source of truth for all state — format settings, toolbar controls, signatures, panel open state
- **File structure:** `css/` (base, cert, toolbar, panel, print) + `js/` (config, validate-defaults, storage, cert-render, body-text, store) + `logos/` + `defaults.json` + `tests/`
- **Format panel:** Always-visible 240px left rail on desktop (≥769px); bottom sheet toggled by Format button on mobile (<769px). `scaleCert()` in `js/cert-render.js` subtracts panel width on desktop.
- **Single source of defaults: `defaults.json`.** App title, Google Fonts URL, font pairs, palettes, card stocks, logos, presets, default text, new-signature text and default format all live there. `js/config.js` is its only reader (top-level `await fetch`), validates it with `js/validate-defaults.js`, and exports `FONT_PAIRS`, `PALETTES`, `LOGOS`, `PRESETS`, `DEFAULT_CERT_DATA` etc. Never hardcode these values in HTML or JS: `index.html` builds the selects, card stock menu, reset items, title and fonts link from config before `Alpine.start()`. A bad config shows an on-page error instead of a blank page.
- Fonts, palettes and logos are saved by index, so append only. `SIZE_MODES`, `ORIENTATIONS`, `BORDER_STYLES` and `FONT_SIZE_BASES` stay in `js/config.js` because they are tied to CSS. `css/base.css` `:root` colors are only pre-JS fallbacks.
- **Presets** (array in `defaults.json`, `defaultPreset` names the startup one): `resetAll(id)` applies one over the default format; one "Reset to …" menu item per preset. Style tab order: Logo, Color Palette, Font Style, Border Style, Orientation, Print Size, Signatures. `setLogo()` applies the preset whose `logoIndex` matches (style only, text and sizes kept). The default format's style fields come from `defaultPreset`; an empty `content.date` means tomorrow.
- **Check:** `node tests/validate-defaults.mjs` validates `defaults.json` and the validator's rejections.
- **Orientation** (`portrait`/`landscape`) swaps dimensions via `certDims()` in `js/config.js`; border style and orientation are `.border-modern` / `.landscape` classes on `.cert`.
- **Body text:** the store's raw string (`*em*` markup, `\n` line breaks) is the source of truth; never parse the element's HTML back to text. `.body-text` uses `white-space: pre-wrap` and all editable fields are `contenteditable="plaintext-only"`.
- `@media print` static block in `css/print.css`; `@page` and cert print dimensions written dynamically to `<style id="print-size">` by `applyMode()` on each toggle
- `print-color-adjust: exact` applied to borders and corners for color-critical print rendering
- Parchment texture: inline SVG `feTurbulence` data URIs — renders on screen, stripped on print via `background-image: none !important`
- No external images (except the logos). No build step. Works on GitHub Pages via ES modules served over HTTP.

## Folded cards (`card.html`)

Second page for folded cards (default text: Thank You). `card.html` + `js/card.js` + `css/card.css`; reuses `config.js`, `applyPalette()`, `applyFontPair()`, `fillSelect()` and the body-text helpers. It does not use `.cert`, `store.js` or `print.css`.

- **Page switcher:** the toolbar title on both pages is a dropdown (`buildAppMenu()` in `js/cert-render.js`, a native `popover`) listing `app.title` and `cards.title`. It is hidden at ≤560px; phones use the "Make Cards" link in the Style panel and the "Certificates" toolbar link instead.
- **Sheet:** two cards per 8.5×11 sheet. Cut across at 5.5", fold each half to 4.25" × 5.5" (A2 envelope, 4⅜" × 5¾"). Page 1 is the outside (back | front), page 2 the inside (blank | message).
- **Duplex:** both cards are upright on screen; print CSS rotates the lower one 180° (`.half + .half`), so the sheet reads the same either way up and long-edge or short-edge flip both work for linked cards. With a short-edge flip the two insides swap cards, so unlinked cards that differ need a long-edge flip.
- **Linked cards:** `linked` (default on) makes both cards show and edit `cards[0]`; off, each card has its own text (`cards[0]` top, `cards[1]` bottom). Logo, font, stock and text size are shared.
- **Default text** is `cards.front`, `cards.message`, `cards.back` and `cards.footnote` in `defaults.json`. The message uses the same `*em*` markup as the certificate body. The back cover text (`back`) is plain text at the bottom of the back panel in the footnote's small grey style; empty prints nothing. Optional `cards.logos` (`name`, `src`) lists logos offered on the card page only, after the shared `logos`; the card saves its logo by `src`, not by index. `logos/fire_christmas_logo.webp` is one (512px WebP with alpha, background removed). An empty footnote prints nothing.
- **Colours:** no palette picker; cards use the default preset's palette.
- **State:** localStorage `card_state`, separate from `cert_state`. Style defaults come from `defaultPreset`.
- **Print safety:** keep ink 0.45" clear of every edge, the cut and the fold. No frames near those lines. Print must stay exactly two pages.

## Logo

Built-in logos are the `logos` list in `defaults.json`: `logos/vfd_logo.png` (default) and `logos/ems_logo.png` (512px, 256-color PNG with transparent background, keep under 200KB). Picked in the Style tab, saved as `format.logoIndex` (append only). An upload via the logo overlay is stored in localStorage `cert_default_logo` and overrides the pick until a built-in logo is chosen again. The logo image is described as mostly circular with some elements extending horizontally past the circle edge. Adjust `margin-bottom` on `.cross-wrap` if the logo needs more breathing room.

## Tenant deploys (Cloudflare)

The override seam is one URL, `defaults.json`, plus logo `src` values. A tenant deploy can have a Worker answer `/defaults.json` from KV, with this repo's file as the fallback, and serve `/logos/*` from R2, or point `src` at absolute R2 URLs. The page validates the whole object, so the Worker must return a complete JSON document (e.g. this file merged with the tenant's KV values), not individual keys. No code change is needed for a tenant; anything a tenant needs to vary should be added to `defaults.json`, not hardcoded.

Built: Crouse VFD (github.com/Crouse-VFD/shift-manager) has this repo as the submodule `public/certificate`, served at `/certificate/` to signed-in members only; its Worker merges this `defaults.json`, the department's values and KV `defaults`, and serves `logos/<file>` from KV first. Keep every path relative (the page lives under a folder there). Optional `app.back` `{ href, label }` (validated: `/path` or `https://`) adds a link back to the host app in the toolbar.

## Pending Items

- [ ] Confirm body text is approved by presenting firefighters
- [ ] Test print on cream card stock — verify crimson and gold render correctly
- [ ] Test print one card sheet two-sided in each flip mode — check each message lands behind its own card, and that margins clear the cut and fold
