import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { getPlaylist } from '../api/playlists';
import { SongRow } from '../components/SongRow';
import { CoverArt } from '../components/CoverArt';
import { BoardColumns, EmptyState, Segments } from '../components/board';
import { ArrowLeft, Play, ListMusic } from 'lucide-react';
import { formatDuration } from '../utils/time';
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

export default function PlaylistDetail() {
  const [, params] = useRoute('/playlist/:id');
  const id = params?.id;
  const { playAlbum } = usePlayer();

  const { data: playlist, isLoading } = useQuery({
    queryKey: ['playlist', id],
    queryFn: () => getPlaylist(id!),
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
  if (!playlist) return null;

  const segments = [
    playlist.owner ? { label: 'Owner', value: playlist.owner } : null,
    { label: 'Tracks', value: playlist.songCount },
    { label: 'Length', value: formatDuration(playlist.duration) },
  ].filter((s): s is { label: string; value: any } => s !== null);

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <BackBar title="Playlist" />

      <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
        <section className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:gap-8">
          {playlist.coverArt ? (
            <CoverArt
              id={playlist.id}
              alt={playlist.name}
              size={500}
              className="aspect-square w-full max-w-[280px] shrink-0 rounded-[4px] bg-muted object-cover lg:h-64 lg:w-64 lg:max-w-none"
            />
          ) : (
            <div className="flex aspect-square w-full max-w-[280px] shrink-0 items-center justify-center rounded-[4px] bg-muted lg:h-64 lg:w-64 lg:max-w-none">
              <ListMusic size={64} className="text-muted-foreground" aria-hidden="true" />
            </div>
          )}

          <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
            <div className="min-w-0 text-center lg:text-left">
              <h1 className="line-clamp-2 font-display text-4xl font-semibold leading-[0.95] text-foreground md:text-5xl lg:text-[56px]">
                {playlist.name}
              </h1>
            </div>

            <Segments items={segments} />

            <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <button
                type="button"
                onClick={() => playlist.entry && playAlbum(playlist.entry, 0)}
                disabled={!playlist.entry?.length}
                aria-label={`Play ${playlist.name}`}
                className="flex h-12 items-center gap-2 rounded-[6px] bg-signal px-8 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80 disabled:opacity-50"
              >
                <Play fill="currentColor" size={16} aria-hidden="true" />
                Play
              </button>
            </div>
          </div>
        </section>

        <section className="mt-10">
          {playlist.entry?.length ? (
            <>
              <div className="hidden md:block">
                <BoardColumns />
              </div>
              <div className="flex flex-col">
                {playlist.entry.map((song: any, index: number) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    index={index}
                    showAlbum
                    onPlay={() => playAlbum(playlist.entry, index)}
                  />
                ))}
              </div>
            </>
          ) : (
            <EmptyState title="This playlist is empty" body="Add songs from any song's menu and they will show up here." />
          )}
        </section>
      </main>
    </div>
  );
}
