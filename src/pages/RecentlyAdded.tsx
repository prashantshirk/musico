import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { getAlbumList } from '../api/browsing';
import { AlbumCard } from '../components/AlbumCard';
import { Skeleton } from '../components/ui/skeleton';

export default function RecentlyAdded() {
  const [, setLocation] = useLocation();

  const { data: albums, isLoading } = useQuery({
    queryKey: ['albums', 'newest', 'all'],
    queryFn: () => getAlbumList('newest', 40),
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
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Recently Added
        </h1>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
            ))}
          </div>
        ) : !albums?.length ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No recently added albums found.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
            {albums.map((album: any) => (
              <AlbumCard key={album.id} album={album} className="w-full" />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
