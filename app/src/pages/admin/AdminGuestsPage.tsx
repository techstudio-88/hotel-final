import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Pencil, Plus, Search, Star, Trash2, Users } from 'lucide-react';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import { formatMoney, formatShortDate } from '../../lib/format';
import {
  BookingStatusBadge,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Modal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
  useToast,
} from '../../components/ui';
import type { Guest } from '../../lib/types';

export function AdminGuestsPage() {
  const { settings, guests, bookings, refresh } = useAdminData();
  const { toast } = useToast();
  const sym = settings.currency_symbol;

  const [search, setSearch] = useState('');
  const [vipOnly, setVipOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [selected, setSelected] = useState<Guest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    id_type: 'Passport',
    id_number: '',
    city: '',
    country: 'India',
    is_vip: false,
    notes: '',
  });

  const statsMap = useMemo(() => {
    const map = new Map<string, { stays: number; spent: number }>();
    bookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      const key = b.guest_email.toLowerCase();
      const prev = map.get(key) || { stays: 0, spent: 0 };
      map.set(key, { stays: prev.stays + 1, spent: prev.spent + b.total_amount });
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (vipOnly && !g.is_vip) return false;
      if (!q) return true;
      return (
        g.full_name.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        g.city.toLowerCase().includes(q)
      );
    });
  }, [guests, search, vipOnly]);

  const openModal = (g?: Guest) => {
    setEditing(g || null);
    setForm({
      full_name: g?.full_name || '',
      email: g?.email || '',
      phone: g?.phone || '',
      id_type: g?.id_type || 'Passport',
      id_number: g?.id_number || '',
      city: g?.city || '',
      country: g?.country || 'India',
      is_vip: g?.is_vip ?? false,
      notes: g?.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, email: form.email.trim().toLowerCase(), full_name: form.full_name.trim() };
      if (editing) {
        const { error } = await supabase.from('guests').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast('Guest profile updated.', 'success');
      } else {
        const { error } = await supabase.from('guests').insert(payload);
        if (error) throw error;
        toast('Guest added!', 'success');
      }
      setModalOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Unable to save guest', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const { error } = await supabase.from('guests').delete().eq('id', deleteTarget.id);
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`Deleted ${deleteTarget.full_name}.`, 'info');
    if (selected?.id === deleteTarget.id) setSelected(null);
    setDeleteTarget(null);
    await refresh();
  };

  const selectedStays = selected
    ? bookings.filter((b) => b.guest_email.toLowerCase() === selected.email.toLowerCase())
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Directory</p>
          <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Guests</h1>
        </div>
        <button onClick={() => openModal()} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" /> Add Guest
        </button>
      </div>

      <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, or city..."
            className={`${inputCls} pl-9 py-2`}
          />
        </div>
        <button
          onClick={() => setVipOnly((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
            vipOnly ? 'bg-[#9A6B3F] text-white border-[#9A6B3F]' : 'bg-[#FAF8F5] text-[#5C564E] border-[#E6E0D6]'
          }`}
        >
          <Star className="w-3.5 h-3.5" /> VIP Only
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No guests found"
          description="Try clearing search filters or create a new guest profile."
        />
      ) : (
        <div className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-[#8C847A] bg-[#FAF8F5] border-b border-[#E6E0D6]">
                  <th className="py-3 px-5 font-medium">Guest</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Location</th>
                  <th className="py-3 px-4 font-medium">Stays</th>
                  <th className="py-3 px-4 font-medium text-right">Lifetime Spend</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {filtered.map((g) => {
                  const st = statsMap.get(g.email.toLowerCase()) || { stays: 0, spent: 0 };
                  return (
                    <tr key={g.id} onClick={() => setSelected(g)} className="hover:bg-[#FAF8F5]/70 cursor-pointer">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#181614]">{g.full_name}</span>
                          {g.is_vip && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F3E9DE] text-[#825731] px-2 py-0.5 text-[10px] font-semibold">
                              <Star className="w-2.5 h-2.5 fill-current" /> VIP
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8C847A]">{g.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C564E]">{g.phone || '—'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#5C564E]">{[g.city, g.country].filter(Boolean).join(', ') || '—'}</td>
                      <td className="py-3.5 px-4 text-sm tabular-nums text-[#181614]">{st.stays}</td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#181614]">
                        {formatMoney(st.spent, sym)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => openModal(g)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(g)}
                          className="p-1.5 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guest Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Guest Profile' : 'Add Guest'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Full Name *</label><input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Email *</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>ID Type</label>
              <select value={form.id_type} onChange={(e) => setForm({ ...form, id_type: e.target.value })} className={inputCls}>
                <option value="">None</option>
                <option>Passport</option><option>Aadhaar</option><option>Driver License</option><option>National ID</option>
              </select>
            </div>
            <div><label className={labelCls}>ID Number</label><input value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Country</label><input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls} /></div>
          </div>
          <div>
            <label className={labelCls}>Preferences / Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Dietary needs, pillow preference..." className={inputCls} />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#181614] cursor-pointer">
            <input type="checkbox" checked={form.is_vip} onChange={(e) => setForm({ ...form, is_vip: e.target.checked })} />
            Mark as VIP Guest
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Guest'}</button>
          </div>
        </form>
      </Modal>

      {/* Guest Profile Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.full_name || ''}
        subtitle={selected ? `${selected.email} · ${selected.phone || 'No phone'}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] p-4 grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-[#8C847A] block">Location</span><span className="font-medium text-[#181614]">{[selected.city, selected.country].filter(Boolean).join(', ') || '—'}</span></div>
              <div><span className="text-[#8C847A] block">ID Document</span><span className="font-medium text-[#181614]">{selected.id_type ? `${selected.id_type}: ${selected.id_number || '—'}` : '—'}</span></div>
              {selected.notes && (
                <div className="col-span-2 pt-2 border-t border-[#E6E0D6]"><span className="text-[#8C847A] block mb-0.5">Notes</span><span className="text-[#5C564E]">{selected.notes}</span></div>
              )}
            </div>

            <Link
              to={`/admin/bookings?new=1&guestId=${selected.id}`}
              className={`${btnPrimaryCls} w-full`}
            >
              <CalendarPlus className="w-4 h-4" /> Create Booking for {selected.full_name.split(' ')[0]}
            </Link>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8C847A] mb-3">
                Stay History ({selectedStays.length})
              </h4>
              {selectedStays.length === 0 ? (
                <p className="text-xs text-[#8C847A]">No stays recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedStays.map((b) => (
                    <div key={b.id} className="rounded-xl border border-[#E6E0D6] p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-xs font-semibold text-[#9A6B3F]">{b.booking_code}</div>
                        <div className="text-xs text-[#5C564E] mt-0.5">
                          {formatShortDate(b.check_in)} → {formatShortDate(b.check_out)} ({b.nights}n)
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <BookingStatusBadge status={b.status} />
                        <div className="text-xs font-semibold tabular-nums text-[#181614]">{formatMoney(b.total_amount, sym)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete guest profile?"
        message={`Remove ${deleteTarget?.full_name} from the directory? Existing bookings keep their guest name/email snapshot.`}
        busy={saving}
      />
    </div>
  );
}
