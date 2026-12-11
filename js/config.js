// js/config.js
//
// Tenant data (text, logos, palettes, fonts, presets, default format) comes
// from ONE source: DEFAULTS_URL. This module is its only reader; everything
// else imports the exports below. A tenant deploy overrides that one URL
// (e.g. a Cloudflare Worker answering /defaults.json from KV) and may point
// logo `src` values at R2. Layout constants tied to CSS stay in code.

import { validateDefaults } from './validate-defaults.js';

export const DEFAULTS_URL = 'defaults.json';

// ── Layout constants (tied to CSS, not tenant data) ──

// Sizes are given in portrait; certDims() swaps them for landscape.
export const SIZE_MODES = {
  '85x11': { w: 816,  h: 1056, certW: '8.5in', certH: '11in',  pageMargin: '0'            },
  '8x10':  { w: 768,  h: 960,  certW: '8in',   certH: '10in',  pageMargin: '0.5in 0.25in' },
};

export const ORIENTATIONS = ['portrait', 'landscape'];

// Screen px size, print size and @page rule for a size mode + orientation.
export function certDims(sizeMode, orientation) {
  const m = SIZE_MODES[sizeMode] || SIZE_MODES['85x11'];
  if (orientation !== 'landscape') {
    return { ...m, pageSize: '8.5in 11in' };
  }
  const [v, h = v] = m.pageMargin.split(' ');
  return {
    w: m.h, h: m.w, certW: m.certH, certH: m.certW,
    pageSize: '11in 8.5in',
    pageMargin: h === v ? v : h + ' ' + v,
  };
}

export const BORDER_STYLES = [
  { value: 'classic', name: 'Classic' },
  { value: 'lite',    name: 'Lite (corners only)' },
  { value: 'modern',  name: 'Modern'  },
  { value: 'none',    name: 'None'    },
];

// Base pixel sizes for each font-size slider (used to compute print px display)
export const FONT_SIZE_BASES = {
  org:         13,
  title:       22,
  recipient:   38,
  body:        17.5,
  presentedTo: 15,
  sig:         11,
  presentedBy: 10,
  date:        14,
};

// ── Tenant defaults ──

async function loadDefaults() {
  try {
    const res = await fetch(DEFAULTS_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${DEFAULTS_URL}`);
    return validateDefaults(await res.json(), {
      borderStyles: BORDER_STYLES.map(b => b.value),
      orientations: ORIENTATIONS,
      sizeModes:    Object.keys(SIZE_MODES),
    });
  } catch (e) {
    // Without defaults nothing can render: say so on the page instead of a blank screen.
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;inset:20px;z-index:9999;padding:16px;background:#fff;color:#900;' +
                        'font:14px/1.5 monospace;white-space:pre-wrap;border:2px solid #900;overflow:auto';
    box.textContent = `Could not load certificate defaults (${DEFAULTS_URL}):\n\n${e.message}`;
    document.body.appendChild(box);
    throw e;
  }
}

const D = await loadDefaults();

// Index order is saved in certificates: append new entries, never reorder.
export const APP           = D.app || {};
export const FONTS_URL     = D.fontsUrl || '';
export const FONT_PAIRS    = D.fontPairs;
export const PALETTES      = D.palettes;
export const CARD_STOCKS   = D.cardStocks;
export const LOGOS         = D.logos;
export const PRESETS       = D.presets;
export const NEW_SIGNATURE = D.newSignature;
export const CARDS         = D.cards;   // folded-card page: title, default text, card-only logos

// Clamp a saved index to an entry that exists (old or hand-edited data).
export const pick = (i, list) => (Number.isInteger(+i) && list[+i] ? +i : 0);

// Style fields a preset sets; used by resetAll() and setLogo().
export function presetFormat(id) {
  const p = PRESETS.find(p => p.id === id) || PRESETS.find(p => p.id === D.defaultPreset);
  return {
    fontPairIndex: p.fontPairIndex,
    paletteIndex:  p.paletteIndex,
    logoIndex:     p.logoIndex,
    borderStyle:   p.borderStyle,
    orientation:   p.orientation,
    cardStock:     PALETTES[p.paletteIndex].cream,
  };
}
export const DEFAULT_PRESET = D.defaultPreset;

// An empty date in the defaults means "tomorrow".
function tomorrowFormatted() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export const DEFAULT_SPACING = { ...D.format.spacing };

export const DEFAULT_CERT_DATA = {
  content: { ...D.content, date: D.content.date || tomorrowFormatted() },
  format: {
    ...D.format,
    spacing: { ...DEFAULT_SPACING },
    ...presetFormat(D.defaultPreset),
  },
};
