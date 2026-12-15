import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  List,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { addDays, format, parseISO } from 'date-fns';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import {
  addDaysISO,
  calcNights,
  formatMoney,
  formatMonthDay,
  formatShortDate,
  generateBookingCode,
  todayISO,
} from '../../lib/format';
import {
  BookingStatusBadge,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Modal,
  PaymentStatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
  useToast,
} from '../../components/ui';
import { InvoiceModal, type InvoiceData } from '../../components/InvoiceModal';
import type {
  Booking,
  BookingStatus,
  HousekeepingStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../lib/types';

export function AdminBookingsPage() {
  const { settings, properties, roomTypes, rooms, guests, bookings, promoCodes, refresh } = useAdminData();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const sym = settings.currency_symbol;

  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [calStart, setCalStart] = useState(() => addDays(new Date(), -2));

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [saving, setSaving] = useState(false);

  // Create Booking Form State
  const [formPropertyId, setFormPropertyId] = useState('');
  const [formRoomTypeId, setFormRoomTypeId] = useState('');
  const [formRoomId, setFormRoomId] = useState('');
  const [formGuestName, setFormGuestName] = useState('');
  const [formGuestEmail, setFormGuestEmail] = useState('');
  const [formGuestPhone, setFormGuestPhone] = useState('');
  const [formCheckIn, setFormCheckIn] = useState(todayISO());
  const [formCheckOut, setFormCheckOut] = useState(addDaysISO(new Date(), 2));
  const [formAdults, setFormAdults] = useState(2);
  const [formChildren, setFormChildren] = useState(0);
  const [formSource, setFormSource] = useState('Direct Web');
  const [formStatus, setFormStatus] = useState<BookingStatus>('confirmed');
  const [formPaymentStatus, setFormPaymentStatus] = useState<PaymentStatus>('paid');
  const [formPaymentMethod, setFormPaymentMethod] = useState<PaymentMethod>('upi');
  const [formPromo, setFormPromo] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Quick payment entry inside drawer
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('upi');

  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);
  const rtMap = useMemo(() => new Map(roomTypes.map((r) => [r.id, r])), [roomTypes]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const openNewModal = (preset?: { roomId?: string; guestName?: string; guestEmail?: string; guestPhone?: string; checkIn?: string }) => {
    const defaultProp = preset?.roomId
      ? roomMap.get(preset.roomId)?.property_id || properties[0]?.id || ''
      : properties[0]?.id || '';
    const defaultRt = preset?.roomId
      ? roomMap.get(preset.roomId)?.room_type_id || roomTypes.find((r) => r.property_id === defaultProp)?.id || ''
      : roomTypes.find((r) => r.property_id === defaultProp)?.id || roomTypes[0]?.id || '';
    const startDate = preset?.checkIn || todayISO();
    setFormPropertyId(defaultProp);
    setFormRoomTypeId(defaultRt);
    setFormRoomId(preset?.roomId || '');
    setFormGuestName(preset?.guestName || '');
    setFormGuestEmail(preset?.guestEmail || '');
    setFormGuestPhone(preset?.guestPhone || '');
    setFormCheckIn(startDate);
    setFormCheckOut(addDaysISO(parseISO(startDate), preset?.checkIn ? 1 : 2));
    setFormAdults(2);
    setFormChildren(0);
    setFormSource('Walk-in');
    setFormStatus('confirmed');
    setFormPaymentStatus('unpaid');
    setFormPaymentMethod('cash');
    setFormPromo('');
    setFormNotes('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const guestId = searchParams.get('guestId');
      const g = guestId ? guests.find((x) => x.id === guestId) : undefined;
      openNewModal(g ? { guestName: g.full_name, guestEmail: g.email, guestPhone: g.phone } : undefined);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (propertyFilter !== 'all' && b.property_id !== propertyFilter) return false;
      if (!q) return true;
      const roomNum = roomMap.get(b.room_id || '')?.room_number || '';
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.guest_name.toLowerCase().includes(q) ||
        b.guest_email.toLowerCase().includes(q) ||
        roomNum.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, propertyFilter, search, roomMap]);

  const availableRoomsForForm = useMemo(() => {
    return rooms.filter((r) => {
      if (!r.is_active || r.housekeeping_status === 'maintenance') return false;
      if (formRoomTypeId && r.room_type_id !== formRoomTypeId) return false;
      const conflict = bookings.some(
        (b) =>
          b.room_id === r.id &&
          ['pending', 'confirmed', 'checked_in'].includes(b.status) &&
          b.check_in < formCheckOut &&
          b.check_out > formCheckIn
      );
      return !conflict;
    });
  }, [rooms, bookings, formRoomTypeId, formCheckIn, formCheckOut]);

  const formPricing = useMemo(() => {
    const rt = rtMap.get(formRoomTypeId);
    const nights = calcNights(formCheckIn, formCheckOut);
    if (!rt || nights <= 0) return { nights: 0, nightly: 0, subtotal: 0, discount: 0, tax: 0, total: 0 };
    const nightly = rt.base_price;
    const subtotal = nightly * nights;
    const promo = formPromo.trim()
      ? promoCodes.find((p) => p.is_active && p.code.toUpperCase() === formPromo.trim().toUpperCase())
      : undefined;
    const discount = promo
      ? promo.discount_type === 'percent'
        ? Math.round((subtotal * promo.discount_value) / 100)
        : Math.min(subtotal, promo.discount_value)
      : 0;
    const tax = Math.round(((subtotal - discount) * settings.tax_rate) / 100 * 100) / 100;
    return { nights, nightly, subtotal, discount, tax, total: Math.max(0, subtotal - discount + tax) };
  }, [rtMap, formRoomTypeId, formCheckIn, formCheckOut, formPromo, promoCodes, settings.tax_rate]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formPricing.nights <= 0) {
      toast('Check-out must be after check-in.', 'error');
      return;
    }
    setSaving(true);
    try {
      const cleanEmail = formGuestEmail.trim().toLowerCase();
      // Upsert guest
      let guestId: string | null = null;
      const existing = guests.find((g) => g.email.toLowerCase() === cleanEmail);
      if (existing) {
        guestId = existing.id;
      } else {
        const { data: gData } = await supabase
          .from('guests')
          .insert({
            full_name: formGuestName.trim(),
            email: cleanEmail,
            phone: formGuestPhone.trim(),
          })
          .select('id')
          .single();
        guestId = gData?.id ?? null;
      }

      const assignedRoomId = formRoomId || availableRoomsForForm[0]?.id || null;
      const code = generateBookingCode();

      const { data: bData, error } = await supabase
        .from('bookings')
        .insert({
          booking_code: code,
          property_id: formPropertyId,
          room_type_id: formRoomTypeId,
          room_id: assignedRoomId,
          guest_id: guestId,
          guest_name: formGuestName.trim(),
          guest_email: cleanEmail,
          guest_phone: formGuestPhone.trim(),
          check_in: formCheckIn,
          check_out: formCheckOut,
          nights: formPricing.nights,
          adults: formAdults,
          children: formChildren,
          nightly_rate: formPricing.nightly,
          subtotal: formPricing.subtotal,
          discount_amount: formPricing.discount,
          tax_amount: formPricing.tax,
          total_amount: formPricing.total,
          promo_code: formPromo.trim().toUpperCase(),
          source: formSource,
          special_requests: formNotes.trim(),
          status: formStatus,
          payment_status: formPaymentStatus,
        })
        .select('*')
        .single();

      if (error) throw error;

      // Sync room status if checked_in
      if (assignedRoomId && formStatus === 'checked_in') {
        await supabase.from('rooms').update({ housekeeping_status: 'occupied' }).eq('id', assignedRoomId);
      }

      // Log payment record
      if (bData) {
        await supabase.from('payments').insert({
          booking_id: bData.id,
          booking_code: code,
          guest_name: formGuestName.trim(),
          amount: formPricing.total,
          method: formPaymentMethod,
          status: formPaymentStatus === 'paid' ? 'paid' : 'pending',
          reference: `DESK-${code.replace('CW-', '')}`,
          notes: formPaymentStatus === 'paid' ? 'Collected at desk' : 'Balance due',
        });
      }

      toast(`Booking ${code} created!`, 'success');
      setModalOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to create booking', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateBooking = async (id: string, patch: Partial<Booking>, roomStatus?: HousekeepingStatus) => {
    const { error } = await supabase.from('bookings').update(patch).eq('id', id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    const target = bookings.find((b) => b.id === id);
    const roomId = patch.room_id ?? target?.room_id;
    if (roomStatus && roomId) {
      await supabase.from('rooms').update({ housekeeping_status: roomStatus }).eq('id', roomId);
    }
    toast('Booking updated.', 'success');
    await refresh();
    if (selected && selected.id === id) {
      setSelected({ ...selected, ...patch });
    }
  };

  const handleRecordPayment = async (booking: Booking) => {
    const amt = Number(payAmount) || booking.total_amount;
    if (amt <= 0) return;
    const { error } = await supabase.from('payments').insert({
      booking_id: booking.id,
      booking_code: booking.booking_code,
      guest_name: booking.guest_name,
      amount: amt,
      method: payMethod,
      status: 'paid',
      reference: `PAY-${Date.now().toString().slice(-6)}`,
      notes: 'Recorded from booking drawer',
    });
    if (error) {
      toast(error.message, 'error');
      return;
    }
    const nextPayStatus: PaymentStatus = amt >= booking.total_amount ? 'paid' : 'partial';
    await supabase.from('bookings').update({ payment_status: nextPayStatus }).eq('id', booking.id);
    setSelected({ ...booking, payment_status: nextPayStatus });
    setPayAmount('');
    toast(`Payment of ${formatMoney(amt, sym)} recorded.`, 'success');
    await refresh();
  };

  const handleDeleteBooking = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const { error } = await supabase.from('bookings').delete().eq('id', deleteTarget.id);
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`Booking ${deleteTarget.booking_code} deleted.`, 'info');
    if (selected?.id === deleteTarget.id) setSelected(null);
    setDeleteTarget(null);
    await refresh();
  };

  const calendarDays = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(calStart, i)),
    [calStart]
  );

  const openInvoiceFor = (b: Booking) => {
    setInvoice({
      booking_code: b.booking_code,
      guest_name: b.guest_name,
      guest_email: b.guest_email,
      guest_phone: b.guest_phone,
      property_name: propMap.get(b.property_id)?.name || settings.hotel_name,
      room_type_name: rtMap.get(b.room_type_id)?.name || 'Room',
      room_number: roomMap.get(b.room_id || '')?.room_number,
      check_in: b.check_in,
      check_out: b.check_out,
      nights: b.nights,
      adults: b.adults,
      children: b.children,
      nightly_rate: b.nightly_rate,
      subtotal: b.subtotal,
      discount_amount: b.discount_amount,
      promo_code: b.promo_code,
      tax_amount: b.tax_amount,
      total_amount: b.total_amount,
      status: b.status,
      payment_status: b.payment_status,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Reservations</p>
          <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Bookings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#F3EFE9] border border-[#E6E0D6] p-1">
            <button
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                view === 'list' ? 'bg-white text-[#181614] shadow-sm' : 'text-[#5C564E]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button
              onClick={() => setView('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                view === 'calendar' ? 'bg-white text-[#181614] shadow-sm' : 'text-[#5C564E]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Tape Chart
            </button>
          </div>
          <button onClick={() => openNewModal()} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> New Booking
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guest, code, email, or room #..."
            className={`${inputCls} pl-9 py-2`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E6E0D6] bg-[#FAF8F5] px-3 py-2 text-sm text-[#181614]"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="checked_out">Checked Out</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className="rounded-lg border border-[#E6E0D6] bg-[#FAF8F5] px-3 py-2 text-sm text-[#181614]"
        >
          <option value="all">All Properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {view === 'list' ? (
        filtered.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-5 h-5" />}
            title="No bookings found"
            description="Adjust your filters or add a new reservation."
            action={<button onClick={() => openNewModal()} className={btnPrimaryCls}>+ New Booking</button>}
          />
        ) : (
          <div className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-[#8C847A] bg-[#FAF8F5] border-b border-[#E6E0D6]">
                    <th className="py-3 px-5 font-medium">Code</th>
                    <th className="py-3 px-4 font-medium">Guest</th>
                    <th className="py-3 px-4 font-medium">Suite / Room</th>
                    <th className="py-3 px-4 font-medium">Dates</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Payment</th>
                    <th className="py-3 px-4 font-medium text-right">Total</th>
                    <th className="py-3 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {filtered.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-[#FAF8F5]/70 cursor-pointer"
                      onClick={() => setSelected(b)}
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#9A6B3F] whitespace-nowrap">
                        {b.booking_code}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#181614]">{b.guest_name}</div>
                        <div className="text-[11px] text-[#8C847A]">{b.guest_email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#181614]">Room {roomMap.get(b.room_id || '')?.room_number || 'TBA'}</div>
                        <div className="text-[11px] text-[#8C847A]">{rtMap.get(b.room_type_id)?.name}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C564E] whitespace-nowrap">
                        {formatMonthDay(b.check_in)} → {formatMonthDay(b.check_out)} ({b.nights}n)
                      </td>
                      <td className="py-3.5 px-4"><BookingStatusBadge status={b.status} /></td>
                      <td className="py-3.5 px-4"><PaymentStatusBadge status={b.payment_status} /></td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#181614] whitespace-nowrap">
                        {formatMoney(b.total_amount, sym)}
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openInvoiceFor(b)}
                          title="Print invoice"
                          className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] hover:text-[#181614] cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(b)}
                          title="Delete booking"
                          className="p-1.5 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* VISUAL TAPE CHART / CALENDAR */
        <div className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E6E0D6] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCalStart((d) => addDays(d, -7))}
                className="p-1.5 rounded-lg border border-[#E6E0D6] hover:bg-[#F3EFE9] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCalStart(addDays(new Date(), -2))}
                className="px-3 py-1 rounded-lg border border-[#E6E0D6] text-xs font-medium hover:bg-[#F3EFE9] cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={() => setCalStart((d) => addDays(d, 7))}
                className="p-1.5 rounded-lg border border-[#E6E0D6] hover:bg-[#F3EFE9] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium text-[#5C564E] ml-2">
                {format(calendarDays[0], 'dd MMM')} — {format(calendarDays[13], 'dd MMM yyyy')}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#5C564E]">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#2A6554]" /> Confirmed</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-sky-600" /> Checked In</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-500" /> Pending</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E6E0D6]">
                  <th className="w-36 py-2.5 px-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] sticky left-0 bg-[#FAF8F5] border-r border-[#E6E0D6]">
                    Room
                  </th>
                  {calendarDays.map((day) => {
                    const iso = format(day, 'yyyy-MM-dd');
                    const isToday = iso === todayISO();
                    return (
                      <th
                        key={iso}
                        className={`py-2 px-1 text-center text-[10px] font-medium border-r border-[#F0EAE0] last:border-r-0 ${
                          isToday ? 'bg-[#9A6B3F]/10 text-[#9A6B3F]' : 'text-[#8C847A]'
                        }`}
                      >
                        <div>{format(day, 'EEE')}</div>
                        <div className="text-xs font-semibold text-[#181614]">{format(day, 'd')}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {rooms
                  .filter((r) => propertyFilter === 'all' || r.property_id === propertyFilter)
                  .map((room) => (
                    <tr key={room.id}>
                      <td className="py-2.5 px-3 sticky left-0 bg-white border-r border-[#E6E0D6]">
                        <div className="text-xs font-semibold text-[#181614]">{room.room_number}</div>
                        <div className="text-[10px] text-[#8C847A] truncate max-w-[115px]">
                          {rtMap.get(room.room_type_id)?.category}
                        </div>
                      </td>
                      {calendarDays.map((day) => {
                        const iso = format(day, 'yyyy-MM-dd');
                        const stay = bookings.find(
                          (b) =>
                            b.room_id === room.id &&
                            b.status !== 'cancelled' &&
                            b.check_in <= iso &&
                            b.check_out > iso
                        );
                        const isStart = stay?.check_in === iso;
                        const color =
                          stay?.status === 'checked_in'
                            ? 'bg-sky-600 text-white'
                            : stay?.status === 'pending'
                            ? 'bg-amber-500 text-white'
                            : stay?.status === 'checked_out'
                            ? 'bg-[#D4CBBD] text-[#181614]'
                            : 'bg-[#2A6554] text-white';
                        return (
                          <td
                            key={iso}
                            className={`p-0.5 border-r border-[#F0EAE0] last:border-r-0 h-11 ${
                              iso === todayISO() ? 'bg-[#9A6B3F]/5' : ''
                            }`}
                          >
                            {stay ? (
                              <button
                                onClick={() => setSelected(stay)}
                                title={`${stay.guest_name} (${stay.booking_code})`}
                                className={`w-full h-8 rounded px-1 text-[10px] font-medium truncate text-left cursor-pointer ${color}`}
                              >
                                {isStart ? stay.guest_name.split(' ')[0] : '·'}
                              </button>
                            ) : (
                              <button
                                onClick={() => openNewModal({ roomId: room.id, checkIn: iso })}
                                title="Click to book"
                                className="w-full h-8 rounded hover:bg-[#F3EFE9] transition-colors cursor-pointer"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Booking Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Reservation"
        subtitle="Creates the booking, assigns a room, and logs the payment entry."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Property</label>
              <select
                required
                value={formPropertyId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setFormPropertyId(pid);
                  const firstRt = roomTypes.find((r) => r.property_id === pid);
                  setFormRoomTypeId(firstRt?.id || '');
                  setFormRoomId('');
                }}
                className={inputCls}
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Room Type</label>
              <select
                required
                value={formRoomTypeId}
                onChange={(e) => {
                  setFormRoomTypeId(e.target.value);
                  setFormRoomId('');
                }}
                className={inputCls}
              >
                {roomTypes
                  .filter((r) => !formPropertyId || r.property_id === formPropertyId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({formatMoney(r.base_price, sym)}/n)
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Check-in</label>
              <input
                type="date"
                required
                value={formCheckIn}
                onChange={(e) => {
                  setFormCheckIn(e.target.value);
                  if (e.target.value >= formCheckOut) setFormCheckOut(addDaysISO(e.target.value, 1));
                }}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Check-out</label>
              <input
                type="date"
                required
                min={addDaysISO(formCheckIn, 1)}
                value={formCheckOut}
                onChange={(e) => setFormCheckOut(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Assign Room</label>
              <select value={formRoomId} onChange={(e) => setFormRoomId(e.target.value)} className={inputCls}>
                <option value="">Auto-assign ({availableRoomsForForm.length} free)</option>
                {availableRoomsForForm.map((r) => (
                  <option key={r.id} value={r.id}>Room {r.room_number} (Floor {r.floor})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Guest Name *</label>
              <input required value={formGuestName} onChange={(e) => setFormGuestName(e.target.value)} placeholder="Full name" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Guest Email *</label>
              <input required type="email" value={formGuestEmail} onChange={(e) => setFormGuestEmail(e.target.value)} placeholder="email@domain.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={formGuestPhone} onChange={(e) => setFormGuestPhone(e.target.value)} placeholder="+91 ..." className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Adults</label>
              <input type="number" min={1} max={8} value={formAdults} onChange={(e) => setFormAdults(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Children</label>
              <input type="number" min={0} max={6} value={formChildren} onChange={(e) => setFormChildren(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Source</label>
              <select value={formSource} onChange={(e) => setFormSource(e.target.value)} className={inputCls}>
                <option>Walk-in</option>
                <option>Direct Web</option>
                <option>Phone</option>
                <option>OTA</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Promo Code</label>
              <input value={formPromo} onChange={(e) => setFormPromo(e.target.value.toUpperCase())} placeholder="Optional" className={`${inputCls} uppercase`} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Booking Status</label>
              <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as BookingStatus)} className={inputCls}>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="checked_in">Checked In</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Payment Status</label>
              <select value={formPaymentStatus} onChange={(e) => setFormPaymentStatus(e.target.value as PaymentStatus)} className={inputCls}>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="partial">Partial</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Method</label>
              <select value={formPaymentMethod} onChange={(e) => setFormPaymentMethod(e.target.value as PaymentMethod)} className={inputCls}>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Special Requests / Notes</label>
            <textarea rows={2} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className={inputCls} />
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="text-[#5C564E] space-x-3">
              <span>{formPricing.nights} night{formPricing.nights !== 1 ? 's' : ''}</span>
              {formPricing.discount > 0 && <span className="text-[#2A6554]">−{formatMoney(formPricing.discount, sym)}</span>}
              <span>Tax {formatMoney(formPricing.tax, sym)}</span>
            </div>
            <div className="font-semibold text-lg tabular-nums text-[#181614]">
              Total {formatMoney(formPricing.total, sym)}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? 'Saving…' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Booking Detail Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking ${selected.booking_code}` : ''}
        subtitle={selected ? `${selected.source} · Created ${formatShortDate(selected.created_at)}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <BookingStatusBadge status={selected.status} />
              <PaymentStatusBadge status={selected.payment_status} />
            </div>

            <div className="rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] p-4 space-y-2 text-sm">
              <div className="font-semibold text-[#181614]">{selected.guest_name}</div>
              <div className="text-[#5C564E] text-xs">{selected.guest_email} · {selected.guest_phone || 'No phone'}</div>
              <div className="pt-2 border-t border-[#E6E0D6] flex justify-between text-xs">
                <span className="text-[#8C847A]">{propMap.get(selected.property_id)?.name}</span>
                <span className="font-medium text-[#181614]">{rtMap.get(selected.room_type_id)?.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#8C847A]">Stay</span>
                <span className="font-medium text-[#181614]">
                  {formatShortDate(selected.check_in)} → {formatShortDate(selected.check_out)} ({selected.nights}n)
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-[#E6E0D6] font-semibold">
                <span>Total Amount</span>
                <span className="tabular-nums">{formatMoney(selected.total_amount, sym)}</span>
              </div>
            </div>

            {/* Room Reassignment */}
            <div>
              <label className={labelCls}>Assigned Physical Room</label>
              <select
                value={selected.room_id || ''}
                onChange={(e) => handleUpdateBooking(selected.id, { room_id: e.target.value || null })}
                className={inputCls}
              >
                <option value="">Unassigned (TBA)</option>
                {rooms
                  .filter((r) => r.property_id === selected.property_id)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      Room {r.room_number} — {rtMap.get(r.room_type_id)?.category} ({r.housekeeping_status})
                    </option>
                  ))}
              </select>
            </div>

            {/* Quick Status Actions */}
            <div className="space-y-2">
              <label className={labelCls}>Update Stay Status</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleUpdateBooking(selected.id, { status: 'confirmed' })}
                  className={btnSecondaryCls}
                >
                  Confirm
                </button>
                <button
                  onClick={() => handleUpdateBooking(selected.id, { status: 'checked_in' }, 'occupied')}
                  className="rounded-lg bg-[#2A6554] hover:bg-[#215244] px-3.5 py-2 text-sm font-medium text-white cursor-pointer"
                >
                  Check In
                </button>
                <button
                  onClick={() => handleUpdateBooking(selected.id, { status: 'checked_out' }, 'dirty')}
                  className="rounded-lg bg-[#181614] hover:bg-[#2F2B27] px-3.5 py-2 text-sm font-medium text-white cursor-pointer"
                >
                  Check Out
                </button>
                <button
                  onClick={() => handleUpdateBooking(selected.id, { status: 'cancelled' }, 'clean')}
                  className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-sm font-medium text-rose-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Record Payment */}
            {selected.payment_status !== 'paid' && (
              <div className="rounded-xl border border-[#E6E0D6] p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#8C847A]">Record Payment</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    placeholder={String(selected.total_amount)}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className={inputCls}
                  />
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={inputCls}>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
                <button onClick={() => handleRecordPayment(selected)} className={`${btnPrimaryCls} w-full`}>
                  Mark Payment Received
                </button>
              </div>
            )}

            {selected.special_requests && (
              <div>
                <label className={labelCls}>Special Requests</label>
                <p className="text-sm text-[#5C564E] rounded-lg bg-[#FAF8F5] border border-[#E6E0D6] p-3">
                  {selected.special_requests}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-[#E6E0D6]">
              <button onClick={() => openInvoiceFor(selected)} className={btnSecondaryCls}>
                <Printer className="w-4 h-4" /> Print Invoice
              </button>
              <button
                onClick={() => setDeleteTarget(selected)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Booking
              </button>
            </div>
          </div>
        )}
      </Drawer>

      <InvoiceModal open={Boolean(invoice)} onClose={() => setInvoice(null)} invoice={invoice} settings={settings} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBooking}
        title="Delete booking?"
        message={`This permanently removes reservation ${deleteTarget?.booking_code} for ${deleteTarget?.guest_name} and its payment entries.`}
        busy={saving}
      />
    </div>
  );
}
