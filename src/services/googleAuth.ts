import type { UserProfile } from '../types';

interface GoogleUserInfo {
  email?: string;
  email_verified?: boolean;
  name?: string;
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<UserProfile> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error('Google could not verify your account. Please try again.');
  }

  const profile = (await response.json()) as GoogleUserInfo;
  if (!profile.email || profile.email_verified !== true) {
    throw new Error('Google did not return a verified email address.');
  }

  const email = profile.email.trim().toLowerCase();
  const name = profile.name?.trim() || email.split('@')[0] || email;
  const avatar_initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'U';

  return { email, name, avatar_initials, provider: 'google' };
}
