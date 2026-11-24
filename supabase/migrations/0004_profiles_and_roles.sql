-- A profile per login: display name and role. Admins manage logins from the app's Users page.
-- Signed-in users can read profiles (to show names); only the server's admin key writes them.

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
create policy "signed in can read" on profiles for select to authenticated using (true);
revoke insert, update, delete on profiles from authenticated;

-- Every new login gets a profile; the name comes from the metadata the Users page sends.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from authenticated, anon, public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Logins that existed before this migration.
insert into profiles (id, full_name)
select id, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict (id) do nothing;
