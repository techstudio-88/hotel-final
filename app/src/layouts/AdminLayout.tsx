import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarRange,
  BedDouble,
  Users,
  CreditCard,
  Tag,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AdminDataProvider, useAdminData } from '../contexts/AdminDataContext';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarRange },
  { to: '/admin/rooms', label: 'Rooms & Properties', icon: BedDouble },
  { to: '/admin/guests', label: 'Guests', icon: Users },
  { to: '/admin/payments', label: 'Payments & Refunds', icon: CreditCard },
  { to: '/admin/rates', label: 'Offers & Rates', icon: Tag },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function AdminShell() {
  const { user, signOut } = useAuth();
  const { settings, refundRequests, loading, refresh } = useAdminData();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const pendingRefunds = refundRequests.filter((r) => r.status === 'pending').length;

  const handleSync = async () => {
    setSyncing(true);
    await refresh();
    setSyncing(false);
  };

  const SidebarContent = (
    <div className="h-full flex flex-col bg-[#F4F0E9] border-r border-[#E6E0D6]">
      <div className="px-5 h-18 flex items-center justify-between border-b border-[#E6E0D6]">
        <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
          <img src="/images/codewax-mark.svg" alt={settings.brand_name} className="h-8 w-8 rounded-lg shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-[15px] font-medium text-[#181614] truncate leading-tight">
              {settings.hotel_name}
            </div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#8C847A]">Simple PMS</div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#5C564E] hover:bg-[#E6E0D6]/50"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#181614] text-white shadow-sm'
                  : 'text-[#5C564E] hover:bg-[#EAE3D8] hover:text-[#181614]'
              }`
            }
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </span>
            {label === 'Payments & Refunds' && pendingRefunds > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#9A6B3F] text-white text-[10px] font-semibold">
                {pendingRefunds}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E6E0D6] space-y-2">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-[#5C564E] hover:bg-[#EAE3D8] hover:text-[#181614] transition-colors"
        >
          <span>View Live Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/80 border border-[#E6E0D6]">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#181614] truncate">
              {(user?.user_metadata?.full_name as string) || user?.email?.split('@')[0] || 'Staff'}
            </div>
            <div className="text-[10px] text-[#8C847A] truncate">{user?.email}</div>
          </div>
          <button
            onClick={() => signOut()}
            title="Sign out"
            className="p-1.5 rounded-lg text-[#8C847A] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-[#181614]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-[#181614]/40" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E6E0D6] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#181614] hover:bg-[#F3EFE9]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#8C847A]">
              <span className="inline-block w-2 h-2 rounded-full bg-[#2A6554]" />
              <span>Connected to live Supabase</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleSync}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E0D6] bg-white text-xs font-medium text-[#5C564E] hover:text-[#181614] hover:bg-[#F3EFE9] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E0D6] bg-white text-xs font-medium text-[#181614] hover:bg-[#F3EFE9]"
            >
              Guest Site <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6">
              <div className="h-8 w-56 rounded-lg bg-[#EAE3D8] animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 rounded-2xl bg-[#EAE3D8]/60 animate-pulse" />
                ))}
              </div>
              <div className="h-72 rounded-2xl bg-[#EAE3D8]/50 animate-pulse" />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-sm text-[#8C847A]">
        Loading hotel workspace…
      </div>
    );
  }

  if (!user) {
    return <AdminLoginPage />;
  }

  return (
    <AdminDataProvider>
      <AdminShell />
    </AdminDataProvider>
  );
}
