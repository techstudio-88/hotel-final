import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { PublicDataProvider } from './contexts/PublicDataContext';
import { ToastProvider } from './components/ui';
import { GuestLayout } from './layouts/GuestLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from './pages/guest/HomePage';
import { RoomsPage } from './pages/guest/RoomsPage';
import { RoomDetailPage } from './pages/guest/RoomDetailPage';
import { MyBookingsPage } from './pages/guest/MyBookingsPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminRoomsPage } from './pages/admin/AdminRoomsPage';
import { AdminGuestsPage } from './pages/admin/AdminGuestsPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminRatesPage } from './pages/admin/AdminRatesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <PublicDataProvider>
          <BrowserRouter>
            <Routes>
              {/* Guest-facing booking website */}
              <Route element={<GuestLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/rooms" element={<RoomsPage />} />
                <Route path="/rooms/:id" element={<RoomDetailPage />} />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
              </Route>

              {/* Simplified hotel operations console */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="rooms" element={<AdminRoomsPage />} />
                <Route path="guests" element={<AdminGuestsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="rates" element={<AdminRatesPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </PublicDataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
