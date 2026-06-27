---
name: upost-design
description: Use this skill to generate well-branded interfaces and assets for UPost, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping.
user-invocable: true
---

Read the README.md file within this skill, and explore the other available files.
If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out and create static HTML files for the user to view. If working on production code, you can copy assets and read the rules here to become an expert in designing with this brand.
If the user invokes this skill without any other guidance, ask them what they want to build or design, ask some questions, and act as an expert designer who outputs HTML artifacts _or_ production code, depending on the need.

Key files:
- `readme.md` — full brand guide: strategy, CONTENT FUNDAMENTALS (voice/tone), VISUAL FOUNDATIONS, ICONOGRAPHY, manifest.
- `styles.css` + `tokens/*.css` — design tokens (colors, type, spacing, radii, shadows, motion).
- `assets/` — UPost logo lockups and icon.
- `components/` — reusable React primitives (Button, Badge, Card, Input, ScheduleCard, ChannelChip, …).
- `ui_kits/app/` — interactive recreation of the UPost publishing dashboard.

Brand essentials at a glance:
- Voice: useful before clever. Lead with the outcome; active verbs (queue · publish · schedule · learn · repeat); concrete; sentence case; emoji only in sample user content.
- Color: Signal Ink #101828 + Cloud #F7FAFC do the heavy lifting. Queue Mint #2EE6A6 and Post Blue #4E8CFF signal action. Boost Coral #FF6B57 for attention only. Creator Yellow #FFD166 for optimism.
- Type: Inter. Bold headlines, medium subheads, regular body.
- Shape: rounded rectangles UNDER 20px; soft low shadows; generous white space; no heavy gradients.
- Icons: Lucide line icons (substituted set). Channels shown as generic colored tiles, never platform logos.
