import { subsonicGet } from './client';

export async function star(id: string, type: 'song' | 'album' | 'artist' = 'song') {
  const paramKey = type === 'song' ? 'id' : type === 'album' ? 'albumId' : 'artistId';
  await subsonicGet('star.view', { [paramKey]: id });
}

export async function unstar(id: string, type: 'song' | 'album' | 'artist' = 'song') {
  const paramKey = type === 'song' ? 'id' : type === 'album' ? 'albumId' : 'artistId';
  await subsonicGet('unstar.view', { [paramKey]: id });
}

export async function setRating(id: string, rating: number) {
  await subsonicGet('setRating.view', { id, rating });
}

export async function scrobble(songId: string, submission = true) {
  await subsonicGet('scrobble.view', {
    id: songId,
    submission,
    time: Date.now(),
  });
}

export async function syncPlayQueuePosition(
  queueIds: string[],
  currentId: string,
  positionMs: number
) {
  if (!queueIds.length || !currentId) return;
  await subsonicGet('savePlayQueue.view', {
    id: queueIds,
    current: currentId,
    position: Math.max(0, Math.floor(positionMs)),
  });
}
