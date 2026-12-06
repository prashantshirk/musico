import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { ArrowLeft, Heart, Music2, Play, Plus } from 'lucide-react';
import { getStarred } from '../api/browsing';
import { createPlaylist, getPlaylists } from '../api/playlists';
import { coverArtUrl } from '../api/client';
import { SongRow } from '../components/SongRow';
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

  return (
    <div className="min-h-screen bg-background pb-36 animate-in fade-in duration-300">
      <header className="pt-safe sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            {view === 'liked' && (
              <button
                type="button"
                onClick={() => setView('main')}
                aria-label="Back to Your Library"
                className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent"
              >
                <ArrowLeft size={20} aria-hidden="true" />
              </button>
            )}
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {view === 'liked' ? 'Liked Songs' : 'Your Library'}
            </h1>
          </div>

          {view === 'main' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCreateOpen(true)}
              className="h-9 rounded-full px-3.5 text-xs font-semibold"
            >
              <Plus size={15} className="mr-1" />
              New playlist
            </Button>
          ) : (
            likedSongs.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => playAlbum(likedSongs, 0)}
                className="h-9 rounded-full px-4 text-xs font-semibold"
              >
                <Play size={14} fill="currentColor" className="mr-1.5" />
                Play all
              </Button>
            )
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-4">
        {view === 'liked' ? (
          loadingStarred ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : likedSongs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Heart size={28} className="mx-auto text-muted-foreground" />
              <p className="mt-3 font-medium text-foreground">No liked songs yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tap the star on any track to save it here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {likedSongs.map((song: any, index: number) => (
                <SongRow
                  key={song.id}
                  song={song}
                  onPlay={() => playAlbum(likedSongs, index)}
                />
              ))}
            </div>
          )
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setView('liked')}
              className="hover-elevate active-elevate-2 flex w-full cursor-pointer items-center gap-4 rounded-xl border border-border bg-card p-3 text-left transition-colors"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Heart size={24} fill="currentColor" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">Liked Songs</p>
                <p className="text-xs text-muted-foreground">
                  {loadingStarred ? 'Loading...' : `${likedSongs.length} songs`}
                </p>
              </div>
            </button>

            {loadingPlaylists ? (
              <div className="mt-1 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : playlists?.length ? (
              playlists.map((playlist: any) => (
                <Link key={playlist.id} href={`/playlist/${playlist.id}`}>
                  <div className="hover-elevate active-elevate-2 flex cursor-pointer items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-card/60">
                    {playlist.coverArt ? (
                      <img
                        src={coverArtUrl(playlist.id, 128)}
                        alt={playlist.name}
                        loading="lazy"
                        decoding="async"
                        className="h-14 w-14 flex-shrink-0 rounded-lg bg-muted object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-card">
                        <Music2 size={22} className="text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{playlist.name}</p>
                      <p className="text-xs text-muted-foreground">{playlist.songCount} songs</p>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center">
                <p className="text-sm text-muted-foreground">No playlists yet</p>
                <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
                  <Plus size={14} className="mr-1.5" />
                  Create your first playlist
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold">Create playlist</DialogTitle>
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
