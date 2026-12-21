import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTracksCsv,
  computeDeltaPct,
  computeHistoryStats,
  computeTargetProgress,
  computeTracksKpis,
  extractDomain,
  filterHistoryByRange,
  formatPrice,
  formatRelativeTime,
  isValidEmail,
  validateAndCleanUrl,
} from './format';
import type { Track } from '../types';

test('validateAndCleanUrl accepts Amazon.co.za URL and strips tracking clutter', () => {
  const raw =
    'https://www.amazon.co.za/Sony-WH-1000XM5/dp/B09XS7JWHH/ref=sr_1_1?crid=ABC&keywords=sony&utm_source=x&tag=foo-21#reviews';
  const result = validateAndCleanUrl(raw);
  assert.equal(result.isValid, true);
  assert.equal(result.isHttps, true);
  assert.equal(result.isSupported, true);
  assert.equal(result.domain, 'amazon.co.za');
  assert.equal(result.cleanedUrl, 'https://www.amazon.co.za/dp/B09XS7JWHH');
  assert.ok(result.removedParamsCount >= 4);
});

test('validateAndCleanUrl recognizes supported South African and US retailers', () => {
  const takealot = validateAndCleanUrl('https://www.takealot.com/some-item/PLID12345?utm_campaign=deal');
  assert.equal(takealot.isValid, true);
  assert.equal(takealot.isSupported, true);
  assert.equal(takealot.domain, 'takealot.com');
  assert.equal(takealot.cleanedUrl, 'https://www.takealot.com/some-item/PLID12345');

  const amazonCom = validateAndCleanUrl('https://www.amazon.com/dp/b09xs7jwhh?tag=abc-20');
  assert.equal(amazonCom.isSupported, true);
  assert.equal(amazonCom.domain, 'amazon.com');
  assert.equal(amazonCom.cleanedUrl, 'https://www.amazon.com/dp/B09XS7JWHH');

  for (const url of [
    'https://www.truworths.co.za/product/123',
    'https://superbalist.com/men/shoes/123',
    'https://www.woolworths.co.za/prod/123',
    'https://bash.com/item/p',
    'https://www.incredible.co.za/laptop',
    'https://www.makro.co.za/p/123',
    'https://courtorder.co.za/products/shoe',
    'https://www.shelflife.co.za/products/shoe',
  ]) {
    assert.equal(validateAndCleanUrl(url).isSupported, true, `Expected supported: ${url}`);
  }
});

test('validateAndCleanUrl flags unsupported domains cleanly', () => {
  const result = validateAndCleanUrl('https://www.evetech.co.za/some-gpu/best-deal?utm_source=fb');
  assert.equal(result.isValid, true);
  assert.equal(result.isSupported, false);
  assert.equal(result.domain, 'evetech.co.za');
  assert.equal(result.cleanedUrl, 'https://www.evetech.co.za/some-gpu/best-deal');
});

test('validateAndCleanUrl rejects non-HTTPS and malformed URLs', () => {
  assert.equal(validateAndCleanUrl('http://amazon.co.za/dp/B09XS7JWHH').isValid, false);
  assert.equal(validateAndCleanUrl('not a url').isValid, false);
  assert.equal(extractDomain('https://sub.amazon.co.za/item'), 'sub.amazon.co.za');
});

test('isValidEmail validates basic email addresses', () => {
  assert.equal(isValidEmail('mabitselathabo07@gmail.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('a@b'), false);
});

test('formatPrice handles ZAR defaults, null values, and conversions', () => {
  assert.equal(formatPrice(null, 'ZAR'), '—');
  const zar = formatPrice(4999, 'ZAR');
  assert.ok(zar.startsWith('R '));
  assert.ok(zar.includes('4') && zar.includes('999'));
  const usd = formatPrice(1000, 'USD', 'ZAR', { decimals: 0 });
  assert.equal(usd, '$ 54');
});

test('computeDeltaPct computes rounded negative/positive deltas', () => {
  assert.equal(computeDeltaPct(4100, 5000), -18);
  assert.equal(computeDeltaPct(5500, 5000), 10);
  assert.equal(computeDeltaPct(null, 5000), null);
  assert.equal(computeDeltaPct(100, 0), null);
});

test('formatRelativeTime returns concise relative labels', () => {
  const now = new Date('2026-12-21T12:00:00Z').getTime();
  assert.equal(formatRelativeTime('2026-12-21T11:59:45Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-12-21T11:48:00Z', now), '12m ago');
  assert.equal(formatRelativeTime('2026-12-21T09:00:00Z', now), '3h ago');
  assert.equal(formatRelativeTime('2026-12-19T12:00:00Z', now), '2d ago');
});

test('computeHistoryStats and filterHistoryByRange calculate accurate summaries', () => {
  const history = [
    { date: '2026-10-01T00:00:00Z', price: 1000 },
    { date: '2026-12-10T00:00:00Z', price: 800 },
    { date: '2026-12-20T00:00:00Z', price: 900 },
  ];
  const stats = computeHistoryStats(history, 900, 1000);
  assert.equal(stats.lowest, 800);
  assert.equal(stats.highest, 1000);
  assert.equal(stats.average, 900);
  assert.equal(stats.initial, 1000);

  const now = new Date('2026-12-21T00:00:00Z').getTime();
  assert.equal(filterHistoryByRange(history, '30D', now).length, 2);
  assert.equal(filterHistoryByRange(history, 'All', now).length, 3);
});

test('computeTargetProgress clamps progress cleanly between 0 and 100', () => {
  assert.equal(computeTargetProgress(1000, 750, 500), 50);
  assert.equal(computeTargetProgress(1000, 480, 500), 100);
  assert.equal(computeTargetProgress(1000, 1100, 500), 0);
  assert.equal(computeTargetProgress(1000, 900, null), null);
});

test('computeTracksKpis and buildTracksCsv aggregate and escape correctly', () => {
  const sample: Track[] = [
    {
      id: '1',
      url: 'https://www.amazon.co.za/dp/B001',
      title: 'Monitor, 27" IPS',
      domain: 'amazon.co.za',
      retailer_name: 'Amazon.co.za',
      email: 'test@example.com',
      current_price: 5000,
      initial_price: 6000,
      target_price: 5200,
      currency: 'ZAR',
      status: 'at_target',
      last_checked_at: '2026-12-21T10:00:00Z',
      created_at: '2026-11-01T10:00:00Z',
    },
    {
      id: '2',
      url: 'https://www.amazon.co.za/dp/B002',
      title: 'Headphones',
      domain: 'amazon.co.za',
      retailer_name: 'Amazon.co.za',
      email: 'test@example.com',
      current_price: 3600,
      initial_price: 4000,
      currency: 'ZAR',
      status: 'dropped',
      last_checked_at: '2026-12-21T10:00:00Z',
      created_at: '2026-11-05T10:00:00Z',
    },
  ];
  const kpis = computeTracksKpis(sample);
  assert.equal(kpis.activeCount, 2);
  assert.equal(kpis.droppedCount, 1);
  assert.equal(kpis.atTargetCount, 1);
  assert.equal(kpis.potentialSavings, 1400);

  const csv = buildTracksCsv(sample, 'ZAR');
  assert.ok(csv.includes('"Monitor, 27"" IPS"'));
  assert.ok(csv.includes('-17%'));
});
