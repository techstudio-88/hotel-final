import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import { addDaysISO, formatMoney, formatShortDate, todayISO } from '../../lib/format';
import { ConfirmDialog, Modal, btnPrimaryCls, btnSecondaryCls, inputCls, labelCls, useToast } from '../../components/ui';
import type { PromoCode, RateRule, RefundRule } from '../../lib/types';

export function AdminRatesPage() {
  const { settings, roomTypes, promoCodes, rateRules, refundRules, refresh } = useAdminData();
  const { toast } = useToast();
  const sym = settings.currency_symbol;

  const [saving, setSaving] = useState(false);
  const [delInfo, setDelInfo] = useState<{ table: string; id: string; label: string } | null>(null);

  // Promo modal
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoEdit, setPromoEdit] = useState<PromoCode | null>(null);
  const [promoForm, setPromoForm] = useState({
    code: '',
    label: '',
    discount_type: 'percent' as 'percent' | 'fixed',
    discount_value: 10,
    min_nights: 1,
    valid_from: todayISO(),
    valid_to: addDaysISO(new Date(), 90),
    is_active: true,
  });

  // Rate Rule modal
  const [rateOpen, setRateOpen] = useState(false);
  const [rateEdit, setRateEdit] = useState<RateRule | null>(null);
  const [rateForm, setRateForm] = useState({
    room_type_id: '',
    label: '',
    adjustment_type: 'percent' as 'percent' | 'fixed',
    adjustment_value: 15,
    date_from: todayISO(),
    date_to: addDaysISO(new Date(), 30),
    is_active: true,
  });

  // Refund Rule modal
  const [refOpen, setRefOpen] = useState(false);
  const [refEdit, setRefEdit] = useState<RefundRule | null>(null);
  const [refForm, setRefForm] = useState({ label: '', min_days_before: 7, refund_percent: 100, is_active: true });

  const openPromo = (p?: PromoCode) => {
    setPromoEdit(p || null);
    setPromoForm({
      code: p?.code || '',
      label: p?.label || '',
      discount_type: p?.discount_type || 'percent',
      discount_value: p?.discount_value ?? 10,
      min_nights: p?.min_nights ?? 1,
      valid_from: p?.valid_from || todayISO(),
      valid_to: p?.valid_to || addDaysISO(new Date(), 90),
      is_active: p?.is_active ?? true,
    });
    setPromoOpen(true);
  };

  const openRate = (r?: RateRule) => {
    setRateEdit(r || null);
    setRateForm({
      room_type_id: r?.room_type_id || '',
      label: r?.label || '',
      adjustment_type: r?.adjustment_type || 'percent',
      adjustment_value: r?.adjustment_value ?? 15,
      date_from: r?.date_from || todayISO(),
      date_to: r?.date_to || addDaysISO(new Date(), 30),
      is_active: r?.is_active ?? true,
    });
    setRateOpen(true);
  };

  const openRef = (r?: RefundRule) => {
    setRefEdit(r || null);
    setRefForm({
      label: r?.label || '',
      min_days_before: r?.min_days_before ?? 5,
      refund_percent: r?.refund_percent ?? 50,
      is_active: r?.is_active ?? true,
    });
    setRefOpen(true);
  };

  const savePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...promoForm, code: promoForm.code.trim().toUpperCase() };
    const { error } = promoEdit
      ? await supabase.from('promo_codes').update(payload).eq('id', promoEdit.id)
      : await supabase.from('promo_codes').insert(payload);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast(promoEdit ? 'Promo code updated.' : 'Promo code created!', 'success');
    setPromoOpen(false);
    await refresh();
  };

  const saveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...rateForm, room_type_id: rateForm.room_type_id || null };
    const { error } = rateEdit
      ? await supabase.from('rate_rules').update(payload).eq('id', rateEdit.id)
      : await supabase.from('rate_rules').insert(payload);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast(rateEdit ? 'Rate rule updated.' : 'Rate rule created!', 'success');
    setRateOpen(false);
    await refresh();
  };

  const saveRef = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = refEdit
      ? await supabase.from('refund_rules').update(refForm).eq('id', refEdit.id)
      : await supabase.from('refund_rules').insert(refForm);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast(refEdit ? 'Refund policy updated.' : 'Refund policy added!', 'success');
    setRefOpen(false);
    await refresh();
  };

  const confirmDelete = async () => {
    if (!delInfo) return;
    setSaving(true);
    const { error } = await supabase.from(delInfo.table).delete().eq('id', delInfo.id);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast(`Deleted ${delInfo.label}.`, 'info');
    setDelInfo(null);
    await refresh();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Pricing & Policy</p>
        <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Offers & Rates</h1>
        <p className="text-sm text-[#5C564E] mt-1">Simple promo codes, seasonal pricing tweaks, and clear cancellation rules.</p>
      </div>

      {/* PROMO CODES */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-normal text-[#181614]">Promo Codes</h2>
            <p className="text-xs text-[#8C847A]">Guests apply these during direct checkout on your website.</p>
          </div>
          <button onClick={() => openPromo()} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Add Promo Code
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promoCodes.map((p) => (
            <div key={p.id} className="rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] p-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#181614] bg-white border border-[#E6E0D6] px-2.5 py-0.5 rounded-md">
                    {p.code}
                  </span>
                  <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${p.is_active ? 'bg-[#E6F1ED] text-[#215244]' : 'bg-stone-200 text-stone-600'}`}>
                    {p.is_active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-sm text-[#181614] mt-2">{p.label}</p>
                <p className="text-xs text-[#8C847A] mt-1">
                  {p.discount_type === 'percent' ? `${p.discount_value}% off` : `${formatMoney(p.discount_value, sym)} off`} · Min {p.min_nights}n · Valid until {formatShortDate(p.valid_to)}
                </p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openPromo(p)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-white cursor-pointer"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setDelInfo({ table: 'promo_codes', id: p.id, label: p.code })} className="p-1.5 rounded-lg text-[#8C847A] hover:text-rose-600 hover:bg-white cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SEASONAL RATE RULES */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-normal text-[#181614]">Seasonal Rate Adjustments</h2>
            <p className="text-xs text-[#8C847A]">Automatically raise or lower nightly rates for peak dates.</p>
          </div>
          <button onClick={() => openRate()} className={btnSecondaryCls}>
            <Plus className="w-4 h-4" /> Add Rate Rule
          </button>
        </div>

        <div className="divide-y divide-[#F0EAE0]">
          {rateRules.map((r) => (
            <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-medium text-sm text-[#181614]">{r.label}</div>
                <div className="text-xs text-[#8C847A]">
                  {r.room_type_id ? roomTypes.find((rt) => rt.id === r.room_type_id)?.name : 'All room types'} ·{' '}
                  {formatShortDate(r.date_from)} → {formatShortDate(r.date_to)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F3E9DE] text-[#825731] tabular-nums">
                  {r.adjustment_value >= 0 ? '+' : ''}
                  {r.adjustment_type === 'percent' ? `${r.adjustment_value}%` : formatMoney(r.adjustment_value, sym)}
                </span>
                <button onClick={() => openRate(r)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setDelInfo({ table: 'rate_rules', id: r.id, label: r.label })} className="p-1.5 rounded-lg text-[#8C847A] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* REFUND RULES */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-normal text-[#181614]">Cancellation & Refund Policy</h2>
            <p className="text-xs text-[#8C847A]">Shown on room pages and used when guests submit refund requests.</p>
          </div>
          <button onClick={() => openRef()} className={btnSecondaryCls}>
            <Plus className="w-4 h-4" /> Add Policy Tier
          </button>
        </div>

        <div className="divide-y divide-[#F0EAE0]">
          {refundRules.map((r) => (
            <div key={r.id} className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-sm text-[#181614]">{r.label}</div>
                <div className="text-xs text-[#8C847A]">Applies {r.min_days_before}+ days before check-in</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#E6F1ED] text-[#215244]">
                  {r.refund_percent}% Refund
                </span>
                <button onClick={() => openRef(r)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setDelInfo({ table: 'refund_rules', id: r.id, label: r.label })} className="p-1.5 rounded-lg text-[#8C847A] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MODALS */}
      <Modal open={promoOpen} onClose={() => setPromoOpen(false)} title={promoEdit ? 'Edit Promo Code' : 'New Promo Code'}>
        <form onSubmit={savePromo} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Code *</label><input required value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} placeholder="SUMMER15" className={`${inputCls} uppercase`} /></div>
            <div><label className={labelCls}>Min Nights</label><input type="number" min={1} value={promoForm.min_nights} onChange={(e) => setPromoForm({ ...promoForm, min_nights: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Offer Label *</label><input required value={promoForm.label} onChange={(e) => setPromoForm({ ...promoForm, label: e.target.value })} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Discount Type</label>
              <select value={promoForm.discount_type} onChange={(e) => setPromoForm({ ...promoForm, discount_type: e.target.value as 'percent' | 'fixed' })} className={inputCls}>
                <option value="percent">Percentage (%)</option><option value="fixed">Fixed Amount ({sym})</option>
              </select>
            </div>
            <div><label className={labelCls}>Value</label><input type="number" min={0} required value={promoForm.discount_value} onChange={(e) => setPromoForm({ ...promoForm, discount_value: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Valid From</label><input type="date" required value={promoForm.valid_from} onChange={(e) => setPromoForm({ ...promoForm, valid_from: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Valid To</label><input type="date" required value={promoForm.valid_to} onChange={(e) => setPromoForm({ ...promoForm, valid_to: e.target.value })} className={inputCls} /></div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={promoForm.is_active} onChange={(e) => setPromoForm({ ...promoForm, is_active: e.target.checked })} /> Active</label>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setPromoOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Promo'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={rateOpen} onClose={() => setRateOpen(false)} title={rateEdit ? 'Edit Rate Rule' : 'New Seasonal Rate Rule'}>
        <form onSubmit={saveRate} className="space-y-4">
          <div><label className={labelCls}>Label *</label><input required value={rateForm.label} onChange={(e) => setRateForm({ ...rateForm, label: e.target.value })} placeholder="e.g. Festive Weekend +20%" className={inputCls} /></div>
          <div>
            <label className={labelCls}>Applies To</label>
            <select value={rateForm.room_type_id} onChange={(e) => setRateForm({ ...rateForm, room_type_id: e.target.value })} className={inputCls}>
              <option value="">All Room Types</option>
              {roomTypes.map((rt) => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Adjustment Type</label>
              <select value={rateForm.adjustment_type} onChange={(e) => setRateForm({ ...rateForm, adjustment_type: e.target.value as 'percent' | 'fixed' })} className={inputCls}>
                <option value="percent">Percentage (%)</option><option value="fixed">Fixed ({sym})</option>
              </select>
            </div>
            <div><label className={labelCls}>Value (use − for discount)</label><input type="number" required value={rateForm.adjustment_value} onChange={(e) => setRateForm({ ...rateForm, adjustment_value: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>From</label><input type="date" required value={rateForm.date_from} onChange={(e) => setRateForm({ ...rateForm, date_from: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>To</label><input type="date" required value={rateForm.date_to} onChange={(e) => setRateForm({ ...rateForm, date_to: e.target.value })} className={inputCls} /></div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setRateOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Rule'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={refOpen} onClose={() => setRefOpen(false)} title={refEdit ? 'Edit Refund Tier' : 'Add Refund Tier'} maxWidth="max-w-md">
        <form onSubmit={saveRef} className="space-y-4">
          <div><label className={labelCls}>Label *</label><input required value={refForm.label} onChange={(e) => setRefForm({ ...refForm, label: e.target.value })} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Min Days Before</label><input type="number" min={0} required value={refForm.min_days_before} onChange={(e) => setRefForm({ ...refForm, min_days_before: Number(e.target.value) })} className={inputCls} /></div>
            <div><label className={labelCls}>Refund %</label><input type="number" min={0} max={100} required value={refForm.refund_percent} onChange={(e) => setRefForm({ ...refForm, refund_percent: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setRefOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Tier'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delInfo)}
        onClose={() => setDelInfo(null)}
        onConfirm={confirmDelete}
        title={`Delete ${delInfo?.label}?`}
        message="This removes the pricing rule immediately."
        busy={saving}
      />
    </div>
  );
}
