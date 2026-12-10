-- Route sensitive reservation, payment, and restaurant-order writes through
-- validated RPCs so clients cannot bypass server-side pricing and workflow checks.
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.reservations,
  public.reservation_rooms,
  public.payments,
  public.restaurant_orders,
  public.restaurant_order_items
FROM authenticated;
