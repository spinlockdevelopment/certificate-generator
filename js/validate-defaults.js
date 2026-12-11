// js/validate-defaults.js
//
// Checks a defaults.json object (the tenant config) before the page uses it.
// Throws a readable message for anything the page cannot run without.
// No side effects, so Node can run it: node tests/validate-defaults.mjs
export function validateDefaults(d, { borderStyles, orientations, sizeModes }) {
  const errs = [];
  const list = (k, fields) => {
    const arr = k.split('.').reduce((o, part) => o?.[part], d);   // "cards.types" → d.cards.types
    if (!Array.isArray(arr) || !arr.length) return errs.push(`"${k}" must be a non-empty array`);
    arr.forEach((item, i) => fields.forEach(f => {
      if (typeof item?.[f] !== 'string' || !item[f]) errs.push(`${k}[${i}].${f} must be a non-empty string`);
    }));
  };
  list('fontPairs', ['name', 'heading', 'bodyFf']);
  list('palettes',  ['name', 'accent', 'accentLt', 'gold', 'cream', 'ink', 'inkMid', 'inkMuted']);
  list('cardStocks', ['name', 'color']);
  list('logos',     ['name', 'src']);
  list('presets',   ['id', 'label', 'borderStyle', 'orientation']);
  list('cards.types', ['id', 'name', 'front', 'message']);
  if (typeof d?.cards?.title !== 'string' || typeof d.cards.footnote !== 'string')
    errs.push('"cards" needs string title and footnote (footnote may be empty)');
  // Optional logos offered on the card page only, after the shared ones; may be empty.
  const cl = d?.cards?.logos;
  if (cl !== undefined && !(Array.isArray(cl) && cl.every(l => l?.name && typeof l.name === 'string' && l?.src && typeof l.src === 'string')))
    errs.push('"cards.logos" must be an array of { name, src }');
  const inRange = (v, k) => Number.isInteger(v) && v >= 0 && v < (d[k]?.length ?? 0);
  (Array.isArray(d?.presets) ? d.presets : []).forEach((p, i) => {
    if (!inRange(p.fontPairIndex, 'fontPairs')) errs.push(`presets[${i}].fontPairIndex out of range`);
    if (!inRange(p.paletteIndex, 'palettes'))   errs.push(`presets[${i}].paletteIndex out of range`);
    if (!inRange(p.logoIndex, 'logos'))         errs.push(`presets[${i}].logoIndex out of range`);
    if (!borderStyles.includes(p.borderStyle)) errs.push(`presets[${i}].borderStyle unknown`);
    if (!orientations.includes(p.orientation))  errs.push(`presets[${i}].orientation unknown`);
  });
  if (!d?.presets?.some?.(p => p.id === d.defaultPreset)) errs.push('"defaultPreset" must name a preset id');
  const c = d?.content;
  if (!c || !['title', 'orgName', 'recipient', 'body', 'presentedBy'].every(k => typeof c[k] === 'string'))
    errs.push('"content" needs string title, orgName, recipient, body, presentedBy');
  if (!Array.isArray(c?.sigs) || !c.sigs.length) errs.push('"content.sigs" must be a non-empty array');
  if (typeof d?.newSignature?.name !== 'string') errs.push('"newSignature" needs name and title');
  const f = d?.format;
  if (!f?.fontSizes || !f?.spacing || typeof f.borderMargin !== 'number' || !sizeModes.includes(f.sizeMode))
    errs.push('"format" needs fontSizes, spacing, numeric borderMargin and a known sizeMode');
  // Optional link back to a host app: a path on this site or an https URL, never javascript: or the like.
  const b = d?.app?.back;
  if (b !== undefined && (typeof b?.label !== 'string' || !b.label || typeof b?.href !== 'string' || !/^(\/(?!\/)|https:\/\/)/.test(b.href)))
    errs.push('"app.back" needs a label and an href that starts with / or https://');
  if (errs.length) throw new Error(errs.join('\n'));
  return d;
}
