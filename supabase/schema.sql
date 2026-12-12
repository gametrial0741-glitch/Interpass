-- InterPass: run once in Supabase → SQL Editor → New query → Run.
-- Posts are stored whole as JSON (data); id/slug/status/d are copies for sorting and uniqueness.
-- Row-level security is on with no policies, so only the server (secret key) can read or write.

create table if not exists public.posts (
  id         integer primary key,
  slug       text not null unique,
  status     text not null check (status in ('draft', 'review', 'published')),
  d          date not null,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

-- Story photos: public bucket (anyone can view a photo by its random name; only the server uploads).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 8388608,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do nothing;
