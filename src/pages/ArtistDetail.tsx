import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { getArtist, getArtistInfo, getTopSongs } from '../api/browsing';
import { AlbumCard } from '../components/AlbumCard';
import { ArtistCard } from '../components/ArtistCard';
import { SongRow } from '../components/SongRow';
import { CoverArt } from '../components/CoverArt';
import { BoardColumns, SectionHeading, Segments } from '../components/board';
import { ArrowLeft, Play } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';
import { Skeleton } from '../components/ui/skeleton';

function BackBar({ title }: { title?: string }) {
  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-1 px-4 lg:px-8">
        <button
          type="button"
          onClick={() => window.history.back()}
          aria-label="Back"
          className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground transition-colors hover:bg-accent"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <p className="board-label truncate">{title}</p>
      </div>
    </header>
  );
}

export default function ArtistDetail() {
  const [, params] = useRoute('/artist/:id');
  const id = params?.id;
  const { playAlbum } = usePlayer();

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist', id],
    queryFn: () => getArtist(id!),
    enabled: !!id,
  });

  const { data: topSongs } = useQuery({
    queryKey: ['artist-top-songs', artist?.name],
    queryFn: () => getTopSongs(artist!.name, 5),
    enabled: !!artist?.name,
  });

  const { data: artistInfo } = useQuery({
    queryKey: ['artist-info', id],
    queryFn: () => getArtistInfo(id!),
    enabled: !!id,
  });

  if (isLoading) return (
    <div className="min-h-screen bg-background pb-40 lg:pb-12">
      <BackBar />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-6 lg:px-8">
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:gap-8">
          <Skeleton className="aspect-square w-full max-w-[280px] rounded-[4px] bg-muted lg:h-64 lg:w-64 lg:max-w-none" />
          <div className="flex w-full flex-1 flex-col gap-4">
            <Skeleton className="h-12 w-3/4 rounded-[4px] bg-muted" />
            <Skeleton className="h-16 w-full rounded-[4px] bg-muted" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-[4px] bg-muted" />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-[4px] bg-muted" />
          ))}
        </div>
      </main>
    </div>
  );
  if (!artist) return null;

  const albumCount = artist.album?.length ?? artist.albumCount;
  const segments = [
    { label: 'Albums', value: albumCount ?? 0 },
    topSongs?.length ? { label: 'Top songs', value: topSongs.length } : null,
  ].filter((s): s is { label: string; value: any } => s !== null);

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <BackBar title="Artist" />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-6 lg:px-8">
        <section className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:gap-8">
          {artistInfo?.largeImageUrl ? (
            <img
              src={artistInfo.largeImageUrl}
              alt={artist.name}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full max-w-[280px] shrink-0 rounded-[4px] bg-muted object-cover lg:h-64 lg:w-64 lg:max-w-none"
            />
          ) : (
            <CoverArt
              id={artist.id}
              alt={artist.name}
              size={500}
              className="aspect-square w-full max-w-[280px] shrink-0 rounded-[4px] bg-muted object-cover lg:h-64 lg:w-64 lg:max-w-none"
            />
          )}

          <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
            <h1 className="line-clamp-2 text-center font-display text-4xl font-semibold leading-[0.95] text-foreground md:text-5xl lg:text-left lg:text-[56px]">
              {artist.name}
            </h1>

            <Segments items={segments} />

            {topSongs && topSongs.length > 0 && (
              <div className="flex items-center justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={() => playAlbum(topSongs, 0)}
                  aria-label={`Play top songs by ${artist.name}`}
                  className="flex h-12 items-center gap-2 rounded-[6px] bg-signal px-8 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80"
                >
                  <Play fill="currentColor" size={16} aria-hidden="true" />
                  Play
                </button>
              </div>
            )}
          </div>
        </section>

        {topSongs && topSongs.length > 0 && (
          <section>
            <SectionHeading title="Popular" meta={`${topSongs.length} songs`} />
            <div className="mt-3 hidden md:block">
              <BoardColumns />
            </div>
            <div className="mt-3 flex flex-col md:mt-0">
              {topSongs.map((song: any, index: number) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={index}
                  showAlbum
                  onPlay={() => playAlbum(topSongs, index)}
                />
              ))}
            </div>
          </section>
        )}

        {artist.album && artist.album.length > 0 && (
          <section>
            <SectionHeading title="Albums" meta={`${artist.album.length} albums`} />
            <div className="mt-4 grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6">
              {artist.album.map((album: any) => (
                <AlbumCard key={album.id} album={album} className="w-full" />
              ))}
            </div>
          </section>
        )}

        {artistInfo?.similarArtist && artistInfo.similarArtist.length > 0 && (
          <section>
            <SectionHeading title="Fans also like" />
            <div className="hide-scrollbar mt-4 flex gap-4 overflow-x-auto pb-4">
              {artistInfo.similarArtist.map((sim: any) => (
                <div key={sim.id} className="shrink-0">
                  <ArtistCard artist={sim} />
                </div>
              ))}
            </div>
          </section>
        )}

        {artistInfo?.biography && (
          <section>
            <SectionHeading title="About" />
            <div
              className="mt-4 max-w-[70ch] text-sm leading-relaxed text-muted-foreground md:text-base"
              dangerouslySetInnerHTML={{ __html: artistInfo.biography }}
            />
          </section>
        )}
      </main>
    </div>
  );
}
