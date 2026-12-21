import { STORE_SELECTORS, SUPPORTED_STORES } from './stores';
import type { MonitorMode, ReloadSelectorsResponse, SystemStatus } from './types';

export const DEFAULT_API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://api.prcdrop.me'
).replace(/\/$/, '');

export const DEFAULT_MODE: MonitorMode =
  String(import.meta.env.VITE_USE_MOCKS ?? (import.meta.env.DEV ? 'true' : 'false')).toLowerCase() === 'false'
    ? 'live'
    : 'demo';

export const ENDPOINTS = {
  status: '/status',
  reloadSelectors: '/reload-selectors',
} as const;

const STORAGE_KEYS = {
  baseUrl: 'prcdrop_monitor_api_base_url',
  mode: 'prcdrop_monitor_mode',
  adminToken: 'prcdrop_admin_token',
};

export class MonitorApiError extends Error {
  status?: number;
  isNetworkOrCors: boolean;

  constructor(message: string, options?: { status?: number; isNetworkOrCors?: boolean }) {
    super(message);
    this.name = 'MonitorApiError';
    this.status = options?.status;
    this.isNetworkOrCors = Boolean(options?.isNetworkOrCors);
  }
}

export function loadSavedBaseUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.baseUrl);
    if (saved && /^https?:\/\//i.test(saved.trim())) {
      return saved.trim().replace(/\/$/, '');
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_API_BASE_URL;
}

export function saveBaseUrl(url: string): string {
  const normalized = url.trim().replace(/\/$/, '');
  try {
    localStorage.setItem(STORAGE_KEYS.baseUrl, normalized);
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function loadSavedMode(): MonitorMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.mode);
    if (saved === 'live' || saved === 'demo') return saved;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_MODE;
}

export function saveMode(mode: MonitorMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.mode, mode);
  } catch {
    // Ignore storage errors
  }
}

function getOptionalAdminHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.adminToken);
    if (token && token.trim()) {
      return { Authorization: `Bearer ${token.trim()}` };
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildDemoStatus(baseUrl: string): SystemStatus {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();
  const jitter = () => Math.round((Math.random() - 0.5) * 14);

  return {
    overall: 'degraded',
    services: [
      {
        id: 'flask_api',
        name: 'Flask API',
        detail: `REST endpoints responding on ${baseUrl.replace(/^https?:\/\//, '')}`,
        status: 'healthy',
        latency_ms: Math.max(18, 42 + jitter()),
        last_updated_at: minsAgo(1),
      },
      {
        id: 'celery_workers',
        name: 'Celery Workers',
        detail: '4 concurrent workers processing check tasks',
        status: 'healthy',
        latency_ms: Math.max(85, 118 + jitter()),
        last_updated_at: minsAgo(1),
      },
      {
        id: 'redis_queue',
        name: 'Redis Queue',
        detail: 'Broker and beat scheduler connected',
        status: 'healthy',
        latency_ms: Math.max(4, 9 + Math.round((Math.random() - 0.5) * 4)),
        last_updated_at: minsAgo(1),
      },
      {
        id: 'hybrid_scraper',
        name: 'Hybrid Scraper',
        detail: `Requests primary · Selenium fallback · ${SUPPORTED_STORES.length} domains configured`,
        status: 'degraded',
        latency_ms: Math.max(1200, 1840 + jitter() * 12),
        last_updated_at: minsAgo(4),
      },
      {
        id: 'email_delivery',
        name: 'Email Delivery (Resend)',
        detail: 'Sending via alerts@mail.prcdrop.me · 99.8% delivered',
        status: 'healthy',
        latency_ms: Math.max(120, 165 + jitter()),
        last_updated_at: minsAgo(2),
      },
    ],
    metrics: {
      total_active_tracks: 1428,
      check_success_rate: 96.4,
      last_scrape_run_at: minsAgo(6),
      queue_backlog: 14,
    },
    issues: [
      {
        id: 'iss_1',
        domain: 'superbalist.com',
        engine: 'Selenium',
        status: 'degraded',
        error_summary: `Selector ${STORE_SELECTORS['superbalist.com']} timed out on client-rendered wearables pages; auto-retrying after backoff.`,
        affected_tracks: 12,
        last_seen_at: minsAgo(18),
      },
      {
        id: 'iss_2',
        domain: 'amazon.co.za',
        engine: 'Requests',
        status: 'healthy',
        error_summary: `Selector ${STORE_SELECTORS['amazon.co.za']} matched 98.4% of checks.`,
        affected_tracks: 0,
        last_seen_at: minsAgo(6),
      },
      {
        id: 'iss_3',
        domain: 'takealot.com',
        engine: 'Selenium',
        status: 'healthy',
        error_summary: 'Buybox price selector responding cleanly within 2.1s median render.',
        affected_tracks: 0,
        last_seen_at: minsAgo(9),
      },
    ],
    supported_domains: SUPPORTED_STORES.map((s) => s.domain),
  };
}

export interface FetchStatusResult {
  status: SystemStatus;
  responseTimeMs: number;
  checkedAt: string;
}

export async function fetchSystemStatus(
  baseUrl: string,
  mode: MonitorMode
): Promise<FetchStatusResult> {
  const started = performance.now();

  if (mode === 'demo') {
    await delay(180 + Math.round(Math.random() * 140));
    const responseTimeMs = Math.round(performance.now() - started);
    return {
      status: buildDemoStatus(baseUrl),
      responseTimeMs,
      checkedAt: new Date().toISOString(),
    };
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${ENDPOINTS.status}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...getOptionalAdminHeaders(),
      },
    });
  } catch {
    throw new MonitorApiError(
      `Unable to reach ${baseUrl}${ENDPOINTS.status}. Verify the server is running and allows CORS from this origin.`,
      { isNetworkOrCors: true }
    );
  }

  const responseTimeMs = Math.round(performance.now() - started);

  let data: Partial<SystemStatus> | null = null;
  try {
    data = (await response.json()) as Partial<SystemStatus>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const serverMsg =
      data && typeof data === 'object' && 'message' in data
        ? String((data as { message: unknown }).message)
        : data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Request to ${ENDPOINTS.status} failed with HTTP ${response.status}.`;
    throw new MonitorApiError(serverMsg, { status: response.status });
  }

  const fallback = buildDemoStatus(baseUrl);
  return {
    status: {
      overall: data?.overall ?? 'healthy',
      services: Array.isArray(data?.services) ? data.services : fallback.services,
      metrics: {
        total_active_tracks: data?.metrics?.total_active_tracks ?? 0,
        check_success_rate: data?.metrics?.check_success_rate ?? 0,
        last_scrape_run_at: data?.metrics?.last_scrape_run_at ?? new Date().toISOString(),
        queue_backlog: data?.metrics?.queue_backlog ?? 0,
      },
      issues: Array.isArray(data?.issues) ? data.issues : [],
      supported_domains: Array.isArray(data?.supported_domains)
        ? data.supported_domains
        : SUPPORTED_STORES.map((s) => s.domain),
    },
    responseTimeMs,
    checkedAt: new Date().toISOString(),
  };
}

export async function triggerReloadSelectors(
  baseUrl: string,
  mode: MonitorMode
): Promise<ReloadSelectorsResponse> {
  const allDomains = SUPPORTED_STORES.map((s) => s.domain);

  if (mode === 'demo') {
    await delay(420);
    return {
      status: 'ok',
      updated_domains: allDomains,
      message: `Selectors reloaded for ${allDomains.length} supported domains (demo mode).`,
      reloaded_at: new Date().toISOString(),
    };
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${ENDPOINTS.reloadSelectors}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getOptionalAdminHeaders(),
      },
    });
  } catch {
    throw new MonitorApiError(
      `Unable to reach ${baseUrl}${ENDPOINTS.reloadSelectors}. Check CORS and network connectivity.`,
      { isNetworkOrCors: true }
    );
  }

  let data: Partial<ReloadSelectorsResponse> | null = null;
  try {
    data = (await response.json()) as Partial<ReloadSelectorsResponse>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const serverMsg =
      data && typeof data === 'object' && 'message' in data
        ? String((data as { message: unknown }).message)
        : `Reload failed with HTTP ${response.status}.`;
    throw new MonitorApiError(serverMsg, { status: response.status });
  }

  const updated = Array.isArray(data?.updated_domains) ? data.updated_domains : allDomains;
  return {
    status: 'ok',
    updated_domains: updated,
    message: data?.message ?? `Selectors reloaded for ${updated.length} domains.`,
    reloaded_at: data?.reloaded_at ?? new Date().toISOString(),
  };
}
