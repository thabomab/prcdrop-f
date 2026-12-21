import type { StoreSelectorEntry } from './types';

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

export const SUPPORTED_STORES: StoreSelectorEntry[] = [
  {
    domain: 'amazon.co.za',
    name: 'Amazon.co.za',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['amazon.co.za'],
  },
  {
    domain: 'takealot.com',
    name: 'Takealot',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['takealot.com'],
  },
  {
    domain: 'makro.co.za',
    name: 'Makro',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['makro.co.za'],
  },
  {
    domain: 'superbalist.com',
    name: 'Superbalist',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['superbalist.com'],
  },
  {
    domain: 'woolworths.co.za',
    name: 'Woolworths',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['woolworths.co.za'],
  },
  {
    domain: 'truworths.co.za',
    name: 'Truworths',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['truworths.co.za'],
  },
  {
    domain: 'bash.com',
    name: 'Bash',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['bash.com'],
  },
  {
    domain: 'incredible.co.za',
    name: 'Incredible Connection',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['incredible.co.za'],
  },
  {
    domain: 'courtorder.co.za',
    name: 'Court Order',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['courtorder.co.za'],
  },
  {
    domain: 'shelflife.co.za',
    name: 'Shelflife',
    region: 'South Africa',
    currency: 'ZAR',
    selector: STORE_SELECTORS['shelflife.co.za'],
  },
  {
    domain: 'amazon.com',
    name: 'Amazon.com',
    region: 'United States',
    currency: 'USD',
    selector: STORE_SELECTORS['amazon.com'],
  },
];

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
  return `${Math.floor(diffDay / 30)}mo ago`;
}
