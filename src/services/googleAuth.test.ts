import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchGoogleUserProfile } from './googleAuth';

test('fetchGoogleUserProfile returns a normalized verified Google profile', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        email: 'User@Example.com',
        email_verified: true,
        name: 'User Example',
      }),
      { status: 200 }
    );

  try {
    assert.deepEqual(await fetchGoogleUserProfile('access-token'), {
      email: 'user@example.com',
      name: 'User Example',
      avatar_initials: 'UE',
      provider: 'google',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchGoogleUserProfile rejects unverified email addresses', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ email: 'user@example.com', email_verified: false }), {
      status: 200,
    });

  try {
    await assert.rejects(
      fetchGoogleUserProfile('access-token'),
      /Google did not return a verified email address/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
