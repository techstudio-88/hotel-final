import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, CreditCard, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import { formatMoney, formatShortDate } from '../../lib/format';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PaymentStatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
  useToast,
} from '../../components/ui';
import type { Payment, PaymentMethod, RefundRequest } from '../../lib/types';

export function AdminPaymentsPage() {
  const { settings, bookings, payments, refundRequests, refresh } = useAdminData();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const sym = settings.currency_symbol;

  const [tab, setTab] = useState<'payments' | 'refunds'>(
    searchParams.get('tab') === 'refunds' ? 'refunds' : 'payments'
  );
  const [payModal, setPayModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletePay, setDeletePay] = useState<Payment | null>(null);
  const [reviewTarget, setReviewTarget] = useState<RefundRequest | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [approvedAmt, setApprovedAmt] = useState('');

  const [payForm, setPayForm] = useState({
    booking_id: '',
    amount: '',
    method: 'upi' as PaymentMethod,
    status: 'paid' as Payment['status'],
    reference: '',
    notes: '',
  });

  const totals = useMemo(() => {
    const collected = payments.filter((p) => p.status === 'paid').reduce((a, p) => a + p.amount, 0);
    const pending = payments.filter((p) => p.status === 'pending').reduce((a, p) => a + p.amount, 0);
    const refunded = payments.filter((p) => p.status === 'refunded').reduce((a, p) => a + p.amount, 0);
    return { collected, pending, refunded, net: collected - refunded };
  }, [payments]);

  const openNewPayment = () => {
    const first = bookings[0];
    setPayForm({
      booking_id: first?.id || '',
      amount: first ? String(first.total_amount) : '',
      method: 'upi',
      status: 'paid',
      reference: `TXN-${Date.now().toString().slice(-6)}`,
      notes: '',
    });
    setPayModal(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const booking = bookings.find((b) => b.id === payForm.booking_id);
    if (!booking) return;
    setSaving(true);
    try {
      const amt = Number(payForm.amount);
      const { error } = await supabase.from('payments').insert({
        booking_id: booking.id,
        booking_code: booking.booking_code,
        guest_name: booking.guest_name,
        amount: amt,
        method: payForm.method,
        status: payForm.status,
        reference: payForm.reference.trim(),
        notes: payForm.notes.trim(),
      });
      if (error) throw error;
      if (payForm.status === 'paid') {
        await supabase
          .from('bookings')
          .update({ payment_status: amt >= booking.total_amount ? 'paid' : 'partial' })
          .eq('id', booking.id);
      }
      toast('Payment recorded!', 'success');
      setPayModal(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const markPaymentStatus = async (p: Payment, status: Payment['status']) => {
    const { error } = await supabase.from('payments').update({ status }).eq('id', p.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    if (status === 'paid') {
      await supabase.from('bookings').update({ payment_status: 'paid' }).eq('id', p.booking_id);
    } else if (status === 'refunded') {
      await supabase.from('bookings').update({ payment_status: 'refunded' }).eq('id', p.booking_id);
    }
    toast(`Payment marked ${status}.`, 'info');
    await refresh();
  };

  const handleDeletePayment = async () => {
    if (!deletePay) return;
    setSaving(true);
    const { error } = await supabase.from('payments').delete().eq('id', deletePay.id);
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Payment deleted.', 'info');
    setDeletePay(null);
    await refresh();
  };

  const handleResolveRefund = async (decision: 'approved' | 'rejected') => {
    if (!reviewTarget) return;
    setSaving(true);
    try {
      const amount = decision === 'approved' ? Number(approvedAmt || reviewTarget.requested_amount) : 0;
      const { error } = await supabase
        .from('refund_requests')
        .update({
          status: decision,
          approved_amount: amount,
          admin_note: adminNote.trim(),
          resolved_at: new Date().toISOString(),
        })
        .eq('id', reviewTarget.id);
      if (error) throw error;

      if (decision === 'approved') {
        await supabase.from('bookings').update({ status: 'cancelled', payment_status: 'refunded' }).eq('id', reviewTarget.booking_id);
        await supabase.from('payments').insert({
          booking_id: reviewTarget.booking_id,
          booking_code: reviewTarget.booking_code,
          guest_name: reviewTarget.guest_name,
          amount,
          method: 'bank_transfer',
          status: 'refunded',
          reference: `REF-${reviewTarget.booking_code}`,
          notes: adminNote.trim() || 'Approved refund request',
        });
      }

      toast(decision === 'approved' ? 'Refund approved & booking cancelled.' : 'Refund request rejected.', 'success');
      setReviewTarget(null);
      setAdminNote('');
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Unable to process refund', 'error');
    } finally {
      setSaving(false);
    }
  };

  const pendingRefundCount = refundRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Finance</p>
          <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Payments & Refunds</h1>
        </div>
        <button onClick={openNewPayment} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" /> Record Payment
        </button>
      </div>

      {/* Revenue Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Collected', value: formatMoney(totals.collected, sym), color: 'text-[#2A6554]' },
          { label: 'Pending Dues', value: formatMoney(totals.pending, sym), color: 'text-amber-700' },
          { label: 'Refunded', value: formatMoney(totals.refunded, sym), color: 'text-violet-700' },
          { label: 'Net Revenue', value: formatMoney(totals.net, sym), color: 'text-[#181614]' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <div className="text-xs text-[#8C847A]">{card.label}</div>
            <div className={`font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5 ${card.color}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-[#E6E0D6] pb-3">
        <button
          onClick={() => setTab('payments')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
            tab === 'payments' ? 'bg-[#181614] text-white' : 'text-[#5C564E] hover:bg-[#F3EFE9]'
          }`}
        >
          <CreditCard className="w-4 h-4" /> Payments ({payments.length})
        </button>
        <button
          onClick={() => setTab('refunds')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
            tab === 'refunds' ? 'bg-[#181614] text-white' : 'text-[#5C564E] hover:bg-[#F3EFE9]'
          }`}
        >
          <RotateCcw className="w-4 h-4" /> Refund Requests
          {pendingRefundCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#9A6B3F] text-white text-[10px]">{pendingRefundCount}</span>
          )}
        </button>
      </div>

      {tab === 'payments' ? (
        <div className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-[#8C847A] bg-[#FAF8F5] border-b border-[#E6E0D6]">
                  <th className="py-3 px-5 font-medium">Reference</th>
                  <th className="py-3 px-4 font-medium">Booking</th>
                  <th className="py-3 px-4 font-medium">Guest</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#5C564E]">{p.reference || '—'}</td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#9A6B3F]">{p.booking_code}</td>
                    <td className="py-3.5 px-4 font-medium text-[#181614]">{p.guest_name}</td>
                    <td className="py-3.5 px-4 capitalize text-xs text-[#5C564E]">{p.method.replace('_', ' ')}</td>
                    <td className="py-3.5 px-4 text-xs text-[#8C847A] whitespace-nowrap">{formatShortDate(p.paid_at)}</td>
                    <td className="py-3.5 px-4"><PaymentStatusBadge status={p.status} /></td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#181614]">
                      {formatMoney(p.amount, sym)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {p.status === 'pending' && (
                        <button
                          onClick={() => markPaymentStatus(p, 'paid')}
                          className="text-xs font-medium text-[#2A6554] hover:underline mr-2 cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        onClick={() => setDeletePay(p)}
                        className="p-1.5 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
      ) : refundRequests.length === 0 ? (
        <EmptyState
          icon={<RotateCcw className="w-5 h-5" />}
          title="No refund requests"
          description="Guest cancellation & refund requests submitted on the website will appear here."
        />
      ) : (
        <div className="space-y-4">
          {refundRequests.map((rr) => (
            <div key={rr.id} className="rounded-2xl border border-[#E6E0D6] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#9A6B3F]">{rr.booking_code}</span>
                  <span className="font-medium text-sm text-[#181614]">{rr.guest_name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      rr.status === 'approved'
                        ? 'bg-[#E6F1ED] text-[#215244]'
                        : rr.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {rr.status}
                  </span>
                </div>
                <p className="text-xs text-[#5C564E]">{rr.reason || 'No reason provided'}</p>
                <p className="text-[11px] text-[#8C847A]">
                  Policy estimate: {rr.refund_percent}% · Requested {formatMoney(rr.requested_amount, sym)}
                  {rr.admin_note ? ` · Note: ${rr.admin_note}` : ''}
                </p>
              </div>
              {rr.status === 'pending' ? (
                <button
                  onClick={() => {
                    setReviewTarget(rr);
                    setApprovedAmt(String(rr.requested_amount));
                    setAdminNote('');
                  }}
                  className={btnPrimaryCls}
                >
                  Review Request
                </button>
              ) : (
                <div className="text-right text-xs text-[#5C564E]">
                  {rr.status === 'approved' ? `Refunded ${formatMoney(rr.approved_amount, sym)}` : 'Rejected'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Payment">
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div>
            <label className={labelCls}>Booking</label>
            <select
              required
              value={payForm.booking_id}
              onChange={(e) => {
                const b = bookings.find((x) => x.id === e.target.value);
                setPayForm({ ...payForm, booking_id: e.target.value, amount: b ? String(b.total_amount) : '' });
              }}
              className={inputCls}
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_code} — {b.guest_name} ({formatMoney(b.total_amount, sym)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Amount ({sym})</label><input type="number" required min={1} step="0.01" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Method</label>
              <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })} className={inputCls}>
                <option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank_transfer">Bank Transfer</option><option value="online">Online</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Status</label>
              <select value={payForm.status} onChange={(e) => setPayForm({ ...payForm, status: e.target.value as Payment['status'] })} className={inputCls}>
                <option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
              </select>
            </div>
            <div><label className={labelCls}>Reference</label><input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Notes</label><input value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} className={inputCls} /></div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setPayModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Payment'}</button>
          </div>
        </form>
      </Modal>

      {/* Review Refund Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review Refund · ${reviewTarget?.booking_code}`}
        subtitle={`Guest: ${reviewTarget?.guest_name} (${reviewTarget?.refund_percent}% policy eligible)`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#5C564E] bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg p-3">
            Reason: {reviewTarget?.reason || 'No reason provided'}
          </p>
          <div>
            <label className={labelCls}>Approved Refund Amount ({sym})</label>
            <input type="number" min={0} value={approvedAmt} onChange={(e) => setApprovedAmt(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Staff Note</label>
            <textarea rows={2} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Visible to team / guest" className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              disabled={saving}
              onClick={() => handleResolveRefund('rejected')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              <X className="w-4 h-4" /> Reject
            </button>
            <button
              disabled={saving}
              onClick={() => handleResolveRefund('approved')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A6554] hover:bg-[#215244] px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              <Check className="w-4 h-4" /> Approve & Refund
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletePay)}
        onClose={() => setDeletePay(null)}
        onConfirm={handleDeletePayment}
        title="Delete payment entry?"
        message={`Remove payment ${deletePay?.reference || ''} (${formatMoney(deletePay?.amount || 0, sym)})?`}
        busy={saving}
      />
    </div>
  );
}
