-- Invites: only an owner can invite a manager; owners and managers can invite tenants and cleaners.
drop policy invites_all on invites;
create policy invites_all on invites for all
  using (is_member(property_id, array['owner','manager']))
  with check (
    is_member(property_id, array['owner'])
    or (role in ('tenant','cleaner') and is_member(property_id, array['owner','manager']))
  );

create function accept_invite(token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invites; t tenants;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into inv from invites where invites.token = accept_invite.token for update;
  if not found then raise exception 'invalid invite'; end if;
  if inv.used_at is not null then raise exception 'invite already used'; end if;
  if inv.expires_at < now() then raise exception 'invite expired'; end if;
  if exists (select 1 from memberships where property_id = inv.property_id and user_id = auth.uid()) then
    raise exception 'already a member of this property';
  end if;
  if inv.role = 'tenant' then
    if inv.tenant_id is null then raise exception 'invalid invite'; end if;
    select * into t from tenants where id = inv.tenant_id and property_id = inv.property_id;
    if not found then raise exception 'invalid invite'; end if;
    insert into memberships(property_id, user_id, role, unit_id) values (inv.property_id, auth.uid(), 'tenant', t.unit_id);
    update tenants set user_id = auth.uid() where id = inv.tenant_id;
  else
    insert into memberships(property_id, user_id, role) values (inv.property_id, auth.uid(), inv.role);
  end if;
  update invites set used_at = now() where id = inv.id;
  return inv.property_id;
end $$;
grant execute on function accept_invite(text) to authenticated;
