-- Super admin: sees and can change everything. Add the first one by hand in the SQL editor:
--   insert into super_admins(user_id) select id from auth.users where email = 'you@example.com';

create table super_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table super_admins enable row level security;
create policy super_admins_self on super_admins for select using (user_id = auth.uid());
grant select on super_admins to authenticated;  -- no insert/update/delete grant: only the SQL editor can add one

create function is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from super_admins where user_id = auth.uid());
$$;
grant execute on function is_super_admin() to authenticated;

-- Every policy goes through these two helpers, so a super admin passes all of them.
create or replace function is_member(p uuid, roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select is_super_admin() or exists (select 1 from memberships
         where property_id = p and user_id = auth.uid() and role = any(roles));
$$;

create or replace function is_tenant_of(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_super_admin() or exists (select 1 from memberships
         where unit_id = u and user_id = auth.uid() and role = 'tenant');
$$;

create policy profiles_super on profiles for select using (is_super_admin());
