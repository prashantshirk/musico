import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { getAlbumList } from '../api/browsing';
import { useSettingsStore } from '../store/settingsStore';
import { usePlayer } from '../hooks/usePlayer';
import { SongRow } from '../components/SongRow';
import { AlbumCard } from '../components/AlbumCard';
import { Skeleton } from '../components/ui/skeleton';

export default function Recents() {
  const [, setLocation] = useLocation();
  const { playIndividualSong } = usePlayer();
  const recentTracks = useSettingsStore(s => s.recentTracks);

  const { data: recentAlbums, isLoading: loadingAlbums } = useQuery({
    queryKey: ['albums', 'recent'],
    queryFn: () => getAlbumList('recent', 20),
  });

  return (
    <div className="min-h-screen bg-background pb-36 animate-in fade-in duration-300">
      <header className="pt-safe sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background/95 px-2 py-2.5 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => window.history.length > 1 ? window.history.back() : setLocation('/home')}
          aria-label="Back"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          Recents
        </h1>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-6">
        <section>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
              Recently Played Songs
            </h2>
            <div className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          {recentTracks.length > 0 ? (
            <div className="flex flex-col gap-1">
              {recentTracks.map((song) => (
                <SongRow
                  key={song.id}
                  song={song}
                  onPlay={() => playIndividualSong(song)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Songs you play will appear here.
            </p>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
              Recently Played Albums
            </h2>
            <div className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          {loadingAlbums ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="aspect-square w-full rounded-xl" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
              {(recentAlbums || []).map((album: any) => (
                <AlbumCard key={album.id} album={album} className="w-full" />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
