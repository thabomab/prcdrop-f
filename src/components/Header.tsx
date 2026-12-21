import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, LogOut, Monitor, Moon, Search, SlidersHorizontal, Sun } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { ThemeToggle } from './ThemeToggle';
import { useApp } from '../context/AppContext';
import type { CurrencyCode, NotifyRule, ThemePreference } from '../types';

const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'ZAR', label: 'ZAR (R)' },
  { code: 'USD', label: 'USD ($)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
];

const THEMES: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

interface HeaderProps {
  onQuickFocus: () => void;
}

export function Header({ onQuickFocus }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    signingIn,
    signInWithGoogle,
    signOut,
    themePreference,
    setThemePreference,
    preferences,
    setCurrency,
    setDefaultNotifyRule,
  } = useApp();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const isTrackActive = location.pathname === '/';
  const isMyTracksActive = location.pathname.startsWith('/tracks');

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA]/90 dark:bg-[#09090B]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
        {/* Left: Wordmark + minimalist downward-price-tick icon */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[#0F172A] dark:text-[#F4F4F5] font-semibold tracking-tight text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 dark:focus-visible:ring-[#F4F4F5]/30 rounded-md"
        >
          <LogoMark className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
          <span>prcdrop</span>
        </Link>

        {/* Center: Main Navigation */}
        <nav aria-label="Main navigation" className="h-full flex items-center gap-3.5 sm:gap-7">
          <Link
            to="/"
            className={`relative h-full inline-flex items-center text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              isTrackActive
                ? 'text-[#0F172A] dark:text-[#F4F4F5]'
                : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
            }`}
          >
            Track
            {isTrackActive && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#0F172A] dark:bg-[#F4F4F5]" />
            )}
          </Link>
          <Link
            to="/tracks"
            className={`relative h-full inline-flex items-center text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              isMyTracksActive
                ? 'text-[#0F172A] dark:text-[#F4F4F5]'
                : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
            }`}
          >
            My Tracks
            {isMyTracksActive && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#0F172A] dark:bg-[#F4F4F5]" />
            )}
          </Link>
        </nav>

        {/* Right: Quick focus, Settings, Theme, Google Sign-in */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onQuickFocus}
            aria-label="Quick focus input (Command K)"
            title="Focus search or URL (⌘K)"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
            <kbd className="font-mono text-[11px] leading-none">⌘K</kbd>
          </button>

          {/* Compact Settings Popover */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen((o) => !o);
                setAccountOpen(false);
              }}
              aria-label="Preferences"
              aria-expanded={settingsOpen}
              title="Preferences"
              className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 inline-flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
            </button>

            {settingsOpen && (
              <div
                role="dialog"
                aria-label="App preferences"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] shadow-lg p-3.5 animate-slide-up z-50"
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-2">
                      Appearance
                    </p>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B]">
                      {THEMES.map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setThemePreference(id)}
                          className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            themePreference === id
                              ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                              : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                          }`}
                        >
                          <Icon className="w-3 h-3" strokeWidth={1.8} />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-2">
                      Currency display
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {CURRENCIES.map(({ code, label }) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setCurrency(code)}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            preferences.currency === code
                              ? 'border-[#0F172A] dark:border-[#F4F4F5] bg-[#F8FAFC] dark:bg-[#18181B] text-[#0F172A] dark:text-[#F4F4F5]'
                              : 'border-[#E5E7EB] dark:border-[#27272A] text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                          }`}
                        >
                          <span className="tabular-nums">{label}</span>
                          {preferences.currency === code && <Check className="w-3 h-3" strokeWidth={2.2} />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] mb-2">
                      Default alert rule
                    </p>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B]">
                      {(
                        [
                          { id: 'any_drop', label: 'Any drop' },
                          { id: 'at_target', label: 'At target' },
                        ] as { id: NotifyRule; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDefaultNotifyRule(opt.id)}
                          className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            preferences.defaultNotifyRule === opt.id
                              ? 'bg-white dark:bg-[#27272A] text-[#0F172A] dark:text-[#F4F4F5] shadow-xs'
                              : 'text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <ThemeToggle />

          {user ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((o) => !o);
                  setSettingsOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                className="inline-flex items-center gap-1 h-8 pl-1 pr-1.5 sm:pr-2 rounded-full border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] transition-colors cursor-pointer shrink-0"
              >
                <span className="w-6 h-6 rounded-full bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] text-[11px] font-semibold inline-flex items-center justify-center">
                  {user.avatar_initials}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A1A1AA]" strokeWidth={1.8} />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] shadow-lg p-1.5 animate-slide-up z-50"
                >
                  <div className="px-2.5 py-2 border-b border-[#E5E7EB] dark:border-[#27272A] mb-1">
                    <p className="text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('/tracks');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                  >
                    My Tracks
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      signOut();
                    }}
                    className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              aria-label="Continue with Google"
              className="h-8 w-8 sm:w-auto sm:px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] hover:bg-[#F8FAFC] dark:hover:bg-[#18181B] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <GoogleGlyph />
              <span className="hidden sm:inline">{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
