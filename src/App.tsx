import { useCallback, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/Toast';
import { StoreRequestModal } from './components/StoreRequestModal';
import { PreviewStateSwitcher } from './components/PreviewStateSwitcher';
import { HomePage, type HomePageHandle } from './pages/HomePage';
import { TracksPage, type TracksPageHandle } from './pages/TracksPage';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { StatusDashboardPage } from './pages/StatusDashboardPage';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const homeRef = useRef<HomePageHandle>(null);
  const tracksRef = useRef<TracksPageHandle>(null);

  const handleQuickFocus = useCallback(() => {
    if (location.pathname === '/') {
      homeRef.current?.focusPrimaryInput();
      return;
    }
    if (location.pathname.startsWith('/tracks')) {
      tracksRef.current?.focusPrimaryInput();
      return;
    }
    navigate('/');
    window.setTimeout(() => homeRef.current?.focusPrimaryInput(), 80);
  }, [location.pathname, navigate]);

  useKeyboardShortcuts({ onCommandFocus: handleQuickFocus });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F4F4F5] transition-colors duration-150">
      <Header onQuickFocus={handleQuickFocus} />
      <main className="flex-1 w-full">
        <Routes>
          <Route path="/" element={<HomePage ref={homeRef} />} />
          <Route path="/tracks" element={<TracksPage ref={tracksRef} />} />
          <Route path="/unsubscribe/:token" element={<UnsubscribePage />} />
          <Route path="/untrack/:token" element={<UnsubscribePage />} />
          <Route path="/dashboard" element={<StatusDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <StoreRequestModal />
      <ToastContainer />
      <PreviewStateSwitcher />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}
