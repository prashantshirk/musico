import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Disc3, Heart, ListMusic, Users } from 'lucide-react';
import { getAlbumList, getArtists, getStarred } from '../api/browsing';
import { getPlaylists } from '../api/playlists';
import { CoverArt } from '../components/CoverArt';
import { Skeleton } from '../components/ui/skeleton';

export default function ListeningStats() {
  const [, setLocation] = useLocation();

  const { data: topAlbums, isLoading: loadingAlbums } = useQuery({
    queryKey: ['stats', 'frequent-albums'],
    queryFn: () => getAlbumList('frequent', 20),
  });

  const { data: starred } = useQuery({
    queryKey: ['starred'],
    queryFn: getStarred,
  });

  const { data: playlists } = useQuery({
    queryKey: ['playlists'],
    queryFn: getPlaylists,
  });

  const { data: artists } = useQuery({
    queryKey: ['artists'],
    queryFn: getArtists,
  });

  const totalArtistCount = artists
    ? artists.reduce((sum: number, g: any) => sum + (g.artist?.length || 0), 0)
    : 0;
  const totalAlbumPlays = (topAlbums || []).reduce(
    (sum: number, a: any) => sum + (a.playCount || 0),
    0
  );

  const summary = [
    { label: 'Liked songs', value: starred?.song?.length ?? '—', icon: Heart },
    { label: 'Playlists', value: playlists?.length ?? '—', icon: ListMusic },
    { label: 'Artists', value: totalArtistCount || '—', icon: Users },
    { label: 'Top album plays', value: totalAlbumPlays || '—', icon: Disc3 },
  ];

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
          Listening Stats
        </h1>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-7 px-4 pt-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-card p-4"
              >
                <Icon size={16} className="text-primary" aria-hidden="true" />
                <p className="mt-3 font-display text-3xl font-medium tracking-[-0.02em] text-foreground">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.label}</p>
              </div>
            );
          })}
        </section>

        <section>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
              Most Played Albums
            </h2>
            <div className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          {loadingAlbums ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : !topAlbums?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Play a few tracks to build your listening stats.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {topAlbums.map((album: any, idx: number) => (
                <Link
                  key={album.id}
                  href={`/album/${album.id}`}
                  className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-accent"
                >
                  <span className="w-6 text-center font-mono text-xs font-medium tabular-nums text-muted-foreground">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <CoverArt
                    id={album.id}
                    alt={album.name}
                    size={128}
                    className="h-12 w-12 shrink-0 rounded-lg bg-muted ring-1 ring-border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{album.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{album.artist}</p>
                  </div>
                  {typeof album.playCount === 'number' && (
                    <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-foreground">
                      {album.playCount} plays
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
