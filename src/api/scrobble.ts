import { scrobble as annotationScrobble } from './annotation';
import { useAuthStore } from '../store/authStore';
import type { Song } from '../types';

export async function scrobble(id: string, submission = true) {
  try {
    await annotationScrobble(id, submission);
  } catch (error) {
    console.error('Failed to scrobble:', error);
  }
}

export function reportPlaybackState(song: Song, positionSec: number, playing: boolean): void {
  const user = useAuthStore.getState().username;
  if (!user || !song?.id) return;
  fetch('/api/navidrome/rest/playbackState', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      user,
      id: song.id,
      title: song.title,
      artist: song.artist,
      album: song.album,
      coverArt: song.coverArt || song.id,
      duration: song.duration || 0,
      position: Math.max(0, positionSec),
      playing,
    }),
  }).catch(() => {});
}
