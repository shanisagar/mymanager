-- Roles v2: super admin creates properties; managers have full control of their properties;
-- the owner role is view-only; managers can see the names of people in their properties.

create or replace function create_property(name text, address text) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if not is_super_admin() then raise exception 'only a super admin can create properties'; end if;
  insert into properties(name, address, created_by) values (name, address, auth.uid()) returning id into pid;
  return pid;
end $$;

drop policy properties_update on properties;
create policy properties_update on properties for update
  using (is_member(id, array['manager'])) with check (is_member(id, array['manager']));
drop policy properties_delete on properties;
create policy properties_delete on properties for delete using (is_super_admin());

drop policy units_write on units;
create policy units_write on units for all
  using (is_member(property_id, array['manager'])) with check (is_member(property_id, array['manager']));

drop policy tenants_write on tenants;
create policy tenants_write on tenants for all
  using (is_member(property_id, array['manager'])) with check (is_member(property_id, array['manager']));

-- A manager removes cleaners, tenants and other managers, never themselves or the owner.
drop policy memberships_delete on memberships;
create policy memberships_delete on memberships for delete
  using (is_member(property_id, array['manager']) and user_id <> auth.uid() and (role <> 'owner' or is_super_admin()));

-- Invites: managers invite tenants, cleaners and managers; only a super admin invites an owner.
alter table invites drop constraint invites_role_check;
alter table invites add constraint invites_role_check check (role in ('owner','manager','cleaner','tenant'));
drop policy invites_all on invites;
create policy invites_all on invites for all
  using (is_member(property_id, array['manager']))
  with check (is_member(property_id, array['manager']) and (role <> 'owner' or is_super_admin()));

-- Managers can read the names of people who share a property they manage.
create function shares_managed_property(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships mine join memberships theirs on theirs.property_id = mine.property_id
                 where mine.user_id = auth.uid() and mine.role = 'manager' and theirs.user_id = uid);
$$;
create policy profiles_managers on profiles for select using (shares_managed_property(id));
grant execute on function shares_managed_property(uuid) to authenticated;

-- One call for the super admin overview: every property with its managers, owners and tenants.
create function admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_super_admin() then raise exception 'not allowed'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'address', p.address,
      'units', (select count(*) from units u where u.property_id = p.id),
      'tenants', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'unit', u.label, 'joined', t.user_id is not null) order by t.name), '[]'::jsonb)
                  from tenants t join units u on u.id = t.unit_id where t.property_id = p.id),
      'managers', (select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', coalesce(pr.name, ''), 'email', au.email) order by pr.name), '[]'::jsonb)
                   from memberships m left join profiles pr on pr.id = m.user_id left join auth.users au on au.id = m.user_id
                   where m.property_id = p.id and m.role = 'manager'),
      'owners', (select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', coalesce(pr.name, ''), 'email', au.email) order by pr.name), '[]'::jsonb)
                 from memberships m left join profiles pr on pr.id = m.user_id left join auth.users au on au.id = m.user_id
                 where m.property_id = p.id and m.role = 'owner')
    ) order by p.name) from properties p), '[]'::jsonb);
end $$;
grant execute on function admin_overview() to authenticated;
