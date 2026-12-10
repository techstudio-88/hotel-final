-- Correct decimal tax-rate parsing for reservation and restaurant totals.
create or replace function public.create_reservation(
 p_hotel_id uuid,p_guest_id uuid,p_check_in date,p_check_out date,p_room_ids uuid[],
 p_adults smallint default 1,p_children smallint default 0,p_rate_plan_id uuid default null,
 p_source text default 'direct',p_special_requests text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_rate_sum numeric; v_rooms int; v_cap_a int; v_cap_c int; v_blocked boolean;
 v_cur char(3); v_code text; v_tries int:=0; v_ids uuid[]; v_sub numeric; v_tax_pct numeric; v_tax numeric;
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='28000'; end if;
 if not private.has_hotel_role(p_hotel_id,array['owner','manager','admin','front_desk']) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_check_in is null or p_check_out is null or p_check_out<=p_check_in then raise exception 'invalid_dates' using errcode='22023'; end if;
 select array_agg(distinct x) into v_ids from unnest(p_room_ids) x;
 if v_ids is null then raise exception 'no_rooms_selected' using errcode='22023'; end if;
 if p_adults<1 or p_children<0 then raise exception 'invalid_guest_count' using errcode='22023'; end if;
 if not exists(select 1 from public.guests where id=p_guest_id and hotel_id=p_hotel_id) then raise exception 'guest_not_found' using errcode='22023'; end if;
 perform 1 from public.rooms where hotel_id=p_hotel_id and id=any(v_ids) order by id for update;
 select count(*),coalesce(sum(coalesce(rp.nightly_rate,rt.base_rate)),0),sum(rt.max_adults),sum(rt.max_children),
 coalesce(bool_or(r.status='out_of_service' or not rt.is_active),false)
 into v_rooms,v_rate_sum,v_cap_a,v_cap_c,v_blocked
 from public.rooms r join public.room_types rt on rt.id=r.room_type_id and rt.hotel_id=r.hotel_id
 left join public.rate_plans rp on rp.id=p_rate_plan_id and rp.hotel_id=p_hotel_id and rp.is_active and rp.room_type_id=r.room_type_id
 and (rp.valid_from is null or rp.valid_from<=p_check_in) and (rp.valid_to is null or rp.valid_to>=p_check_out-1)
 where r.hotel_id=p_hotel_id and r.id=any(v_ids);
 if v_rooms<>array_length(v_ids,1) then raise exception 'room_not_found' using errcode='22023'; end if;
 if v_blocked then raise exception 'room_not_bookable' using errcode='22023'; end if;
 if p_adults>v_cap_a or p_children>v_cap_c then raise exception 'over_capacity' using errcode='22023'; end if;
 select currency_code,case when (settings->>'tax_percent') ~ '^[0-9]+([.][0-9]+)?$' then least((settings->>'tax_percent')::numeric,100) else 0 end
 into v_cur,v_tax_pct from public.hotels where id=p_hotel_id;
 v_sub:=v_rate_sum*(p_check_out-p_check_in); v_tax:=round(v_sub*coalesce(v_tax_pct,0)/100,2);
 loop
  v_code:='CW'||upper(substr(md5(gen_random_uuid()::text),1,8));
  begin
   insert into public.reservations(hotel_id,confirmation_code,guest_id,source,status,check_in,check_out,adults,children,currency_code,subtotal,tax_total,grand_total,special_requests,created_by)
   values(p_hotel_id,v_code,p_guest_id,coalesce(p_source,'direct'),'confirmed',p_check_in,p_check_out,p_adults,p_children,v_cur,v_sub,v_tax,v_sub+v_tax,p_special_requests,auth.uid()) returning id into v_id;
   exit;
  exception when unique_violation then v_tries:=v_tries+1; if v_tries>5 then raise; end if;
  end;
 end loop;
 begin
  insert into public.reservation_rooms(hotel_id,reservation_id,room_id,rate_plan_id,nightly_rate,check_in,check_out)
  select p_hotel_id,v_id,r.id,rp.id,coalesce(rp.nightly_rate,rt.base_rate),p_check_in,p_check_out
  from public.rooms r join public.room_types rt on rt.id=r.room_type_id and rt.hotel_id=r.hotel_id
  left join public.rate_plans rp on rp.id=p_rate_plan_id and rp.hotel_id=p_hotel_id and rp.is_active and rp.room_type_id=r.room_type_id
  and (rp.valid_from is null or rp.valid_from<=p_check_in) and (rp.valid_to is null or rp.valid_to>=p_check_out-1)
  where r.hotel_id=p_hotel_id and r.id=any(v_ids);
 exception when exclusion_violation then raise exception 'room_unavailable' using errcode='23P01';
 end;
 insert into public.audit_events(hotel_id,actor_id,action,entity_type,entity_id,details)
 values(p_hotel_id,auth.uid(),'reservation.created','reservation',v_id::text,jsonb_build_object('code',v_code,'total',v_sub+v_tax));
 return v_id;
end;
$$;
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
 select case when (settings->>'tax_percent') ~ '^[0-9]+([.][0-9]+)?$' then least((settings->>'tax_percent')::numeric,100) else 0 end into v_tax_pct from public.hotels where id=p_hotel_id;
 v_tax:=round(v_subtotal*coalesce(v_tax_pct,0)/100,2); v_code:='FO-'||upper(substr(md5(gen_random_uuid()::text),1,8));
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