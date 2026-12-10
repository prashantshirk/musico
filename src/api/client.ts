import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { generateAuth, buildParams } from '../utils/auth';
import { getApiCache, setApiCache } from '../utils/storage';
import type { Song } from '../types';

const BASE = '/api/navidrome';

// Endpoints that should never be cached (real-time or large binary)
const NO_CACHE_ENDPOINTS = new Set([
  'stream.view',
  'scrobble.view',
  'savePlayQueue.view',
  'star.view',
  'unstar.view',
]);

export async function subsonicGet<T>(
  endpoint: string,
  params: Record<string, string | number | boolean | string[]> = {}
): Promise<T> {
  const { username, password } = useAuthStore.getState();
  if (!username || !password) throw new Error('Not authenticated');

  const auth = generateAuth(username, password);
  const urlParams = buildParams(auth, params);

  const shouldCache = !NO_CACHE_ENDPOINTS.has(endpoint);
  // Build a stable cache key from endpoint + params (excluding auth which changes per session)
  const cacheKey = shouldCache
    ? `api:${endpoint}:${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()}`
    : null;

  let res: Response;
  try {
    res = await fetch(`${BASE}/rest/${endpoint}?${urlParams}`);
  } catch (e) {
    // Network failed — try IDB fallback
    if (cacheKey) {
      const cached = await getApiCache<T>(cacheKey);
      if (cached) return cached;
    }
    throw new Error('Cannot reach server — check your network connection');
  }

  if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

  const data = await res.json();
  const response = data['subsonic-response'];

  if (!response) throw new Error('Unexpected response from server');
  if (response.status !== 'ok') {
    throw new Error(response.error?.message || 'API error');
  }

  // Persist successful response to IDB for offline / future fast-start
  if (cacheKey) {
    setApiCache(cacheKey, response); // fire-and-forget
  }

  return response;
}

export interface StreamSource {
  url: string;
  transcoded: boolean;
}

export function streamSource(song: Pick<Song, 'id' | 'suffix' | 'bitRate'>, offsetSeconds = 0): StreamSource {
  const { username, password } = useAuthStore.getState();
  if (!username || !password) return { url: '', transcoded: false };
  const { streamingQuality, dataSaver } = useSettingsStore.getState();
  const auth = generateAuth(username, password);
  const maxBitRate = dataSaver ? 128 : streamingQuality === 'original' ? 0 : Number(streamingQuality);

  if (!maxBitRate) {
    return { url: `${BASE}/rest/stream.view?${buildParams(auth, { id: song.id, format: 'raw' })}`, transcoded: false };
  }

  const passthrough = song.suffix?.toLowerCase() === 'mp3' && !!song.bitRate && song.bitRate <= maxBitRate;
  const offset = Math.floor(offsetSeconds);
  const params: Record<string, string | number> = { id: song.id, maxBitRate, format: 'mp3' };
  if (!passthrough && offset > 0) params.timeOffset = offset;
  return { url: `${BASE}/rest/stream.view?${buildParams(auth, params)}`, transcoded: !passthrough };
}

export function coverArtUrl(id: string, size = 300): string {
  if (!id) return '';
  const { username, password } = useAuthStore.getState();
  if (!username || !password) return '';
  const { dataSaver } = useSettingsStore.getState();
  const effectiveSize = dataSaver ? Math.min(size, 200) : size;
  const auth = generateAuth(username, password);
  const params = buildParams(auth, { id, size: effectiveSize });
  return `${BASE}/rest/getCoverArt.view?${params}`;
}
