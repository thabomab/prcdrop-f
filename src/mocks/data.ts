import type { PricePoint, SystemStatus, Track } from '../types';
import { STORE_SELECTORS, SUPPORTED_RETAILERS } from '../lib/format';

export const DEMO_EMAIL = 'mabitselathabo07@gmail.com';

function buildHistory(
  points: number[],
  daysSpan: number,
  nowMs = Date.now()
): PricePoint[] {
  const stepMs = (daysSpan * 24 * 60 * 60 * 1000) / Math.max(1, points.length - 1);
  return points.map((price, idx) => {
    const ts = new Date(nowMs - (points.length - 1 - idx) * stepMs);
    return {
      date: ts.toISOString(),
      price: Math.round(price),
    };
  });
}

export function createSeedTracks(email = DEMO_EMAIL): Track[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'trk_wh1000xm5',
      url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
      cleaned_url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
      title: 'Sony WH-1000XM5 Wireless Noise-Cancelling Over-Ear Headphones — Black',
      nickname: 'Work headphones',
      domain: 'amazon.co.za',
      retailer_name: 'Amazon.co.za',
      email,
      image_url: '/src/assets/images/thumb_headphones_1797879350614.jpg',
      current_price: 6299,
      initial_price: 7699,
      original_price: 7699,
      target_price: 6500,
      notify_rule: 'at_target',
      currency: 'ZAR',
      status: 'at_target',
      last_checked_at: minsAgo(11),
      created_at: daysAgo(58),
      unsubscribe_token: 'tok_demo_valid',
      price_history: buildHistory(
        [
          7699, 7699, 7549, 7699, 7399, 7299, 7499, 7199, 6999, 7099,
          6899, 6899, 6749, 6699, 6799, 6599, 6499, 6299,
        ],
        90,
        now
      ),
    },
    {
      id: 'trk_samsung_990pro',
      url: 'https://www.takealot.com/samsung-990-pro-2tb-nvme-ssd/PLID93812345',
      cleaned_url: 'https://www.takealot.com/samsung-990-pro-2tb-nvme-ssd/PLID93812345',
      title: 'Samsung 990 PRO 2TB PCIe 4.0 NVMe M.2 Internal SSD with Heatsink',
      domain: 'takealot.com',
      retailer_name: 'Takealot',
      email,
      image_url: '/src/assets/images/thumb_nvme_ssd_1797879350458.jpg',
      current_price: 3399,
      initial_price: 4149,
      original_price: 4149,
      target_price: 3100,
      notify_rule: 'any_drop',
      currency: 'ZAR',
      status: 'dropped',
      last_checked_at: minsAgo(24),
      created_at: daysAgo(44),
      unsubscribe_token: 'tok_ssd_4821',
      price_history: buildHistory(
        [
          4149, 4149, 4099, 3999, 4049, 3899, 3849, 3799, 3899, 3749,
          3699, 3599, 3549, 3499, 3399,
        ],
        65,
        now
      ),
    },
    {
      id: 'trk_keychron_q1',
      url: 'https://www.incredible.co.za/keychron-q1-pro-wireless-mechanical-keyboard',
      cleaned_url: 'https://www.incredible.co.za/keychron-q1-pro-wireless-mechanical-keyboard',
      title: 'Keychron Q1 Pro 75% Wireless Custom Mechanical Keyboard — Carbon Black',
      nickname: 'Desk board',
      domain: 'incredible.co.za',
      retailer_name: 'Incredible Connection',
      email,
      image_url: '/src/assets/images/thumb_mech_keyboard_1797879350134.jpg',
      current_price: 3890,
      initial_price: 3999,
      original_price: 3999,
      target_price: 3400,
      notify_rule: 'at_target',
      currency: 'ZAR',
      status: 'watching',
      last_checked_at: minsAgo(38),
      created_at: daysAgo(32),
      unsubscribe_token: 'tok_kb_1902',
      price_history: buildHistory(
        [3999, 3999, 3949, 3999, 3999, 3920, 3950, 3890, 3949, 3890, 3890],
        45,
        now
      ),
    },
    {
      id: 'trk_dell_u2723qe',
      url: 'https://www.makro.co.za/p/dell-ultrasharp-u2723qe-27-4k-monitor',
      cleaned_url: 'https://www.makro.co.za/p/dell-ultrasharp-u2723qe-27-4k-monitor',
      title: 'Dell UltraSharp U2723QE 27-Inch 4K UHD IPS Black USB-C Hub Monitor',
      domain: 'makro.co.za',
      retailer_name: 'Makro',
      email,
      image_url: '/src/assets/images/thumb_monitor_1797879350220.jpg',
      current_price: 11299,
      initial_price: 13499,
      original_price: 13499,
      target_price: 11500,
      notify_rule: 'at_target',
      currency: 'ZAR',
      status: 'at_target',
      last_checked_at: minsAgo(9),
      created_at: daysAgo(71),
      unsubscribe_token: 'tok_mon_8820',
      price_history: buildHistory(
        [
          13499, 13499, 13199, 12999, 13299, 12899, 12699, 12499, 12599,
          12199, 11999, 11899, 11749, 11499, 11299,
        ],
        85,
        now
      ),
    },
    {
      id: 'trk_fellow_opus',
      url: 'https://www.woolworths.co.za/prod/fellow-opus-conical-burr-grinder',
      cleaned_url: 'https://www.woolworths.co.za/prod/fellow-opus-conical-burr-grinder',
      title: 'Fellow Opus Conical Burr Electric Coffee Grinder — Matte Black',
      domain: 'woolworths.co.za',
      retailer_name: 'Woolworths',
      email,
      image_url: '/src/assets/images/thumb_coffee_grinder_1797879350494.jpg',
      current_price: 3449,
      initial_price: 3899,
      original_price: 3899,
      target_price: 3200,
      notify_rule: 'any_drop',
      currency: 'ZAR',
      status: 'dropped',
      last_checked_at: minsAgo(47),
      created_at: daysAgo(37),
      unsubscribe_token: 'tok_grinder_3319',
      price_history: buildHistory(
        [3899, 3899, 3799, 3849, 3749, 3699, 3649, 3599, 3549, 3499, 3449],
        38,
        now
      ),
    },
    {
      id: 'trk_asics_nimbus',
      url: 'https://www.shelflife.co.za/products/neutral-cushion-road-running-shoes',
      cleaned_url: 'https://www.shelflife.co.za/products/neutral-cushion-road-running-shoes',
      title: 'Neutral Cushion Road Running Shoes — Stone Grey / Obsidian (UK 9)',
      domain: 'shelflife.co.za',
      retailer_name: 'Shelflife',
      email,
      image_url: '/src/assets/images/thumb_running_shoes_1797879352043.jpg',
      current_price: 2799,
      initial_price: 2799,
      original_price: 2799,
      target_price: 2299,
      notify_rule: 'at_target',
      currency: 'ZAR',
      status: 'watching',
      last_checked_at: minsAgo(62),
      created_at: daysAgo(21),
      unsubscribe_token: 'tok_shoe_7741',
      price_history: buildHistory(
        [2799, 2799, 2899, 2849, 2799, 2799, 2749, 2799, 2799],
        30,
        now
      ),
    },
    {
      id: 'trk_garmin_watch',
      url: 'https://superbalist.com/tech/garmin-forerunner-265-whitestone/992014',
      cleaned_url: 'https://superbalist.com/tech/garmin-forerunner-265-whitestone/992014',
      title: 'Garmin Forerunner 265 GPS Running Smartwatch — Whitestone',
      domain: 'superbalist.com',
      retailer_name: 'Superbalist',
      email,
      // Intentionally omitted image_url to verify graceful placeholder fallback
      image_url: undefined,
      current_price: 8999,
      initial_price: 8999,
      original_price: 8999,
      target_price: 7800,
      notify_rule: 'any_drop',
      currency: 'ZAR',
      status: 'error',
      error_message: 'Selector .price timed out after bot challenge. Retrying with Selenium.',
      last_checked_at: minsAgo(118),
      created_at: daysAgo(29),
      unsubscribe_token: 'tok_demo_already',
      price_history: buildHistory(
        [8999, 8999, 8899, 8999, 8999, 8999, 8999],
        32,
        now
      ),
    },
  ];
}

export const EMPTY_STATE_SAMPLES = [
  {
    title: 'Sony WH-1000XM5 Headphones',
    url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
    current_price: 6299,
    initial_price: 7699,
    target_price: 6500,
    image_url: '/src/assets/images/thumb_headphones_1797879350614.jpg',
  },
  {
    title: 'Samsung 990 PRO 2TB NVMe SSD',
    url: 'https://www.takealot.com/samsung-990-pro-2tb-nvme-ssd/PLID93812345',
    current_price: 3399,
    initial_price: 4149,
    target_price: 3100,
    image_url: '/src/assets/images/thumb_nvme_ssd_1797879350458.jpg',
  },
  {
    title: 'Dell UltraSharp 27" 4K Monitor',
    url: 'https://www.makro.co.za/p/dell-ultrasharp-u2723qe-27-4k-monitor',
    current_price: 11299,
    initial_price: 13499,
    target_price: 11500,
    image_url: '/src/assets/images/thumb_monitor_1797879350220.jpg',
  },
];

export function createMockSystemStatus(): SystemStatus {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();

  return {
    overall: 'degraded',
    services: [
      {
        id: 'flask_api',
        name: 'Flask API',
        detail: 'REST endpoints responding on api.prcdrop.me',
        status: 'healthy',
        latency_ms: 42,
        last_updated_at: minsAgo(1),
      },
      {
        id: 'celery_workers',
        name: 'Celery Workers',
        detail: '4 concurrent workers processing check tasks',
        status: 'healthy',
        latency_ms: 118,
        last_updated_at: minsAgo(1),
      },
      {
        id: 'redis_queue',
        name: 'Redis Queue',
        detail: 'Broker and beat scheduler connected',
        status: 'healthy',
        latency_ms: 9,
        last_updated_at: minsAgo(1),
      },
      {
        id: 'hybrid_scraper',
        name: 'Hybrid Scraper',
        detail: `Requests primary · Selenium fallback · ${SUPPORTED_RETAILERS.length} domains configured`,
        status: 'degraded',
        latency_ms: 1840,
        last_updated_at: minsAgo(4),
      },
      {
        id: 'email_delivery',
        name: 'Email Delivery (Resend)',
        detail: 'Sending via alerts@mail.prcdrop.me · 99.8% delivered',
        status: 'healthy',
        latency_ms: 165,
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
    supported_domains: SUPPORTED_RETAILERS.map((r) => r.domain),
  };
}

export function simulateScrapeTitleFromUrl(url: string): string {
  const amazonSlug = url.match(/amazon\.(?:co\.za|com)\/([^/]+)\/dp\//i);
  if (amazonSlug && amazonSlug[1]) {
    return decodeURIComponent(amazonSlug[1]).replace(/-/g, ' ').slice(0, 72);
  }
  const asin = url.match(/\/dp\/([A-Z0-9]{10})/i)?.[1];
  if (asin) {
    return `Amazon Product (${asin.toUpperCase()})`;
  }
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname
      .split('/')
      .filter((s) => s && !['p', 'dp', 'prod', 'product', 'products'].includes(s.toLowerCase()))
      .filter((s) => !/^PLID\d+$/i.test(s) && !/^\d+$/.test(s));
    const slug = segments[segments.length - 1];
    if (slug) {
      const words = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
      if (words.length > 2) {
        return words.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 72);
      }
    }
  } catch {
    // Fallback below
  }
  return 'Tracked Product Listing';
}
