# UPost — Database Schema (reference)

Generated from the live Supabase project `ehwkrzbzlwlfbjdbpagh` (public schema).
This is a **reference snapshot** — the source of truth is
`supabase/migrations/0001_init.sql`. Regenerate after schema changes.

## Enums

- `image_status`: `uploaded`, `processing`, `ready`, `failed`
- `listing_status`: `draft`, `active`, `sold`, `archived`
- `platform`: `instagram`, `facebook`, `twitter`, `tiktok`
- `post_format`: `single`, `carousel`, `story`, `reel`
- `post_status`: `draft`, `approved`, `scheduled`, `published`, `failed`
- `schedule_status`: `scheduled`, `publishing`, `published`, `failed`, `cancelled`

## Tables

### `brand_kits`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `team_id` | `uuid` | no |  |
| `logo_url` | `text` | yes |  |
| `primary_color` | `text` | yes |  |
| `secondary_color` | `text` | yes |  |
| `font_family` | `text` | yes |  |
| `contact` | `jsonb` | yes |  |
| `disclaimer` | `text` | yes |  |
| `updated_at` | `timestamptz` | no | `now()` |

RLS policies: `team brand kit` (ALL)

### `images`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `listing_id` | `uuid` | no |  |
| `original_key` | `text` | no |  |
| `edited_key` | `text` | yes |  |
| `width` | `int4` | yes |  |
| `height` | `int4` | yes |  |
| `status` | `image_status` | no | `'uploaded'::image_status` |
| `error` | `text` | yes |  |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `team images` (ALL)

### `listings`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `team_id` | `uuid` | no |  |
| `address` | `text` | no |  |
| `price` | `int4` | yes |  |
| `beds` | `int4` | yes |  |
| `baths` | `numeric` | yes |  |
| `sqft` | `int4` | yes |  |
| `highlights` | `_text` | no | `'{}'::text[]` |
| `status` | `listing_status` | no | `'draft'::listing_status` |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `team listings` (ALL)

### `posts`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `listing_id` | `uuid` | no |  |
| `caption` | `text` | yes |  |
| `hashtags` | `_text` | no | `'{}'::text[]` |
| `format` | `post_format` | no | `'single'::post_format` |
| `image_keys` | `_text` | no | `'{}'::text[]` |
| `status` | `post_status` | no | `'draft'::post_status` |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `team posts` (ALL)

### `profiles`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no |  |
| `team_id` | `uuid` | yes |  |
| `name` | `text` | yes |  |
| `role` | `text` | no | `'agent'::text` |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `own profile` (ALL)

### `schedule_entries`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `post_id` | `uuid` | no |  |
| `platform` | `platform` | no |  |
| `scheduled_at` | `timestamptz` | no |  |
| `status` | `schedule_status` | no | `'scheduled'::schedule_status` |
| `published_at` | `timestamptz` | yes |  |
| `external_id` | `text` | yes |  |
| `error` | `text` | yes |  |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `team schedules` (ALL)

### `social_accounts`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `user_id` | `uuid` | no |  |
| `platform` | `platform` | no |  |
| `external_id` | `text` | no |  |
| `access_token` | `text` | no |  |
| `refresh_token` | `text` | yes |  |
| `expires_at` | `timestamptz` | yes |  |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `own social accounts` (ALL)

### `teams`

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` |
| `name` | `text` | no |  |
| `created_at` | `timestamptz` | no | `now()` |

RLS policies: `own team` (SELECT)
