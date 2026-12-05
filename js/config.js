// js/config.js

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

// Index order is saved in certificates: append new entries, never reorder.
// The Style tab <option> lists in index.html mirror these arrays.
export const FONT_PAIRS = [
  { name: 'Classic', heading: 'Cinzel', bodyFf: 'EB Garamond', fallback: 'Georgia, serif', bodyLh: 1.75 },
  // Modern: one geometric sans family (Jost), weight and italics do the work.
  { name: 'Modern',  heading: 'Jost',   bodyFf: 'Jost',        fallback: "'Helvetica Neue', Arial, sans-serif", bodyLh: 1.55 },
  // Formal: Bodoni Moda headings, the high-contrast engraved look of diplomas
  // and commissions; Crimson Pro body, a compact old-style serif, so the
  // paragraph runs no longer than Classic.
  { name: 'Formal',  heading: 'Bodoni Moda', bodyFf: 'Crimson Pro', fallback: "Georgia, serif", bodyLh: 1.7 },
];

export const PALETTES = [
  { name: 'Crimson & Gold',    accent:'#8B0000', accentLt:'#A52020', gold:'#B8953A', cream:'#FDFAF2', ink:'#1A1A1A', inkMid:'#3A3330', inkMuted:'#6B6560' },
  // EMS: Star of Life blue on white, steel-blue secondary for the fine rules.
  { name: 'EMS Blue & White',  accent:'#0A4A94', accentLt:'#1D63B5', gold:'#6F94C2', cream:'#FAFAF8', ink:'#0D1B2E', inkMid:'#2A3A50', inkMuted:'#5A6A80' },
];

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

// Default spacing values in px
export const DEFAULT_SPACING = {
  logo:         20,
  org:          10,
  title:        12,   // above and below title (equal)
  presentedTo:   0,   // offset added to auto-calculated margin
  recipient:     6,   // gap above recipient
  paragraph:    16,   // uniform gap: above HR, below HR, below paragraph
  sig:          19,   // gap below signatures
  presentedBy:  12,   // gap above "Presented By"
  date:         10,   // above and below date (equal)
};

// Compute tomorrow's date as default
function tomorrowFormatted() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export const DEFAULT_CERT_DATA = {
  content: {
    title:       'Certificate of Recognition',
    orgName:     'Springfield Volunteer Fire Department',
    recipient:   'Jimmy Smith',
    body:
      'In recognition of *exceptional service* and outstanding contributions to the community. ' +
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ' +
      'ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco ' +
      'laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in ' +
      'voluptate velit esse cillum dolore eu fugiat nulla pariatur. *Excepteur sint occaecat* ' +
      'cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
    presentedBy: 'Presented by Springfield Volunteer Fire Department',
    date:        tomorrowFormatted(),
    sigs: [
      { name: 'Peter Parker', title: 'Photographer' },
      { name: 'Clark Kent', title: 'Daily Planet, Reporter' },
    ],
  },
  format: {
    fontSizes: { logo: 1, org: 1, title: 1, recipient: 1, body: 1, presentedTo: 1, sig: 1, presentedBy: 1, date: 1 },
    spacing:     { ...DEFAULT_SPACING },
    borderMargin:  63,
    fontPairIndex: 0,
    paletteIndex:  0,
    cardStock:     PALETTES[0].cream,
    sizeMode:      '85x11',
    orientation:   'portrait',
    borderStyle:   'classic',
  },
};
