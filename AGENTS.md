# Certificate Generator — AGENTS.md

## Operating Mode
Lean and mean. Active every response.

Prose: Answer first. Use concise, active sentences and plain technical
English, broadly following ASD-STE100. Avoid filler, repetition, and
unnecessary explanation. Full sentences for explanations; fragments fine
for status. Explain in the cheapest form that lands: a sentence; a diagram
for a mechanism, flow, or structure; an HTML page for long or revisited
material. Never state the audience, level, or style; write that way.

Code: find every place the change must reach (callers, tests, fixtures,
config) and finish what it breaks; that is the scope. Leave out what nobody
asked for, and say so. Prefer what the repo, the standard library, the
platform and the installed dependencies already give. Add a well-maintained
library when it does the job better than code you would write and maintain,
and name it. For user-facing UI the quality of the result is the
requirement: polish there is scope, not an extra.
Fix a bug at its root cause, at the shared call site. Moved code keeps its
validation and error handling. Mark a deliberate shortcut
`// lean: <ceiling>, <upgrade path>`. Keep input validation at trust
boundaries, error handling against data loss, security, accessibility, and
anything explicitly requested. Logic with branches, parsing, money or
security gets a runnable check.

Loop: this file is the handoff between sessions. `## Goal` says what done
means and the command that proves it; `## Next` is where the next session
starts. Work that will outlast this session gets a Goal: write it from the
user's request, with its check, and tell them. Rules are binding in their
area. A correction or failed approach that would recur becomes one Rule
line. A check only a person can make goes to `AGENTS-VERIFY.md`, later work
to `AGENTS-BACKLOG.md`; neither file is loaded, so read them only when the
task needs them. Before each commit, checkpoint: bring `## Next` and the
Rules up to date and commit this file with the work, so a session that ends
without `/endsession` loses nothing. `/endsession` closes the session
(final Rules and Next, commit, push) and ships per `## Done` when the Goal
is met. History is `git log`.

## Project & Stack
Browser certificate generator for Springfield VFD (fire) and EMS awards, plus a folded-card page (Thank You). Live on GitHub Pages: https://spinlockdevelopment.github.io/certificate-generator/ (deployed from `main`, root). Print targets: 8.5" × 11" full page, or 8" × 10" centered on 8.5×11 for mat framing (toolbar toggle).
- Static HTML + CSS + ES modules. No build, no lint.
- Alpine.js v3 vendored (`js/vendor/alpine.esm.min.js`, 3.14.9, MIT): no third-party script runs on a host that serves this page beside its sign-in. Only outside request: Google Fonts.
- All defaults come from `defaults.json`; never hardcode its values in HTML or JS.
- Commits: imperative subject, body bullets, `Co-Authored-By` trailer.

## Commands
- Test: `node tests/validate-defaults.mjs` (validates `defaults.json` and the validator's rejections)
- Serve: `python3 -m http.server` (ES modules and the `defaults.json` fetch fail from `file://`)
- Preview: `preview_start` name `static` (`.claude/launch.json`, 127.0.0.1:8765, no-cache, backlog 128)
- Pages build status: `gh api repos/spinlockdevelopment/certificate-generator/pages/builds/latest --jq '.status+" "+.commit'`
- Print: select size in toolbar → Chrome or Edge → Ctrl+P → More Settings → uncheck Headers and Footers → Margins: None.

## Architecture & Layout
`js/config.js` fetches and validates `defaults.json` (top-level `await`), then exports fonts, palettes, logos, presets and default text. `index.html` builds its selects, menus, title and fonts link from config before `Alpine.start()`; a bad config shows an on-page error. `Alpine.store('cert')` is the single source of state. `.cert` is a fixed, absolutely laid-out container sized by `--w`/`--h`. Detail: [agents-architecture.md](agents-architecture.md); cards: [agents-cards.md](agents-cards.md).
| Path | Purpose |
|------|---------|
| `index.html` | Markup, Style/Size/Spacing panel, inline wiring script |
| `card.html`, `js/card.js`, `css/card.css` | Folded cards: 2 per sheet, linked or separate text, own state |
| `defaults.json` | Default content, presets, palettes, logos, card stocks; validated by `js/validate-defaults.js` |
| `js/config.js` | Sole reader of `defaults.json`; `SIZE_MODES`, `certDims()`, orientations, border styles, font size bases (tied to CSS) |
| `js/store.js` | Alpine store: state, `applyMode()`, persistence, save/load, reset |
| `js/storage.js` | localStorage helpers |
| `js/cert-render.js` | CSS vars, `.cert` classes, `scaleCert()`, `adjustSpacing()`, `buildAppMenu()` |
| `js/body-text.js` | Plain-text editing, raw ↔ view rendering |
| `logos/` | Bundled VFD, EMS and card-only Christmas logos |
| `css/` | base tokens, toolbar, panel, cert (borders, landscape), print, card |
| `tests/` | Node checks, no framework |

## Done
- Committed and pushed on a branch; PR to `main`.
- Merge: `gh pr merge <n> --merge --delete-branch` (merging to `main` deploys Pages).
- Verify the Pages build reaches `built` for the merge commit (Commands).

## Rules
- Test in a separate origin (`127.0.0.1` vs `localhost`) or tab; never write localStorage in the user's preview tab. It overwrote an in-progress certificate.
- Get a baseline from `git archive HEAD` into the scratchpad; never `git stash` the user's work. Stash is blocked as unsafe.
- Serve previews with a no-cache server with `request_queue_size` ≥ 64. The default backlog of 5 resets parallel module loads, and cached modules hide new exports.
- After any layout, font or text-size change, measure fit for every font × orientation × size combo (content height vs `.content` inner height). The long sample text overflows easily.
- Never delete an existing logo or asset when adding an alternative; keep it and make the choice selectable. A deletion was reverted.
- Never hand-draw logos; use artwork the user supplies. A drawn Star of Life was rejected.
- Supplied logo art with a solid background: make it transparent (flood fill from the edges, then scale) before adding it.
- Ship through a branch and PR per `## Done`, even when told "push". A direct push to `main` skips review and deploys.
- Fetch and merge `origin/main` into the branch before opening a PR. Other sessions merge to `main` meanwhile.
- `adjustSpacing()` measures in the next frame: await two rAFs before reading margins, or the check reads the zeroed state.
- In preview checks, fire `FocusEvent`s by hand (`dispatchEvent`) on editable fields. `focus()`/`blur()` fire nothing in the pane.
- Check print with headless Chrome `--print-to-pdf` and a page count. A screenshot hides page breaks.
- Size layouts from `documentElement.clientWidth`, not `window.innerWidth`. On phones `innerWidth` grows with overflowing content.
- Bind a new field in HTML so a missing value shows empty (`x-text`, or `|| ''`). Pages serves a new page with the cached old script for ~10 min.
- Append only to fonts, palettes and certificate logos in `defaults.json`. They are saved by index.
- Cards: read [agents-cards.md](agents-cards.md) first.

## Next
Card back text moved to the bottom in the footnote style (PR #13, merged). Next: the user prints test sheets on card stock (see `AGENTS-VERIFY.md`). Then the P2 items in `AGENTS-BACKLOG.md`.

## Notes & Pointers
- [AGENTS-VERIFY.md](AGENTS-VERIFY.md) — checks only a person can make
- [AGENTS-BACKLOG.md](AGENTS-BACKLOG.md) — later work, P1 to P3
- [agents-architecture.md](agents-architecture.md) — certificate architecture, design tokens, logos, tenant deploys
- [agents-cards.md](agents-cards.md) — folded-card page: sheet, duplex, state, print safety, card rules
- `README.md` — user-facing usage; keep it in sync.
- History: `git log`, not this file.
