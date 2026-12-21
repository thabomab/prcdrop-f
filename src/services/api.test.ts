import assert from 'node:assert/strict';
import test from 'node:test';
import { API_CONFIG, normalizeTrack, untrackByToken } from './api';

test('normalizeTrack adapts Flask subscription records to the frontend track model', () => {
  const track = normalizeTrack(
    {
      url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
      status: 'active',
      initial: 1999,
      current: 1799,
      date: '2026-12-20',
      token: 'subscription-token',
    },
    'user@example.com'
  );

  assert.equal(track.id, 'subscription-token');
  assert.equal(track.unsubscribe_token, 'subscription-token');
  assert.equal(track.initial_price, 1999);
  assert.equal(track.current_price, 1799);
  assert.equal(track.created_at, '2026-12-20');
  assert.equal(track.status, 'watching');
  assert.equal(track.email, 'user@example.com');
});

test('normalizeTrack maps failed backend subscriptions to the issue state', () => {
  const track = normalizeTrack({
    url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
    status: 'failed',
  });

  assert.equal(track.status, 'error');
});

test('normalizeTrack treats zero backend prices as not yet available', () => {
  const track = normalizeTrack({
    url: 'https://www.amazon.co.za/dp/B09XS7JWHH',
    initial: 0,
    current: 0,
  });

  assert.equal(track.initial_price, null);
  assert.equal(track.current_price, null);
});

test('live untracking uses the backend POST endpoint', async () => {
  const originalFetch = globalThis.fetch;
  const originalUseMocks = API_CONFIG.useMocks;
  let requestUrl = '';
  let requestMethod = '';

  API_CONFIG.useMocks = false;
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestMethod = init?.method ?? 'GET';
    return new Response(JSON.stringify({ message: 'Successfully untracked product' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const result = await untrackByToken('subscription-token');
    assert.equal(result.status, 'success');
    assert.equal(requestUrl, 'https://api.prcdrop.me/api/untrack/subscription-token');
    assert.equal(requestMethod, 'POST');
  } finally {
    globalThis.fetch = originalFetch;
    API_CONFIG.useMocks = originalUseMocks;
  }
});
