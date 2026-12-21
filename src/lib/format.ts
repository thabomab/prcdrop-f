import type { CurrencyCode, PricePoint, Track } from '../types';

export interface SupportedRetailer {
  domain: string;
  name: string;
  region: string;
  currency: CurrencyCode;
  selector: string;
  exampleUrl: string;
}

export const STORE_SELECTORS: Record<string, string> = {
  'amazon.co.za': '.a-price-whole',
  'amazon.com': '#priceblock_ourprice',
  'takealot.com':
    "div.buybox-offer-module_single-item_18a_g[data-ref='price'] span.currency.plus.currency-module_currency_29IIm",
  'makro.co.za': '.css-901oao.r-1qimiim.r-19aw4kv.r-a5pmau',
  'superbalist.com': '.price',
  'woolworths.co.za': '.price',
  'truworths.co.za': '.highlighted-text',
  'bash.com': '.vtex-product-price-1-x-currencyInteger',
  'incredible.co.za': '.price-wrapper .price',
  'courtorder.co.za': 'span[data-product-price]',
  'shelflife.co.za': 'div.col > span.lead',
};

export const SUPPORTED_RETAILERS: SupportedRetailer[] = [
  {
    domain: 'amazon.co.za',
    name: 'Amazon.co.za',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['amazon.co.za'],
    exampleUrl: 'https://www.amazon.co.za/dp/B09XS7JWHH',
  },
  {
    domain: 'takealot.com',
    name: 'Takealot',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['takealot.com'],
    exampleUrl: 'https://www.takealot.com/samsung-990-pro-2tb/PLID93812345',
  },
  {
    domain: 'makro.co.za',
    name: 'Makro',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['makro.co.za'],
    exampleUrl: 'https://www.makro.co.za/p/item-12345',
  },
  {
    domain: 'superbalist.com',
    name: 'Superbalist',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['superbalist.com'],
    exampleUrl: 'https://superbalist.com/men/shoes/running-sneaker/12345',
  },
  {
    domain: 'woolworths.co.za',
    name: 'Woolworths',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['woolworths.co.za'],
    exampleUrl: 'https://www.woolworths.co.za/prod/item-12345',
  },
  {
    domain: 'truworths.co.za',
    name: 'Truworths',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['truworths.co.za'],
    exampleUrl: 'https://www.truworths.co.za/product/item-12345',
  },
  {
    domain: 'bash.com',
    name: 'Bash',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['bash.com'],
    exampleUrl: 'https://bash.com/product/p',
  },
  {
    domain: 'incredible.co.za',
    name: 'Incredible Connection',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['incredible.co.za'],
    exampleUrl: 'https://www.incredible.co.za/product-name',
  },
  {
    domain: 'courtorder.co.za',
    name: 'Court Order',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['courtorder.co.za'],
    exampleUrl: 'https://courtorder.co.za/products/sneaker',
  },
  {
    domain: 'shelflife.co.za',
    name: 'Shelflife',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['shelflife.co.za'],
    exampleUrl: 'https://www.shelflife.co.za/products/sneaker',
  },
  {
    domain: 'amazon.com',
    name: 'Amazon.com',
    region: 'United States',
    currency: 'USD',
    selector: STORE_SELECTORS['amazon.com'],
    exampleUrl: 'https://www.amazon.com/dp/B09XS7JWHH',
  },
];

export const UPCOMING_RETAILERS: string[] = [
  'evetech.co.za',
  'wootware.co.za',
];

const TRACKING_QUERY_PARAMS = new Set([
  'ref',
  'ref_',
  'tag',
  'linkcode',
  'linkid',
  'camp',
  'creative',
  'creativeasin',
  'crid',
  'keywords',
  'qid',
  'sprefix',
  'sr',
  'th',
  'psc',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'msclkid',
  'dib',
  'dib_tag',
]);

// Static display conversion factors from ZAR for UI preference formatting only.
const RATES_FROM_ZAR: Record<CurrencyCode, number> = {
  ZAR: 1,
  USD: 0.054,
  EUR: 0.05,
  GBP: 0.043,
};

const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string }> = {
  ZAR: { symbol: 'R', label: 'ZAR (R)' },
  USD: { symbol: '$', label: 'USD ($)' },
  EUR: { symbol: '€', label: 'EUR (€)' },
  GBP: { symbol: '£', label: 'GBP (£)' },
};

export function getCurrencyMeta(code: CurrencyCode) {
  return CURRENCY_META[code];
}

export function extractDomain(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

export interface UrlValidationResult {
  isValid: boolean;
  isHttps: boolean;
  domain: string | null;
  cleanedUrl: string | null;
  isSupported: boolean;
  retailer: SupportedRetailer | null;
  error: string | null;
  removedParamsCount: number;
}

export function validateAndCleanUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      isValid: false,
      isHttps: false,
      domain: null,
      cleanedUrl: null,
      isSupported: false,
      retailer: null,
      error: null,
      removedParamsCount: 0,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      isHttps: false,
      domain: null,
      cleanedUrl: null,
      isSupported: false,
      retailer: null,
      error: 'Enter a complete product URL starting with https://',
      removedParamsCount: 0,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      isValid: false,
      isHttps: false,
      domain: parsed.hostname.toLowerCase().replace(/^www\./, ''),
      cleanedUrl: null,
      isSupported: false,
      retailer: null,
      error: 'Only secure https:// product URLs are supported.',
      removedParamsCount: 0,
    };
  }

  const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (!domain.includes('.') || domain.length < 4) {
    return {
      isValid: false,
      isHttps: true,
      domain: null,
      cleanedUrl: null,
      isSupported: false,
      retailer: null,
      error: 'Enter a valid retailer domain.',
      removedParamsCount: 0,
    };
  }

  const cleanUrlObj = new URL(parsed.toString());
  cleanUrlObj.hash = '';

  // Simplify Amazon /ref=... path segments while preserving /dp/ASIN
  let cleanPath = cleanUrlObj.pathname;
  const amazonDpMatch = cleanPath.match(/\/dp\/([A-Z0-9]{10})/i);
  const isAmazon = domain.endsWith('amazon.co.za') || domain.endsWith('amazon.com');
  if (isAmazon && amazonDpMatch) {
    cleanPath = `/dp/${amazonDpMatch[1].toUpperCase()}`;
  } else {
    cleanPath = cleanPath.replace(/\/ref=[^/]*\/?$/i, '');
  }
  cleanUrlObj.pathname = cleanPath || '/';

  let removedParamsCount = 0;
  const keysToDelete: string[] = [];
  cleanUrlObj.searchParams.forEach((_val, key) => {
    const lower = key.toLowerCase();
    if (
      TRACKING_QUERY_PARAMS.has(lower) ||
      lower.startsWith('utm_') ||
      lower.startsWith('pf_rd_') ||
      lower.startsWith('pd_rd_')
    ) {
      keysToDelete.push(key);
    }
  });

  if (isAmazon && amazonDpMatch) {
    // Strip all query parameters for canonical Amazon product pages
    cleanUrlObj.searchParams.forEach((_val, key) => {
      if (!keysToDelete.includes(key)) keysToDelete.push(key);
    });
  }

  for (const key of keysToDelete) {
    cleanUrlObj.searchParams.delete(key);
    removedParamsCount += 1;
  }

  const retailer =
    SUPPORTED_RETAILERS.find((r) => domain === r.domain || domain.endsWith(`.${r.domain}`)) ?? null;

  return {
    isValid: true,
    isHttps: true,
    domain,
    cleanedUrl: cleanUrlObj.toString(),
    isSupported: Boolean(retailer),
    retailer,
    error: null,
    removedParamsCount,
  };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function convertPrice(
  amount: number,
  fromCurrency: CurrencyCode = 'ZAR',
  toCurrency: CurrencyCode = 'ZAR'
): number {
  if (fromCurrency === toCurrency) return amount;
  const inZar = amount / RATES_FROM_ZAR[fromCurrency];
  return inZar * RATES_FROM_ZAR[toCurrency];
}

export function formatPrice(
  amount: number | null | undefined,
  displayCurrency: CurrencyCode = 'ZAR',
  sourceCurrency: CurrencyCode = 'ZAR',
  options?: { decimals?: number }
): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
  const converted = convertPrice(amount, sourceCurrency, displayCurrency);
  const decimals = options?.decimals ?? (converted % 1 === 0 ? 0 : 2);
  const formattedNumber = converted.toLocaleString('en-ZA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const symbol = CURRENCY_META[displayCurrency].symbol;
  // Normalize narrow/non-breaking space for consistent tabular rendering across OSes
  return `${symbol} ${formattedNumber.replace(/\u00a0/g, ' ')}`;
}

export function computeDeltaPct(
  current: number | null | undefined,
  baseline: number | null | undefined
): number | null {
  if (
    current === null ||
    current === undefined ||
    baseline === null ||
    baseline === undefined ||
    baseline <= 0
  ) {
    return null;
  }
  return Math.round(((current - baseline) / baseline) * 100);
}

export function formatRelativeTime(isoString: string | null | undefined, nowMs = Date.now()): string {
  if (!isoString) return 'Pending';
  const parsedMs = new Date(isoString).getTime();
  if (Number.isNaN(parsedMs)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((nowMs - parsedMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMonth = Math.floor(diffDay / 30);
  return `${diffMonth}mo ago`;
}

export function computeHistoryStats(
  history: PricePoint[] | undefined,
  currentPrice: number | null,
  initialPrice: number | null
) {
  const validPrices = (history ?? []).map((p) => p.price).filter((p) => Number.isFinite(p) && p > 0);
  if (validPrices.length === 0) {
    const fallback = currentPrice ?? initialPrice ?? null;
    return {
      current: currentPrice,
      lowest: fallback,
      highest: fallback,
      average: fallback,
      initial: initialPrice,
    };
  }
  const lowest = Math.min(...validPrices);
  const highest = Math.max(...validPrices);
  const average = Math.round(validPrices.reduce((sum, p) => sum + p, 0) / validPrices.length);
  return {
    current: currentPrice ?? validPrices[validPrices.length - 1],
    lowest,
    highest,
    average,
    initial: initialPrice ?? validPrices[0],
  };
}

export function computeTargetProgress(
  initialPrice: number | null | undefined,
  currentPrice: number | null | undefined,
  targetPrice: number | null | undefined
): number | null {
  if (!targetPrice || !currentPrice || currentPrice <= 0) return null;
  if (currentPrice <= targetPrice) return 100;
  const start = initialPrice && initialPrice > targetPrice ? initialPrice : currentPrice * 1.15;
  const totalDistance = start - targetPrice;
  if (totalDistance <= 0) return 0;
  const covered = start - currentPrice;
  return Math.max(0, Math.min(99, Math.round((covered / totalDistance) * 100)));
}

export interface TracksKpiSummary {
  activeCount: number;
  droppedCount: number;
  atTargetCount: number;
  potentialSavings: number;
}

export function computeTracksKpis(tracks: Track[]): TracksKpiSummary {
  let droppedCount = 0;
  let atTargetCount = 0;
  let potentialSavings = 0;

  for (const t of tracks) {
    if (t.status === 'dropped' || t.status === 'at_target') {
      if (t.status === 'dropped') droppedCount += 1;
      if (t.status === 'at_target') atTargetCount += 1;
    }
    if (t.current_price !== null && t.initial_price !== null && t.initial_price > t.current_price) {
      potentialSavings += t.initial_price - t.current_price;
    }
  }

  return {
    activeCount: tracks.length,
    droppedCount,
    atTargetCount,
    potentialSavings,
  };
}

export function filterHistoryByRange(
  history: PricePoint[] | undefined,
  range: '7D' | '30D' | '90D' | 'All',
  nowMs = Date.now()
): PricePoint[] {
  if (!history || history.length === 0) return [];
  if (range === 'All') return history;
  const days = range === '7D' ? 7 : range === '30D' ? 30 : 90;
  const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
  const filtered = history.filter((pt) => new Date(pt.date).getTime() >= cutoff);
  return filtered.length >= 2 ? filtered : history.slice(-Math.min(history.length, Math.max(2, days)));
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTracksCsv(tracks: Track[], displayCurrency: CurrencyCode = 'ZAR'): string {
  const headers = [
    'Title',
    'Retailer',
    'Status',
    `Current Price (${displayCurrency})`,
    `Initial Price (${displayCurrency})`,
    `Target Price (${displayCurrency})`,
    'Delta %',
    'Last Checked',
    'URL',
  ];

  const rows = tracks.map((t) => {
    const cur =
      t.current_price !== null ? convertPrice(t.current_price, t.currency, displayCurrency).toFixed(2) : '';
    const init =
      t.initial_price !== null ? convertPrice(t.initial_price, t.currency, displayCurrency).toFixed(2) : '';
    const target =
      t.target_price !== null && t.target_price !== undefined
        ? convertPrice(t.target_price, t.currency, displayCurrency).toFixed(2)
        : '';
    const delta = computeDeltaPct(t.current_price, t.initial_price);
    return [
      t.nickname ? `${t.nickname} (${t.title})` : t.title,
      t.domain,
      t.status,
      cur,
      init,
      target,
      delta !== null ? `${delta}%` : '',
      t.last_checked_at ?? '',
      t.cleaned_url ?? t.url,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function triggerCsvDownload(csv: string, filename = 'prcdrop-tracks.csv'): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
