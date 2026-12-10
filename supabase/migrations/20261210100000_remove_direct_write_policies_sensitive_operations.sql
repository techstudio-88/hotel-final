-- Defense in depth: remove authenticated direct-write RLS policies from
-- reservation, payment and restaurant-order tables. Validated SECURITY DEFINER
-- RPCs remain the only intended write path; SELECT policies are preserved.
DROP POLICY IF EXISTS reservations_manage ON public.reservations;
DROP POLICY IF EXISTS reservations_update ON public.reservations;
DROP POLICY IF EXISTS reservation_rooms_insert ON public.reservation_rooms;
DROP POLICY IF EXISTS reservation_rooms_update ON public.reservation_rooms;
DROP POLICY IF EXISTS reservation_rooms_delete ON public.reservation_rooms;
DROP POLICY IF EXISTS payments_manage ON public.payments;
DROP POLICY IF EXISTS payments_update ON public.payments;
DROP POLICY IF EXISTS restaurant_orders_insert ON public.restaurant_orders;
DROP POLICY IF EXISTS restaurant_orders_update ON public.restaurant_orders;
DROP POLICY IF EXISTS restaurant_items_insert ON public.restaurant_order_items;
