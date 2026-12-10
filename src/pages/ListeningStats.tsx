import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { getAlbumList, getArtists, getStarred } from '../api/browsing';
import { getPlaylists } from '../api/playlists';
import { CoverArt } from '../components/CoverArt';
import { SectionHeading, EmptyState } from '../components/board';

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
    { label: 'Liked songs', value: starred?.song?.length ?? '—' },
    { label: 'Playlists', value: playlists?.length ?? '—' },
    { label: 'Artists', value: totalArtistCount || '—' },
    { label: 'Top album plays', value: totalAlbumPlays || '—' },
  ];

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2 lg:px-8">
          <button
            type="button"
            onClick={() => window.history.length > 1 ? window.history.back() : setLocation('/home')}
            aria-label="Back"
            className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground transition-colors hover:bg-accent"
          >
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <h1 className="font-display text-[28px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
            Listening stats
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pt-8 lg:px-8">
        <dl className="grid grid-cols-2 border-y border-rule sm:grid-cols-4 sm:divide-x sm:divide-rule">
          {summary.map((item, i) => (
            <div
              key={item.label}
              className={`px-3 py-4 ${i % 2 === 1 ? 'border-l border-rule sm:border-l-0' : ''} ${i > 1 ? 'border-t border-rule sm:border-t-0' : ''}`}
            >
              <dt className="board-label">{item.label}</dt>
              <dd className="mt-2 font-display text-5xl font-semibold leading-none tabular-nums text-foreground">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <section>
          <SectionHeading title="Most played albums" meta={topAlbums?.length ? String(topAlbums.length).padStart(2, '0') : undefined} />

          {loadingAlbums ? (
            <div className="mt-2 space-y-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 w-full animate-pulse rounded-[4px] bg-muted" />
              ))}
            </div>
          ) : !topAlbums?.length ? (
            <EmptyState
              title="Nothing played yet"
              body="Play a few tracks to build your listening stats."
              action={
                <Link
                  href="/home"
                  className="board-label flex min-h-11 items-center text-foreground underline-offset-4 hover:underline"
                >
                  Go to home
                </Link>
              }
            />
          ) : (
            <div>
              <div aria-hidden className="flex items-center gap-3 border-b border-rule px-2 pb-2 pt-3">
                <span className="board-label w-8 text-center">#</span>
                <span className="board-label flex-1">Album</span>
                <span className="board-label w-20 text-right">Plays</span>
              </div>
              {topAlbums.map((album: any, idx: number) => (
                <Link
                  key={album.id}
                  href={`/album/${album.id}`}
                  className="hover-elevate flex min-h-14 items-center gap-3 border-b border-rule/70 px-2 py-1.5"
                >
                  <span className="w-8 shrink-0 text-center font-mono text-sm tabular-nums text-muted-foreground">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <CoverArt
                    id={album.id}
                    alt={album.name}
                    size={128}
                    className="h-11 w-11 shrink-0 rounded-[3px] bg-muted"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium leading-snug text-foreground">{album.name}</p>
                    <p className="truncate text-[13px] leading-snug text-muted-foreground">{album.artist}</p>
                  </div>
                  {typeof album.playCount === 'number' && (
                    <span className="w-20 shrink-0 text-right font-mono text-[13px] tabular-nums text-foreground">
                      {album.playCount}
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
