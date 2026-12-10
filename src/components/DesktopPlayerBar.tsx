import { Link, useLocation } from 'wouter';
import {
  Pause, Play, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, ListOrdered, Maximize2,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { CoverArt } from './CoverArt';
import { ProgressBar } from './ProgressBar';
import { VolumeSlider } from './VolumeSlider';
import { Chip } from './board';
import { cn } from '../lib/utils';

function IconToggle({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        'relative flex h-10 w-10 items-center justify-center rounded-[4px] transition-colors',
        pressed ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
      {pressed && <span aria-hidden className="absolute bottom-1 h-1 w-1 bg-signal" />}
    </button>
  );
}

export function DesktopPlayerBar() {
  const [location, setLocation] = useLocation();
  const currentSong = usePlayerStore(state => state.currentSong);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const isLoading = usePlayerStore(state => state.isLoading);
  const volume = usePlayerStore(state => state.volume);
  const isMuted = usePlayerStore(state => state.isMuted);
  const shuffle = usePlayerStore(state => state.shuffle);
  const repeat = usePlayerStore(state => state.repeat);
  const isAiRadioSession = usePlayerStore(state => state.isAiRadioSession);
  const toggleShuffle = usePlayerStore(state => state.toggleShuffle);
  const cycleRepeat = usePlayerStore(state => state.cycleRepeat);
  const { togglePlay, next, previous, seek, setVolume } = usePlayer();

  return (
    <footer
      aria-label="Player"
      className="fixed inset-x-0 bottom-0 z-50 hidden h-[5.5rem] grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-6 border-t border-rule bg-card px-5 lg:grid"
    >
      <div className="flex min-w-0 items-center gap-3">
        {currentSong ? (
          <>
            <button
              type="button"
              onClick={() => setLocation('/now-playing')}
              aria-label="Open full player"
              className="shrink-0"
            >
              <CoverArt
                id={currentSong.albumId || currentSong.id}
                alt={currentSong.album || currentSong.title}
                size={120}
                className="h-14 w-14 rounded-[3px] bg-muted"
              />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium leading-tight text-foreground">{currentSong.title}</p>
              <Link
                href={currentSong.artistId ? `/artist/${currentSong.artistId}` : '#'}
                className="mt-0.5 block truncate text-[13px] text-muted-foreground hover:text-foreground hover:underline"
              >
                {currentSong.artist}
              </Link>
              <div className="mt-1.5 flex gap-1.5">
                <Chip tone={isPlaying && !isLoading ? 'signal' : 'outline'}>{isLoading ? 'Buffering' : isPlaying ? 'Now playing' : 'Paused'}</Chip>
                {isAiRadioSession && <Chip>AI Radio</Chip>}
              </div>
            </div>
          </>
        ) : (
          <p className="board-label">Nothing playing</p>
        )}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-center justify-center gap-2">
          <IconToggle label="Shuffle" pressed={shuffle} onClick={toggleShuffle}>
            <Shuffle size={18} aria-hidden="true" />
          </IconToggle>
          <button
            type="button"
            onClick={previous}
            disabled={!currentSong}
            aria-label="Previous track"
            className="flex h-10 w-10 items-center justify-center rounded-[4px] text-foreground transition-opacity hover:opacity-70 disabled:opacity-40"
          >
            <SkipBack size={20} fill="currentColor" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!currentSong}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-signal text-signal-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {isPlaying
              ? <Pause size={20} fill="currentColor" aria-hidden="true" />
              : <Play size={20} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!currentSong}
            aria-label="Next track"
            className="flex h-10 w-10 items-center justify-center rounded-[4px] text-foreground transition-opacity hover:opacity-70 disabled:opacity-40"
          >
            <SkipForward size={20} fill="currentColor" aria-hidden="true" />
          </button>
          <IconToggle label={`Repeat: ${repeat}`} pressed={repeat !== 'none'} onClick={cycleRepeat}>
            {repeat === 'one' ? <Repeat1 size={18} aria-hidden="true" /> : <Repeat size={18} aria-hidden="true" />}
          </IconToggle>
        </div>
        <div className="-mt-1">
          <ProgressBar onSeek={seek} compact />
        </div>
      </div>

      <div className="flex items-center justify-end gap-1">
        <IconToggle label="Queue" pressed={location === '/queue'} onClick={() => setLocation(location === '/queue' ? '/home' : '/queue')}>
          <ListOrdered size={18} aria-hidden="true" />
        </IconToggle>
        <IconToggle label="Full player" onClick={() => setLocation('/now-playing')}>
          <Maximize2 size={17} aria-hidden="true" />
        </IconToggle>
        <VolumeSlider volume={isMuted ? 0 : volume} onVolumeChange={setVolume} />
      </div>
    </footer>
  );
}
