import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePublicData } from '../../contexts/PublicDataContext';
import { inputCls, labelCls, useToast } from '../../components/ui';

export function AdminLoginPage() {
  const { signIn, signUp } = useAuth();
  const { settings } = usePublicData();
  const { toast } = useToast();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
        else toast('Welcome back to the desk.', 'success');
      } else {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        const res = await signUp(email, password, fullName);
        if (res.error) setError(res.error);
        else toast('Staff account created — signed in!', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FAF8F5]">
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#181614] flex-col justify-between p-12 text-white">
        <img
          src="/images/hero-hotel.jpg"
          alt={settings.hotel_name}
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-[#141210]/35 to-[#141210]/55" />

        <div className="relative z-10 flex items-center gap-3">
          <img src="/images/codewax-mark.svg" alt={settings.brand_name} className="h-9 w-9 rounded-lg shrink-0" />
          <div>
            <div className="font-display text-lg font-medium">{settings.hotel_name}</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/70">Operations Console</div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-3">
          <h1 className="font-display text-4xl font-normal leading-tight">
            Hotel management without the clutter.
          </h1>
          <p className="text-sm text-white/80 leading-relaxed">
            One calm workspace for rooms, bookings, check-ins, guests, payments, and rates — connected live to your guest booking site.
          </p>
        </div>

        <div className="relative z-10 text-xs text-white/60">
          Powered by {settings.brand_name} · Live Supabase Database
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C564E] hover:text-[#181614]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Guest Website
          </Link>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Staff Access</p>
            <h2 className="font-display text-3xl font-normal text-[#181614] mt-1">
              {mode === 'signin' ? 'Sign in to console' : 'Create staff account'}
            </h2>
            <p className="text-sm text-[#5C564E] mt-1.5">
              {mode === 'signin'
                ? 'Manage reservations, rooms, guests, and payments.'
                : 'Instant access to your hotel console — no email verification required.'}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-xl bg-[#F3EFE9] p-1 border border-[#E6E0D6]">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'signin' ? 'bg-white text-[#181614] shadow-sm' : 'text-[#5C564E] hover:text-[#181614]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#181614] shadow-sm' : 'text-[#5C564E] hover:text-[#181614]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="rounded-2xl bg-white border border-[#E6E0D6] p-6 space-y-4 shadow-sm">
            {mode === 'signup' && (
              <div>
                <label className={labelCls}>Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kabir Verma"
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className={labelCls}>Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@yourhotel.com"
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-lg bg-[#181614] hover:bg-[#9A6B3F] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Account & Enter'}
            </button>
          </form>

          <p className="text-[11px] text-[#8C847A] text-center">
            First time testing? Switch to <button type="button" onClick={() => setMode('signup')} className="underline text-[#5C564E] cursor-pointer">Create Account</button> to spin up a staff login in seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
