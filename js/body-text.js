// js/body-text.js
//
// The body paragraph has two modes that must look the same:
//   view mode: raw text rendered with *asterisk* runs as <em>
//   edit mode: the raw text itself, asterisks visible
// The store's raw string is the single source of truth. We never parse the
// element's HTML back into text: that is what leaked "&nbsp;" and dropped
// line breaks. Both modes use `white-space: pre-wrap` (cert.css), so line
// breaks and repeated spaces render identically in each.

const escapeHTML = s => s
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

// Bodies saved before this fix can hold literal "&nbsp;" text (the old
// edit-mode round trip wrote it into the raw string). Clean on load.
export function cleanLegacyBody(raw) {
  return String(raw ?? '').replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ');
}

// Raw text → safe HTML for view mode. Newlines stay as \n (pre-wrap shows them).
export function toHTML(raw) {
  return escapeHTML(raw).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
}

// Read what the user typed. innerText turns Chrome's <div>/<br> line breaks
// into \n; non-breaking spaces become plain spaces.
export function readPlainText(el) {
  return el.innerText
    .replace(/\r\n?/g, '\n')
    .replace(/ /g, ' ');
}

// Make a contenteditable field accept plain text only, so pasted text and
// typed line breaks never carry HTML or foreign fonts into the certificate.
export function makePlainEditable(el) {
  try { el.contentEditable = 'plaintext-only'; } catch (e) { /* older browser */ }
  if (el.contentEditable !== 'plaintext-only') {
    el.contentEditable = 'true';
    el.addEventListener('paste', e => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    });
  }
}

export function initBodyText(adjustSpacing, onBodyChange) {
  const p    = document.querySelector('.body-text');
  const hint = document.getElementById('hint-popup');
  makePlainEditable(p);

  p.addEventListener('focus', () => {
    p.textContent = Alpine.store('cert').content.body;
    hint.classList.add('visible');
  });

  p.addEventListener('blur', () => {
    // Trim only the ends; blank lines inside the paragraph are kept.
    const raw = readPlainText(p).replace(/^\s+|\s+$/g, '');
    if (onBodyChange) onBodyChange(raw);
    p.innerHTML = toHTML(raw);
    hint.classList.remove('visible');
    adjustSpacing();
  });

  p.addEventListener('input', () => adjustSpacing());
}
