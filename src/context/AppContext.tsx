import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_EMAIL } from '../mocks/data';
import {
  API_CONFIG,
  getPreviewState,
  setPreviewState as persistPreviewState,
  signInWithGoogleMock,
} from '../services/api';
import { useTheme } from '../hooks/useTheme';
import { useToast, type ToastItem, type ToastTone } from '../hooks/useToast';
import type {
  AppPreferences,
  CurrencyCode,
  NotifyRule,
  PreviewState,
  ThemePreference,
  UserProfile,
} from '../types';

const STORAGE = {
  user: 'prcdrop_user_v1',
  lookupEmail: 'prcdrop_lookup_email_v1',
  prefs: 'prcdrop_prefs_v1',
};

interface StoreRequestPrefill {
  url?: string;
  domain?: string;
}

interface AppContextValue {
  // Theme
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  isDark: boolean;
  toggleTheme: () => void;

  // Preferences
  preferences: AppPreferences;
  setCurrency: (currency: CurrencyCode) => void;
  setDefaultNotifyRule: (rule: NotifyRule) => void;

  // Auth & remembered email
  user: UserProfile | null;
  lookupEmail: string;
  setLookupEmail: (email: string) => void;
  activeEmail: string;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => void;

  // Toasts
  toasts: ToastItem[];
  notify: (
    message: string,
    options?: {
      tone?: ToastTone;
      durationMs?: number;
      actionLabel?: string;
      onAction?: () => void;
    }
  ) => void;
  dismissToast: (id: string) => void;

  // Global modals / popovers
  storeModalOpen: boolean;
  storeModalPrefill: StoreRequestPrefill;
  openStoreRequestModal: (prefill?: StoreRequestPrefill) => void;
  closeStoreRequestModal: () => void;

  // Mock preview state
  previewState: PreviewState;
  changePreviewState: (next: PreviewState) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE.user);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {
    // Ignore
  }
  return null;
}

function loadStoredEmail(): string {
  try {
    const saved = localStorage.getItem(STORAGE.lookupEmail);
    if (saved) return saved;
  } catch {
    // Ignore
  }
  return API_CONFIG.useMocks ? DEMO_EMAIL : '';
}

function loadStoredPrefs(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE.prefs);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppPreferences>;
      return {
        currency: parsed.currency ?? 'ZAR',
        defaultNotifyRule: parsed.defaultNotifyRule ?? 'any_drop',
      };
    }
  } catch {
    // Ignore
  }
  return { currency: 'ZAR', defaultNotifyRule: 'any_drop' };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { preference: themePreference, setPreference: setThemePreference, isDark, toggleTheme } =
    useTheme();
  const { toasts, push: notify, dismiss: dismissToast } = useToast();

  const [user, setUser] = useState<UserProfile | null>(loadStoredUser);
  const [lookupEmail, setLookupEmailState] = useState<string>(loadStoredEmail);
  const [preferences, setPreferences] = useState<AppPreferences>(loadStoredPrefs);
  const [signingIn, setSigningIn] = useState(false);

  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [storeModalPrefill, setStoreModalPrefill] = useState<StoreRequestPrefill>({});

  const [previewState, setPreviewState] = useState<PreviewState>(getPreviewState);

  useEffect(() => {
    const onStateEvent = (e: Event) => {
      const detail = (e as CustomEvent<PreviewState>).detail;
      if (detail) setPreviewState(detail);
    };
    window.addEventListener('prcdrop:preview-state', onStateEvent);
    return () => window.removeEventListener('prcdrop:preview-state', onStateEvent);
  }, []);

  const setLookupEmail = useCallback((email: string) => {
    const clean = email.trim().toLowerCase();
    setLookupEmailState(clean);
    try {
      if (clean) localStorage.setItem(STORAGE.lookupEmail, clean);
      else localStorage.removeItem(STORAGE.lookupEmail);
    } catch {
      // Ignore
    }
  }, []);

  const updatePrefs = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE.prefs, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setCurrency = useCallback((currency: CurrencyCode) => updatePrefs({ currency }), [updatePrefs]);
  const setDefaultNotifyRule = useCallback(
    (defaultNotifyRule: NotifyRule) => updatePrefs({ defaultNotifyRule }),
    [updatePrefs]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!API_CONFIG.useMocks && !API_CONFIG.googleClientId) {
      notify('Configure VITE_GOOGLE_CLIENT_ID to enable Google Sign-In.', { tone: 'warning' });
      return;
    }
    setSigningIn(true);
    try {
      const profile = await signInWithGoogleMock();
      setUser(profile);
      setLookupEmail(profile.email);
      try {
        localStorage.setItem(STORAGE.user, JSON.stringify(profile));
      } catch {
        // Ignore
      }
      notify(`Signed in as ${profile.email}`, { tone: 'success' });
    } catch {
      notify('Google sign-in failed. Please try again.', { tone: 'error' });
    } finally {
      setSigningIn(false);
    }
  }, [notify, setLookupEmail]);

  const signOut = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE.user);
    } catch {
      // Ignore
    }
    notify('Signed out.', { tone: 'default' });
  }, [notify]);

  const openStoreRequestModal = useCallback((prefill?: StoreRequestPrefill) => {
    setStoreModalPrefill(prefill ?? {});
    setStoreModalOpen(true);
  }, []);

  const closeStoreRequestModal = useCallback(() => {
    setStoreModalOpen(false);
  }, []);

  const changePreviewState = useCallback(
    (next: PreviewState) => {
      persistPreviewState(next);
      setPreviewState(next);
      notify(`Preview mode: ${next}`, { durationMs: 2000 });
    },
    [notify]
  );

  const activeEmail = user?.email ?? lookupEmail;

  const value = useMemo<AppContextValue>(
    () => ({
      themePreference,
      setThemePreference,
      isDark,
      toggleTheme,
      preferences,
      setCurrency,
      setDefaultNotifyRule,
      user,
      lookupEmail,
      setLookupEmail,
      activeEmail,
      signingIn,
      signInWithGoogle,
      signOut,
      toasts,
      notify,
      dismissToast,
      storeModalOpen,
      storeModalPrefill,
      openStoreRequestModal,
      closeStoreRequestModal,
      previewState,
      changePreviewState,
    }),
    [
      themePreference,
      setThemePreference,
      isDark,
      toggleTheme,
      preferences,
      setCurrency,
      setDefaultNotifyRule,
      user,
      lookupEmail,
      setLookupEmail,
      activeEmail,
      signingIn,
      signInWithGoogle,
      signOut,
      toasts,
      notify,
      dismissToast,
      storeModalOpen,
      storeModalPrefill,
      openStoreRequestModal,
      closeStoreRequestModal,
      previewState,
      changePreviewState,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
