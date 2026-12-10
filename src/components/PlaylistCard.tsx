import { Link } from 'wouter';
import { ListMusic } from 'lucide-react';
import { Playlist } from '../types';
import { CoverArt } from './CoverArt';
import { cn } from '../lib/utils';

interface PlaylistCardProps {
  playlist: Playlist;
  className?: string;
}

export function PlaylistCard({ playlist, className }: PlaylistCardProps) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className={cn('group block w-36 shrink-0 md:w-44', className)}
    >
      <div className="hover-elevate active-elevate-2 relative aspect-square w-full overflow-hidden rounded-[4px] bg-muted">
        {playlist.coverArt ? (
          <CoverArt id={playlist.id} alt={playlist.name} size={300} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center border border-rule">
            <ListMusic size={30} className="text-muted-foreground" aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium leading-snug text-foreground">
        {playlist.name}
      </p>
      <p className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
        {playlist.songCount} {playlist.songCount === 1 ? 'track' : 'tracks'}
      </p>
    </Link>
  );
}
