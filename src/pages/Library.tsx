import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Music2, Play, Plus } from 'lucide-react';
import { getStarred } from '../api/browsing';
import { createPlaylist, getPlaylists } from '../api/playlists';
import { coverArtUrl } from '../api/client';
import { SongRow } from '../components/SongRow';
import { BoardColumns, EmptyState, SectionHeading } from '../components/board';
import { cn } from '../lib/utils';
import { usePlayer } from '../hooks/usePlayer';
import { Skeleton } from '../components/ui/skeleton';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from '../hooks/use-toast';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '../components/ui/dialog';

export default function Library() {
  const [view, setView] = useState<'main' | 'liked'>('main');
  const [createOpen, setCreateOpen] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [creating, setCreating] = useState(false);
  const queryClient = useQueryClient();
  const { playAlbum } = usePlayer();

  const { data: playlists, isLoading: loadingPlaylists } = useQuery({
    queryKey: ['playlists'],
    queryFn: getPlaylists,
  });

  const { data: starred, isLoading: loadingStarred } = useQuery({
    queryKey: ['starred'],
    queryFn: getStarred,
  });

  const likedSongs = starred?.song || [];

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playlistName.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    try {
      await createPlaylist(trimmed, []);
      await queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast({ title: 'Playlist created', description: trimmed });
      setPlaylistName('');
      setCreateOpen(false);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Failed to create playlist', description: err?.message });
    } finally {
      setCreating(false);
    }
  };

  const tabs = [
    { value: 'main' as const, label: 'Playlists', count: playlists?.length },
    { value: 'liked' as const, label: 'Liked songs', count: loadingStarred ? undefined : likedSongs.length },
  ];

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto w-full max-w-6xl px-4 lg:px-8">
          <div className="flex items-center justify-between gap-3 py-3">
            <h1 className="font-display text-[28px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
              Library
            </h1>
            {view === 'main' ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="hover-elevate active-elevate-2 flex h-11 items-center gap-2 rounded-[4px] border border-rule px-4 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-foreground"
              >
                <Plus size={15} aria-hidden="true" />
                New playlist
              </button>
            ) : (
              likedSongs.length > 0 && (
                <button
                  type="button"
                  onClick={() => playAlbum(likedSongs, 0)}
                  className="flex h-11 items-center gap-2 rounded-[6px] bg-signal px-5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80"
                >
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                  Play all
                </button>
              )
            )}
          </div>
          <div role="group" aria-label="Library sections" className="flex">
            {tabs.map(tab => {
              const active = view === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(tab.value)}
                  className={cn(
                    'flex h-11 items-center gap-2 border-b-[3px] px-4 font-mono text-[12px] font-medium uppercase tracking-[0.12em] transition-colors first:pl-0',
                    active
                      ? 'border-signal text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                  {tab.count !== undefined && <span className="tabular-nums">{tab.count}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
        {view === 'liked' ? (
          <section>
            <SectionHeading title="Liked songs" meta={loadingStarred ? undefined : `${likedSongs.length} songs`} />
            {loadingStarred ? (
              <div className="mt-3 flex flex-col gap-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-[4px] bg-muted" />
                ))}
              </div>
            ) : likedSongs.length === 0 ? (
              <div className="mt-4">
                <EmptyState title="No liked songs yet" body="Tap the star on any song to save it here." />
              </div>
            ) : (
              <>
                <div className="mt-3 hidden md:block">
                  <BoardColumns />
                </div>
                <div className="mt-3 flex flex-col md:mt-0">
                  {likedSongs.map((song: any, index: number) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      showAlbum
                      onPlay={() => playAlbum(likedSongs, index)}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        ) : (
          <section>
            <SectionHeading title="Playlists" meta={loadingPlaylists ? undefined : `${playlists?.length ?? 0} playlists`} />
            {loadingPlaylists ? (
              <div className="mt-4 grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square w-full rounded-[4px] bg-muted" />
                ))}
              </div>
            ) : playlists?.length ? (
              <div className="mt-4 grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6">
                {playlists.map((playlist: any) => (
                  <Link key={playlist.id} href={`/playlist/${playlist.id}`} className="group block min-w-0">
                    {playlist.coverArt ? (
                      <img
                        src={coverArtUrl(playlist.id, 300)}
                        alt={playlist.name}
                        loading="lazy"
                        decoding="async"
                        className="hover-elevate active-elevate-2 aspect-square w-full rounded-[4px] bg-muted object-cover"
                      />
                    ) : (
                      <div className="hover-elevate active-elevate-2 flex aspect-square w-full items-center justify-center rounded-[4px] bg-muted">
                        <Music2 size={28} className="text-muted-foreground" aria-hidden="true" />
                      </div>
                    )}
                    <p className="mt-2 truncate text-sm font-medium text-foreground">{playlist.name}</p>
                    <p className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                      {playlist.songCount} songs
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title="No playlists yet"
                  body="Make one to keep your favourite songs together."
                  action={
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="hover-elevate active-elevate-2 flex h-11 items-center gap-2 rounded-[4px] border border-rule px-4 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-foreground"
                    >
                      <Plus size={14} aria-hidden="true" />
                      Create your first playlist
                    </button>
                  }
                />
              </div>
            )}
          </section>
        )}
      </main>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">Create playlist</DialogTitle>
            <DialogDescription>Give your new playlist a name.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePlaylist} className="space-y-4">
            <Input
              placeholder="Playlist name"
              value={playlistName}
              onChange={(e) => setPlaylistName(e.target.value)}
              autoFocus
              required
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating || !playlistName.trim()}>
                {creating ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
