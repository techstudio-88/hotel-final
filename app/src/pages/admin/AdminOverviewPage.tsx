import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CalendarPlus,
  LogIn,
  LogOut as LogOutIcon,
  Plus,
  RotateCcw,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, subDays } from 'date-fns';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import { formatMoney, formatShortDate, todayISO } from '../../lib/format';
import {
  BookingStatusBadge,
  HOUSEKEEPING_META,
  PaymentStatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  useToast,
} from '../../components/ui';
import type { Booking, HousekeepingStatus, PhysicalRoom } from '../../lib/types';

export function AdminOverviewPage() {
  const { settings, rooms, roomTypes, bookings, payments, refundRequests, refresh } = useAdminData();
  const { toast } = useToast();
  const today = todayISO();
  const sym = settings.currency_symbol;

  const rtMap = useMemo(() => new Map(roomTypes.map((r) => [r.id, r])), [roomTypes]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const activeRooms = rooms.filter((r) => r.is_active && r.housekeeping_status !== 'maintenance');
  const occupiedCount = bookings.filter(
    (b) => b.status === 'checked_in' || (b.status === 'confirmed' && b.check_in <= today && b.check_out > today)
  ).length;
  const occupancyPct = activeRooms.length > 0 ? Math.min(100, Math.round((occupiedCount / activeRooms.length) * 100)) : 0;

  const arrivalsToday = bookings.filter((b) => b.check_in === today && b.status === 'confirmed');
  const departuresToday = bookings.filter((b) => b.check_out === today && b.status === 'checked_in');
  const pendingRefunds = refundRequests.filter((r) => r.status === 'pending').length;
  const unpaidTotal = bookings
    .filter((b) => b.status !== 'cancelled' && (b.payment_status === 'unpaid' || b.payment_status === 'partial'))
    .reduce((acc, b) => acc + b.total_amount, 0);

  const revenueCollected = payments
    .filter((p) => p.status === 'paid')
    .reduce((acc, p) => acc + p.amount, 0);

  // 14-day booked revenue chart
  const chartData = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const d = subDays(new Date(), 13 - idx);
      const iso = format(d, 'yyyy-MM-dd');
      const dayRevenue = bookings
        .filter((b) => b.status !== 'cancelled' && b.check_in <= iso && b.check_out > iso)
        .reduce((acc, b) => acc + b.nightly_rate, 0);
      return { date: format(d, 'dd MMM'), revenue: Math.round(dayRevenue) };
    });
  }, [bookings]);

  const handleQuickCheck = async (booking: Booking, action: 'checkin' | 'checkout') => {
    const nextBookingStatus = action === 'checkin' ? 'checked_in' : 'checked_out';
    const nextRoomStatus: HousekeepingStatus = action === 'checkin' ? 'occupied' : 'dirty';

    const { error } = await supabase
      .from('bookings')
      .update({ status: nextBookingStatus })
      .eq('id', booking.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    if (booking.room_id) {
      await supabase.from('rooms').update({ housekeeping_status: nextRoomStatus }).eq('id', booking.room_id);
    }
    toast(
      action === 'checkin'
        ? `${booking.guest_name} checked in.`
        : `${booking.guest_name} checked out — room marked Needs Cleaning.`,
      'success'
    );
    await refresh();
  };

  const cycleRoomStatus = async (room: PhysicalRoom) => {
    const order: HousekeepingStatus[] = ['clean', 'occupied', 'dirty', 'maintenance'];
    const next = order[(order.indexOf(room.housekeeping_status) + 1) % order.length];
    const { error } = await supabase.from('rooms').update({ housekeeping_status: next }).eq('id', room.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`Room ${room.room_number} marked ${HOUSEKEEPING_META[next].label}`, 'info');
    await refresh();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">
            {format(new Date(), 'EEEE, dd MMMM yyyy')}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] mt-1">
            Front Desk Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/rooms" className={btnSecondaryCls}>
            <Plus className="w-4 h-4" /> Add Room
          </Link>
          <Link to="/admin/bookings?new=1" className={btnPrimaryCls}>
            <CalendarPlus className="w-4 h-4" /> New Booking
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/rooms" className="rounded-2xl border border-[#E6E0D6] bg-white p-5 hover:border-[#D4CBBD] transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8C847A]">
            <span>Occupancy Today</span>
            <BedDouble className="w-4 h-4 text-[#9A6B3F]" />
          </div>
          <div className="font-display text-3xl font-medium tabular-nums text-[#181614] mt-2">
            {occupancyPct}%
          </div>
          <div className="text-xs text-[#8C847A] mt-1">
            {occupiedCount} of {activeRooms.length} bookable rooms
          </div>
        </Link>

        <Link to="/admin/bookings" className="rounded-2xl border border-[#E6E0D6] bg-white p-5 hover:border-[#D4CBBD] transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8C847A]">
            <span>Today&apos;s Turnovers</span>
            <Users className="w-4 h-4 text-[#2A6554]" />
          </div>
          <div className="font-display text-3xl font-medium tabular-nums text-[#181614] mt-2">
            {arrivalsToday.length + departuresToday.length}
          </div>
          <div className="text-xs text-[#8C847A] mt-1">
            {arrivalsToday.length} check-in{arrivalsToday.length !== 1 ? 's' : ''} · {departuresToday.length} check-out{departuresToday.length !== 1 ? 's' : ''}
          </div>
        </Link>

        <Link to="/admin/payments" className="rounded-2xl border border-[#E6E0D6] bg-white p-5 hover:border-[#D4CBBD] transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8C847A]">
            <span>Payments Collected</span>
            <Wallet className="w-4 h-4 text-[#2A6554]" />
          </div>
          <div className="font-display text-3xl font-medium tabular-nums text-[#181614] mt-2">
            {formatMoney(revenueCollected, sym)}
          </div>
          <div className="text-xs text-[#8C847A] mt-1 tabular-nums">
            {formatMoney(unpaidTotal, sym)} open balance
          </div>
        </Link>

        <Link to="/admin/payments?tab=refunds" className="rounded-2xl border border-[#E6E0D6] bg-white p-5 hover:border-[#D4CBBD] transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8C847A]">
            <span>Refund Requests</span>
            <RotateCcw className="w-4 h-4 text-[#9A6B3F]" />
          </div>
          <div className="font-display text-3xl font-medium tabular-nums text-[#181614] mt-2">
            {pendingRefunds}
          </div>
          <div className="text-xs text-[#8C847A] mt-1">
            {pendingRefunds > 0 ? 'Waiting for review' : 'All caught up'}
          </div>
        </Link>
      </div>

      {/* Today's Front Desk + Revenue Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-normal text-[#181614]">Today&apos;s Front Desk</h2>
            <Link to="/admin/bookings" className="text-xs font-medium text-[#9A6B3F] hover:underline">
              All bookings
            </Link>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-2 flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5 text-[#2A6554]" /> Arrivals ({arrivalsToday.length})
              </p>
              {arrivalsToday.length === 0 ? (
                <p className="text-xs text-[#8C847A] py-2">No pending check-ins for today.</p>
              ) : (
                <div className="space-y-2">
                  {arrivalsToday.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#181614] truncate">{b.guest_name}</div>
                        <div className="text-[11px] text-[#8C847A] truncate">
                          Room {roomMap.get(b.room_id || '')?.room_number || 'TBA'} · {rtMap.get(b.room_type_id)?.name}
                        </div>
                      </div>
                      <button
                        onClick={() => handleQuickCheck(b, 'checkin')}
                        className="px-3 py-1.5 rounded-lg bg-[#2A6554] hover:bg-[#215244] text-white text-xs font-medium shrink-0 cursor-pointer"
                      >
                        Check In
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#F0EAE0]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-2 flex items-center gap-1.5">
                <LogOutIcon className="w-3.5 h-3.5 text-[#9A6B3F]" /> Departures ({departuresToday.length})
              </p>
              {departuresToday.length === 0 ? (
                <p className="text-xs text-[#8C847A] py-2">No check-outs scheduled for today.</p>
              ) : (
                <div className="space-y-2">
                  {departuresToday.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#181614] truncate">{b.guest_name}</div>
                        <div className="text-[11px] text-[#8C847A] truncate">
                          Room {roomMap.get(b.room_id || '')?.room_number || 'TBA'} · <span className="capitalize">{b.payment_status}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleQuickCheck(b, 'checkout')}
                        className="px-3 py-1.5 rounded-lg border border-[#D4CBBD] bg-white hover:bg-[#181614] hover:text-white text-[#181614] text-xs font-medium shrink-0 cursor-pointer transition-colors"
                      >
                        Check Out
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="xl:col-span-7 rounded-2xl border border-[#E6E0D6] bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-normal text-[#181614]">Daily Room Revenue</h2>
              <p className="text-xs text-[#8C847A]">Active stays over the last 14 days</p>
            </div>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9A6B3F" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#9A6B3F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8C847A' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#8C847A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${sym}${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: number) => [formatMoney(v, sym), 'Booked Revenue']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E6E0D6',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#9A6B3F"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Live Room Board */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-normal text-[#181614]">Live Room Status Board</h2>
            <p className="text-xs text-[#8C847A]">Click any room card to quickly cycle housekeeping status</p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-[#5C564E]">
            {Object.entries(HOUSEKEEPING_META).map(([k, m]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${m.dot}`} />
                {m.label}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {rooms.map((r) => {
            const meta = HOUSEKEEPING_META[r.housekeeping_status];
            return (
              <button
                key={r.id}
                onClick={() => cycleRoomStatus(r)}
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${meta.card}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#181614]">{r.room_number}</span>
                  <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                </div>
                <div className="text-[11px] text-[#5C564E] truncate mt-1">{rtMap.get(r.room_type_id)?.category || 'Room'}</div>
                <div className="text-[10px] text-[#8C847A] mt-0.5">{meta.label}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Bookings */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
          <h2 className="font-display text-xl font-normal text-[#181614]">Recent Reservations</h2>
          <Link to="/admin/bookings" className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6B3F] hover:underline">
            Manage all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[#8C847A] bg-[#FAF8F5] border-b border-[#E6E0D6]">
                <th className="py-3 px-5 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Guest</th>
                <th className="py-3 px-4 font-medium">Room</th>
                <th className="py-3 px-4 font-medium">Stay</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-5 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0]">
              {bookings.slice(0, 6).map((b) => (
                <tr key={b.id} className="hover:bg-[#FAF8F5]/70">
                  <td className="py-3 px-5 font-mono text-xs font-medium text-[#9A6B3F]">{b.booking_code}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#181614]">{b.guest_name}</div>
                    <div className="text-[11px] text-[#8C847A]">{b.source}</div>
                  </td>
                  <td className="py-3 px-4 text-[#5C564E]">
                    {roomMap.get(b.room_id || '')?.room_number || 'TBA'} · {rtMap.get(b.room_type_id)?.category}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5C564E] whitespace-nowrap">
                    {formatShortDate(b.check_in)} → {formatShortDate(b.check_out)}
                  </td>
                  <td className="py-3 px-4"><BookingStatusBadge status={b.status} /></td>
                  <td className="py-3 px-4"><PaymentStatusBadge status={b.payment_status} /></td>
                  <td className="py-3 px-5 text-right font-medium tabular-nums text-[#181614]">
                    {formatMoney(b.total_amount, sym)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
