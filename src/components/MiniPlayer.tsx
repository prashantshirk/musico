import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Pause, Play, SkipForward } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { CoverArt } from './CoverArt';
import { PLAYER_ART_SIZE } from '../hooks/useArtworkAccent';

export function MiniPlayer() {
  const [, setLocation] = useLocation();
  const { togglePlay, next } = usePlayer();

  const currentSong = usePlayerStore(state => state.currentSong);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const isLoading = usePlayerStore(state => state.isLoading);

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
  const artId = currentSong.albumId || currentSong.id;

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
      className="fixed inset-x-0 z-40 cursor-pointer select-none border-t border-rule bg-card lg:hidden"
      style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="absolute inset-x-0 top-0 h-[2px] bg-rule">
        <div ref={traceRef} className="h-full w-full origin-left bg-signal" style={{ transform: 'scaleX(0)' }} />
      </div>

      <div className="mx-auto flex h-16 max-w-xl items-center gap-3 pl-3 pr-1.5">
        <CoverArt
          id={artId}
          alt={currentSong.album || currentSong.title}
          size={PLAYER_ART_SIZE}
          className="h-11 w-11 shrink-0 rounded-[3px] bg-muted"
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium leading-tight text-foreground">{currentSong.title}</p>
          <p className="mt-0.5 truncate font-mono text-[11px] uppercase leading-tight tracking-[0.1em] text-muted-foreground">
            {isLoading ? 'Buffering' : currentSong.artist}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); togglePlay(); }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] bg-signal text-signal-foreground transition-opacity active:opacity-80"
        >
          {isPlaying
            ? <Pause size={20} fill="currentColor" aria-hidden="true" />
            : <Play size={20} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); next(); }}
          aria-label="Next track"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground transition-opacity active:opacity-60"
        >
          <SkipForward size={20} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
