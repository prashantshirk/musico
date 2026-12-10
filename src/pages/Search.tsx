import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { search } from '../api/search';
import { getArtists } from '../api/browsing';
import { Search as SearchIcon } from 'lucide-react';
import { SongRow } from '../components/SongRow';
import { AlbumCard } from '../components/AlbumCard';
import { ArtistCard } from '../components/ArtistCard';
import { BoardColumns, EmptyState, SectionHeading } from '../components/board';
import { usePlayer } from '../hooks/usePlayer';
import { Skeleton } from '../components/ui/skeleton';

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const gridClass = 'grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-6';
const railClass = 'hide-scrollbar flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible xl:grid-cols-6';

export default function Search() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 280);
  const { playIndividualSong } = usePlayer();

  const { data: results, isLoading } = useQuery({
    queryKey: ['search', debouncedQuery],
    queryFn: () => search(debouncedQuery),
    enabled: debouncedQuery.length > 1,
  });

  const { data: artistGroups, isLoading: loadingArtists } = useQuery({
    queryKey: ['artists'],
    queryFn: getArtists,
    enabled: debouncedQuery.length <= 1,
  });

  const browseArtists = useMemo(() => {
    if (!artistGroups) return [];
    const flat: any[] = [];
    for (const group of artistGroups) {
      if (Array.isArray(group.artist)) {
        flat.push(...group.artist);
      }
      if (flat.length >= 24) break;
    }
    return flat.slice(0, 24);
  }, [artistGroups]);

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-3 lg:px-8">
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={18}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search your library"
              placeholder="Songs, artists, albums"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-12 w-full rounded-[4px] border border-rule bg-input pl-11 pr-4 text-[15px] text-foreground placeholder:font-mono placeholder:text-[13px] placeholder:uppercase placeholder:tracking-[0.12em] placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-8">
        {isLoading && query.length > 1 && (
          <div className="flex flex-col gap-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-[4px]" />
            ))}
          </div>
        )}

        {!isLoading && results && debouncedQuery.length > 1 && (
          <div className="flex flex-col gap-10">
            {results.songs.length > 0 && (
              <section>
                <SectionHeading title="Songs" meta={results.songs.length} className="mb-2" />
                <BoardColumns showIndex={false} className="hidden md:flex" />
                <div className="flex flex-col">
                  {results.songs.map((song: any) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      showCover
                      showAlbum
                      onPlay={() => playIndividualSong(song)}
                    />
                  ))}
                </div>
              </section>
            )}

            {results.albums.length > 0 && (
              <section>
                <SectionHeading title="Albums" meta={results.albums.length} className="mb-4" />
                <div className={railClass}>
                  {results.albums.map((album: any) => (
                    <AlbumCard key={album.id} album={album} className="md:w-full" />
                  ))}
                </div>
              </section>
            )}

            {results.artists.length > 0 && (
              <section>
                <SectionHeading title="Artists" meta={results.artists.length} className="mb-4" />
                <div className={railClass}>
                  {results.artists.map((artist: any) => (
                    <ArtistCard key={artist.id} artist={artist} className="md:w-full" />
                  ))}
                </div>
              </section>
            )}

            {results.songs.length === 0 && results.artists.length === 0 && results.albums.length === 0 && (
              <EmptyState
                title="No matches"
                body={`Nothing in your library matches "${debouncedQuery}". Check the spelling or try a shorter search.`}
              />
            )}
          </div>
        )}

        {debouncedQuery.length <= 1 && (
          <section>
            <SectionHeading title="Browse artists" className="mb-4" />
            {loadingArtists ? (
              <div className={gridClass}>
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <Skeleton className="aspect-square w-full rounded-[4px]" />
                    <Skeleton className="h-3 w-3/4 rounded-[4px]" />
                  </div>
                ))}
              </div>
            ) : browseArtists.length > 0 ? (
              <div className={gridClass}>
                {browseArtists.map((artist: any) => (
                  <ArtistCard key={artist.id} artist={artist} className="w-full" />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Search your library"
                body="Type a song, artist or album name to find it."
              />
            )}
          </section>
        )}
      </main>
    </div>
  );
}
