
# UPost — Product & Functional Specification

> **Status:** Draft v0.1 — pre-scaffold planning document
> **Product:** UPost — automated social media ad creation for real estate agents

---

## 1. Overview

UPost is a full-stack web application that turns a real estate agent's raw
property photos into finished, on-brand social media ads and publishes them on a
schedule. The agent's only job is to upload images; UPost handles editing,
content creation, scheduling, and posting.

**Core value proposition:** "Upload your listing photos. We make the ads and post
them for you."

### The one-sentence flow
> Agent uploads images → UPost edits & enhances them → UPost
 generates captions
> and ad creatives → agent reviews/approves → UPost schedules and auto-posts to
> Instagram (Facebook, X/Twitter, TikTok later).

---

## 2. Target Users

| Persona | Description | Primary need |
|---------|-------------|--------------|
| **Solo agent** | Independent realtor, limited time/design skills | Hands-off content that looks professional |
| **Team / brokerage** | Multiple agents under one brand | Consistent branding, multi-seat management |
| **Marketing assistant** | Manages posting for several agents | Bulk processing, approval workflow |

---

## 3. Core User Journey

1. **Sign up / onboarding** — create account, connect Instagram, set up brand kit
   (logo, colors, fonts, contact info, disclaimer text).
2. **Create a listing / campaign** — give it an address, price, key details
   (beds, baths, sq ft, highlights).
3. **Upload images** — drag-and-drop photos into the listing portal.
4. **Automatic processing** — UPost enhances images and generates ad creatives +
   captions.
5. **Review & approve** — agent previews the generated posts, can tweak caption,
   swap template, reorder, or regenerate.
6. **Schedule** — choose post times (or accept the auto-suggested schedule).
7. **Auto-publish** — UPost posts to Instagram at the scheduled time.
8. **Track** — agent sees post status and (later) engagement metrics.

---

## 4. Feature Modules

### 4.1 Upload Portal
- Drag-and-drop / multi-file upload with progress.
- Accepts JPEG, PNG, HEIC, WebP; validates size and resolution.
- Groups uploads under a **Listing/Campaign**.
- Stores originals untouched; all edits are non-destructive.

### 4.2 Image Editing & Enhancement (automatic)
- Auto-adjustments: exposure, white balance, straightening, crop to platform
  aspect ratios (1:1, 4:5, 9:16 for stories/reels).
- Optional enhancements: sky replacement, blemish/object cleanup, upscaling.
- Brand overlays: logo watermark, agent headshot, price banner, "Just Listed" /
  "Open House" / "Sold" badges.
- Template engine applies a consistent visual style per brand kit.

### 4.3 Content Generation
- Auto-generates captions from listing details (price, location, highlights).
- Suggests relevant hashtags (location + real-estate tags).
- Generates multiple post formats: single image, carousel, story, reel-ready
  vertical.
- Agent can edit text, regenerate, or pick from variations.

### 4.4 Review & Approval
- Preview exactly how the post will look in-feed.
- Edit caption / hashtags / template / image order.
- Approve individually or batch-approve a campaign.

### 4.5 Scheduling
- Calendar view of upcoming posts.
- Manual scheduling or auto-suggested optimal times.
- Queue management: reorder, reschedule, pause, cancel.
- Recurring/drip scheduling for a campaign's images over days/weeks.

### 4.6 Publishing & Integrations
- **Instagram first** (via Instagram Graph API / Content Publishing API,
  business/creator accounts).
- Handles auth (OAuth), token refresh, publish, and status callbacks.
- **Future:** Facebook, X/Twitter, TikTok — built behind a common
  "publisher" interface so new platforms plug in without reworking the core.

### 4.7 Dashboard & Analytics (phased)
- Post status (scheduled / published / failed).
- v2: engagement metrics (likes, comments, reach) pulled back from platform APIs.

---

## 5. Technology Stack

JavaScript end to end. A Vite + React single-page app talking directly to
Supabase, which provides the database, auth, storage, and serverless functions.

### Frontend
| Concern | Choice | Why |
|---------|--------|-----|
| Build / dev | **Vite + React (JavaScript, .jsx)** | Fast dev server + build; no TypeScript |
| Routing | **React Router DOM** | Client-side routes for the SPA |
| HTTP | **Axios** | Calls Supabase Edge Functions / REST |
| Data & auth | **`@supabase/supabase-js`** | DB queries, auth session, storage uploads from the browser |
| UI | **UPost Design System** (tokens + components) | Brand-consistent components; styled with CSS variables, no Tailwind |
| Icons | **lucide-react** | Line icons (channels as generic tiles, never platform logos) |

### Backend — Supabase
| Concern | Choice | Why |
|---------|--------|-----|
| Database | **Supabase Postgres** | Relational data: teams, listings, images, posts, schedules |
| Access control | **Row Level Security (RLS)** | Per-team scoping enforced in the DB; no separate API auth layer |
| Auth | **Supabase Auth** | Email + OAuth (incl. Instagram/Facebook via Meta) |
| Storage | **Supabase Storage** (`listing-media` bucket) | Original + edited listing photos |
| Serverless | **Supabase Edge Functions (Deno)** | `generate-content`, `publish-post`, image processing |
| Scheduling | **pg_cron / scheduled functions** | Fire `publish-post` at each post's scheduled time |

### Image Processing
| Layer | Choice | Why |
|-------|--------|-----|
| Basic edits + branding | Edge Function with an image library (or a hosted image API) | Crop to aspect ratios, overlays, watermarks, badges |
| Advanced AI edits | **Cloudinary** or a dedicated API (sky replace, upscale, object removal) | Hard to self-host at MVP |

### AI Content Generation
| Concern | Choice | Why |
|---------|--------|-----|
| Captions & hashtags | **Claude API (Anthropic)** | High-quality copy from listing details |
| Model (default) | **`claude-sonnet-4-6`** | Best quality/cost balance for short marketing copy |
| Model (bulk/cheap) | **`claude-haiku-4-5`** | High-volume caption variants at low cost |
| Where it runs | `generate-content` Edge Function | Keeps the API key server-side (Supabase secrets) |

### Social Publishing
| Platform | API | Notes |
|----------|-----|-------|
| Instagram (v1) | **Instagram Graph API — Content Publishing** | Requires IG Business/Creator account + Meta app review |
| Facebook (v3) | Facebook Graph API | Same Meta app, additional permissions |
| X / Twitter (v3) | X API v2 | Separate auth + tiered pricing |
| TikTok (v3) | TikTok Content Posting API | Separate app review |

The `publish-post` function holds a `PUBLISHERS` map keyed by platform; each
platform is one adapter, so new channels plug in without touching the core.

### Hosting & Ops
| Concern | Choice | Why |
|---------|--------|-----|
| Frontend | **Vercel / Netlify / Cloudflare Pages** | Static SPA deploy with preview envs |
| Backend | **Supabase (hosted project)** | Managed Postgres + Auth + Storage + Functions |
| Secrets | **Supabase secrets** | Server-side keys (Anthropic, Meta) never reach the client |

### Tooling
- **npm** (single app — no monorepo)
- **JavaScript** + **ESLint + Prettier**
- **Supabase CLI** for local Postgres/Auth/Storage and migrations

---

## 6. High-Level Architecture

```
┌──────────────┐      ┌─────────────────────────────────────────┐
│   Frontend   │      │                Backend API                │
│  (Web app)   │◄────►│  Auth · Listings · Uploads · Scheduling   │
│  Agent portal│      │  Content generation · Publishing          │
└──────────────┘      └───────────────┬───────────────────────────┘
                                       │
        ┌──────────────────────────────┼──────────────────────────────┐
        ▼                              ▼                               ▼
┌───────────────┐          ┌────────────────────┐          ┌──────────────────┐
│ Object storage │          │  Background workers │          │  External APIs    │
│ (raw + edited  │          │  (image processing, │          │  Instagram Graph  │
│  images)       │          │  generation, posting)│         │  + future socials │
└───────────────┘          └────────────────────┘          └──────────────────┘
        ▲                              │
        │                    ┌────────────────────┐
        └────────────────────┤   Job queue + DB    │
                             │  (Postgres + queue)  │
                             └────────────────────┘
```

### Why background workers
Image enhancement, AI content generation, and platform posting are slow and
rate-limited. They run as **async jobs** off a queue so the portal stays
responsive and posting can happen at exact scheduled times even when the agent
is offline.

### Suggested layers
- **Frontend** — agent-facing portal (upload, review, schedule, dashboard).
- **API service** — auth, CRUD for listings/campaigns/posts, orchestrates jobs.
- **Worker service** — image pipeline, content generation, scheduled publishing.
- **Storage** — object store for images, relational DB for app data, queue for jobs.
- **Integrations layer** — one adapter per social platform behind a shared interface.

---

## 7. Core Data Model (conceptual)

| Entity | Key fields | Notes |
|--------|-----------|-------|
| **User / Agent** | name, email, role | Belongs to optional Team/Brand |
| **Brand Kit** | logo, colors, fonts, contact, disclaimer | Drives templates |
| **Listing / Campaign** | address, price, beds/baths/sqft, highlights | Container for images & posts |
| **Image** | original ref, edited ref, status | Non-destructive edits |
| **Post / Creative** | caption, hashtags, template, images[], format | The generated ad |
| **Schedule Entry** | post ref, platform, scheduled time, status | Drives the publisher |
| **Social Account** | platform, OAuth tokens, account id | Per agent, per platform |
| **Job** | type, status, payload, result | Async processing record |

---

## 8. Key Workflows (detailed)

### 8.1 Upload → Processing
1. Agent uploads images to a listing.
2. Each image creates an **Image** record + enqueues an **enhance** job.
3. Worker enhances, crops to aspect ratios, applies brand overlay, saves edited
   versions to storage.
4. On completion, a **content-generation** job creates captions + post variants.
5. Posts appear in the agent's review queue.

### 8.2 Approval → Scheduling → Publishing
1. Agent approves a post and sets/accepts a schedule time.
2. A **Schedule Entry** is created with status `scheduled`.
3. At the scheduled time, the worker picks it up and calls the platform adapter.
4. Adapter publishes via the platform API; status updates to `published` or
   `failed` (with retry on transient failures).

### 8.3 Instagram Publishing (v1 specifics)
- Requires a connected **Instagram Business/Creator** account (linked to a
  Facebook Page) for the Content Publishing API.
- Flow: create media container → publish container → store returned media id.
- Token lifecycle (long-lived token + refresh) handled by the integrations layer.

---

## 9. Roadmap / Phasing

| Phase | Scope |
|-------|-------|
| **MVP (v1)** | Auth, upload portal, auto image enhancement + brand overlay, caption generation, review/approve, scheduling, **Instagram** auto-posting |
| **v2** | Engagement analytics, carousels/reels, optimal-time suggestions, team/multi-seat |
| **v3** | **Facebook + X/Twitter + TikTok** publishers, A/B caption testing, content calendar templates |

---

## 10. Open Decisions (to confirm before build)

The tech stack (Section 5) is now chosen — Vite + React + Supabase. Remaining
decisions:

1. **Advanced image edits** — confirm Cloudinary vs. another provider for sky
   replacement / upscaling / object removal, and whether basic edits run in an
   Edge Function or a hosted image API.
2. **Scheduling mechanism** — pg_cron polling vs. a scheduled Edge Function for
   firing `publish-post` at each post's scheduled time.
3. **Frontend host** — Vercel vs. Netlify vs. Cloudflare Pages for the SPA.
4. **Instagram API access** — Meta app review is required for Content Publishing;
   start the approval process early as it gates v1.

---

*This document describes intended functionality. Once the stack is chosen and the
project is scaffolded, run `/init` to generate a `CLAUDE.md` with concrete build,
test, and run commands.*
