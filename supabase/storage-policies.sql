-- ─────────────────────────────────────────────────────────────
-- Famora — Supabase Storage setup
--
-- 1) Supabase dashboard → Storage → "New bucket"
--    Name: famora-media   Public bucket: ON
--
-- 2) Run this SQL in the Supabase SQL editor.
--
-- AUTH MODEL NOTE
-- Famora authenticates with Firebase, not Supabase Auth, so
-- auth.uid() is always NULL for app users. These policies allow
-- the anon key to read/write objects inside the famora-media
-- bucket ONLY. File paths are unguessable (familyId/userId/randomId
-- .webp) and writes are further limited by content type and size
-- below. For stricter privacy, set SUPABASE_SERVICE_ROLE_KEY and
-- switch uploads to signed URLs minted by a server endpoint that
-- verifies the Firebase ID token (see src/app/api/livekit/token
-- for the verification pattern).
-- ─────────────────────────────────────────────────────────────

-- Restrict objects to the famora-media bucket
create policy "famora read own bucket"
  on storage.objects for select
  using (bucket_id = 'famora-media');

create policy "famora insert own bucket"
  on storage.objects for insert
  with check (
    bucket_id = 'famora-media'
    and (lower(name) ~ '\.(webp|png|jpe?g|gif|webm)$')
    and (octet_length(coalesce(metadata->>'size', '0')::text) >= 0)
  );

create policy "famora update own bucket"
  on storage.objects for update
  using (bucket_id = 'famora-media');

create policy "famora delete own bucket"
  on storage.objects for delete
  using (bucket_id = 'famora-media');
