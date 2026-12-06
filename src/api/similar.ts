import { subsonicGet } from './client';

export async function getSimilarSongs(songId: string, count = 10) {
  const res = await subsonicGet<any>('getSimilarSongs.view', { id: songId, count });
  const songs = res.similarSongs?.song || res.similarSongs2?.song || [];
  return Array.isArray(songs) ? songs : [songs];
}

export async function getTopSongsForArtist(artistName: string, count = 5) {
  try {
    const res = await subsonicGet<any>('getTopSongs.view', { artist: artistName, count });
    return res.topSongs?.song || [];
  } catch {
    return [];
  }
}
