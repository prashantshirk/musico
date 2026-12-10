import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getAlbumList, getStarred, getRandomSongs, getAlbum } from '../api/browsing';
import { getPlaylists } from '../api/playlists';
import { AlbumCard } from '../components/AlbumCard';
import { PlaylistCard } from '../components/PlaylistCard';
import { CoverArt } from '../components/CoverArt';
import { SongRow } from '../components/SongRow';
import { BoardColumns, Segments, SectionHeading } from '../components/board';
import { usePlayer } from '../hooks/usePlayer';
import { usePlayerStore } from '../store/playerStore';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { resolveTheme } from '../utils/theme';
import { formatTime } from '../utils/time';
import { Moon, Pause, Play, Sun } from 'lucide-react';
import { Skeleton } from '../components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ProfileDrawer } from '../components/ProfileDrawer';

function formatName(name: string | null): string {
  if (!name) return 'Listener';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function TimeLeft() {
  const left = usePlayerStore(state => {
    const total = state.duration || state.currentSong?.duration || 0;
    return total ? Math.max(0, Math.round(total - state.progress)) : null;
  });
  if (left === null) return <>--:--</>;
  return <>-{formatTime(left)}</>;
}

const railClass = 'hide-scrollbar flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible xl:grid-cols-6';

function CardSkeletons({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex w-36 shrink-0 flex-col gap-2 md:w-full">
          <Skeleton className="aspect-square w-full rounded-[4px]" />
          <Skeleton className="h-3.5 w-3/4 rounded-[4px]" />
          <Skeleton className="h-2.5 w-1/2 rounded-[4px]" />
        </div>
      ))}
    </>
  );
}

function RowSkeletons({ count }: { count: number }) {
  return (
    <div className="flex flex-col">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="mb-1 h-14 w-full rounded-[4px]" />
      ))}
    </div>
  );
}

function AlbumRail({ albums, loading }: { albums?: any[]; loading: boolean }) {
  return (
    <div className={railClass}>
      {albums?.length ? (
        albums.map(album => <AlbumCard key={album.id} album={album} className="md:w-full" />)
      ) : loading ? (
        <CardSkeletons count={6} />
      ) : (
        <p className="py-4 text-sm text-muted-foreground">No albums found.</p>
      )}
    </div>
  );
}

export default function Home() {
  const { playAlbum, playIndividualSong, togglePlay, skipTo } = usePlayer();
  const [loadExtraSections, setLoadExtraSections] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const username = useAuthStore(state => state.username);
  const theme = useSettingsStore(state => state.theme);
  const setTheme = useSettingsStore(state => state.setTheme);
  const profileAvatar = useSettingsStore(state => state.profileAvatar);
  const resolvedTheme = resolveTheme(theme);
  const clock = useClock();

  const currentSong = usePlayerStore(state => state.currentSong);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const queue = usePlayerStore(state => state.queue);
  const queueIndex = usePlayerStore(state => state.queueIndex);
  const isAiRadioSession = usePlayerStore(state => state.isAiRadioSession);

  const departures = useMemo(
    () => queue.slice(queueIndex + 1, queueIndex + 6).map((song, i) => ({ song, index: queueIndex + 1 + i })),
    [queue, queueIndex],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setLoadExtraSections(true), 400);
    return () => window.clearTimeout(timer);
  }, []);

  const { data: recentAlbums, isLoading: loadingRecent } = useQuery({
    queryKey: ['albums', 'recent'],
    queryFn: () => getAlbumList('recent', 10),
    placeholderData: keepPreviousData,
  });

  const { data: newAlbums, isLoading: loadingNew } = useQuery({
    queryKey: ['albums', 'newest'],
    queryFn: () => getAlbumList('newest', 10),
    placeholderData: keepPreviousData,
  });

  const { data: frequentAlbums, isLoading: loadingFrequent } = useQuery({
    queryKey: ['albums', 'frequent'],
    queryFn: () => getAlbumList('frequent', 10),
    enabled: loadExtraSections,
    placeholderData: keepPreviousData,
  });

  const { data: starred, isLoading: loadingStarred } = useQuery({
    queryKey: ['starred'],
    queryFn: getStarred,
    enabled: loadExtraSections,
    placeholderData: keepPreviousData,
  });

  const { data: playlists, isLoading: loadingPlaylists } = useQuery({
    queryKey: ['playlists'],
    queryFn: getPlaylists,
    enabled: loadExtraSections,
  });

  const { data: randomSongs, isLoading: loadingRandom } = useQuery({
    queryKey: ['random-mix'],
    queryFn: () => getRandomSongs(8),
    staleTime: 1000 * 60 * 5,
    enabled: loadExtraSections,
    placeholderData: keepPreviousData,
  });

  const feature = recentAlbums?.[0] ?? newAlbums?.[0];

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const handlePlayFeature = async () => {
    if (!feature?.id) return;
    try {
      const album = await getAlbum(feature.id);
      if (album?.song?.length) {
        playAlbum(album.song, 0);
      }
    } catch {
      return;
    }
  };

  const playButtonClass =
    'flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-signal px-5 font-mono text-sm font-medium uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80';

  const pass = currentSong ? (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Link
          href="/now-playing"
          aria-label={`Open player for ${currentSong.title}`}
          className="block h-28 w-28 shrink-0 overflow-hidden rounded-[4px] bg-muted md:h-36 md:w-36"
        >
          <CoverArt
            id={currentSong.albumId || currentSong.id}
            alt={currentSong.album || currentSong.title}
            size={300}
            className="h-full w-full"
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <p className="line-clamp-2 font-display text-[28px] font-semibold leading-[1.05] text-foreground md:text-4xl">
            {currentSong.title}
          </p>
          <p className="mt-1.5 truncate text-sm text-muted-foreground">{currentSong.artist}</p>
        </div>
      </div>
      <Segments
        items={[
          { label: 'Queue', value: `${String(queueIndex + 1).padStart(2, '0')}/${String(queue.length).padStart(2, '0')}` },
          { label: 'Time left', value: <TimeLeft /> },
          { label: 'Source', value: isAiRadioSession ? 'AI Radio' : 'Queue' },
        ]}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className={playButtonClass}
      >
        {isPlaying
          ? <Pause size={18} fill="currentColor" aria-hidden="true" />
          : <Play size={18} fill="currentColor" aria-hidden="true" />}
        {isPlaying ? 'Pause' : 'Play'}
      </button>
    </div>
  ) : feature ? (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Link
          href={`/album/${feature.id}`}
          aria-label={`Open ${feature.name}`}
          className="block h-28 w-28 shrink-0 overflow-hidden rounded-[4px] bg-muted md:h-36 md:w-36"
        >
          <CoverArt id={feature.id} alt={feature.name} size={300} className="h-full w-full" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <p className="line-clamp-2 font-display text-[28px] font-semibold leading-[1.05] tracking-[0.02em] text-foreground md:text-4xl">
            {feature.name}
          </p>
          <p className="mt-1.5 truncate text-sm text-muted-foreground">
            {feature.artist}{feature.year ? ` · ${feature.year}` : ''}
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">Pick up where you left off.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handlePlayFeature}
        aria-label={`Play ${feature.name}`}
        className={playButtonClass}
      >
        <Play size={18} fill="currentColor" aria-hidden="true" />
        Play
      </button>
    </div>
  ) : (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Skeleton className="h-28 w-28 shrink-0 rounded-[4px] md:h-36 md:w-36" />
        <div className="flex-1 space-y-2 pt-3">
          <Skeleton className="h-7 w-3/4 rounded-[4px]" />
          <Skeleton className="h-3.5 w-1/3 rounded-[4px]" />
        </div>
      </div>
      <Skeleton className="h-12 w-full rounded-[6px]" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 lg:px-8">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open account menu"
            className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] transition-opacity hover:opacity-90 active:opacity-70"
          >
            <Avatar className="h-9 w-9 rounded-[4px] border border-rule">
              {profileAvatar && <AvatarImage src={profileAvatar} alt={formatName(username)} className="rounded-[4px] object-cover" />}
              <AvatarFallback className="rounded-[4px] bg-muted font-display text-base font-semibold text-foreground">
                {formatName(username).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </button>

          <span className="font-display text-[28px] font-bold uppercase leading-none tracking-[0.12em] text-foreground lg:hidden">
            Musico
          </span>

          <span className="ml-auto font-mono text-sm tabular-nums text-muted-foreground lg:invisible" aria-label={`Time ${clock}`}>
            {clock}
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-[4px] text-foreground transition-colors hover:bg-accent"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark'
              ? <Sun size={18} aria-hidden="true" />
              : <Moon size={18} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          <section aria-label="Now boarding" className="min-w-0">
            <SectionHeading title={currentSong ? 'Now boarding' : 'Ready to board'} className="mb-4" />
            {pass}
          </section>

          <section aria-label="Next departures" className="min-w-0">
            <SectionHeading title="Next departures" href="/queue" actionLabel="Open queue" className="mb-2" />
            {departures.length > 0 ? (
              <div className="flex flex-col">
                {departures.map(({ song, index }) => (
                  <SongRow key={`${song.id}-${index}`} song={song} onPlay={() => skipTo(index)} />
                ))}
              </div>
            ) : (
              <p className="border-b border-rule/70 px-1 py-6 text-sm text-muted-foreground">
                {currentSong ? 'Nothing queued after this song.' : 'Nothing queued yet. Press play and the next songs show up here.'}
              </p>
            )}
          </section>
        </div>

        <section>
          <SectionHeading title="Recently played" href="/recents" className="mb-4" />
          <AlbumRail albums={recentAlbums} loading={loadingRecent} />
        </section>

        <section>
          <SectionHeading title="Recently added" href="/recently-added" className="mb-4" />
          <AlbumRail albums={newAlbums} loading={loadingNew} />
        </section>

        {loadExtraSections && (playlists?.length || loadingPlaylists) && (
          <section>
            <SectionHeading title="Your playlists" href="/library" className="mb-4" />
            <div className={railClass}>
              {playlists?.length
                ? playlists.map((playlist: any) => (
                    <PlaylistCard key={playlist.id} playlist={playlist} className="md:w-full" />
                  ))
                : <CardSkeletons count={4} />}
            </div>
          </section>
        )}

        {loadExtraSections && loadingStarred && !starred && (
          <section>
            <SectionHeading title="Starred songs" className="mb-4" />
            <RowSkeletons count={4} />
          </section>
        )}

        {starred?.song && starred.song.length > 0 && (
          <section>
            <SectionHeading title="Starred songs" className="mb-2" />
            <BoardColumns className="hidden md:flex" />
            <div className="flex flex-col">
              {starred.song.slice(0, 10).map((song: any, i: number) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={i}
                  showAlbum
                  onPlay={() => playIndividualSong(song)}
                />
              ))}
            </div>
          </section>
        )}

        {loadExtraSections && (
          <section>
            <SectionHeading title="Most played" className="mb-4" />
            <AlbumRail albums={frequentAlbums} loading={loadingFrequent} />
          </section>
        )}

        {loadExtraSections && loadingRandom && !randomSongs && (
          <section>
            <SectionHeading title="Random mix" className="mb-4" />
            <RowSkeletons count={4} />
          </section>
        )}

        {randomSongs && randomSongs.length > 0 && (
          <section>
            <SectionHeading title="Random mix" className="mb-2" />
            <BoardColumns className="hidden md:flex" />
            <div className="flex flex-col">
              {randomSongs.map((song: any, i: number) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={i}
                  showAlbum
                  onPlay={() => playIndividualSong(song)}
                />
              ))}
            </div>
          </section>
        )}
      </main>
      <ProfileDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}
