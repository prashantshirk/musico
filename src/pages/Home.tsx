import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getAlbumList, getStarred, getRandomSongs, getAlbum } from '../api/browsing';
import { getPlaylists } from '../api/playlists';
import { AlbumCard } from '../components/AlbumCard';
import { PlaylistCard } from '../components/PlaylistCard';
import { CoverArt } from '../components/CoverArt';
import { SongRow } from '../components/SongRow';
import { usePlayer } from '../hooks/usePlayer';
import { useArtworkAccent } from '../hooks/useArtworkAccent';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { resolveTheme } from '../utils/theme';
import { ChevronRight, Moon, Play, Sun } from 'lucide-react';
import { Skeleton } from '../components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ProfileDrawer } from '../components/ProfileDrawer';

function formatName(name: string | null): string {
  if (!name) return 'Listener';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function Home() {
  const { playAlbum, playIndividualSong } = usePlayer();
  const [loadExtraSections, setLoadExtraSections] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const username = useAuthStore(state => state.username);
  const theme = useSettingsStore(state => state.theme);
  const setTheme = useSettingsStore(state => state.setTheme);
  const profileAvatar = useSettingsStore(state => state.profileAvatar);
  const resolvedTheme = resolveTheme(theme);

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
  const accent = useArtworkAccent(feature?.id);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const handlePlayFeature = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!feature?.id) return;
    try {
      const album = await getAlbum(feature.id);
      if (album?.song?.length) {
        playAlbum(album.song, 0);
      }
    } catch {
      // ignore fetch error
    }
  };

  const SectionTitle = ({ children, seeAllHref }: { children: React.ReactNode; seeAllHref?: string }) => (
    <div className="mb-3 flex items-center justify-between px-4">
      <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
        {children}
      </h2>
      {seeAllHref && (
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          See All <ChevronRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );

  const AlbumRow = ({ albums, loading, wide }: { albums?: any[]; loading: boolean; wide?: boolean }) => (
    <div className="hide-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-2">
      {albums?.length ? (
        albums.map(album => (
          <AlbumCard key={album.id} album={album} className={wide ? 'w-40 md:w-48' : undefined} />
        ))
      ) : loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={`flex shrink-0 flex-col gap-2.5 ${wide ? 'w-40 md:w-48' : 'w-36 md:w-44'}`}>
            <Skeleton className="aspect-square w-full rounded-xl" />
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-2.5 w-1/2" />
          </div>
        ))
      ) : (
        <p className="px-1 text-sm text-muted-foreground">No albums found.</p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-36 animate-in fade-in duration-300">
      <div className="mx-auto max-w-5xl">
        <header className="pt-safe px-4 pb-6 pt-4">
          <div className="mb-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open account menu"
              className="rounded-full ring-offset-background transition-opacity hover:opacity-90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar className="h-10 w-10 border border-border">
                {profileAvatar && <AvatarImage src={profileAvatar} alt={formatName(username)} className="object-cover" />}
                <AvatarFallback className="bg-primary/15 font-display text-base font-bold text-primary">
                  {formatName(username).charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-accent active:scale-95"
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark'
                ? <Sun size={18} aria-hidden="true" />
                : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>

          {feature ? (
            <Link
              href={`/album/${feature.id}`}
              className="group relative block overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/20 md:p-5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  background: `radial-gradient(95% 120% at 85% 20%, ${accent} 0%, transparent 72%)`,
                }}
              />
              <p className="relative mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Continue Listening
              </p>
              <div className="relative flex items-center gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted shadow-lg ring-1 ring-border md:h-24 md:w-24">
                  <CoverArt id={feature.id} alt={feature.name} size={300} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-display text-2xl font-medium leading-tight tracking-[-0.02em] text-foreground md:text-3xl">
                    {feature.name}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-muted-foreground md:text-sm">
                    {feature.artist}{feature.year ? ` · ${feature.year}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePlayFeature}
                  aria-label={`Play ${feature.name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform active:scale-95"
                >
                  <Play size={18} fill="currentColor" className="ml-0.5" aria-hidden="true" />
                </button>
              </div>
            </Link>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-4 md:p-5">
              <Skeleton className="mb-3 h-3 w-32" />
              <div className="flex items-center gap-4">
                <Skeleton className="h-20 w-20 shrink-0 rounded-xl md:h-24 md:w-24" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-3.5 w-1/3" />
                </div>
                <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
              </div>
            </div>
          )}
        </header>

        <main className="flex flex-col gap-8">
          <section>
            <SectionTitle seeAllHref="/recents">Recently Played</SectionTitle>
            <AlbumRow albums={recentAlbums} loading={loadingRecent} wide />
          </section>

          <section>
            <SectionTitle seeAllHref="/recently-added">Recently Added</SectionTitle>
            <AlbumRow albums={newAlbums} loading={loadingNew} />
          </section>

          {loadExtraSections && (playlists?.length || loadingPlaylists) && (
            <section>
              <SectionTitle seeAllHref="/library">Your Playlists</SectionTitle>
              <div className="hide-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-2">
                {playlists?.length
                  ? playlists.map((playlist: any) => (
                      <PlaylistCard key={playlist.id} playlist={playlist} />
                    ))
                  : Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex w-36 shrink-0 flex-col gap-2.5 md:w-44">
                        <Skeleton className="aspect-square w-full rounded-xl" />
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-2.5 w-1/2" />
                      </div>
                    ))}
              </div>
            </section>
          )}

          {loadExtraSections && loadingStarred && !starred?.song?.length && (
            <section>
              <SectionTitle>Starred Songs</SectionTitle>
              <div className="space-y-2 px-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            </section>
          )}

          {starred?.song && starred.song.length > 0 && (
            <section>
              <SectionTitle>Starred Songs</SectionTitle>
              <div className="flex flex-col gap-1 px-4">
                {starred.song.slice(0, 10).map((song: any) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    onPlay={() => playIndividualSong(song)}
                  />
                ))}
              </div>
            </section>
          )}

          {loadExtraSections && (
            <section>
              <SectionTitle>Most Played</SectionTitle>
              <AlbumRow albums={frequentAlbums} loading={loadingFrequent} />
            </section>
          )}

          {loadExtraSections && loadingRandom && !randomSongs?.length && (
            <section>
              <SectionTitle>Random Mix</SectionTitle>
              <div className="space-y-2 px-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            </section>
          )}

          {randomSongs && randomSongs.length > 0 && (
            <section>
              <SectionTitle>Random Mix</SectionTitle>
              <div className="flex flex-col gap-1 px-4">
                {randomSongs.map((song: any) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    onPlay={() => playIndividualSong(song)}
                  />
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
      <ProfileDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}
