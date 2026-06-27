# Handoff: UPost — Design System & Page Mockups

## Overview
UPost is an automatic social-media publishing platform — *"the calm command center for automatic publishing."* It lets creators, brands, and teams **schedule, queue, repurpose, and release** posts across channels, then learn what performs. This package contains the complete UPost **design system** (tokens, components, brand assets) and **9 hi-fi page mockups** of the product.

Promise: **Plan once. Post everywhere. Learn what performs.**

---

## About the Design Files
The files in this bundle are **design references created in HTML** — prototypes that show the intended look, layout, and behavior. **They are not production code to copy verbatim.** The task is to **recreate these designs in the target codebase's existing environment** (React, Vue, Svelte, SwiftUI, native, etc.), using its established component patterns, routing, and state libraries. If no front-end environment exists yet, pick the most appropriate framework and implement there.

The component source files under `components/` (`*.jsx.txt`, `*.d.ts.txt`) are deliberately simple, self-contained React functions that style everything through CSS custom properties. They are saved with a `.txt` suffix so this reference bundle doesn't compile into the live design system — rename to `.jsx` / `.d.ts` to run them. Treat them as a **faithful spec of each component's API, variants, and styling** — re-map them onto your own component library rather than dropping them in.

## Fidelity
**High-fidelity (hifi).** Colors, typography, spacing, radii, shadows, and interactions are final. Recreate the UI pixel-accurately using your codebase's libraries. All exact values are in the Design Tokens section and in `tokens/*.css`.

---

## Design Tokens
Source of truth: `styles.css` → `@import`s everything in `tokens/`. Reference tokens by their CSS variable name; the raw values are listed here for non-CSS targets.

### Color — brand palette
| Token | Hex | Use |
|---|---|---|
| `--upost-ink` (Signal Ink) | `#101828` | Primary text, logo, primary CTAs |
| `--upost-mint` (Queue Mint) | `#2EE6A6` | Automation, success, motion, "go" |
| `--upost-blue` (Post Blue) | `#4E8CFF` | Links, highlights, data, "queued" |
| `--upost-coral` (Boost Coral) | `#FF6B57` | Alerts, campaign accents only |
| `--upost-yellow` (Creator Yellow) | `#FFD166` | Optimistic moments, "needs review" |
| `--upost-cloud` (Cloud) | `#F7FAFC` | Page backgrounds, panels |

**Ink neutral ramp:** 900 `#101828` · 800 `#1D2939` · 700 `#344054` · 600 `#475467` · 500 `#667085` · 400 `#98A2B3` · 300 `#D0D5DD` · 200 `#E4E7EC` · 100 `#EEF1F5` · 50 `#F7FAFC`.

**Semantic aliases:** `--text-strong` (#101828), `--text-body` (#344054), `--text-muted` (#667085), `--text-subtle` (#98A2B3), `--text-link` (#3B72E6); `--surface-page` (#F7FAFC), `--surface-card` (#FFF), `--surface-sunken` (#F7FAFC), `--surface-ink` (#101828); `--border-subtle` (#E4E7EC), `--border-default` (#D0D5DD).

**Publish status system** (first-class): `queued` = blue `#4E8CFF`, `posting`/`published` = mint `#2EE6A6`/`#14A878`, `review` = yellow `#FFD166`, `alert` = coral `#FF6B57`. Each has a soft fill: queued `#EAF1FF`, posting `#E4FBF2`, review `#FFF8E6`, alert `#FFEEEA`.

### Typography
- **Family:** `Inter` (Google Fonts), fallback `Segoe UI, system-ui`. Mono: `JetBrains Mono`.
- **Weights:** 400 body · 500/600 subheads · 700/800 headlines.
- **Scale (px):** display 64/800 · h1 48/700 · h2 34/700 · h3 22/600 · lg 18 · base 16 · sm 15 · caption 13 · micro 12.
- **Line height:** tight 1.1 (headlines) · normal 1.5 (body).
- **Tracking:** `-0.02em` large headlines; `0.08em` uppercase micro-labels (eyebrows).

### Spacing — 8px grid
4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96. Layout: sidebar width **248px**; content max-width 1080–1200px.

### Radii — **rounded rectangles under 20px (hard brand rule)**
xs 6 · sm 8 · md 12 (inputs/small cards) · lg 16 (panels/schedule cards) · xl 18 (largest) · pill 999 (badges, chips only).

### Shadows — soft, low, ink-tinted
- `--shadow-sm`: `0 1px 3px rgba(16,24,40,.08), 0 1px 2px rgba(16,24,40,.04)` (default card)
- `--shadow-md`: `0 4px 12px rgba(16,24,40,.08), 0 2px 4px rgba(16,24,40,.04)` (hover)
- `--shadow-lg`: `0 12px 28px rgba(16,24,40,.10), 0 4px 8px rgba(16,24,40,.05)`
- `--shadow-xl`: `0 24px 48px rgba(16,24,40,.14)` (modals/drawers)
- Focus ring: `0 0 0 3px rgba(78,140,255,.35)`

### Motion — quick, calm, no bounce
Durations 120/200/320ms. Standard ease `cubic-bezier(0.2,0,0,1)`; out `cubic-bezier(0.16,1,0.3,1)`. Buttons translateY(-1px) hover; cards translateY(-2px) + shadow-md hover. No squash/overshoot.

---

## Components
Each is in `components/<group>/<Name>.jsx` with a `.d.ts` props contract and `.prompt.md` usage note.

- **core/** — `Button` (variants: primary/accent/secondary/ghost/danger; sizes sm 34 / md 42 / lg 50; iconLeft/iconRight, fullWidth, disabled), `IconButton` (ghost/solid/outline; 30/38/44), `Badge` (status pill; tones neutral/queued/posting/published/review/alert; `dot`), `Card` (white surface, `--border-subtle`, `--shadow-sm`, radius lg; `interactive` adds hover lift; padding none/sm/md/lg).
- **forms/** — `Input` (label, leading icon, help/error), `Select` (styled native, options string|{value,label}), `Switch` (mint when on), `Checkbox` (mint fill, ink check).
- **data/** — `Avatar` (image or initials; deterministic brand-color fallback; rounded|circle).
- **navigation/** — `Tabs` (segmented control on `--surface-sunken`; active pill is white + shadow-xs).
- **product/** — `ScheduleCard` (THE signature component: status accent rail + time block + status badge + channel chips + caption preview + optional thumbnail; whole card clickable), `ChannelChip` (generic colored initial tile + name; `active` fills Ink — **never use real platform logos**).

---

## Screens / Views
All app screens share a chrome: **248px left sidebar** (logo, mint "New post" button, nav, channels list with mint connected-dots, user block) + **sticky top bar** (title, subtitle, search, view tabs, bell). Body is a scrolling `--surface-page` region, content centered with a max-width. Files: `pages/*.html`. Each page has a **"Show notes" toggle (bottom-right)** opening a right drawer of numbered annotations — read those for per-section intent.

1. **Login (`login.html`)** — Two-column split. Left (`--surface-card`): logo, eyebrow, display headline "Your content keeps moving.", lede, `Input` email/password with leading icons, Ink primary "Sign in", two secondary SSO buttons, "Create an account" link. Right pane is full **Ink** with translucent (`rgba(255,255,255,.06)`) queue-preview cards. Collapses to single column on mobile (Ink pane hidden).
2. **Onboarding (`onboarding.html`)** — Centered `Card` (620px). 3-step stepper (active = Ink circle, done = mint check, upcoming = muted). "Connect your channels" with a 3-col grid of channel toggle buttons (selected = 2px mint border + mint-soft bg + check icon). Footer: count + Ink "Continue". "Skip for now" top-right.
3. **Calendar (`calendar.html`)** — 7-column week grid (each column min 150px → horizontal scroll on mobile). Today column underlined in mint with "TODAY" tag. Post chips show status dot + time + channel tile + 2-line caption; dashed "Add" per day. Top toolbar: prev/next/Today + status count badges. Calendar/Queue tabs in top bar.
4. **Queue (`queue.html`)** — Chronological list (max 760px) grouped by day with counts. Each post is a `ScheduleCard`. Toolbar: Select (bulk), channel filter, accent "New post".
5. **Composer (`composer.html`)** — Two-column (1.4fr editor / 1fr preview), stacks under 760px. Editor: channel `ChannelChip` row, caption textarea + toolbar + char count, Date/Time `Select`s, "Auto-publish at best time" `Switch`. Preview: channel post mock updating live with the caption. Sticky commit `Card`: status badge + "Save draft" (secondary) / "Schedule post" (primary).
6. **Analytics (`analytics.html`)** — KPI `Card` row (`grid-4` → 2 → 1): Posts published, Reach, Engagement, Failed posts, each with icon + delta (mint up / coral down). Engagement bar chart (best day highlighted mint). Top-channel horizontal bars in channel colors. Week/Month/Quarter tabs + Export.
7. **Inbox (`inbox.html`)** — Two-pane (340px list / detail), stacks under 760px. List rows: avatar + channel-tile badge, name, unread mint dot, snippet, type `Badge`. Detail: header, "On post:" context chip, message bubble, sticky reply `Input` + Ink "Reply".
8. **Settings (`settings.html`)** — Stacked section `Card`s (max 760px): Workspace profile (avatar + name/handle inputs), Connected channels (rows with Connected badge or coral "Reconnect"), Automation defaults (3 `Switch`es), Team & roles (member rows with role `Select` + invite).
9. **Billing (`billing.html`)** — Ink current-plan banner (plan + usage stats + renewal). Plan tier grid (`grid-3`): Creator / Studio (current, Ink outline) / Team (popular, mint outline + badge), each with price, feature checks, CTA. Monthly/Annual tabs. Payment method + Invoices `Card`s side by side.

`pages/index.html` is a hub linking all of the above.

---

## Interactions & Behavior
- **Navigation:** sidebar items and most cards are links/clicks routing between pages. In a real app these become router routes; the modal composer can be either a route or an overlay (the design system also ships a modal version in `ui_kits/app/ComposerModal.jsx`).
- **Hover:** buttons lift 1px + darken; cards lift 2px to `--shadow-md`; nav/ghost items get a `--surface-sunken` wash.
- **Toggles/switches** animate the thumb with the `out` easing; tabs swap the white active pill instantly.
- **Composer** updates the live preview from the caption field; channel chips toggle selection (Ink fill when active).
- **Status states** drive color everywhere: queued (blue) → posting (mint) → published (mint) or failed (coral); needs-review (yellow). A disconnected channel turns a queued post into an `alert` and surfaces a "Reconnect" action.
- **Responsive:** ≤900px the sidebar becomes a hamburger drawer (with scrim), search hides, grids collapse; ≤560px KPI grid goes single-column. See `pages/wire.css` media queries.
- **Annotations** are a design aid only — do **not** ship the "Show notes" drawer or `.anno-*` elements.

## State Management (per screen)
- **Composer:** `caption` (string), `selectedChannels` (set), `autoPublish` (bool), date/time selections.
- **Onboarding:** `step`, `connectedChannels` (set), per-channel OAuth status.
- **Inbox:** `activeThread`, read/unread per item, filter (All/Unread).
- **Calendar/Queue:** the post list (time, status, channels, caption, thumb) + current week / filters.
- **Settings:** profile fields, channel connection states, automation flags, team roster + roles.
- **Billing:** current plan + usage, billing interval (monthly/annual), payment method, invoice list.
- **Auth:** session; "Sign in" routes to Calendar.

Data is mocked in each file's top-of-script constants — replace with real fetches.

---

## Assets
`assets/` — UPost logo + icon, **the only drawn brand graphics**:
- `upost-logo.svg` / `upost-logo-inverse.svg` — full lockups (light / dark).
- `upost-icon.svg` — standalone glyph. `upost-icon-tile.svg` — app-icon tile (favicon/avatar).
- **Note:** these were reconstructed from the brand manual's text description (the source PDF is vector-only). Swap in official artwork if available.

**Icons:** [Lucide](https://lucide.dev) (v0.460.0), 2px stroke, loaded via CDN in the mockups. Substitute your codebase's icon set if it has one (match the even-stroke line style). Icon names used appear as `<Icon name="…">` / `data-lucide` in the page files.

**Fonts:** Inter + JetBrains Mono via Google Fonts (`tokens/fonts.css`). Self-host if your project requires offline fonts.

**Channels** are always rendered as **generic colored initial tiles, never platform logos** (brand rule).

---

## Files
- `styles.css` — global entry (links the token files).
- `tokens/` — `fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `base.css`.
- `assets/` — logos + icon.
- `components/` — component source as `*.jsx.txt` + `*.d.ts.txt` (suffixed so they don't compile into the live design system; rename to `.jsx`/`.d.ts` to use) plus `.prompt.md` usage notes and per-group `.card.html` demos.
- `screens/` — PNG screenshots of each page mockup for quick visual reference.
- `pages/` — the 9 page mockups + `index.html` hub + `chrome.jsx` (shared sidebar/topbar/annotations) + `wire.css` (layout + responsive).
- `_ds_bundle.js` — compiled bundle of all components (so the page mockups render offline). The pages read components from `window.UPostDesignSystem_472f10`.
- `BRAND_GUIDE.md` — full brand strategy, voice/tone (CONTENT FUNDAMENTALS), and VISUAL FOUNDATIONS.
- `SKILL.md` — brand summary at a glance.

### Running the mockups locally
Serve the handoff folder with any static server (e.g. `npx serve` or `python3 -m http.server`) and open `pages/index.html`. Opening via `file://` may block the module/CDN loads — use a local server.

---

## Content / Voice rules (apply to all copy)
Useful before clever. Lead with the user **outcome**; active verbs (**queue · publish · schedule · learn · repeat**); concrete numbers/states; sentence case; calm and optimistic; three-beat cadence ("Plan once. Post everywhere. Learn what performs."). Emoji only inside sample user content, never in UI chrome. Coral text never below 18pt on white (a11y).
