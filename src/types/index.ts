export type TrackStatus = 'dropped' | 'at_target' | 'watching' | 'error';

export type NotifyRule = 'any_drop' | 'at_target';

export type CurrencyCode = 'ZAR' | 'USD' | 'EUR' | 'GBP';

export type ThemePreference = 'system' | 'light' | 'dark';

export type PreviewState = 'populated' | 'empty' | 'loading' | 'error';

export interface PricePoint {
  date: string; // ISO date string (YYYY-MM-DD or full ISO timestamp)
  price: number;
}

export interface Track {
  id: string;
  url: string;
  cleaned_url?: string;
  title: string;
  nickname?: string;
  domain: string;
  retailer_name: string;
  email: string;
  image_url?: string;
  current_price: number | null;
  initial_price: number | null;
  original_price?: number | null;
  target_price?: number | null;
  notify_rule?: NotifyRule;
  currency: CurrencyCode;
  status: TrackStatus;
  last_checked_at: string | null;
  created_at: string;
  unsubscribe_token?: string;
  price_history?: PricePoint[];
  error_message?: string | null;
}

export interface TrackPayload {
  url: string;
  email: string;
  target_price?: number;
  notify_rule?: NotifyRule;
  nickname?: string;
}

export interface TrackAlertUpdatePayload {
  target_price: number | null;
  notify_rule: NotifyRule;
  nickname?: string;
}

export interface CreateTrackResponse {
  track: Track;
  message: string;
}

export interface UnsubscribeLookupResponse {
  token: string;
  status: 'active' | 'already_untracked' | 'invalid';
  title?: string;
  domain?: string;
  email_masked?: string;
  url?: string;
  message?: string;
}

export interface UnsubscribeResponse {
  status: 'success' | 'already_untracked' | 'invalid';
  message: string;
  track?: Partial<Track>;
}

export type ServiceState = 'healthy' | 'degraded' | 'down';

export interface ServiceHealth {
  id: string;
  name: string;
  detail: string;
  status: ServiceState;
  latency_ms?: number | null;
  last_updated_at?: string;
}

export interface ScraperIssue {
  id: string;
  domain: string;
  engine: 'Requests' | 'Selenium';
  status: ServiceState;
  error_summary: string;
  affected_tracks: number;
  last_seen_at: string;
}

export interface SystemStatus {
  overall: ServiceState;
  services: ServiceHealth[];
  metrics: {
    total_active_tracks: number;
    check_success_rate: number;
    last_scrape_run_at: string;
    queue_backlog: number;
  };
  issues: ScraperIssue[];
  supported_domains: string[];
}

export interface ReloadSelectorsResponse {
  status: 'ok';
  updated_domains: string[];
  message: string;
  reloaded_at: string;
}

export interface StoreSupportRequest {
  id?: string;
  url: string;
  domain: string;
  email?: string;
  note?: string;
  created_at?: string;
}

export interface UserProfile {
  email: string;
  name: string;
  avatar_initials: string;
  provider: 'google' | 'email';
}

export interface AppPreferences {
  currency: CurrencyCode;
  defaultNotifyRule: NotifyRule;
}

export interface ApiErrorShape {
  message: string;
  code?: 'NETWORK' | 'VALIDATION' | 'RATE_LIMIT' | 'NOT_FOUND' | 'UNAUTHORIZED' | 'SERVER' | 'UNKNOWN';
  status?: number;
}
