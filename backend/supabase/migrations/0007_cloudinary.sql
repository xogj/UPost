-- Cloudinary image storage.
--
-- Images are uploaded directly from the browser to Cloudinary (signed by the
-- `cloudinary-sign` Edge Function). We record the Cloudinary public_id and the
-- secure_url alongside the existing columns. `original_key`/`edited_key` keep
-- their NOT NULL/text shape; for Cloudinary-backed images they hold the
-- public_id tagged with the `cld:` prefix so the publisher can distinguish them
-- from legacy Supabase Storage object keys.

alter table images
  add column if not exists cloudinary_public_id text,
  add column if not exists secure_url           text;

comment on column images.cloudinary_public_id is
  'Cloudinary public_id (untagged). Delivery: res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto/<public_id>.';
comment on column images.secure_url is
  'Cloudinary secure_url returned at upload time (original, untransformed).';
