-- Portfolio: adds two small tables and a picture folder to the Supabase project of the class routine.
-- It does not change or read anything else there, except to copy the admin's Gmail once.
-- Run it once: Supabase > SQL Editor > paste everything > Run.

begin;

-- 1. Who may edit the portfolio. Starts as the current admin of the class routine.
create table public.portfolio_owner (email text primary key check (email = lower(email)));
alter table public.portfolio_owner enable row level security;
revoke all on public.portfolio_owner from anon, authenticated;
insert into public.portfolio_owner select email from public.crs where is_admin;

create function public.is_portfolio_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'provider' = 'google', false)
  and exists (select 1 from public.portfolio_owner where email = lower(auth.jwt() ->> 'email')) $$;

-- 2. All the content, in one row
create table public.portfolio (
  id int primary key default 1 check (id = 1),
  data jsonb,
  updated_at timestamptz not null default clock_timestamp()
);
insert into public.portfolio (id) values (1);
alter table public.portfolio enable row level security;
revoke all on public.portfolio from anon, authenticated;
grant select on public.portfolio to anon, authenticated;
grant update (data) on public.portfolio to authenticated;
create policy "everyone can read" on public.portfolio for select to anon, authenticated using (true);
create policy "only the owner can edit" on public.portfolio for update to authenticated
  using (public.is_portfolio_owner()) with check (public.is_portfolio_owner());

-- 3. Keep the last 30 versions, in case something is deleted by mistake
create table public.portfolio_history (saved_at timestamptz primary key, data jsonb);
alter table public.portfolio_history enable row level security;
revoke all on public.portfolio_history from anon, authenticated;
create function public.portfolio_keep() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin
  if old.data is not null then
    insert into public.portfolio_history values (old.updated_at, old.data) on conflict do nothing;
    delete from public.portfolio_history where saved_at not in
      (select saved_at from public.portfolio_history order by saved_at desc limit 30);
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger portfolio_keep before update on public.portfolio for each row execute function public.portfolio_keep();

-- 4. Pictures
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 2097152, array['image/webp', 'image/png', 'image/jpeg']);
create policy "portfolio owner sees pictures" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio' and public.is_portfolio_owner());
create policy "portfolio owner adds pictures" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_portfolio_owner());

commit;

-- The result below must show only your own Gmail.
select email as can_edit_the_portfolio from public.portfolio_owner;
