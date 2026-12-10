import { Link } from 'wouter';
import { Album } from '../types';
import { CoverArt } from './CoverArt';
import { cn } from '@/lib/utils';

interface AlbumCardProps {
  album: Album;
  className?: string;
}

export function AlbumCard({ album, className }: AlbumCardProps) {
  return (
    <Link
      href={`/album/${album.id}`}
      className={cn('group block w-36 shrink-0 md:w-44', className)}
    >
      <div className="hover-elevate active-elevate-2 relative aspect-square w-full overflow-hidden rounded-[4px] bg-muted">
        <CoverArt id={album.id} alt={album.name} size={300} className="h-full w-full" />
      </div>
      <p className="mt-2 truncate text-sm font-medium leading-snug text-foreground">
        {album.name}
      </p>
      <p className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
        {album.artist}
      </p>
    </Link>
  );
}
