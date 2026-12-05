// js/store.js
import { FONT_PAIRS, PALETTES, LOGOS, PRESETS, CARD_STOCKS, NEW_SIGNATURE, DEFAULT_PRESET, presetFormat, BORDER_STYLES, ORIENTATIONS, DEFAULT_CERT_DATA, DEFAULT_SPACING, certDims } from './config.js';

function syncCardStockUI(bg) {
  const swatch = document.getElementById('cardstock-swatch');
  const label  = document.getElementById('cardstock-label');
  if (swatch) swatch.style.background = bg;
  if (label)  label.textContent = CARD_STOCKS.find(c => c.color === bg)?.name ?? 'Custom';
  document.querySelectorAll('#cardstock-menu .tb-dropdown-item').forEach(b => {
    b.classList.toggle('active', b.dataset.bg === bg);
  });
}

import { load, save, remove, persistState as storagePersist, loadState } from './storage.js';
import { applyCSSVars, applyFontPair, scaleCert, adjustSpacing, renderSigs } from './cert-render.js';
import { toHTML, cleanLegacyBody } from './body-text.js';

// Clamp saved format values to options that exist (old or hand-edited files).
const pick = (i, list) => (Number.isInteger(+i) && list[+i] ? +i : 0);
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

function applyMode(store, mode) {
  store.sizeMode = mode;
  const m = certDims(mode, store.orientation);
  document.documentElement.style.setProperty('--w', m.w + 'px');
  document.documentElement.style.setProperty('--h', m.h + 'px');
  document.getElementById('print-size').textContent =
    '@page { size: ' + m.pageSize + '; margin: ' + m.pageMargin + '; }\n' +
    '@media print {\n' +
    '  .cert-outer { width: ' + m.certW + ' !important; height: ' + m.certH + ' !important; }\n' +
    '  .cert        { width: ' + m.certW + ' !important; height: ' + m.certH + ' !important; }\n' +
    '}';
  scaleCert(mode, store.orientation);
  adjustSpacing();
}

export function initStore() {
  Alpine.store('cert', {
    // ── Format state ──
    fontSizes:     { ...DEFAULT_CERT_DATA.format.fontSizes },
    spacing:       { ...DEFAULT_SPACING },
    borderMargin:  DEFAULT_CERT_DATA.format.borderMargin,
    fontPairIndex: DEFAULT_CERT_DATA.format.fontPairIndex,
    paletteIndex:  DEFAULT_CERT_DATA.format.paletteIndex,
    logoIndex:     DEFAULT_CERT_DATA.format.logoIndex,
    customLogo:    false,   // an uploaded image (localStorage 'logo') overrides logoIndex
    sizeMode:      DEFAULT_CERT_DATA.format.sizeMode,
    cardStock:     DEFAULT_CERT_DATA.format.cardStock,
    orientation:   DEFAULT_CERT_DATA.format.orientation,
    borderStyle:   DEFAULT_CERT_DATA.format.borderStyle,

    // ── Content state ──
    content: { ...DEFAULT_CERT_DATA.content, sigs: [...DEFAULT_CERT_DATA.content.sigs] },

    // ── UI state ──
    panelOpen: false,
    activeTab: 'style',


    // ── Persist entire state to one localStorage blob ──
    persistState() {
      storagePersist({ content: this.content, format: this._formatSnapshot() });
    },

    // ── Save current state to a .json file (Save As dialog) ──
    async saveCertToFile() {
      const blob = { content: this.content, format: this._formatSnapshot() };
      const json = JSON.stringify(blob, null, 2);

      const name = (this.content.recipient || 'certificate').replace(/\s+/g, '-');
      const today = new Date().toISOString().slice(0, 10);
      const defaultName = today + '_' + name + '.json';

      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: defaultName,
            types: [{ description: 'JSON Certificate', accept: { 'application/json': ['.json'] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(json);
          await writable.close();
          return;
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      }
      // Fallback: trigger download
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = defaultName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    // ── Load state from a parsed JSON object (from file upload) ──
    loadFromData(data) {
      const c = { ...DEFAULT_CERT_DATA.content, ...data.content };
      c.body = cleanLegacyBody(c.body);
      const f = { ...DEFAULT_CERT_DATA.format,  ...data.format  };

      // Apply format fields
      this.fontSizes     = { ...DEFAULT_CERT_DATA.format.fontSizes, ...(f.fontSizes || {}) };
      this.spacing       = { ...DEFAULT_SPACING, ...(f.spacing || {}) };
      this.borderMargin  = +(f.borderMargin ?? DEFAULT_CERT_DATA.format.borderMargin);
      this.fontPairIndex = pick(f.fontPairIndex, FONT_PAIRS);
      this.paletteIndex  = pick(f.paletteIndex, PALETTES);
      this.logoIndex     = pick(f.logoIndex, LOGOS);
      this.sizeMode      = f.sizeMode;
      this.cardStock     = f.cardStock;
      this.orientation   = oneOf(f.orientation, ORIENTATIONS, 'portrait');
      this.borderStyle   = oneOf(f.borderStyle, BORDER_STYLES.map(b => b.value), 'classic');

      applyCSSVars(this);
      applyFontPair(FONT_PAIRS[this.fontPairIndex]);
      applyMode(this, this.sizeMode);

      // Update content
      this.content = c;

      // Populate DOM
      document.querySelector('.doc-title').textContent      = c.title;
      document.querySelector('.recipient-name').textContent = c.recipient;
      document.querySelector('.org-name').textContent       = c.orgName;
      document.querySelector('.presented-by').textContent   = c.presentedBy;
      document.querySelector('.cert-date').textContent      = c.date;
      document.querySelector('.body-text').innerHTML        = toHTML(c.body);
      renderSigs(c.sigs);

      this.applyLogo();
      syncCardStockUI(this.cardStock);
      this.persistState();
    },

    // ── Size tab: individual font size scales ──
    setFontSize(key, v) {
      this.fontSizes = { ...this.fontSizes, [key]: +v };
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    // ── Spacing tab ──
    setSpacing(key, v) {
      this.spacing = { ...this.spacing, [key]: +v };
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    setBorderMargin(v) {
      this.borderMargin = +v;
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    // ── Reset just Size tab font sizes ──
    resetSizes() {
      this.fontSizes = { ...DEFAULT_CERT_DATA.format.fontSizes };
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    // ── Reset just Spacing tab values ──
    resetSpacing() {
      this.spacing = { ...DEFAULT_SPACING };
      this.borderMargin = DEFAULT_CERT_DATA.format.borderMargin;
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    // ── Reset everything (content + format) to the defaults plus a preset (id from defaults.json) ──
    resetAll(preset = DEFAULT_PRESET) {
      // Format
      const f = { ...DEFAULT_CERT_DATA.format, ...presetFormat(preset) };
      this.fontSizes     = { ...f.fontSizes };
      this.spacing       = { ...DEFAULT_SPACING };
      this.borderMargin  = f.borderMargin;
      this.fontPairIndex = f.fontPairIndex;
      this.paletteIndex  = f.paletteIndex;
      this.logoIndex     = f.logoIndex;
      this.sizeMode      = f.sizeMode;
      this.cardStock     = f.cardStock;
      this.orientation   = f.orientation;
      this.borderStyle   = f.borderStyle;
      this.customLogo    = false;
      remove('logo');

      // Content
      this.content = { ...DEFAULT_CERT_DATA.content, sigs: [...DEFAULT_CERT_DATA.content.sigs] };

      applyCSSVars(this);
      applyFontPair(FONT_PAIRS[this.fontPairIndex]);
      applyMode(this, this.sizeMode);

      // Populate DOM
      document.querySelector('.doc-title').textContent      = this.content.title;
      document.querySelector('.recipient-name').textContent = this.content.recipient;
      document.querySelector('.org-name').textContent       = this.content.orgName;
      document.querySelector('.presented-by').textContent   = this.content.presentedBy;
      document.querySelector('.cert-date').textContent      = this.content.date;
      document.querySelector('.body-text').innerHTML        = toHTML(this.content.body);
      renderSigs(this.content.sigs);

      this.applyLogo();
      syncCardStockUI(this.cardStock);
      this.persistState();
    },

    // ── Style tab ──
    setPalette(i) {
      this.paletteIndex = pick(i, PALETTES);
      this.cardStock = PALETTES[this.paletteIndex].cream;
      applyCSSVars(this);
      this.persistState();
      syncCardStockUI(this.cardStock);
    },

    // Picking a built-in logo discards any uploaded one and applies its style preset.
    setLogo(i) {
      this.logoIndex = pick(i, LOGOS);
      this.customLogo = false;
      remove('logo');
      const p = PRESETS.find(p => p.logoIndex === this.logoIndex);
      if (p) {
        Object.assign(this, presetFormat(p.id));
        applyCSSVars(this);
        applyFontPair(FONT_PAIRS[this.fontPairIndex]);
        applyMode(this, this.sizeMode);
        syncCardStockUI(this.cardStock);
      }
      this.applyLogo();
      this.persistState();
    },

    setCustomLogo(dataUrl) {
      save('logo', dataUrl);
      this.customLogo = true;
      this.applyLogo();
    },

    applyLogo() {
      document.getElementById('logo-img').src =
        (this.customLogo && load('logo')) || LOGOS[this.logoIndex].src;
    },

    setFontPair(i) {
      this.fontPairIndex = pick(i, FONT_PAIRS);
      applyFontPair(FONT_PAIRS[this.fontPairIndex]);
      adjustSpacing();
      this.persistState();
    },

    setSizeMode(mode) { applyMode(this, mode); this.persistState(); },

    setOrientation(o) {
      this.orientation = oneOf(o, ORIENTATIONS, 'portrait');
      applyCSSVars(this);
      applyMode(this, this.sizeMode);
      this.persistState();
    },

    setBorderStyle(v) {
      this.borderStyle = oneOf(v, BORDER_STYLES.map(b => b.value), 'classic');
      applyCSSVars(this);
      adjustSpacing();
      this.persistState();
    },

    setCardStock(color) {
      this.cardStock = color;
      applyCSSVars(this);
      this.persistState();
      syncCardStockUI(color);
    },

    togglePanel() { this.panelOpen = !this.panelOpen; },

    _formatSnapshot() {
      return {
        fontSizes:     { ...this.fontSizes },
        spacing:       { ...this.spacing },
        borderMargin:  this.borderMargin,
        fontPairIndex: this.fontPairIndex,
        paletteIndex:  this.paletteIndex,
        logoIndex:     this.logoIndex,
        cardStock:     this.cardStock,
        sizeMode:      this.sizeMode,
        orientation:   this.orientation,
        borderStyle:   this.borderStyle,
      };
    },

    addSig() {
      if (this.content.sigs.length >= 3) return;
      this.content.sigs = [...this.content.sigs, { ...NEW_SIGNATURE }];
      renderSigs(this.content.sigs);
      this.persistState();
    },

    removeSig() {
      if (this.content.sigs.length <= 1) return;
      this.content.sigs = this.content.sigs.slice(0, -1);
      renderSigs(this.content.sigs);
      this.persistState();
    },

    init() {
      const saved = loadState();
      if (saved) {
        this.content = { ...DEFAULT_CERT_DATA.content, ...saved.content };
        this.content.body = cleanLegacyBody(this.content.body);
        const f = { ...DEFAULT_CERT_DATA.format, ...saved.format };
        this.fontSizes     = { ...DEFAULT_CERT_DATA.format.fontSizes, ...(f.fontSizes || {}) };
        this.spacing       = { ...DEFAULT_SPACING, ...(f.spacing || {}) };
        this.borderMargin  = +(f.borderMargin ?? DEFAULT_CERT_DATA.format.borderMargin);
        this.fontPairIndex = pick(f.fontPairIndex, FONT_PAIRS);
        this.paletteIndex  = pick(f.paletteIndex, PALETTES);
        this.logoIndex     = pick(f.logoIndex, LOGOS);
        this.sizeMode      = f.sizeMode;
        this.cardStock     = f.cardStock;
        this.orientation   = oneOf(f.orientation, ORIENTATIONS, 'portrait');
        this.borderStyle   = oneOf(f.borderStyle, BORDER_STYLES.map(b => b.value), 'classic');
      }

      // Fallback for empty fields (stale localStorage)
      if (!this.content.body) this.content.body = DEFAULT_CERT_DATA.content.body;
      if (!this.content.date) this.content.date = DEFAULT_CERT_DATA.content.date;
      if (!this.content.sigs?.length) this.content.sigs = [...DEFAULT_CERT_DATA.content.sigs];

      // Apply CSS and layout
      applyCSSVars(this);
      applyFontPair(FONT_PAIRS[this.fontPairIndex]);
      applyMode(this, this.sizeMode);

      // Populate DOM from content
      document.querySelector('.doc-title').textContent      = this.content.title;
      document.querySelector('.recipient-name').textContent = this.content.recipient;
      document.querySelector('.org-name').textContent       = this.content.orgName;
      document.querySelector('.presented-by').textContent   = this.content.presentedBy;
      document.querySelector('.cert-date').textContent      = this.content.date;
      document.querySelector('.body-text').innerHTML        = toHTML(this.content.body);
      renderSigs(this.content.sigs);

      // Logo (kept separate from cert_state)
      this.customLogo = !!load('logo');
      this.applyLogo();

      // Sync card stock active state
      syncCardStockUI(this.cardStock);
    },
  });
}
