// js/cert-render.js
import { APP, CARDS, PALETTES, BORDER_STYLES, certDims } from './config.js';
import { makePlainEditable } from './body-text.js';

export function applyCSSVars(state) {
  const r = document.documentElement.style;

  // Individual font size scales
  const fs = state.fontSizes || {};
  r.setProperty('--logo-scale',            fs.logo        ?? 1);
  r.setProperty('--fs-org-scale',          fs.org         ?? 1);
  r.setProperty('--fs-title-scale',        fs.title       ?? 1);
  r.setProperty('--fs-recipient-scale',    fs.recipient   ?? 1);
  r.setProperty('--fs-body-scale',         fs.body        ?? 1);
  r.setProperty('--fs-presented-to-scale', fs.presentedTo ?? 1);
  r.setProperty('--fs-sig-scale',          fs.sig         ?? 1);
  r.setProperty('--fs-presented-by-scale', fs.presentedBy ?? 1);
  r.setProperty('--fs-date-scale',         fs.date        ?? 1);

  // Spacing (individual px values)
  const sp = state.spacing || {};
  const para = sp.paragraph ?? 16;
  r.setProperty('--sp-logo',              (sp.logo        ?? 20) + 'px');
  r.setProperty('--sp-org',               (sp.org         ?? 10) + 'px');
  r.setProperty('--sp-title',             (sp.title       ?? 12) + 'px');
  r.setProperty('--sp-presented-to-offset', (sp.presentedTo ?? 0) + 'px');
  r.setProperty('--sp-recipient',          (sp.recipient   ?? 6)  + 'px');
  r.setProperty('--sp-para-above-hr',      para + 'px');
  r.setProperty('--sp-para-below-hr',      para + 'px');
  r.setProperty('--sp-para-hr-below',      para + 'px');
  r.setProperty('--sp-sig',               (sp.sig         ?? 19) + 'px');
  r.setProperty('--sp-presented-by',      (sp.presentedBy ?? 12) + 'px');
  r.setProperty('--sp-date',              (sp.date        ?? 10) + 'px');

  // Border margin
  r.setProperty('--border-margin', (state.borderMargin ?? 63) + 'px');

  applyPalette(state);

  // Border style + orientation are layout classes on the certificate itself
  const cert = document.querySelector('.cert');
  BORDER_STYLES.forEach(b => cert.classList.toggle('border-' + b.value, state.borderStyle === b.value));
  cert.classList.toggle('landscape',     state.orientation === 'landscape');
}

// Palette + card stock colors. Shared with the card page, which has no .cert.
export function applyPalette(state) {
  const r = document.documentElement.style;
  const p = PALETTES[state.paletteIndex] || PALETTES[0];
  r.setProperty('--accent',    p.accent);
  r.setProperty('--accent-lt', p.accentLt);
  r.setProperty('--gold',      p.gold);
  r.setProperty('--cream',     state.cardStock || p.cream);
  r.setProperty('--ink',       p.ink);
  r.setProperty('--ink-mid',   p.inkMid);
  r.setProperty('--ink-muted', p.inkMuted);
}

// Fill a <select> from a config list, ahead of any static options it already has
// (e.g. "Uploaded image"). Option value is the list index unless `value` says otherwise.
export function fillSelect(sel, items, value = (item, i) => i) {
  const before = sel.querySelector('option');
  items.forEach((item, i) => sel.insertBefore(new Option(item.name, value(item, i)), before));
}

export function applyFontPair(pair) {
  const r = document.documentElement.style;
  const fb = pair.fallback || 'Georgia, serif';
  r.setProperty('--font-heading', `'${pair.heading}', ${fb}`);
  r.setProperty('--font-body-ff', `'${pair.bodyFf}', ${fb}`);
  r.setProperty('--body-lh', pair.bodyLh || 1.75);   // sans needs less leading than serif
}

export function scaleCert(sizeMode, orientation) {
  const m      = certDims(sizeMode, orientation);
  const panelW = window.innerWidth >= 769 ? 240 : 0;
  const availW = window.innerWidth  - 40 - panelW;
  const availH = window.innerHeight - 54 - 76;
  const scale  = Math.min(availW / m.w, availH / m.h);

  document.querySelector('.cert-scale').style.transform = 'scale(' + scale + ')';
  const outer = document.querySelector('.cert-outer');
  outer.style.width  = Math.round(m.w * scale) + 'px';
  outer.style.height = Math.round(m.h * scale) + 'px';
}

// Several calls in one frame (e.g. resetAll) collapse into one measurement:
// a second pass would measure with the first pass's margins already applied.
let spacingFrame = 0;
export function adjustSpacing() {
  const presentedTo = document.querySelector('.presented-to');
  const sigRule     = document.getElementById('sig-rule');

  presentedTo.style.marginTop = '0';
  sigRule.style.marginBottom  = '0';

  cancelAnimationFrame(spacingFrame);
  spacingFrame = requestAnimationFrame(() => {
    const content = document.querySelector('.content');
    const cs      = getComputedStyle(content);
    const innerH  = content.offsetHeight
      - parseFloat(cs.paddingTop)
      - parseFloat(cs.paddingBottom);

    const topH = document.querySelector('.top-section').offsetHeight;
    const midH = document.querySelector('.mid-section').offsetHeight;
    const botH = document.querySelector('.bottom-section').offsetHeight;

    const available  = Math.max(0, innerH - topH - midH - botH);
    const forMargins = Math.max(0, available - 20);

    // "Presented To (above)" offset from Spacing tab slider
    const offset = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--sp-presented-to-offset') || '0'
    );

    presentedTo.style.marginTop = Math.round(forMargins / 5 + offset) + 'px';
    sigRule.style.marginBottom  = Math.round((forMargins * 2) / 3 - offset) + 'px';
  });
}

export function renderSigs(data) {
  const block = document.querySelector('.sig-block');
  block.className = 'sig-block count-' + data.length;

  // Build sig units using DOM methods (safe text insertion)
  block.textContent = '';
  data.forEach(s => {
    const unit = document.createElement('div');
    unit.className = 'sig-unit';

    const line = document.createElement('div');
    line.className = 'sig-line';
    unit.appendChild(line);

    const name = document.createElement('div');
    name.className = 'sig-name';
    makePlainEditable(name);
    name.spellcheck = false;
    name.textContent = s.name;
    unit.appendChild(name);

    const title = document.createElement('div');
    title.className = 'sig-title';
    makePlainEditable(title);
    title.spellcheck = false;
    title.textContent = s.title;
    unit.appendChild(title);

    block.appendChild(unit);
  });

  adjustSpacing();
}

// Title dropdown in the toolbar: names the current page and links to the other.
// `current` is 'certificate' or 'card'. Opening and closing is the browser's
// popover; the menu sits in the top layer, so place it under the button.
export function buildAppMenu(current) {
  const pages = [
    { id: 'certificate', title: APP.title || '', href: './' },
    { id: 'card',        title: CARDS.title,     href: 'card.html' },
  ];
  const btn  = document.getElementById('app-title');
  const menu = document.getElementById('app-menu');
  document.title = btn.querySelector('span').textContent = pages.find(p => p.id === current).title;
  pages.forEach(p => {
    const a = document.createElement('a');
    a.className = 'tb-dropdown-item';
    a.href = p.href;
    a.textContent = p.title;
    if (p.id === current) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
    menu.appendChild(a);
  });
  menu.addEventListener('beforetoggle', () => { menu.style.left = btn.getBoundingClientRect().left + 'px'; });
}
