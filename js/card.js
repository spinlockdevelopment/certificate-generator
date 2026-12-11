// js/card.js
//
// Folded card page (card.html): gift, thank-you, invitation cards and any other
// type listed under "cards.types" in defaults.json. Two identical cards per
// letter sheet, cut in half, each folded to 4.25 x 5.5 in (A2 envelope).
// State lives in its own localStorage key; the certificate's is never touched.

import Alpine from './vendor/alpine.esm.min.js';
import { CARDS, FONTS_URL, FONT_PAIRS, PALETTES, LOGOS, CARD_STOCKS, DEFAULT_CERT_DATA, pick } from './config.js';
import { applyPalette, applyFontPair, fillSelect } from './cert-render.js';
import { toHTML, readPlainText, makePlainEditable } from './body-text.js';

const KEY = 'card_state';
const SHEET_W = 816, SHEET_H = 1056;   // 8.5 x 11 in at 96 px/in, as sized in css/card.css

// Shared logos plus the card-only ones. Saved by src, so either list can grow.
const CARD_LOGOS = [...LOGOS, ...(CARDS.logos || [])];

const typeById = id => CARDS.types.find(t => t.id === id) || CARDS.types[0];
const typeText = t => ({ typeId: t.id, front: t.front, message: t.message });

// Style defaults follow the certificate's default preset.
function defaults() {
  const f = DEFAULT_CERT_DATA.format;
  return {
    ...typeText(CARDS.types[0]),
    orgName:       DEFAULT_CERT_DATA.content.orgName,
    footnote:      CARDS.footnote,   // small grey line under the message; empty = none
    logo:          LOGOS[f.logoIndex].src,
    paletteIndex:  f.paletteIndex,
    fontPairIndex: f.fontPairIndex,
    cardStock:     f.cardStock,
    textScale:     1,
    cutMarks:      true,
  };
}

// Saved state is untrusted (old or hand-edited): merge over defaults and clamp.
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* use defaults */ }
  const s = { ...defaults(), ...saved };
  s.typeId        = typeById(s.typeId).id;
  // A card saved by index (before logos were saved by src), or a logo that no longer exists
  if (saved.logo === undefined && saved.logoIndex !== undefined) s.logo = LOGOS[pick(saved.logoIndex, LOGOS)].src;
  if (!CARD_LOGOS.some(l => l.src === s.logo)) s.logo = defaults().logo;
  delete s.logoIndex;
  s.paletteIndex  = pick(s.paletteIndex, PALETTES);
  s.fontPairIndex = pick(s.fontPairIndex, FONT_PAIRS);
  s.textScale     = Math.min(1.5, Math.max(0.7, +s.textScale || 1));
  for (const k of ['front', 'message', 'orgName', 'footnote']) s[k] = String(s[k] ?? '');
  return s;
}

// Fit one sheet in the window; the second sits beside it or below.
// Measure the root element, not window.innerWidth: on phones innerWidth grows
// with overflowing content, so a sheet that starts too wide would stay too wide.
function fitSheets() {
  const root   = document.documentElement;
  const panelW = matchMedia('(min-width: 769px)').matches ? 240 : 0;
  const availW = root.clientWidth - 40 - panelW;
  const availH = root.clientHeight - 54 - 100;
  root.style.setProperty('--z', Math.min(1, availW / SHEET_W, availH / SHEET_H));
}

// Build config-driven page parts BEFORE Alpine.start, so each select's
// x-effect finds its options when it first sets the value.
document.title = CARDS.title;
document.getElementById('app-title').textContent = CARDS.title;
if (FONTS_URL) document.getElementById('fonts-css').href = FONTS_URL;
const sel = name => document.querySelector(`select[aria-label="${name}"]`);
fillSelect(sel('Card type'),     CARDS.types, t => t.id);
fillSelect(sel('Logo'),          CARD_LOGOS, l => l.src);
fillSelect(sel('Color palette'), PALETTES);
fillSelect(sel('Font style'),    FONT_PAIRS);
fillSelect(sel('Card stock'),    CARD_STOCKS, c => c.color);

Alpine.data('card', () => ({
  s: loadState(),
  panelOpen: false,

  init() { this.apply(); },

  html(raw) { return toHTML(raw); },

  apply() {
    applyPalette(this.s);
    applyFontPair(FONT_PAIRS[this.s.fontPairIndex]);
    document.documentElement.style.setProperty('--card-scale', this.s.textScale);
  },

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { /* storage full or blocked */ }
  },

  set(key, value) {
    this.s[key] = value;
    this.apply();
    this.save();
  },

  setPalette(i) {
    this.s.paletteIndex = pick(i, PALETTES);
    this.set('cardStock', PALETTES[this.s.paletteIndex].cream);
  },

  // A new type replaces the card text; ask first if the text was edited.
  setType(id) {
    const cur = typeById(this.s.typeId), next = typeById(id);
    const edited = this.s.front !== cur.front || this.s.message !== cur.message;
    if (edited && !confirm(`Replace the card text with the ${next.name} text?`)) return;
    Object.assign(this.s, typeText(next));
    this.save();
  },

  reset() {
    if (!confirm('Are you sure? This will reset the card text and formatting.')) return;
    this.s = defaults();
    this.apply();
    this.save();
  },

  // Only the upper card (i === 1) is editable; the lower one mirrors it.
  editable(el, i) { if (i === 1) makePlainEditable(el); },

  // Store what was typed, then redraw the field from the stored text.
  edit(key, el) {
    this.s[key] = readPlainText(el).trim();
    if (key === 'message') el.innerHTML = toHTML(this.s[key]);
    else el.textContent = this.s[key];
    this.save();
  },

  print() {
    document.activeElement?.blur();
    setTimeout(() => window.print(), 50);
  },
}));

fitSheets();
window.addEventListener('resize', fitSheets);
Alpine.start();
