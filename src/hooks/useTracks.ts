import { useCallback, useEffect, useState } from 'react';
import {
  ApiClientError,
  getMyTracks,
  restoreMockTrack,
  seedDemoTracks,
  untrackByToken,
  updateTrackAlert,
} from '../services/api';
import type { Track, TrackAlertUpdatePayload } from '../types';

export function useTracks(email: string | null) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refresh = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const handler = () => setReloadTick((t) => t + 1);
    window.addEventListener('prcdrop:preview-state', handler);
    return () => window.removeEventListener('prcdrop:preview-state', handler);
  }, []);

  useEffect(() => {
    if (!email || !email.trim()) {
      setTracks([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getMyTracks(email)
      .then((data) => {
        if (cancelled) return;
        setTracks(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to load your tracked items right now.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [email, reloadTick]);

  const removeTrackOptimistic = useCallback(
    async (
      track: Track
    ): Promise<{ ok: boolean; error?: string; undo: () => Promise<void> }> => {
      const previous = tracks;
      setTracks((prev) => prev.filter((item) => item.id !== track.id));

      const undo = async () => {
        setTracks((prev) => (prev.some((i) => i.id === track.id) ? prev : [track, ...prev]));
        await restoreMockTrack(track);
      };

      if (!track.unsubscribe_token) {
        return { ok: true, undo };
      }

      try {
        await untrackByToken(track.unsubscribe_token, 'untrack');
        return { ok: true, undo };
      } catch (err) {
        setTracks(previous);
        return {
          ok: false,
          error: err instanceof ApiClientError ? err.message : 'Failed to untrack item.',
          undo,
        };
      }
    },
    [tracks]
  );

  const saveAlertSettings = useCallback(
    async (trackId: string, payload: TrackAlertUpdatePayload) => {
      const result = await updateTrackAlert(trackId, payload);
      if (result.track) {
        setTracks((prev) => prev.map((t) => (t.id === trackId ? result.track! : t)));
      }
      return result;
    },
    []
  );

  const populateSamples = useCallback(
    async (targetEmail: string) => {
      setLoading(true);
      const seeded = await seedDemoTracks(targetEmail);
      setTracks(seeded);
      setError(null);
      setLoading(false);
    },
    []
  );

  return {
    tracks,
    setTracks,
    loading,
    error,
    refresh,
    removeTrackOptimistic,
    saveAlertSettings,
    populateSamples,
  };
}
