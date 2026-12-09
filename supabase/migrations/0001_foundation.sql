-- Phase 1 foundation: profiles, properties, units, memberships, tenants, invites + row-level security.

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text
);

create table properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  label text not null
);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','manager','cleaner','tenant')),
  unit_id uuid references units(id) on delete set null,
  unique (property_id, user_id)
);

create table tenants (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  unit_id uuid not null references units(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  user_id uuid references auth.users(id) on delete set null,
  lease_start date,
  lease_end date
);

create table invites (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  tenant_id uuid references tenants(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  role text not null check (role in ('manager','cleaner','tenant')),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  created_by uuid references auth.users(id)
);

-- Helpers (security definer so policies on memberships do not recurse).
create function is_member(p uuid, roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships
                 where property_id = p and user_id = auth.uid() and role = any(roles));
$$;

create function is_tenant_of(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships
                 where unit_id = u and user_id = auth.uid() and role = 'tenant');
$$;

create function create_property(name text, address text) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into properties(name, address, created_by) values (name, address, auth.uid()) returning id into pid;
  insert into memberships(property_id, user_id, role) values (pid, auth.uid(), 'owner');
  return pid;
end $$;

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Row-level security
alter table profiles enable row level security;
alter table properties enable row level security;
alter table units enable row level security;
alter table memberships enable row level security;
alter table tenants enable row level security;
alter table invites enable row level security;

create policy profiles_own on profiles for all using (id = auth.uid()) with check (id = auth.uid());

create policy properties_read on properties for select
  using (is_member(id, array['owner','manager','cleaner','tenant']));
create policy properties_update on properties for update
  using (is_member(id, array['owner'])) with check (is_member(id, array['owner']));
create policy properties_delete on properties for delete using (is_member(id, array['owner']));

-- Cleaners see all units of their property in Phase 1; per-unit assignment comes with the cleaner phase.
create policy units_read on units for select
  using (is_member(property_id, array['owner','manager','cleaner']) or is_tenant_of(id));
create policy units_write on units for all
  using (is_member(property_id, array['owner','manager']))
  with check (is_member(property_id, array['owner','manager']));

create policy memberships_read on memberships for select
  using (user_id = auth.uid() or is_member(property_id, array['owner','manager']));
create policy memberships_delete on memberships for delete
  using (is_member(property_id, array['owner']) and user_id <> auth.uid());

create policy tenants_read on tenants for select
  using (is_member(property_id, array['owner','manager']) or (user_id = auth.uid() and is_tenant_of(unit_id)));
create policy tenants_write on tenants for all
  using (is_member(property_id, array['owner','manager']))
  with check (is_member(property_id, array['owner','manager']));

create policy invites_all on invites for all
  using (is_member(property_id, array['owner','manager']))
  with check (is_member(property_id, array['owner','manager']));

grant select, insert, update, delete on profiles, properties, units, memberships, tenants, invites to authenticated;
grant execute on function is_member(uuid, text[]), is_tenant_of(uuid), create_property(text, text) to authenticated;
