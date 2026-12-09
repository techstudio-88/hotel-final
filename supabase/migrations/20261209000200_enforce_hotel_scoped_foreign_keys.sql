alter table public.room_types add constraint room_types_hotel_id_id_key unique (hotel_id, id);
alter table public.rooms add constraint rooms_hotel_id_id_key unique (hotel_id, id);
alter table public.guests add constraint guests_hotel_id_id_key unique (hotel_id, id);
alter table public.rate_plans add constraint rate_plans_hotel_id_id_key unique (hotel_id, id);
alter table public.reservations add constraint reservations_hotel_id_id_key unique (hotel_id, id);

alter table public.rooms
  add constraint rooms_room_type_same_hotel_fk
  foreign key (hotel_id, room_type_id) references public.room_types(hotel_id, id);
alter table public.rate_plans
  add constraint rate_plans_room_type_same_hotel_fk
  foreign key (hotel_id, room_type_id) references public.room_types(hotel_id, id);
alter table public.reservations
  add constraint reservations_guest_same_hotel_fk
  foreign key (hotel_id, guest_id) references public.guests(hotel_id, id);
alter table public.reservation_rooms
  add constraint reservation_rooms_reservation_same_hotel_fk
  foreign key (hotel_id, reservation_id) references public.reservations(hotel_id, id);
alter table public.reservation_rooms
  add constraint reservation_rooms_room_same_hotel_fk
  foreign key (hotel_id, room_id) references public.rooms(hotel_id, id);
alter table public.reservation_rooms
  add constraint reservation_rooms_rate_plan_same_hotel_fk
  foreign key (hotel_id, rate_plan_id) references public.rate_plans(hotel_id, id);
alter table public.payments
  add constraint payments_reservation_same_hotel_fk
  foreign key (hotel_id, reservation_id) references public.reservations(hotel_id, id);
