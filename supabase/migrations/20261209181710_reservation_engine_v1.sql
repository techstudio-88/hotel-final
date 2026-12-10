-- Already applied to Supabase project xurmihnlrfrbmmqhlzqh (version 20261209181710).
set search_path = public, extensions;
create extension if not exists btree_gist with schema extensions;

alter table public.reservation_rooms
  add column check_in date not null,
  add column check_out date not null,
  add column is_active boolean not null default true,
  add column stay daterange generated always as (daterange(check_in, check_out, '[)')) stored;

alter table public.reservation_rooms
  add constraint reservation_rooms_dates_check check (check_out > check_in),
  add constraint reservation_rooms_no_double_booking
    exclude using gist (room_id with =, stay with &&) where (is_active);
create index reservation_rooms_room_active_idx on public.reservation_rooms (room_id) where is_active;

create or replace function private.sync_reservation_room_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status or new.check_in is distinct from old.check_in or new.check_out is distinct from old.check_out then
    update public.reservation_rooms
       set is_active = new.status in ('pending','confirmed','checked_in'), check_in = new.check_in, check_out = new.check_out
     where reservation_id = new.id;
  end if;
  return new;
end $$;
revoke all on function private.sync_reservation_room_activity() from public, anon, authenticated;
create trigger reservations_sync_rooms after update on public.reservations
  for each row execute function private.sync_reservation_room_activity();

create or replace function public.search_available_rooms(p_hotel_id uuid, p_check_in date, p_check_out date)
returns table (room_id uuid, room_number text, room_type_id uuid, room_type_name text, base_rate numeric, max_adults smallint, max_children smallint)
language sql stable security invoker set search_path = '' as $$
  select r.id, r.room_number, rt.id, rt.name, rt.base_rate, rt.max_adults, rt.max_children
  from public.rooms r join public.room_types rt on rt.id = r.room_type_id and rt.hotel_id = r.hotel_id
  where r.hotel_id = p_hotel_id and rt.is_active and r.status <> 'out_of_service' and p_check_out > p_check_in
    and not exists (select 1 from public.reservation_rooms x where x.room_id = r.id and x.is_active
                    and x.stay && daterange(p_check_in, p_check_out, '[)'))
  order by rt.name, r.room_number;
$$;
