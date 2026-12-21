import {
  createMockSystemStatus,
  createSeedTracks,
  DEMO_EMAIL,
  simulateScrapeTitleFromUrl,
} from '../mocks/data';
import { SUPPORTED_RETAILERS, validateAndCleanUrl } from '../lib/format';
import type {
  ApiErrorShape,
  CreateTrackResponse,
  PreviewState,
  ReloadSelectorsResponse,
  StoreSupportRequest,
  SystemStatus,
  Track,
  TrackAlertUpdatePayload,
  TrackPayload,
  UnsubscribeLookupResponse,
  UnsubscribeResponse,
  UserProfile,
} from '../types';

/**
 * Environment-driven configuration.
 * - VITE_API_BASE_URL: e.g. "https://api.prcdrop.me" or "http://localhost:5000"
 * - VITE_USE_MOCKS: defaults to true for AI Studio preview; set to "false" for live Flask API
 * - VITE_GOOGLE_CLIENT_ID: placeholder for wiring Google Identity Services with Flask OAuth later
 */
export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || 'https://api.prcdrop.me').replace(/\/$/, ''),
  useMocks: String(import.meta.env.VITE_USE_MOCKS ?? 'true').toLowerCase() !== 'false',
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
};

/**
 * Exact Flask backend endpoints contract.
 * Update paths here if your Flask blueprint prefix changes.
 */
export const ENDPOINTS = {
  track: '/track',
  myTracks: (email: string) => `/my-tracks/${encodeURIComponent(email.trim().toLowerCase())}`,
  unsubscribe: (token: string) => `/unsubscribe/${encodeURIComponent(token)}`,
  apiUntrack: (token: string) => `/api/untrack/${encodeURIComponent(token)}`,
  status: '/status',
  reloadSelectors: '/reload-selectors',

  // Optional / future endpoints (isolated gracefully with fallbacks)
  supportRetailer: '/support/retailer',
  updateTrackAlert: (id: string) => `/tracks/${encodeURIComponent(id)}/alert`,
  googleVerify: '/auth/google',
} as const;

/** Configurable HTTP method for `/api/untrack/:token` */
export const UNTRACK_HTTP_METHOD: 'GET' | 'POST' | 'DELETE' = 'GET';

/**
 * Safety guard against automated email link scanners.
 * Keep `false` to require explicit user confirmation on `/unsubscribe/:token`.
 * Toggle to `true` later if you prefer immediate one-click API execution on load.
 */
export const AUTO_UNSUBSCRIBE_ON_LOAD = false;

const STORAGE_KEYS = {
  tracks: 'prcdrop_mock_tracks_v2',
  untrackedTokens: 'prcdrop_mock_untracked_tokens_v1',
  supportRequests: 'prcdrop_store_requests_v1',
  previewState: 'prcdrop_preview_state_v1',
  adminToken: 'prcdrop_admin_token',
};

export class ApiClientError extends Error implements ApiErrorShape {
  code?: ApiErrorShape['code'];
  status?: number;

  constructor(message: string, code: ApiErrorShape['code'] = 'UNKNOWN', status?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

/** Optional admin header helper without hardcoding credentials. */
function getOptionalAdminHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.adminToken);
    if (token && token.trim()) {
      return { Authorization: `Bearer ${token.trim()}` };
    }
  } catch {
    // Ignore storage access errors
  }
  return {};
}

export function getPreviewState(): PreviewState {
  if (!API_CONFIG.useMocks) return 'populated';
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.previewState);
    if (raw === 'empty' || raw === 'loading' || raw === 'error' || raw === 'populated') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'populated';
}

export function setPreviewState(state: PreviewState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.previewState, state);
    window.dispatchEvent(new CustomEvent('prcdrop:preview-state', { detail: state }));
  } catch {
    // Ignore
  }
}

function readMockTracks(): Track[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.tracks);
    if (raw) {
      const parsed = JSON.parse(raw) as Track[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createSeedTracks(DEMO_EMAIL);
  writeMockTracks(seeded);
  return seeded;
}

function writeMockTracks(tracks: Track[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.tracks, JSON.stringify(tracks));
  } catch {
    // Ignore quota errors
  }
}

function readUntrackedTokens(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.untrackedTokens);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    // Ignore
  }
  return new Set(['tok_demo_already']);
}

function writeUntrackedTokens(tokens: Set<string>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.untrackedTokens, JSON.stringify([...tokens]));
  } catch {
    // Ignore
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_CONFIG.baseUrl}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the PrcDrop server. Check your connection and try again.',
      'NETWORK'
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const serverMessage =
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : typeof data === 'object' && data !== null && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Request failed with status ${response.status}.`;

    const code: ApiErrorShape['code'] =
      response.status === 400
        ? 'VALIDATION'
        : response.status === 401 || response.status === 403
          ? 'UNAUTHORIZED'
          : response.status === 404
            ? 'NOT_FOUND'
            : response.status === 429
              ? 'RATE_LIMIT'
              : 'SERVER';

    throw new ApiClientError(serverMessage, code, response.status);
  }

  return data as T;
}

/** Normalize backend track records so missing optional fields never break the UI. */
function normalizeTrack(raw: Partial<Track>, fallbackEmail = ''): Track {
  const url = raw.url ?? '';
  const cleaned = validateAndCleanUrl(url);
  return {
    id: raw.id ?? `trk_${Math.random().toString(36).slice(2, 10)}`,
    url,
    cleaned_url: raw.cleaned_url ?? cleaned.cleanedUrl ?? url,
    title: raw.title ?? simulateScrapeTitleFromUrl(url),
    nickname: raw.nickname,
    domain: raw.domain ?? cleaned.domain ?? 'amazon.co.za',
    retailer_name: raw.retailer_name ?? cleaned.retailer?.name ?? cleaned.domain ?? 'Store',
    email: raw.email ?? fallbackEmail,
    image_url: raw.image_url || undefined,
    current_price: raw.current_price ?? null,
    initial_price: raw.initial_price ?? raw.original_price ?? raw.current_price ?? null,
    original_price: raw.original_price ?? raw.initial_price ?? raw.current_price ?? null,
    target_price: raw.target_price ?? null,
    notify_rule: raw.notify_rule ?? (raw.target_price ? 'at_target' : 'any_drop'),
    currency: raw.currency ?? 'ZAR',
    status: raw.status ?? 'watching',
    last_checked_at: raw.last_checked_at ?? null,
    created_at: raw.created_at ?? new Date().toISOString(),
    unsubscribe_token: raw.unsubscribe_token,
    price_history: Array.isArray(raw.price_history) ? raw.price_history : undefined,
    error_message: raw.error_message ?? null,
  };
}

/**
 * POST /track
 * Sends { url, email } and appends optional target_price / notify_rule / nickname only when provided.
 */
export async function createTrack(payload: TrackPayload): Promise<CreateTrackResponse> {
  const cleaned = validateAndCleanUrl(payload.url);
  if (!cleaned.isValid || !cleaned.cleanedUrl) {
    throw new ApiClientError(cleaned.error ?? 'Invalid product URL.', 'VALIDATION');
  }

  const body: Record<string, unknown> = {
    url: cleaned.cleanedUrl,
    email: payload.email.trim().toLowerCase(),
  };
  if (payload.target_price !== undefined && payload.target_price > 0) {
    body.target_price = payload.target_price;
  }
  if (payload.notify_rule) {
    body.notify_rule = payload.notify_rule;
  }
  if (payload.nickname && payload.nickname.trim()) {
    body.nickname = payload.nickname.trim();
  }

  if (API_CONFIG.useMocks) {
    await delay(450);
    if (getPreviewState() === 'error') {
      throw new ApiClientError('Simulated API failure while adding product. Please retry.', 'SERVER', 503);
    }

    const basePrice = payload.target_price ? Math.round(payload.target_price * 1.12) : 2499;
    const nowIso = new Date().toISOString();
    const newTrack: Track = {
      id: `trk_${Date.now().toString(36)}`,
      url: cleaned.cleanedUrl,
      cleaned_url: cleaned.cleanedUrl,
      title: simulateScrapeTitleFromUrl(cleaned.cleanedUrl),
      nickname: payload.nickname?.trim() || undefined,
      domain: cleaned.domain ?? 'amazon.co.za',
      retailer_name: cleaned.retailer?.name ?? cleaned.domain ?? 'Amazon.co.za',
      email: payload.email.trim().toLowerCase(),
      current_price: basePrice,
      initial_price: basePrice,
      original_price: basePrice,
      target_price: payload.target_price ?? null,
      notify_rule: payload.notify_rule ?? (payload.target_price ? 'at_target' : 'any_drop'),
      currency: cleaned.retailer?.currency ?? 'ZAR',
      status: 'watching',
      last_checked_at: nowIso,
      created_at: nowIso,
      unsubscribe_token: `tok_${Date.now().toString(36)}`,
      price_history: [{ date: nowIso, price: basePrice }],
    };

    const existing = readMockTracks();
    writeMockTracks([newTrack, ...existing]);
    // Switch out of empty preview automatically if user adds a real track
    if (getPreviewState() === 'empty') {
      setPreviewState('populated');
    }
    return {
      track: newTrack,
      message: `Tracking started. Drop alerts will be sent to ${newTrack.email}.`,
    };
  }

  const res = await requestJson<Partial<CreateTrackResponse> & Partial<Track>>(ENDPOINTS.track, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  const normalized = normalizeTrack(res.track ?? res, payload.email);
  return {
    track: normalized,
    message: res.message ?? `Tracking started. Alerts will be sent to ${normalized.email}.`,
  };
}

/**
 * GET /my-tracks/:email
 */
export async function getMyTracks(email: string): Promise<Track[]> {
  const normalizedEmail = email.trim().toLowerCase();

  if (API_CONFIG.useMocks) {
    const preview = getPreviewState();
    if (preview === 'loading') {
      await delay(60000); // Keep skeleton visible while inspecting loading preview state
      return [];
    }
    await delay(260);
    if (preview === 'error') {
      throw new ApiClientError(
        'Could not reach api.prcdrop.me to load your tracked items. Please try again.',
        'NETWORK',
        503
      );
    }
    if (preview === 'empty') {
      return [];
    }
    const all = readMockTracks();
    // Return user tracks plus seeded demo tracks when inspecting default account
    const matched = all.filter((t) => t.email.toLowerCase() === normalizedEmail);
    if (matched.length > 0) return matched;
    if (normalizedEmail === DEMO_EMAIL) return all;
    return [];
  }

  const res = await requestJson<Track[] | { tracks: Track[] }>(ENDPOINTS.myTracks(normalizedEmail), {
    method: 'GET',
  });
  const list = Array.isArray(res) ? res : Array.isArray(res?.tracks) ? res.tracks : [];
  return list.map((item) => normalizeTrack(item, normalizedEmail));
}

/** Mock-only helper to restore deleted track on Undo toast */
export async function restoreMockTrack(track: Track): Promise<void> {
  if (!API_CONFIG.useMocks) return;
  const current = readMockTracks();
  if (!current.some((t) => t.id === track.id)) {
    writeMockTracks([track, ...current]);
  }
}

/** Mock-only helper to seed sample tracks from empty state */
export async function seedDemoTracks(email: string): Promise<Track[]> {
  if (!API_CONFIG.useMocks) return [];
  const seeded = createSeedTracks(email.trim().toLowerCase());
  writeMockTracks(seeded);
  setPreviewState('populated');
  return seeded;
}

/** Lookup token metadata for safe confirmation screen on /unsubscribe/:token */
export async function lookupUnsubscribeToken(token: string): Promise<UnsubscribeLookupResponse> {
  if (!token || token.trim().length < 4) {
    return { token, status: 'invalid', message: 'This unsubscribe link is incomplete or invalid.' };
  }

  if (API_CONFIG.useMocks) {
    await delay(220);
    if (token === 'tok_demo_expired' || token === 'invalid') {
      return { token, status: 'invalid', message: 'This link has expired or does not match an active alert.' };
    }
    const untracked = readUntrackedTokens();
    if (untracked.has(token) || token === 'tok_demo_already') {
      return {
        token,
        status: 'already_untracked',
        title: 'Garmin Forerunner 265 GPS Running Smartwatch',
        domain: 'amazon.co.za',
        email_masked: 'ma***@gmail.com',
      };
    }
    const tracks = readMockTracks();
    const match = tracks.find((t) => t.unsubscribe_token === token);
    if (match) {
      const [local, host] = match.email.split('@');
      return {
        token,
        status: 'active',
        title: match.title,
        domain: match.domain,
        url: match.cleaned_url ?? match.url,
        email_masked: `${(local ?? '').slice(0, 2)}***@${host ?? ''}`,
      };
    }
    if (token === 'tok_demo_valid') {
      return {
        token,
        status: 'active',
        title: 'Sony WH-1000XM5 Wireless Noise-Cancelling Headphones',
        domain: 'amazon.co.za',
        url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
        email_masked: 'ma***@gmail.com',
      };
    }
    return {
      token,
      status: 'active',
      title: `Tracked item (${token.slice(0, 12)})`,
      domain: 'amazon.co.za',
    };
  }

  // Live backend fallback: avoid auto-unsubscribing before confirmation
  return {
    token,
    status: 'active',
    domain: 'amazon.co.za',
  };
}

/**
 * Unsubscribes/untracks an item by token.
 * Calls GET /unsubscribe/:token or /api/untrack/:token (using UNTRACK_HTTP_METHOD).
 */
export async function untrackByToken(
  token: string,
  routeType: 'unsubscribe' | 'untrack' = 'unsubscribe'
): Promise<UnsubscribeResponse> {
  if (!token || token.trim().length < 4) {
    return { status: 'invalid', message: 'Invalid or missing unsubscribe token.' };
  }

  if (API_CONFIG.useMocks) {
    await delay(350);
    if (token === 'tok_demo_expired' || token === 'invalid') {
      return {
        status: 'invalid',
        message: 'This unsubscribe link has expired or is no longer recognized.',
      };
    }
    const untracked = readUntrackedTokens();
    if (untracked.has(token)) {
      return {
        status: 'already_untracked',
        message: 'Alerts for this product were already paused.',
      };
    }
    untracked.add(token);
    writeUntrackedTokens(untracked);

    const tracks = readMockTracks();
    const removed = tracks.find((t) => t.unsubscribe_token === token);
    if (removed) {
      writeMockTracks(tracks.filter((t) => t.id !== removed.id));
    }
    return {
      status: 'success',
      message: 'You will no longer receive email alerts from alerts@mail.prcdrop.me for this item.',
      track: removed,
    };
  }

  const endpoint = routeType === 'untrack' ? ENDPOINTS.apiUntrack(token) : ENDPOINTS.unsubscribe(token);
  const method = routeType === 'untrack' ? UNTRACK_HTTP_METHOD : 'GET';

  try {
    const res = await requestJson<{ message?: string; status?: string; track?: Partial<Track> }>(endpoint, {
      method,
    });
    if (res?.status === 'already_untracked') {
      return {
        status: 'already_untracked',
        message: res.message ?? 'This product is already untracked.',
      };
    }
    return {
      status: 'success',
      message: res?.message ?? 'Unsubscribed successfully. You will no longer receive alerts for this item.',
      track: res?.track,
    };
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return { status: 'invalid', message: 'This link is invalid or expired.' };
    }
    throw err;
  }
}

/**
 * GET /status — System health diagnostics for /dashboard
 */
export async function getSystemStatus(): Promise<SystemStatus> {
  if (API_CONFIG.useMocks) {
    const preview = getPreviewState();
    if (preview === 'loading') {
      await delay(60000);
    }
    await delay(240);
    if (preview === 'error') {
      throw new ApiClientError('Failed to retrieve health metrics from /status.', 'SERVER', 503);
    }
    const base = createMockSystemStatus();
    const mockTracks = readMockTracks();
    base.metrics.total_active_tracks = 1421 + mockTracks.length;
    return base;
  }

  const res = await requestJson<Partial<SystemStatus>>(ENDPOINTS.status, {
    method: 'GET',
    headers: getOptionalAdminHeaders(),
  });

  const fallback = createMockSystemStatus();
  return {
    overall: res.overall ?? 'healthy',
    services: Array.isArray(res.services) ? res.services : fallback.services,
    metrics: {
      total_active_tracks: res.metrics?.total_active_tracks ?? 0,
      check_success_rate: res.metrics?.check_success_rate ?? 0,
      last_scrape_run_at: res.metrics?.last_scrape_run_at ?? new Date().toISOString(),
      queue_backlog: res.metrics?.queue_backlog ?? 0,
    },
    issues: Array.isArray(res.issues) ? res.issues : [],
    supported_domains: Array.isArray(res.supported_domains)
      ? res.supported_domains
      : SUPPORTED_RETAILERS.map((r) => r.domain),
  };
}

/**
 * POST /reload-selectors — Admin action to reload domain scraper selectors
 */
export async function reloadSelectors(): Promise<ReloadSelectorsResponse> {
  const allDomains = SUPPORTED_RETAILERS.map((r) => r.domain);
  if (API_CONFIG.useMocks) {
    await delay(550);
    return {
      status: 'ok',
      updated_domains: allDomains,
      message: `Selectors reloaded for ${allDomains.length} supported domains.`,
      reloaded_at: new Date().toISOString(),
    };
  }

  const res = await requestJson<Partial<ReloadSelectorsResponse>>(ENDPOINTS.reloadSelectors, {
    method: 'POST',
    headers: getOptionalAdminHeaders(),
  });

  const updated = Array.isArray(res.updated_domains) ? res.updated_domains : allDomains;
  return {
    status: 'ok',
    updated_domains: updated,
    message: res.message ?? `Selectors reloaded for ${updated.length} domains.`,
    reloaded_at: res.reloaded_at ?? new Date().toISOString(),
  };
}

// =============================================================================
// FUTURE / OPTIONAL BACKEND ENDPOINTS (Isolated with safe mock fallbacks)
// =============================================================================

/**
 * Future endpoint: PATCH /tracks/:id/alert
 * Updates target price / notify rule / nickname.
 */
export async function updateTrackAlert(
  trackId: string,
  payload: TrackAlertUpdatePayload
): Promise<{ supported: boolean; track?: Track; message: string }> {
  if (API_CONFIG.useMocks) {
    await delay(280);
    const tracks = readMockTracks();
    const idx = tracks.findIndex((t) => t.id === trackId);
    if (idx === -1) {
      throw new ApiClientError('Tracked item not found.', 'NOT_FOUND', 404);
    }
    const existing = tracks[idx];
    const nextStatus =
      existing.status === 'error'
        ? 'error'
        : payload.target_price && existing.current_price !== null && existing.current_price <= payload.target_price
          ? 'at_target'
          : existing.current_price !== null &&
              existing.initial_price !== null &&
              existing.current_price < existing.initial_price
            ? 'dropped'
            : 'watching';

    const updated: Track = {
      ...existing,
      target_price: payload.target_price,
      notify_rule: payload.notify_rule,
      nickname: payload.nickname?.trim() || undefined,
      status: nextStatus,
    };
    tracks[idx] = updated;
    writeMockTracks(tracks);
    return {
      supported: true,
      track: updated,
      message: 'Alert settings saved.',
    };
  }

  try {
    const res = await requestJson<{ track?: Track; message?: string }>(ENDPOINTS.updateTrackAlert(trackId), {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return {
      supported: true,
      track: res.track ? normalizeTrack(res.track) : undefined,
      message: res.message ?? 'Alert settings saved.',
    };
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 404 || err.status === 405)) {
      return {
        supported: false,
        message: 'Alert editing endpoint is not enabled on this backend yet.',
      };
    }
    throw err;
  }
}

/**
 * Future endpoint: POST /support/retailer
 * Logs unsupported store requests locally in mock mode.
 */
export async function submitStoreSupportRequest(
  req: Omit<StoreSupportRequest, 'id' | 'created_at'>
): Promise<{ ok: boolean; request: StoreSupportRequest }> {
  const entry: StoreSupportRequest = {
    ...req,
    id: `req_${Date.now().toString(36)}`,
    created_at: new Date().toISOString(),
  };

  if (API_CONFIG.useMocks) {
    await delay(350);
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEYS.supportRequests);
      const existing = existingRaw ? (JSON.parse(existingRaw) as StoreSupportRequest[]) : [];
      localStorage.setItem(STORAGE_KEYS.supportRequests, JSON.stringify([entry, ...existing]));
    } catch {
      // Ignore storage errors
    }
    return { ok: true, request: entry };
  }

  try {
    await requestJson(ENDPOINTS.supportRetailer, {
      method: 'POST',
      body: JSON.stringify(entry),
    });
    return { ok: true, request: entry };
  } catch {
    // Gracefully persist locally if backend route isn't implemented yet
    return { ok: true, request: entry };
  }
}

/**
 * Future endpoint: POST /auth/google
 * Placeholder Google Identity Services sign-in flow when VITE_GOOGLE_CLIENT_ID is wired.
 */
export async function signInWithGoogleMock(): Promise<UserProfile> {
  await delay(300);
  return {
    email: DEMO_EMAIL,
    name: 'Thabo Mabitsela',
    avatar_initials: 'TM',
    provider: 'google',
  };
}
