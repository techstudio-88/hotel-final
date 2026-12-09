create or replace function private.is_hotel_creator(_hotel_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.hotels h
    where h.id = _hotel_id and h.created_by = (select auth.uid())
  );
$$;
revoke all on function private.is_hotel_creator(uuid) from public, anon;
grant execute on function private.is_hotel_creator(uuid) to authenticated;

drop policy if exists hotels_create_by_owner on public.hotels;
create policy hotels_create_by_owner on public.hotels
  for insert to authenticated
  with check (created_by = (select auth.uid()));

drop policy if exists hotel_members_bootstrap_owner on public.hotel_members;
create policy hotel_members_bootstrap_owner on public.hotel_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'owner'
    and status = 'active'
    and private.is_hotel_creator(hotel_id)
  );

create or replace function public.create_hotel_for_current_user(_name text, _slug text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _hotel_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if char_length(trim(_name)) < 2 or char_length(trim(_name)) > 120 then
    raise exception 'Hotel name must be between 2 and 120 characters';
  end if;
  if _slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Invalid hotel slug';
  end if;
  insert into public.hotels(name, slug, created_by)
  values (trim(_name), _slug, auth.uid())
  returning id into _hotel_id;
  insert into public.hotel_members(hotel_id, user_id, role, status)
  values (_hotel_id, auth.uid(), 'owner', 'active');
  return _hotel_id;
end;
$$;
revoke all on function public.create_hotel_for_current_user(text, text) from public, anon;
grant execute on function public.create_hotel_for_current_user(text, text) to authenticated;

drop policy if exists room_types_manage on public.room_types;
create policy room_types_insert on public.room_types for insert to authenticated
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy room_types_update on public.room_types for update to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin']))
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy room_types_delete on public.room_types for delete to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin']));

drop policy if exists rooms_manage on public.rooms;
create policy rooms_insert on public.rooms for insert to authenticated
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping']));
create policy rooms_update on public.rooms for update to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping']))
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping']));
create policy rooms_delete on public.rooms for delete to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping']));

drop policy if exists guests_manage on public.guests;
create policy guests_insert on public.guests for insert to authenticated
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy guests_update on public.guests for update to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']))
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy guests_delete on public.guests for delete to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));

drop policy if exists rate_plans_manage on public.rate_plans;
create policy rate_plans_insert on public.rate_plans for insert to authenticated
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy rate_plans_update on public.rate_plans for update to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin']))
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy rate_plans_delete on public.rate_plans for delete to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin']));

drop policy if exists reservation_rooms_manage on public.reservation_rooms;
create policy reservation_rooms_insert on public.reservation_rooms for insert to authenticated
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy reservation_rooms_update on public.reservation_rooms for update to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']))
  with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy reservation_rooms_delete on public.reservation_rooms for delete to authenticated
  using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));

create index if not exists audit_events_actor_id_idx on public.audit_events(actor_id);
create index if not exists hotels_created_by_idx on public.hotels(created_by);
create index if not exists payments_hotel_id_idx on public.payments(hotel_id);
create index if not exists payments_hotel_reservation_idx on public.payments(hotel_id, reservation_id);
create index if not exists rate_plans_hotel_room_type_idx on public.rate_plans(hotel_id, room_type_id);
create index if not exists reservation_rooms_hotel_id_idx on public.reservation_rooms(hotel_id);
create index if not exists reservation_rooms_hotel_rate_plan_idx on public.reservation_rooms(hotel_id, rate_plan_id);
create index if not exists reservation_rooms_hotel_reservation_idx on public.reservation_rooms(hotel_id, reservation_id);
create index if not exists reservation_rooms_hotel_room_idx on public.reservation_rooms(hotel_id, room_id);
create index if not exists reservations_created_by_idx on public.reservations(created_by);
create index if not exists reservations_hotel_guest_idx on public.reservations(hotel_id, guest_id);
create index if not exists rooms_hotel_room_type_idx on public.rooms(hotel_id, room_type_id);
