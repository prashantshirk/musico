import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { useArtworkAccent, PLAYER_ART_SIZE } from '../hooks/useArtworkAccent';
import { CoverArt } from './CoverArt';
import { Button } from './ui/button';

export function MiniPlayer() {
  const [, setLocation] = useLocation();
  const { togglePlay, next, previous } = usePlayer();

  const currentSong = usePlayerStore(state => state.currentSong);
  const isPlaying = usePlayerStore(state => state.isPlaying);

  const artId = currentSong?.albumId || currentSong?.id;
  const accent = useArtworkAccent(artId);

  const traceRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  useEffect(() => {
    const apply = (progress: number, duration: number) => {
      const node = traceRef.current;
      if (!node) return;
      const ratio = duration > 0 ? Math.min(1, Math.max(0, progress / duration)) : 0;
      node.style.transform = `scaleX(${ratio})`;
    };
    const initial = usePlayerStore.getState();
    apply(initial.progress, initial.duration);
    return usePlayerStore.subscribe(state => apply(state.progress, state.duration));
  }, []);

  if (!currentSong) return null;

  const open = () => setLocation('/now-playing');

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Now playing: ${currentSong.title} by ${currentSong.artist}. Open player.`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        open();
      }}
      onTouchStart={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartYRef.current === null) return;
        const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
        const dy = endY - touchStartYRef.current;
        touchStartYRef.current = null;
        if (dy < -32) open();
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      className="fixed left-2.5 right-2.5 z-40 mx-auto flex h-16 max-w-xl cursor-pointer select-none items-center gap-2.5 overflow-hidden rounded-2xl border border-border bg-card/95 pl-2.5 pr-2 backdrop-blur-xl transition-colors active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{
        bottom: 'calc(4rem + env(safe-area-inset-bottom, 0px) + 0.5rem)',
        boxShadow: '0 12px 32px -10px rgba(0, 0, 0, 0.45)',
      }}
    >
      <CoverArt
        id={artId || ''}
        alt={currentSong.album || currentSong.title}
        size={PLAYER_ART_SIZE}
        className="h-11 w-11 shrink-0 rounded-xl bg-muted ring-1 ring-border"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium leading-tight text-foreground">
          {currentSong.title}
        </p>
        <p className="mt-0.5 truncate text-xs leading-tight text-muted-foreground">
          {currentSong.artist}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            previous();
          }}
          aria-label="Previous track"
          className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground"
        >
          <SkipBack size={18} fill="currentColor" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90"
        >
          {isPlaying
            ? <Pause size={18} fill="currentColor" aria-hidden="true" />
            : <Play size={18} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          aria-label="Next track"
          className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground"
        >
          <SkipForward size={18} fill="currentColor" aria-hidden="true" />
        </Button>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-foreground/10">
        <div
          ref={traceRef}
          className="h-full w-full origin-left"
          style={{ backgroundColor: accent, transform: 'scaleX(0)' }}
        />
      </div>
    </div>
  );
}
