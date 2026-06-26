# UPost Design System

> **Automatic posting, timed to perform.**

UPost is an automatic social-media publishing platform — *"the calm command center for automatic publishing."* It helps creators, brands and teams **schedule, queue, repurpose, and release** content across channels with less friction and more confidence. This repository is the canonical design system: brand strategy, color and type tokens, reusable React components, and a full app UI kit.

- **Promise:** Plan once. Post everywhere. Learn what performs.
- **Audience:** Creators, social media managers, founders, agencies, and small teams who need a reliable publishing rhythm without living inside every platform.
- **Personality:** Clear, quick, optimistic, and quietly powerful — a capable operator. Friendly enough for creators, credible enough for teams.

## Source materials
- **`uploads/UPost_Brand_Manual.pdf`** (Version 1.0, 8 pages) — the single source of truth for this system. All colors, typography, voice rules, logo description, and design-language guidance are drawn from it.
- The manual notes its own reference: *"The brand direction was informed by the social-media-management category language and feature framing visible on Later.com, then translated into an original UPost identity."* UPost is an **original identity** — do not reuse any third-party brand's marks or assets.

> ⚠️ **Asset note:** The brand manual is a vector PDF that could not be rasterized in this environment, so the logo lockup and icon in `assets/` were **rebuilt from the manual's written description** ("a U-shaped publishing lane with an upload arrow and scheduling signals"). If you have the original logo vector files, please share them so we can swap in the authoritative artwork.

---

## CONTENT FUNDAMENTALS — how UPost writes

UPost's voice is **useful before it is clever.** Copy is concrete, active, and short. The product sounds like a capable operator talking to a busy creator.

**Core rules (from the manual):**
- **Lead with the user outcome**, not the feature. "Your content keeps moving" — not "AI-powered scheduling engine."
- **Use active verbs.** The brand's working vocabulary is literally a verb loop: **queue · publish · schedule · learn · repeat.**
- **Keep platform language plain.** No jargon, no hype, no inflated AI buzzwords.
- **Be concrete.** Real numbers, real states: "12 posts published across 3 channels," "Scheduled for Tue 9:00 AM."

**Voice & tone**
- **Person:** Speaks to the user as **"you"** ("Your content keeps moving," "Pick up where your schedule left off"). Refers to itself as UPost, rarely "we."
- **Casing:** Sentence case for everything — headlines, buttons, labels. Reserve ALL-CAPS only for tiny eyebrow/label text (with wide letter-spacing).
- **Tone:** Calm, confident, optimistic. Quietly powerful — never loud or salesy.
- **Punctuation:** Short declarative sentences. The signature cadence is the **three-beat period stack**: *"Plan once. Post everywhere. Learn what performs."* / *"Plan once. Queue everywhere."*
- **Emoji:** Used **sparingly and only in user-generated content** (e.g. a sample caption "Behind the scenes from launch week 🎬"). Never in product chrome, UI labels, headlines, or marketing copy.

**Examples that sound like UPost**
- "Plan once. Post everywhere."
- "Queue 12 posts across 3 channels."
- "Your Tuesday batch is ready to publish."
- "Auto-publish at your best time."

**Examples that do NOT sound like UPost**
- "Revolutionize your content with AI synergy." (hype + jargon)
- "Leverage next-gen omni-channel paradigms." (jargon)
- "Effortlessly supercharge engagement!!!" (loud, exclamatory)

---

## VISUAL FOUNDATIONS

The product should feel **organized, fast, and trustworthy.** Ink and white do the heavy lifting; mint and blue signal action; coral is reserved for attention. Generous white space and high contrast throughout.

**Color** — see `tokens/colors.css`.
- **Signal Ink `#101828`** — primary text, logo, primary CTAs. The workhorse.
- **Cloud `#F7FAFC`** — page backgrounds and panels. Almost everything sits on Ink-on-Cloud.
- **Queue Mint `#2EE6A6`** — automation, success, motion. The "go" accent (publish, on-states, the upload arrow).
- **Post Blue `#4E8CFF`** — links, highlights, data/charts, the "queued" status.
- **Boost Coral `#FF6B57`** — alerts and campaign accents only. **Never** coral text on white below 18pt (accessibility rule from the manual).
- **Creator Yellow `#FFD166`** — optimistic moments, "needs review" status.
- A 10-step **Ink neutral ramp** is derived for text, borders and surfaces.

**Typography** — see `tokens/typography.css`.
- **Family:** Inter (a clean humanist sans; the manual lists "Segoe UI or Inter"). Loaded from Google Fonts; JetBrains Mono for data/monospace.
- **Weights:** Bold (700/800) headlines, medium (500/600) subheads, regular (400) body.
- **Scale:** H1 48–72 · H2 28–40 · H3 18–24 · body 15–18 · captions 12–14.
- **Tracking:** Tight (-0.02em) on large headlines; wide caps for micro labels.

**Spacing & layout** — see `tokens/spacing.css`.
- **8px base grid.** Generous white space is a brand value.
- Fixed app chrome: a **248px left sidebar** + top bar; content scrolls within.

**Corner radii** — **the signature constraint: rounded rectangles UNDER 20px.** Tokens cap at `--radius-xl: 18px`. Inputs/small cards 12px, panels/schedule cards 16px. Pills (999px) for badges and channel chips only. Never large blobby radii.

**Cards** — white surface, **1px subtle ink border (`--border-subtle`)**, **soft low shadow** (`--shadow-sm`), radius 16px. Interactive cards lift 2px and deepen to `--shadow-md` on hover. The shadow system is soft and low — *no harsh drop shadows.*

**Shadows** — a layered, low-opacity ink-tinted system (`--shadow-xs → --shadow-xl`). Trustworthy, not flashy.

**Backgrounds** — flat Cloud or white. **No heavy gradients** (an explicit manual "Do Not"). The login/marketing surface uses a solid **Ink** panel with translucent white queue cards layered on it. No textures, no stock photography for chrome; imagery shows **real workflows** (calendars, queues, publish states) — never vague stock scenes.

**Brand motifs** — two recurring devices (see `guidelines/brand-motifs.card.html`):
1. **Queue stacks** — stacked rounded cards, each with a colored status rail, implying a pipeline of scheduled posts.
2. **Motion lines** — horizontal rounded bars of decreasing length in mint/blue/coral, implying movement and timing. The logo's upload arrow echoes this.

**Status color language** — automation states are a first-class color system: **queued (blue), posting (mint), published (mint), needs review (yellow), alert/failed (coral).** Each has a soft-fill variant for badges and a solid for rails/dots.

**Borders** — hairline 1px in the ink ramp (`--border-subtle` #E4E7EC default, `--border-default` #D0D5DD for inputs). Focus uses a 1.5–2px blue border + 3px blue focus ring (`--shadow-focus`).

**Motion** — quick and calm. Durations 120/200/320ms; standard ease `cubic-bezier(0.2,0,0,1)`. Buttons translateY(-1px) on hover; cards translateY(-2px). **No bounce, no playful overshoot** — movement implies reliable timing, not whimsy.

**Hover / press states** — hover: subtle lift + slightly darker fill (primary → `--ink-800`, accent → `--mint-600`) or a sunken-gray wash on ghost/secondary. Switches/toggles animate the thumb with `--ease-out`. No shrink-on-press; the system favors lift over squash.

**Transparency & blur** — used sparingly: the composer modal overlays `rgba(16,24,40,0.45)` with a light `backdrop-filter: blur(2px)`; the dark marketing panel uses `rgba(255,255,255,0.06)` translucent cards. Not a glassmorphism-heavy system.

**Imagery vibe** — bright, real, warm-neutral. Workflow-focused. Avoid moody/cool/grainy filters.

**Iconography** — crisp, even-stroke line icons (see ICONOGRAPHY below).

---

## ICONOGRAPHY

The brand manual calls for **"crisp iconography"** and short, action-oriented UI but does **not** name or ship a specific icon set, and there is no icon font or SVG sprite in the source material.

- **Substitution (flagged):** We use **[Lucide](https://lucide.dev)** (v0.460.0) via CDN as the UPost icon set — a crisp, open-source, even-2px-stroke line family that matches the "clear, quick" personality. The app UI kit loads it through `ui_kits/app/icon.jsx` (`<Icon name="…" />`). **If UPost has an official icon set, please share it and we'll replace Lucide.**
- **Style:** Line icons, 2px stroke, rounded joins, 16–20px in product chrome. Stroke color follows text color; active nav icons take Post Blue.
- **Logo / brand mark:** SVG, in `assets/` — the only "drawn" brand graphic. Full lockup for marketing; icon/tile for product UI, favicons, and avatars (per the manual's logo rules). Minimum sizes: 112px wide for the full lockup, 32px for the icon.
- **Channel representation:** Channels (Instagram, LinkedIn, etc.) are shown as **generic colored initial tiles**, never platform logos — an explicit brand "Do Not" (don't mimic social platform logos).
- **Emoji:** Not used as UI iconography. Only appears inside sample user content (captions).
- **No unicode glyphs** are used as icons.

---

## INDEX / MANIFEST

**Root**
- `styles.css` — global entry point (consumers link this). `@import` lines only.
- `readme.md` — this file.
- `SKILL.md` — Agent Skill wrapper for downloadable use.

**`tokens/`** (all `@import`ed by `styles.css`)
- `fonts.css` — Inter + JetBrains Mono via Google Fonts.
- `colors.css` — brand palette, ramps, semantic + status aliases.
- `typography.css` — families, weights, type scale, tracking.
- `spacing.css` — 8px spacing, radii (<20px), shadows, motion, layout.
- `base.css` — element resets + brand defaults + `.upost-eyebrow` helper.

**`assets/`**
- `upost-logo.svg` / `upost-logo-inverse.svg` — full lockups (light / dark).
- `upost-icon.svg` — standalone glyph.
- `upost-icon-tile.svg` — app-icon tile (ink rounded square).

**`components/`** — reusable React primitives (namespace `window.UPostDesignSystem_*`)
- `core/` — `Button`, `IconButton`, `Badge` (status pills), `Card`.
- `forms/` — `Input`, `Select`, `Switch`, `Checkbox`.
- `data/` — `Avatar`.
- `navigation/` — `Tabs`.
- `product/` — `ScheduleCard` (the signature queue card), `ChannelChip`.

Each directory has a `*.card.html` showcase (Design System tab → **Components**), and each component has a `.d.ts` contract + `.prompt.md` usage note.

**`ui_kits/app/`** — high-fidelity interactive recreation of the publishing dashboard (login → calendar → queue → analytics → composer). See its own `README.md`.

**`guidelines/`** — foundation specimen cards for the Design System tab (Colors, Type, Spacing, Brand).

**`slides/`** — sample 16:9 presentation slides (Design System tab → **Slides**): `title`, `section`, `content`, `metrics`, `quote`. Brand-styled cover, dividers, feature columns, stats, and pull-quote — for launch graphics and reporting decks.

**`templates/`** — starting-point templates consuming projects can copy: `landing-hero/` (marketing hero on Ink with a live queue preview).

---

## Using the system
1. Link `styles.css` and use the CSS custom properties (`var(--text-strong)`, `var(--surface-card)`, `var(--status-queued)`, …).
2. Load the compiled `_ds_bundle.js` and read components from `window.UPostDesignSystem_*`.
3. Follow the voice rules and the under-20px-radius / Ink-and-white discipline.
