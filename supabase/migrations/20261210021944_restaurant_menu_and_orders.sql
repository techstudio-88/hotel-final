-- CodeWax restaurant basics: tenant-scoped menu and orders.
create table if not exists public.restaurant_menu_items (
 id uuid primary key default gen_random_uuid(), hotel_id uuid not null references public.hotels(id) on delete cascade,
 name text not null check(char_length(trim(name)) between 2 and 120), category text not null default 'General',
 price numeric(12,2) not null check(price>=0), is_available boolean not null default true,
 created_at timestamptz not null default now(), unique(hotel_id,id)
);
create table if not exists public.restaurant_orders (
 id uuid primary key default gen_random_uuid(), hotel_id uuid not null references public.hotels(id) on delete cascade,
 order_number text not null, table_label text, status text not null default 'open' check(status in ('open','preparing','served','paid','cancelled')),
 subtotal numeric(12,2) not null default 0 check(subtotal>=0), tax_total numeric(12,2) not null default 0 check(tax_total>=0),
 grand_total numeric(12,2) not null default 0 check(grand_total>=0), created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 unique(hotel_id,id), unique(hotel_id,order_number)
);
create table if not exists public.restaurant_order_items (
 id uuid primary key default gen_random_uuid(), hotel_id uuid not null references public.hotels(id) on delete cascade,
 order_id uuid not null, menu_item_id uuid, item_name text not null, quantity integer not null check(quantity between 1 and 50),
 unit_price numeric(12,2) not null check(unit_price>=0), line_total numeric(12,2) not null check(line_total>=0),
 created_at timestamptz not null default now(),
 constraint restaurant_items_order_same_hotel_fk foreign key(hotel_id,order_id) references public.restaurant_orders(hotel_id,id) on delete cascade,
 constraint restaurant_items_menu_same_hotel_fk foreign key(hotel_id,menu_item_id) references public.restaurant_menu_items(hotel_id,id)
);
alter table public.restaurant_menu_items enable row level security;
alter table public.restaurant_orders enable row level security;
alter table public.restaurant_order_items enable row level security;
grant select,insert,update,delete on public.restaurant_menu_items,public.restaurant_orders,public.restaurant_order_items to authenticated;
create policy restaurant_menu_select on public.restaurant_menu_items for select to authenticated using(private.has_hotel_access(hotel_id));
create policy restaurant_menu_insert on public.restaurant_menu_items for insert to authenticated with check(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant']));
create policy restaurant_menu_update on public.restaurant_menu_items for update to authenticated using(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant'])) with check(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant']));
create policy restaurant_menu_delete on public.restaurant_menu_items for delete to authenticated using(private.has_hotel_role(hotel_id,array['owner','manager','admin']));
create policy restaurant_orders_select on public.restaurant_orders for select to authenticated using(private.has_hotel_access(hotel_id));
create policy restaurant_orders_insert on public.restaurant_orders for insert to authenticated with check(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant','front_desk']));
create policy restaurant_orders_update on public.restaurant_orders for update to authenticated using(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant'])) with check(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant']));
create policy restaurant_items_select on public.restaurant_order_items for select to authenticated using(private.has_hotel_access(hotel_id));
create policy restaurant_items_insert on public.restaurant_order_items for insert to authenticated with check(private.has_hotel_role(hotel_id,array['owner','manager','admin','restaurant','front_desk']));
create or replace function public.create_restaurant_order(p_hotel_id uuid,p_table_label text,p_items jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_order_id uuid; v_item record; v_menu public.restaurant_menu_items%rowtype; v_subtotal numeric:=0; v_tax_pct numeric:=0; v_tax numeric:=0; v_code text; v_qty integer;
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='28000'; end if;
 if not private.has_hotel_role(p_hotel_id,array['owner','manager','admin','restaurant','front_desk']) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'invalid_items' using errcode='22023'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item.value->>'quantity')::integer;
  if v_qty is null or v_qty<1 or v_qty>50 then raise exception 'invalid_quantity' using errcode='22023'; end if;
  select * into v_menu from public.restaurant_menu_items where id=(v_item.value->>'menu_item_id')::uuid and hotel_id=p_hotel_id and is_available;
  if not found then raise exception 'menu_item_unavailable' using errcode='22023'; end if;
  v_subtotal:=v_subtotal+(v_menu.price*v_qty);
 end loop;
 select case when (settings->>'tax_percent') ~ '^[0-9]+([.][0-9]+)?$' then least((settings->>'tax_percent')::numeric,100) else 0 end
 into v_tax_pct from public.hotels where id=p_hotel_id;
 v_tax:=round(v_subtotal*coalesce(v_tax_pct,0)/100,2);
 v_code:='FO-'||upper(substr(md5(gen_random_uuid()::text),1,8));
 insert into public.restaurant_orders(hotel_id,order_number,table_label,status,subtotal,tax_total,grand_total,created_by)
 values(p_hotel_id,v_code,nullif(trim(p_table_label),''),'open',v_subtotal,v_tax,v_subtotal+v_tax,auth.uid()) returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item.value->>'quantity')::integer;
  select * into v_menu from public.restaurant_menu_items where id=(v_item.value->>'menu_item_id')::uuid and hotel_id=p_hotel_id and is_available;
  insert into public.restaurant_order_items(hotel_id,order_id,menu_item_id,item_name,quantity,unit_price,line_total)
  values(p_hotel_id,v_order_id,v_menu.id,v_menu.name,v_qty,v_menu.price,v_menu.price*v_qty);
 end loop;
 return v_order_id;
end;
$$;
revoke all on function public.create_restaurant_order(uuid,text,jsonb) from public,anon;
grant execute on function public.create_restaurant_order(uuid,text,jsonb) to authenticated;