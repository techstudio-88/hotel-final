import { useEffect, useState } from 'react';
import { Database, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useAdminData } from '../../contexts/AdminDataContext';
import { usePublicData } from '../../contexts/PublicDataContext';
import { SUPABASE_URL_DISPLAY, supabase } from '../../lib/supabase';
import { ConfirmDialog, Modal, btnPrimaryCls, btnSecondaryCls, inputCls, labelCls, useToast } from '../../components/ui';
import type { StaffMember } from '../../lib/types';

export function AdminSettingsPage() {
  const { settings, staffMembers, refresh } = useAdminData();
  const { refresh: refreshPublic } = usePublicData();
  const { toast } = useToast();

  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  const [staffOpen, setStaffOpen] = useState(false);
  const [staffEdit, setStaffEdit] = useState<StaffMember | null>(null);
  const [staffDel, setStaffDel] = useState<StaffMember | null>(null);
  const [staffForm, setStaffForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'Front Desk' as StaffMember['role'],
    is_active: true,
  });

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { id: _id, updated_at: _u, ...payload } = form;
    const { error } = await supabase.from('hotel_settings').update(payload).eq('id', 1);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast('Settings saved & published to guest site!', 'success');
    await Promise.all([refresh(), refreshPublic()]);
  };

  const openStaff = (s?: StaffMember) => {
    setStaffEdit(s || null);
    setStaffForm({
      full_name: s?.full_name || '',
      email: s?.email || '',
      phone: s?.phone || '',
      role: s?.role || 'Front Desk',
      is_active: s?.is_active ?? true,
    });
    setStaffOpen(true);
  };

  const saveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = staffEdit
      ? await supabase.from('staff_members').update(staffForm).eq('id', staffEdit.id)
      : await supabase.from('staff_members').insert(staffForm);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast(staffEdit ? 'Staff updated.' : 'Staff member added!', 'success');
    setStaffOpen(false);
    await refresh();
  };

  const deleteStaff = async () => {
    if (!staffDel) return;
    setSaving(true);
    const { error } = await supabase.from('staff_members').delete().eq('id', staffDel.id);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    toast('Staff member removed.', 'info');
    setStaffDel(null);
    await refresh();
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Configuration</p>
        <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Settings</h1>
        <p className="text-sm text-[#5C564E] mt-1">Everything essential in one place — changes sync immediately to your website.</p>
      </div>

      {/* Main Hotel Settings Form */}
      <form onSubmit={handleSaveSettings} className="rounded-2xl border border-[#E6E0D6] bg-white p-6 sm:p-7 space-y-6">
        <div className="space-y-4">
          <h2 className="font-display text-xl font-normal text-[#181614] pb-2 border-b border-[#F0EAE0]">Hotel & Brand</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Hotel Display Name</label><input required value={form.hotel_name} onChange={(e) => setForm({ ...form, hotel_name: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Platform Brand</label><input value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Homepage Hero Headline</label><input value={form.hero_title} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>Homepage Subtitle</label><textarea rows={2} value={form.hero_subtitle} onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })} className={inputCls} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Support Email</label><input type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Support Phone</label><input value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2"><label className={labelCls}>Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} /></div>
          </div>
        </div>

        <div className="space-y-4 pt-2">
          <h2 className="font-display text-xl font-normal text-[#181614] pb-2 border-b border-[#F0EAE0]">Booking, Tax & Currency</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Currency</label>
              <select
                value={form.currency_code}
                onChange={(e) => {
                  const map: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
                  setForm({ ...form, currency_code: e.target.value, currency_symbol: map[e.target.value] || '$' });
                }}
                className={inputCls}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div><label className={labelCls}>Tax / GST (%)</label><input type="number" step="0.5" min={0} max={50} value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: Number(e.target.value) })} className={inputCls} /></div>
            <div><label className={labelCls}>Check-in Time</label><input value={form.default_check_in} onChange={(e) => setForm({ ...form, default_check_in: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Check-out Time</label><input value={form.default_check_out} onChange={(e) => setForm({ ...form, default_check_out: e.target.value })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Cancellation Policy Summary</label><textarea rows={2} value={form.cancellation_summary} onChange={(e) => setForm({ ...form, cancellation_summary: e.target.value })} className={inputCls} /></div>
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={form.allow_instant_booking} onChange={(e) => setForm({ ...form, allow_instant_booking: e.target.checked })} />
            Auto-confirm direct web bookings immediately
          </label>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#F0EAE0]">
          <button type="submit" disabled={saving} className={btnPrimaryCls}>
            <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Staff Team */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-normal text-[#181614]">Staff Team</h2>
            <p className="text-xs text-[#8C847A]">Manage your front-desk, manager, and housekeeping roster.</p>
          </div>
          <button onClick={() => openStaff()} className={btnSecondaryCls}>
            <Plus className="w-4 h-4" /> Add Staff Member
          </button>
        </div>
        <div className="divide-y divide-[#F0EAE0]">
          {staffMembers.map((s) => (
            <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-[#181614]">{s.full_name}</div>
                <div className="text-xs text-[#8C847A]">{s.email} · {s.phone || 'No phone'}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F3EFE9] px-3 py-1 text-xs font-medium text-[#181614]">{s.role}</span>
                <button onClick={() => openStaff(s)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setStaffDel(s)} className="p-1.5 rounded-lg text-[#8C847A] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Database Status */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-[#FAF8F5] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F1ED] text-[#2A6554] flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-medium text-[#181614]">Supabase Live Database</div>
            <div className="text-xs text-[#8C847A] font-mono">{SUPABASE_URL_DISPLAY}</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F1ED] border border-[#2A6554]/20 px-3 py-1 text-xs font-medium text-[#215244]">
          <span className="w-2 h-2 rounded-full bg-[#2A6554]" /> Healthy & Connected
        </span>
      </section>

      <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title={staffEdit ? 'Edit Staff Member' : 'Add Staff Member'} maxWidth="max-w-md">
        <form onSubmit={saveStaff} className="space-y-4">
          <div><label className={labelCls}>Full Name *</label><input required value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>Email *</label><input required type="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>Phone</label><input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className={inputCls} /></div>
          <div>
            <label className={labelCls}>Role</label>
            <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as StaffMember['role'] })} className={inputCls}>
              <option>Owner</option><option>Manager</option><option>Front Desk</option><option>Housekeeping</option>
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setStaffOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(staffDel)}
        onClose={() => setStaffDel(null)}
        onConfirm={deleteStaff}
        title="Remove staff member?"
        message={`Remove ${staffDel?.full_name} from your hotel team list?`}
        busy={saving}
      />
    </div>
  );
}
