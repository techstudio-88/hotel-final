create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.hotels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique,
  timezone text not null default 'Asia/Kolkata',
  currency_code char(3) not null default 'INR',
  email text,
  phone text,
  address jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.hotel_members (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','manager','admin','front_desk','housekeeping','restaurant','finance','maintenance')),
  status text not null default 'active' check (status in ('active','invited','suspended')),
  created_at timestamptz not null default now(),
  unique (hotel_id, user_id)
);
create table public.room_types (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  name text not null,
  code text,
  description text,
  max_adults smallint not null default 2 check (max_adults > 0),
  max_children smallint not null default 0 check (max_children >= 0),
  base_rate numeric(12,2) not null default 0 check (base_rate >= 0),
  amenities jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hotel_id, code)
);
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  room_type_id uuid not null references public.room_types(id) on delete restrict,
  room_number text not null,
  floor_label text,
  status text not null default 'available' check (status in ('available','occupied','dirty','cleaning','maintenance','out_of_service')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hotel_id, room_number)
);
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  first_name text not null,
  last_name text,
  email text,
  phone text,
  country_code text,
  document_type text,
  document_last4 text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.rate_plans (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  room_type_id uuid not null references public.room_types(id) on delete cascade,
  name text not null,
  currency_code char(3) not null default 'INR',
  nightly_rate numeric(12,2) not null check (nightly_rate >= 0),
  meal_plan text not null default 'room_only',
  cancellation_policy text,
  valid_from date,
  valid_to date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  confirmation_code text not null,
  guest_id uuid not null references public.guests(id) on delete restrict,
  source text not null default 'direct',
  status text not null default 'pending' check (status in ('pending','confirmed','checked_in','checked_out','cancelled','no_show')),
  check_in date not null,
  check_out date not null,
  adults smallint not null default 1 check (adults > 0),
  children smallint not null default 0 check (children >= 0),
  currency_code char(3) not null default 'INR',
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_total numeric(12,2) not null default 0 check (tax_total >= 0),
  discount_total numeric(12,2) not null default 0 check (discount_total >= 0),
  grand_total numeric(12,2) not null default 0 check (grand_total >= 0),
  special_requests text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hotel_id, confirmation_code),
  check (check_out > check_in)
);
create table public.reservation_rooms (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete restrict,
  rate_plan_id uuid references public.rate_plans(id) on delete set null,
  nightly_rate numeric(12,2) not null default 0 check (nightly_rate >= 0),
  created_at timestamptz not null default now(),
  unique (reservation_id, room_id)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  reservation_id uuid not null references public.reservations(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  currency_code char(3) not null default 'INR',
  method text not null check (method in ('cash','card','upi','bank_transfer','online','other')),
  status text not null default 'pending' check (status in ('pending','authorized','paid','failed','refunded','partially_refunded')),
  provider_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_events (
  id bigint generated always as identity primary key,
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index hotel_members_user_idx on public.hotel_members(user_id, status);
create index rooms_hotel_status_idx on public.rooms(hotel_id, status);
create index guests_hotel_created_idx on public.guests(hotel_id, created_at desc);
create index reservations_hotel_dates_idx on public.reservations(hotel_id, check_in, check_out);
create index reservations_guest_idx on public.reservations(guest_id);
create index reservation_rooms_room_idx on public.reservation_rooms(room_id);
create index payments_reservation_idx on public.payments(reservation_id);
create index audit_events_hotel_created_idx on public.audit_events(hotel_id, created_at desc);

create or replace function private.has_hotel_access(_hotel_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.hotel_members hm where hm.hotel_id = _hotel_id and hm.user_id = (select auth.uid()) and hm.status = 'active');
$$;
create or replace function private.has_hotel_role(_hotel_id uuid, _roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.hotel_members hm where hm.hotel_id = _hotel_id and hm.user_id = (select auth.uid()) and hm.status = 'active' and hm.role = any(_roles));
$$;
revoke all on function private.has_hotel_access(uuid) from public, anon;
revoke all on function private.has_hotel_role(uuid, text[]) from public, anon;
grant execute on function private.has_hotel_access(uuid) to authenticated;
grant execute on function private.has_hotel_role(uuid, text[]) to authenticated;

create or replace function public.create_hotel_for_current_user(_name text, _slug text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare _hotel_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(trim(_name)) < 2 or char_length(trim(_name)) > 120 then raise exception 'Hotel name must be between 2 and 120 characters'; end if;
  if _slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then raise exception 'Invalid hotel slug'; end if;
  insert into public.hotels(name, slug, created_by) values (trim(_name), _slug, auth.uid()) returning id into _hotel_id;
  insert into public.hotel_members(hotel_id, user_id, role, status) values (_hotel_id, auth.uid(), 'owner', 'active');
  return _hotel_id;
end;
$$;
revoke all on function public.create_hotel_for_current_user(text, text) from public, anon;
grant execute on function public.create_hotel_for_current_user(text, text) to authenticated;

create or replace function public.handle_codewax_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', '')) on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_codewax_new_user() from public, anon, authenticated;
create trigger on_codewax_auth_user_created after insert on auth.users for each row execute function public.handle_codewax_new_user();

alter table public.profiles enable row level security;
alter table public.hotels enable row level security;
alter table public.hotel_members enable row level security;
alter table public.room_types enable row level security;
alter table public.rooms enable row level security;
alter table public.guests enable row level security;
alter table public.rate_plans enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_rooms enable row level security;
alter table public.payments enable row level security;
alter table public.audit_events enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select on public.hotels, public.hotel_members to authenticated;
grant select, insert, update, delete on public.room_types, public.rooms, public.guests, public.rate_plans to authenticated;
grant select, insert, update on public.reservations to authenticated;
grant select, insert, update, delete on public.reservation_rooms to authenticated;
grant select, insert, update on public.payments to authenticated;
grant select, insert on public.audit_events to authenticated;
grant usage, select on all sequences in schema public to authenticated;

create policy "profiles_select_self" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "hotels_select_members" on public.hotels for select to authenticated using (private.has_hotel_access(id));
create policy "members_select_same_hotel" on public.hotel_members for select to authenticated using (user_id = (select auth.uid()) or private.has_hotel_access(hotel_id));
create policy "room_types_access" on public.room_types for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "room_types_manage" on public.room_types for all to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy "rooms_access" on public.rooms for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "rooms_manage" on public.rooms for all to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk','housekeeping']));
create policy "guests_access" on public.guests for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "guests_manage" on public.guests for all to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy "rate_plans_access" on public.rate_plans for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "rate_plans_manage" on public.rate_plans for all to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy "reservations_access" on public.reservations for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "reservations_manage" on public.reservations for insert to authenticated with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy "reservations_update" on public.reservations for update to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy "reservation_rooms_access" on public.reservation_rooms for select to authenticated using (private.has_hotel_access(hotel_id));
create policy "reservation_rooms_manage" on public.reservation_rooms for all to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','front_desk']));
create policy "payments_access" on public.payments for select to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','finance']));
create policy "payments_manage" on public.payments for insert to authenticated with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','finance']));
create policy "payments_update" on public.payments for update to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin','finance'])) with check (private.has_hotel_role(hotel_id, array['owner','manager','admin','finance']));
create policy "audit_events_access" on public.audit_events for select to authenticated using (private.has_hotel_role(hotel_id, array['owner','manager','admin']));
create policy "audit_events_insert" on public.audit_events for insert to authenticated with check (private.has_hotel_access(hotel_id));

comment on table public.reservations is 'CodeWax initial reservation records. Availability locking and pricing engine are migrated in a later phase.';
comment on table public.hotel_members is 'Hotel-scoped membership and application roles. Authorization is enforced by RLS.';
