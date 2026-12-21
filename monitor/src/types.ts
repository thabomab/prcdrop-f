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

export interface LatencySample {
  time: string;
  ms: number;
  ok: boolean;
}

export interface StoreSelectorEntry {
  domain: string;
  name: string;
  region: string;
  currency: 'ZAR' | 'USD';
  selector: string;
}

export type MonitorMode = 'demo' | 'live';
