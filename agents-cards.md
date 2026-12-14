# Folded cards

Detail and rules for the folded-card page: `card.html`, `js/card.js`, `css/card.css`.

## Rules
- Keep both cards upright on screen; rotate the lower one in print CSS only. An upside-down card on screen was rejected.
- Put extra text (footnote, back) at the panel bottom in the small grey footnote style. Message-style back text at the top was rejected.
- Keep ink 0.45" clear of every edge, the cut and the fold; no frames near those lines. Print must stay exactly two pages.

## Structure
- Default text: Thank You. Reuses `config.js`, `applyPalette()`, `applyFontPair()`, `fillSelect()` and the body-text helpers. Does not use `.cert`, `store.js` or `print.css`.
- Page switcher: the toolbar title on both pages is a dropdown (`buildAppMenu()` in `js/cert-render.js`, a native `popover`) listing `app.title` and `cards.title`. Hidden at ≤560px; phones use the "Make Cards" link in the Style panel and the "Certificates" toolbar link.
- Sheet: two cards per 8.5×11 sheet. Cut across at 5.5", fold each half to 4.25" × 5.5" (A2 envelope, 4⅜" × 5¾"). Page 1 is the outside (back | front), page 2 the inside (blank | message).
- Duplex: print CSS rotates the lower card 180° (`.half + .half`), so the sheet reads the same either way up and long-edge or short-edge flip both work for linked cards. With a short-edge flip the two insides swap cards, so unlinked cards that differ need a long-edge flip.
- Linked cards: `linked` (default on) makes both cards show and edit `cards[0]`; off, each card has its own text (`cards[0]` top, `cards[1]` bottom). Logo, font, stock and text size are shared.
- Default text: `cards.front`, `cards.message`, `cards.back` and `cards.footnote` in `defaults.json`. The message uses the certificate body's `*em*` markup. `back` is plain text at the bottom of the back panel in the footnote style; an empty back or footnote prints nothing.
- Logos: optional `cards.logos` (`name`, `src`) lists logos offered on the card page only, after the shared `logos`. The card saves its logo by `src`, not by index. `logos/fire_christmas_logo.webp` is one (512px WebP with alpha, background removed).
- Colours: no palette picker; cards use the default preset's palette.
- State: localStorage `card_state`, separate from `cert_state`. Style defaults come from `defaultPreset`.
