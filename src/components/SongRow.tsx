import { useState } from 'react';
import { Song } from '../types';
import { CoverArt } from './CoverArt';
import { PlayingBars } from './board';
import { formatTime } from '../utils/time';
import { Star, MoreVertical } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useSongMenuStore } from '../store/songMenuStore';
import { star, unstar } from '../api/annotation';
import { cn } from '../lib/utils';

interface SongRowProps {
  song: Song;
  index?: number;
  onPlay?: () => void;
  showCover?: boolean;
  showAlbum?: boolean;
}

export function SongRow({ song, index, onPlay, showCover = true, showAlbum = false }: SongRowProps) {
  const isCurrent = usePlayerStore(state => state.currentSong?.id === song.id);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const openSongMenu = useSongMenuStore(state => state.openSongMenu);
  const [isStarred, setIsStarred] = useState(!!song.starred);

  const handleStar = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isStarred) {
      unstar(song.id, 'song');
      setIsStarred(false);
    } else {
      star(song.id, 'song');
      setIsStarred(true);
    }
  };

  return (
    <div
      className={cn(
        'hover-elevate active-elevate-2 group flex min-h-14 cursor-pointer select-none items-center gap-3 border-b border-rule/70 px-2 py-1.5',
        isCurrent && 'bg-signal/[0.07]',
      )}
      onClick={onPlay}
      role="button"
      tabIndex={0}
      aria-current={isCurrent ? 'true' : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay?.(); }
      }}
    >
      {index !== undefined && (
        <span className="flex w-6 shrink-0 justify-center font-mono text-sm tabular-nums text-muted-foreground sm:w-8">
          {isCurrent ? <PlayingBars active={isPlaying} /> : String(index + 1).padStart(2, '0')}
        </span>
      )}

      {showCover && (
        <CoverArt
          id={song.albumId || song.id}
          alt={song.album || ''}
          size={80}
          className="h-11 w-11 shrink-0 rounded-[3px] bg-muted"
        />
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug text-foreground">{song.title}</p>
        <p className="truncate text-[13px] leading-snug text-muted-foreground">{song.artist}</p>
      </div>

      {showAlbum && (
        <p className="hidden w-[30%] truncate text-[13px] text-muted-foreground md:block">{song.album}</p>
      )}

      <span className="w-11 shrink-0 text-right font-mono text-[13px] tabular-nums text-muted-foreground sm:w-[4.5rem]">
        {formatTime(song.duration)}
      </span>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={handleStar}
          aria-label={isStarred ? `Unstar ${song.title}` : `Star ${song.title}`}
          aria-pressed={isStarred}
          className={cn(
            'hidden h-11 w-11 items-center justify-center rounded-[4px] transition-colors sm:flex',
            isStarred ? 'text-foreground' : 'text-muted-foreground/70 hover:text-foreground',
          )}
        >
          <Star size={18} fill={isStarred ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); openSongMenu(song); }}
          aria-label={`More options for ${song.title}`}
          aria-haspopup="menu"
          className="flex h-11 w-11 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <MoreVertical size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
