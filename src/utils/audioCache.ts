import { openDB, type IDBPDatabase } from 'idb';
import { streamSource } from '../api/client';
import { useSettingsStore } from '../store/settingsStore';
import type { Song } from '../types';

const BLOBS = 'blobs';
const META = 'meta';
const MAX_BYTES = 400 * 1024 * 1024;
const MAX_QUOTA_SHARE = 0.3;
const MAX_SONG_BYTES = 80 * 1024 * 1024;

interface AudioMeta {
  size: number;
  lastAccessed: number;
}

const index = new Map<string, AudioMeta>();
let download: { key: string; controller: AbortController } | null = null;
let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  dbPromise ??= openDB('musico-audio', 1, {
    upgrade(db) {
      db.createObjectStore(BLOBS);
      db.createObjectStore(META);
    },
  }).catch((error) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

const ready = (async () => {
  const db = await getDb();
  const [keys, metas] = await Promise.all([db.getAllKeys(META), db.getAll(META)]);
  keys.forEach((key, i) => index.set(String(key), metas[i] as AudioMeta));
})().catch(() => {});

function cacheKey(song: Song) {
  const { dataSaver, streamingQuality } = useSettingsStore.getState();
  return `${song.id}:${dataSaver ? '128' : streamingQuality}`;
}

export function isAudioCached(song: Song) {
  return index.has(cacheKey(song));
}

async function remove(key: string) {
  index.delete(key);
  const db = await getDb();
  await Promise.all([db.delete(BLOBS, key), db.delete(META, key)]);
}

export function dropCachedAudio(song: Song) {
  remove(cacheKey(song)).catch(() => {});
}

export async function openCachedAudio(song: Song): Promise<string | null> {
  const key = cacheKey(song);
  try {
    const db = await getDb();
    const blob = await db.get(BLOBS, key) as Blob | undefined;
    if (!blob) {
      index.delete(key);
      return null;
    }
    const meta = { size: blob.size, lastAccessed: Date.now() };
    index.set(key, meta);
    db.put(META, meta, key).catch(() => {});
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

async function makeRoom(incoming: number) {
  const { quota } = await navigator.storage?.estimate?.() ?? {};
  const budget = Math.min(MAX_BYTES, (quota ?? Infinity) * MAX_QUOTA_SHARE);
  if (incoming > budget) return false;
  let total = [...index.values()].reduce((sum, meta) => sum + meta.size, 0);
  const oldestFirst = [...index].sort(([, a], [, b]) => a.lastAccessed - b.lastAccessed);
  for (const [key, meta] of oldestFirst) {
    if (total + incoming <= budget) break;
    await remove(key);
    total -= meta.size;
  }
  return true;
}

export async function prefetchAudio(song: Song): Promise<string | null> {
  await ready;
  if (isAudioCached(song)) return openCachedAudio(song);
  if (useSettingsStore.getState().dataSaver) return null;

  const key = cacheKey(song);
  cancelAudioPrefetch();
  const controller = new AbortController();
  download = { key, controller };
  try {
    const response = await fetch(streamSource(song).url, { signal: controller.signal });
    const type = response.headers.get('content-type') ?? '';
    const tooLarge = Number(response.headers.get('content-length')) > MAX_SONG_BYTES;
    if (!response.ok || tooLarge || /json|xml|html/.test(type)) {
      controller.abort();
      return null;
    }
    const blob = await response.blob();
    if (blob.size === 0) return null;
    if (await makeRoom(blob.size)) {
      const meta = { size: blob.size, lastAccessed: Date.now() };
      const db = await getDb();
      const tx = db.transaction([BLOBS, META], 'readwrite');
      await Promise.all([tx.objectStore(BLOBS).put(blob, key), tx.objectStore(META).put(meta, key), tx.done]);
      index.set(key, meta);
    }
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    if (download?.controller === controller) download = null;
  }
}

export function cancelAudioPrefetch() {
  download?.controller.abort();
  download = null;
}

export async function clearCachedAudio() {
  const db = await getDb();
  await Promise.all([db.clear(BLOBS), db.clear(META)]);
  index.clear();
}

export async function cachedAudioCount() {
  await ready;
  return index.size;
}
