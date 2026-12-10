import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { getAlbumList } from '../api/browsing';
import { useSettingsStore } from '../store/settingsStore';
import { usePlayer } from '../hooks/usePlayer';
import { SongRow } from '../components/SongRow';
import { AlbumCard } from '../components/AlbumCard';
import { BoardColumns, EmptyState, SectionHeading } from '../components/board';
import { Skeleton } from '../components/ui/skeleton';

const gridClass = 'grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6';

export default function Recents() {
  const [, setLocation] = useLocation();
  const { playIndividualSong } = usePlayer();
  const recentTracks = useSettingsStore(s => s.recentTracks);

  const { data: recentAlbums, isLoading: loadingAlbums } = useQuery({
    queryKey: ['albums', 'recent'],
    queryFn: () => getAlbumList('recent', 20),
  });

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-1 px-2 lg:px-8">
          <button
            type="button"
            onClick={() => window.history.length > 1 ? window.history.back() : setLocation('/home')}
            aria-label="Back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground transition-colors hover:bg-accent"
          >
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <h1 className="font-display text-[28px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
            Recents
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-6 lg:px-8">
        <section>
          <SectionHeading title="Recently played songs" className="mb-2" />

          {recentTracks.length > 0 ? (
            <>
              <BoardColumns showIndex={false} className="hidden md:flex" />
              <div className="flex flex-col">
                {recentTracks.map((song) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    showCover
                    showAlbum
                    onPlay={() => playIndividualSong(song)}
                  />
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Nothing played yet"
              body="Songs you play will appear here."
            />
          )}
        </section>

        <section>
          <SectionHeading title="Recently played albums" className="mb-4" />

          {loadingAlbums ? (
            <div className={gridClass}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="aspect-square w-full rounded-[4px]" />
                  <Skeleton className="h-3.5 w-3/4 rounded-[4px]" />
                </div>
              ))}
            </div>
          ) : (
            <div className={gridClass}>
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
