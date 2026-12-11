// js/card.js
//
// Folded card page (card.html). Two cards per letter sheet, cut in half, each
// folded to 4.25 x 5.5 in (A2 envelope). The two cards share one text ("linked")
// or each has its own. Default text is "cards" in defaults.json.
// State lives in its own localStorage key; the certificate's is never touched.

import Alpine from './vendor/alpine.esm.min.js';
import { CARDS, FONTS_URL, FONT_PAIRS, LOGOS, CARD_STOCKS, DEFAULT_CERT_DATA, pick } from './config.js';
import { applyPalette, applyFontPair, fillSelect, buildAppMenu } from './cert-render.js';
import { toHTML, readPlainText, makePlainEditable } from './body-text.js';

const KEY = 'card_state';
const SHEET_W = 816, SHEET_H = 1056;   // 8.5 x 11 in at 96 px/in, as sized in css/card.css

// Shared logos plus the card-only ones. Saved by src, so either list can grow.
const CARD_LOGOS = [...LOGOS, ...(CARDS.logos || [])];

const TEXT_KEYS = ['front', 'message', 'back', 'orgName', 'footnote'];
const MARKUP_KEYS = ['message', 'back'];   // *asterisks* render as italics
const defaultText = () => ({
  front:    CARDS.front,
  message:  CARDS.message,
  back:     CARDS.back,       // back cover text, styled like the message; empty = none
  orgName:  DEFAULT_CERT_DATA.content.orgName,
  footnote: CARDS.footnote,   // small grey line under the message; empty = none
});

// Style defaults follow the certificate's default preset.
function defaults() {
  const f = DEFAULT_CERT_DATA.format;
  return {
    cards:         [defaultText(), defaultText()],   // [top, bottom]
    linked:        true,                             // true: both cards show and edit cards[0]
    logo:          LOGOS[f.logoIndex].src,
    fontPairIndex: f.fontPairIndex,
    cardStock:     f.cardStock,
    textScale:     1,
    cutMarks:      true,
  };
}

// Saved state is untrusted (old or hand-edited): rebuild it field by field.
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* use defaults */ }
  const d = defaults();
  // Before the cards could differ, the text fields sat directly on the state.
  const textOf = i => (Array.isArray(saved.cards) ? saved.cards[i] ?? saved.cards[0] : saved) || {};
  const s = {
    cards: [0, 1].map(i => Object.fromEntries(TEXT_KEYS.map(k => [k, String(textOf(i)[k] ?? d.cards[i][k])]))),
    linked:        saved.linked !== false,
    logo:          saved.logo,
    fontPairIndex: pick(saved.fontPairIndex ?? d.fontPairIndex, FONT_PAIRS),
    cardStock:     typeof saved.cardStock === 'string' ? saved.cardStock : d.cardStock,
    textScale:     Math.min(1.5, Math.max(0.7, +saved.textScale || 1)),
    cutMarks:      saved.cutMarks !== false,
  };
  // A card saved by index (before logos were saved by src), or a logo that no longer exists
  if (s.logo === undefined && saved.logoIndex !== undefined) s.logo = LOGOS[pick(saved.logoIndex, LOGOS)].src;
  if (!CARD_LOGOS.some(l => l.src === s.logo)) s.logo = d.logo;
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
buildAppMenu('card');
if (FONTS_URL) document.getElementById('fonts-css').href = FONTS_URL;
const sel = name => document.querySelector(`select[aria-label="${name}"]`);
fillSelect(sel('Logo'),          CARD_LOGOS, l => l.src);
fillSelect(sel('Font style'),    FONT_PAIRS);
fillSelect(sel('Card stock'),    CARD_STOCKS, c => c.color);

Alpine.data('card', () => ({
  s: loadState(),
  panelOpen: false,

  init() { this.apply(); },

  html(raw) { return toHTML(raw); },

  apply() {
    // No palette picker on cards: colours follow the default preset.
    applyPalette({ paletteIndex: DEFAULT_CERT_DATA.format.paletteIndex, cardStock: this.s.cardStock });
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

  // The text shown on card i (1 = top, 2 = bottom). Linked cards share the top card's text.
  card(i) { return this.s.cards[this.s.linked ? 0 : i - 1]; },

  // Unlinking starts the bottom card as a copy of the top one. Linking drops the
  // bottom card's own text, so ask first when it differs.
  setLinked(on) {
    const [top, bottom] = this.s.cards;
    if (on && JSON.stringify(top) !== JSON.stringify(bottom) &&
        !confirm("Link the cards? The bottom card will take the top card's text.")) return;
    if (!on) this.s.cards[1] = { ...top };
    this.s.linked = on;
    this.save();
  },

  reset() {
    if (!confirm('Are you sure? This will reset the card text and formatting.')) return;
    this.s = defaults();
    this.apply();
    this.save();
  },

  editable(el) { makePlainEditable(el); },

  // Store what was typed, then redraw the field from the stored text.
  edit(i, key, el) {
    const c = this.card(i);
    c[key] = readPlainText(el).trim();
    if (MARKUP_KEYS.includes(key)) el.innerHTML = toHTML(c[key]);
    else el.textContent = c[key];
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
