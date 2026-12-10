import { Link } from 'wouter';
import { Artist } from '../types';
import { CoverArt } from './CoverArt';
import { cn } from '@/lib/utils';

interface ArtistCardProps {
  artist: Artist;
  className?: string;
}

export function ArtistCard({ artist, className }: ArtistCardProps) {
  return (
    <Link
      href={`/artist/${artist.id}`}
      className={cn('group block w-28 shrink-0 md:w-32', className)}
    >
      <div className="hover-elevate active-elevate-2 relative aspect-square w-full overflow-hidden rounded-[4px] bg-muted">
        {artist.coverArt || artist.id ? (
          <CoverArt id={artist.id} alt={artist.name} size={300} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary font-display text-3xl font-semibold uppercase text-secondary-foreground">
            {artist.name.charAt(0)}
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium leading-snug text-foreground">
        {artist.name}
      </p>
      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
        Artist
      </p>
    </Link>
  );
}
