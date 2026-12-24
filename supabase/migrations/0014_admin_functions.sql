-- ============================================================
-- ParkShare Migration 0014: admin RLS policies and functions
-- ============================================================

-- 1. Admin RLS policies for tables that did not have them

create policy "operators_admin_all"
on public.operators
for all
to authenticated
using (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
with check (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'));

create policy "facilities_admin_all"
on public.facilities
for all
to authenticated
using (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
with check (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'));

create policy "facility_slots_admin_all"
on public.facility_slots
for all
to authenticated
using (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
with check (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'));

create policy "vehicles_admin_select"
on public.vehicles
for select
to authenticated
using (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'));

create policy "parking_photos_admin_all"
on public.parking_photos
for all
to authenticated
using (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
with check (exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'));

-- 2. admin_list_users: returns users with email (auth.users) and roles
create or replace function public.admin_list_users()
returns table(
  id uuid,
  email text,
  full_name text,
  phone text,
  roles text[],
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;

  return query
    select
      p.id,
      u.email,
      p.full_name,
      p.phone,
      coalesce(
        array_agg(ur.role order by ur.role) filter (where ur.role is not null),
        array[]::text[]
      ) as roles,
      p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.user_roles ur on ur.user_id = p.id
    group by p.id, u.email, p.full_name, p.phone, p.created_at
    order by p.created_at desc;
end;
$$;

grant execute on function public.admin_list_users() to authenticated;

-- 3. admin_set_role: grant or revoke a role
create or replace function public.admin_set_role(
  p_user_id uuid,
  p_role text,
  p_grant boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_count integer;
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;

  if p_role not in ('customer', 'host', 'operator', 'admin') then
    raise exception 'Invalid role: %', p_role;
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found';
  end if;

  if p_grant then
    insert into public.user_roles (user_id, role)
    values (p_user_id, p_role)
    on conflict (user_id, role) do nothing;

    insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
    values (auth.uid(), 'role_granted', 'user', p_user_id,
            jsonb_build_object('role', p_role));

    return jsonb_build_object('success', true, 'action', 'granted', 'role', p_role);
  else
    if p_role = 'admin' and p_user_id = auth.uid() then
      raise exception 'You cannot revoke your own admin role';
    end if;

    if p_role = 'admin' then
      select count(*) into v_admin_count from public.user_roles where role = 'admin';
      if v_admin_count <= 1 then
        raise exception 'Cannot revoke the last admin role';
      end if;
    end if;

    delete from public.user_roles
    where user_id = p_user_id and role = p_role;

    insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
    values (auth.uid(), 'role_revoked', 'user', p_user_id,
            jsonb_build_object('role', p_role));

    return jsonb_build_object('success', true, 'action', 'revoked', 'role', p_role);
  end if;
end;
$$;

grant execute on function public.admin_set_role(uuid, text, boolean) to authenticated;

-- 4. admin_verify_operator
create or replace function public.admin_verify_operator(
  p_operator_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;

  if p_status not in ('verified', 'rejected', 'pending') then
    raise exception 'Invalid status';
  end if;

  if not exists (select 1 from public.operators where id = p_operator_id) then
    raise exception 'Operator not found';
  end if;

  update public.operators
  set verification_status = p_status
  where id = p_operator_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'operator_verification', 'operator', p_operator_id,
          jsonb_build_object('status', p_status));

  return jsonb_build_object('success', true, 'status', p_status);
end;
$$;

grant execute on function public.admin_verify_operator(uuid, text) to authenticated;

-- 5. admin_verify_facility
create or replace function public.admin_verify_facility(
  p_facility_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;

  if p_status not in ('verified', 'rejected', 'pending') then
    raise exception 'Invalid status';
  end if;

  if not exists (select 1 from public.facilities where id = p_facility_id) then
    raise exception 'Facility not found';
  end if;

  update public.facilities
  set verification_status = p_status
  where id = p_facility_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'facility_verification', 'facility', p_facility_id,
          jsonb_build_object('status', p_status));

  return jsonb_build_object('success', true, 'status', p_status);
end;
$$;

grant execute on function public.admin_verify_facility(uuid, text) to authenticated;

-- 6. admin_set_listing_status: pause, reject, activate, or send to pending
create or replace function public.admin_set_listing_status(
  p_space_id uuid,
  p_status text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_previous text;
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;

  if p_status not in ('pending_verification', 'active', 'paused', 'rejected') then
    raise exception 'Invalid status. Admin can set: pending_verification, active, paused, rejected';
  end if;

  select status into v_previous from public.parking_spaces where id = p_space_id;
  if v_previous is null then
    raise exception 'Listing not found';
  end if;

  update public.parking_spaces
  set status = p_status
  where id = p_space_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'listing_status_changed', 'parking_space', p_space_id,
          jsonb_build_object('previous', v_previous, 'new', p_status, 'reason', p_reason));

  return jsonb_build_object('success', true, 'previous', v_previous, 'new', p_status);
end;
$$;

grant execute on function public.admin_set_listing_status(uuid, text, text) to authenticated;