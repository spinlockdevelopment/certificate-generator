// Run: node tests/validate-defaults.mjs
// Checks defaults.json passes validation and that broken configs are rejected.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { validateDefaults } from '../js/validate-defaults.js';

const layout = { borderStyles: ['classic', 'lite', 'modern', 'none'], orientations: ['portrait', 'landscape'], sizeModes: ['85x11', '8x10'] };
const good = JSON.parse(readFileSync(new URL('../defaults.json', import.meta.url)));
validateDefaults(good, layout);

const broken = mutate => { const d = structuredClone(good); mutate(d); return d; };
const rejects = (name, d, msg) => assert.throws(() => validateDefaults(d, layout), msg, name);
rejects('no logos',          broken(d => { d.logos = []; }),                  /"logos" must be a non-empty array/);
rejects('logo without src',  broken(d => { delete d.logos[0].src; }),         /logos\[0\]\.src/);
rejects('preset bad index',  broken(d => { d.presets[1].paletteIndex = 99; }), /presets\[1\]\.paletteIndex out of range/);
rejects('preset bad border', broken(d => { d.presets[0].borderStyle = 'x'; }), /borderStyle unknown/);
rejects('unknown default',   broken(d => { d.defaultPreset = 'police'; }),    /defaultPreset/);
rejects('missing content',   broken(d => { delete d.content.orgName; }),      /content/);
rejects('bad size mode',     broken(d => { d.format.sizeMode = 'A4'; }),      /sizeMode/);
rejects('no cards block',    broken(d => { delete d.cards; }),                /"cards" needs/);
rejects('card without text', broken(d => { delete d.cards.front; }),          /"cards" needs/);
rejects('card no back text', broken(d => { delete d.cards.back; }),            /"cards" needs/);
rejects('card no footnote',  broken(d => { delete d.cards.footnote; }),         /footnote/);
rejects('back to script',    broken(d => { d.app.back = { href: 'javascript:alert(1)', label: 'Back' }; }), /app\.back/);
rejects('back off-site //',  broken(d => { d.app.back = { href: '//evil.example', label: 'Back' }; }), /app\.back/);
validateDefaults(broken(d => { d.app.back = { href: '/', label: 'Back' }; }), layout);
rejects('card logo no src',  broken(d => { d.cards.logos = [{ name: 'x' }]; }),   /cards\.logos/);
validateDefaults(broken(d => { d.cards.logos = []; }), layout);
validateDefaults(broken(d => { delete d.cards.logos; }), layout);
console.log('validate-defaults: ok');
