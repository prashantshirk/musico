import { useQuery } from '@tanstack/react-query';
import { useRoute, Link } from 'wouter';
import { getAlbum, getAlbumInfo } from '../api/browsing';
import { SongRow } from '../components/SongRow';
import { CoverArt } from '../components/CoverArt';
import { BoardColumns, Segments } from '../components/board';
import { formatDuration } from '../utils/time';
import { Play, Shuffle, ArrowLeft } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';
import { usePlayerStore } from '../store/playerStore';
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

export default function AlbumDetail() {
  const [, params] = useRoute('/album/:id');
  const id = params?.id;
  const { playAlbum } = usePlayer();

  const { data: album, isLoading } = useQuery({
    queryKey: ['album', id],
    queryFn: () => getAlbum(id!),
    enabled: !!id,
  });

  const { data: albumInfo } = useQuery({
    queryKey: ['albumInfo', id],
    queryFn: () => getAlbumInfo(id!),
    enabled: !!id,
  });

  if (isLoading) return (
    <div className="min-h-screen bg-background pb-40 lg:pb-12">
      <BackBar />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:gap-8">
          <Skeleton className="aspect-square w-full max-w-[280px] rounded-[4px] bg-muted lg:h-64 lg:w-64 lg:max-w-none" />
          <div className="flex w-full flex-1 flex-col gap-4">
            <Skeleton className="h-12 w-3/4 rounded-[4px] bg-muted" />
            <Skeleton className="h-5 w-1/3 rounded-[4px] bg-muted" />
            <Skeleton className="h-16 w-full rounded-[4px] bg-muted" />
            <Skeleton className="h-12 w-40 rounded-[6px] bg-muted" />
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-[4px] bg-muted" />
          ))}
        </div>
      </main>
    </div>
  );
  if (!album) return null;

  const segments = [
    album.year ? { label: 'Year', value: album.year } : null,
    { label: 'Tracks', value: album.songCount },
    { label: 'Length', value: formatDuration(album.duration) },
    album.genre ? { label: 'Genre', value: album.genre } : null,
  ].filter((s): s is { label: string; value: any } => s !== null);

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <BackBar title={album.name} />

      <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
        <section className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:gap-8">
          <CoverArt
            id={album.id}
            alt={album.name}
            size={500}
            className="aspect-square w-full max-w-[280px] shrink-0 rounded-[4px] bg-muted object-cover lg:h-64 lg:w-64 lg:max-w-none"
          />

          <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
            <div className="min-w-0 text-center lg:text-left">
              <h1 className="line-clamp-2 font-display text-4xl font-semibold leading-[0.95] text-foreground md:text-5xl lg:text-[56px]">
                {album.name}
              </h1>
              {album.artistId ? (
                <Link
                  href={`/artist/${album.artistId}`}
                  className="mt-2 inline-flex min-h-11 items-center text-base font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {album.artist}
                </Link>
              ) : (
                <p className="mt-2 text-base font-medium text-foreground">{album.artist}</p>
              )}
            </div>

            <Segments items={segments} />

            <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <button
                type="button"
                onClick={() => playAlbum(album.song, 0)}
                aria-label={`Play ${album.name}`}
                className="flex h-12 items-center gap-2 rounded-[6px] bg-signal px-8 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80"
              >
                <Play fill="currentColor" size={16} aria-hidden="true" />
                Play
              </button>
              <button
                type="button"
                onClick={() => {
                  usePlayerStore.getState().toggleShuffle();
                  playAlbum(album.song, 0);
                }}
                aria-label={`Shuffle ${album.name}`}
                className="hover-elevate active-elevate-2 flex h-12 items-center gap-2 rounded-[4px] border border-rule px-5 font-mono text-[13px] font-medium uppercase tracking-[0.12em] text-foreground"
              >
                <Shuffle size={16} aria-hidden="true" />
                Shuffle
              </button>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="hidden md:block">
            <BoardColumns showAlbum={false} />
          </div>
          <div className="flex flex-col">
            {album.song?.map((song: any, index: number) => (
              <SongRow
                key={song.id}
                song={song}
                index={index}
                showCover={false}
                onPlay={() => playAlbum(album.song, index)}
              />
            ))}
          </div>
        </section>

        {albumInfo?.notes && (
          <section className="mt-12 border-t border-rule pt-8">
            <h2 className="font-display text-[22px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground md:text-2xl">
              About the album
            </h2>
            <p className="mt-4 max-w-[70ch] whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {albumInfo.notes}
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
