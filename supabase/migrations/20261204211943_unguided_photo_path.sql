-- A session with no guideline stores the original under the literal folder unguided.
-- The fourth path segment is an angle id when a guideline is in use.

alter table public.photos
  drop constraint photos_storage_path_shape;

alter table public.photos
  add constraint photos_storage_path_shape check (
    storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}/([0-9a-f-]{36}|unguided)/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
  );
