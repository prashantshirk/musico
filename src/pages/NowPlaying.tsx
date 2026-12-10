import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { usePlayerStore } from '../store/playerStore';
import { useSongMenuStore } from '../store/songMenuStore';
import { usePlayer } from '../hooks/usePlayer';
import { useArtworkAccent } from '../hooks/useArtworkAccent';
import { withAlpha } from '../utils/color';
import { formatTime } from '../utils/time';
import { CoverArt } from '../components/CoverArt';
import { ProgressBar } from '../components/ProgressBar';
import { VolumeSlider } from '../components/VolumeSlider';
import { LyricsPanel } from '../components/LyricsPanel';
import { SongInfoModal } from '../components/SongInfoModal';
import { Chip, Segments } from '../components/board';
import {
  ChevronDown, Info, Play, Pause, SkipBack, SkipForward,
  Repeat, Repeat1, Shuffle, Star, ListOrdered, MessageSquare, MoreHorizontal,
} from 'lucide-react';
import { star, unstar } from '../api/annotation';
import { cn } from '../lib/utils';

const DEAD_ZONE = 12;
const NON_SWIPE = 'button, a, input, [role="slider"], [data-no-swipe]';
const ART_SIZE = 500;

function ToolButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        'relative flex h-11 w-11 items-center justify-center rounded-[4px] transition-colors',
        pressed ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
      {pressed && <span aria-hidden className="absolute bottom-1.5 h-1 w-1 bg-signal" />}
    </button>
  );
}

export default function NowPlaying() {
  const [, setLocation] = useLocation();

  const currentSong = usePlayerStore(state => state.currentSong);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const isLoading = usePlayerStore(state => state.isLoading);
  const volume = usePlayerStore(state => state.volume);
  const isMuted = usePlayerStore(state => state.isMuted);
  const repeat = usePlayerStore(state => state.repeat);
  const shuffle = usePlayerStore(state => state.shuffle);
  const queue = usePlayerStore(state => state.queue);
  const queueIndex = usePlayerStore(state => state.queueIndex);
  const isAiRadioSession = usePlayerStore(state => state.isAiRadioSession);
  const cycleRepeat = usePlayerStore(state => state.cycleRepeat);
  const toggleShuffle = usePlayerStore(state => state.toggleShuffle);
  const openSongMenu = useSongMenuStore(state => state.openSongMenu);

  const { togglePlay, next, previous, seek, setVolume, skipTo } = usePlayer();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [isStarred, setIsStarred] = useState(false);

  const artId = currentSong?.albumId || currentSong?.id;
  const accent = useArtworkAccent(artId);

  const sheetRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const axisRef = useRef<'none' | 'x' | 'y'>('none');

  useEffect(() => {
    if (currentSong) setIsStarred(!!currentSong.starred);
    else setLocation('/home');
  }, [currentSong, setLocation]);

  const close = () => {
    if (window.history.length > 1) window.history.back();
    else setLocation('/home');
  };

  const dragTo = (dy: number) => {
    const node = sheetRef.current;
    if (!node) return;
    node.style.transition = '';
    node.style.transform = dy > 0 ? `translate3d(0, ${dy * 0.55}px, 0)` : '';
    node.style.opacity = dy > 0 ? String(Math.max(0.55, 1 - dy / 700)) : '1';
  };

  const settle = () => {
    const node = sheetRef.current;
    if (!node) return;
    node.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease';
    node.style.transform = '';
    node.style.opacity = '1';
  };

  const onTouchStart = (e: React.TouchEvent) => {
    axisRef.current = 'none';
    if (e.touches.length !== 1 || (e.target as HTMLElement | null)?.closest(NON_SWIPE)) {
      startRef.current = null;
      return;
    }
    const touch = e.touches[0];
    startRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const start = startRef.current;
    if (!start || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;
    if (axisRef.current === 'none') {
      if (Math.abs(dx) < DEAD_ZONE && Math.abs(dy) < DEAD_ZONE) return;
      axisRef.current = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
    }
    if (axisRef.current === 'y') dragTo(dy);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = startRef.current;
    const axis = axisRef.current;
    startRef.current = null;
    axisRef.current = 'none';
    settle();
    const touch = e.changedTouches[0];
    if (!start || axis === 'none' || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.t;
    if (axis === 'y') {
      if (dy > 120 || (dy > 56 && elapsed < 240)) close();
    } else if (Math.abs(dx) > 84 || (Math.abs(dx) > 44 && elapsed < 240)) {
      if (dx > 0) previous();
      else next();
    }
  };

  const onTouchCancel = () => {
    startRef.current = null;
    axisRef.current = 'none';
    settle();
  };

  if (!currentSong) return null;

  const handleStar = () => {
    if (isStarred) unstar(currentSong.id, 'song');
    else star(currentSong.id, 'song');
    setIsStarred(!isStarred);
  };

  const segments: { label: string; value: string }[] = [];
  if (currentSong.year) segments.push({ label: 'Year', value: String(currentSong.year) });
  if (currentSong.track) segments.push({ label: 'Track', value: String(currentSong.track).padStart(2, '0') });
  if (currentSong.suffix) segments.push({ label: 'Format', value: currentSong.suffix });
  if (currentSong.bitRate) segments.push({ label: 'Kbps', value: String(currentSong.bitRate) });

  const upNext = queue.slice(queueIndex + 1, queueIndex + 7);

  return (
    <div
      ref={sheetRef}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
      className="fixed inset-0 z-[60] flex h-[100svh] flex-col overflow-y-auto overflow-x-hidden bg-background animate-in slide-in-from-bottom-full duration-300"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[55vh]"
        style={{ background: `linear-gradient(180deg, ${withAlpha(accent, 0.22)} 0%, transparent 100%)` }}
      />

      <div className="pt-safe relative shrink-0" />
      <header className="relative mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between px-2 py-1 lg:px-6 lg:py-4">
        <button
          type="button"
          onClick={close}
          aria-label="Close player"
          className="flex h-11 w-11 items-center justify-center rounded-[4px] text-foreground"
        >
          <ChevronDown size={26} aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2">
          <span className="board-label text-foreground">
            {isAiRadioSession ? 'AI Radio' : 'Now playing'}
          </span>
          {queue.length > 1 && (
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {String(queueIndex + 1).padStart(2, '0')}/{String(queue.length).padStart(2, '0')}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          aria-label="Track details"
          className="flex h-11 w-11 items-center justify-center rounded-[4px] text-muted-foreground hover:text-foreground"
        >
          <Info size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="relative mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start lg:px-6">
        <article
          aria-label="Current track"
          className="mx-auto w-full max-w-md overflow-hidden rounded-lg border border-rule bg-card lg:max-w-none"
        >
          <div className="p-4 pb-0 lg:p-6 lg:pb-0">
            <div className="flex items-center justify-between pb-3">
              <Chip tone={isPlaying && !isLoading ? 'signal' : 'outline'}>
                {isLoading ? 'Buffering' : isPlaying ? 'Playing' : 'Paused'}
              </Chip>
              <Link
                href={currentSong.albumId ? `/album/${currentSong.albumId}` : '#'}
                onClick={() => setTimeout(close, 0)}
                className="board-label max-w-[60%] truncate hover:text-foreground"
              >
                {currentSong.album}
              </Link>
            </div>

            <div className="mx-auto aspect-square w-full max-w-[min(100%,46vh)] lg:max-w-[min(100%,34vh)]">
              <CoverArt
                id={artId || ''}
                alt={currentSong.album || currentSong.title}
                size={ART_SIZE}
                className={cn(
                  'h-full w-full rounded-[4px] transition-transform duration-500 ease-out',
                  isPlaying ? 'scale-100' : 'scale-[0.97]',
                )}
              />
            </div>

            <div className="flex items-start justify-between gap-2 pt-4">
              <div className="min-w-0 flex-1">
                <h1 className="line-clamp-2 font-display text-[34px] font-semibold leading-[1.02] text-foreground lg:text-5xl">
                  {currentSong.title}
                </h1>
                <Link
                  href={currentSong.artistId ? `/artist/${currentSong.artistId}` : '#'}
                  onClick={() => setTimeout(close, 0)}
                  className="mt-1 block truncate text-[15px] text-muted-foreground hover:text-foreground"
                >
                  {currentSong.artist}
                </Link>
              </div>
              <div className="-mr-2 flex shrink-0 items-center">
                <ToolButton label={isStarred ? 'Remove from favourites' : 'Add to favourites'} pressed={isStarred} onClick={handleStar}>
                  <Star size={20} fill={isStarred ? 'currentColor' : 'none'} aria-hidden="true" />
                </ToolButton>
                <button
                  type="button"
                  onClick={() => openSongMenu(currentSong)}
                  aria-label={`More options for ${currentSong.title}`}
                  aria-haspopup="menu"
                  className="flex h-11 w-11 items-center justify-center rounded-[4px] text-muted-foreground hover:text-foreground"
                >
                  <MoreHorizontal size={20} aria-hidden="true" />
                </button>
              </div>
            </div>

            <Segments items={segments} className="mt-4" />
          </div>

          <div aria-hidden className="relative my-4 h-4">
            <span className="absolute -left-2 top-0 h-4 w-4 rounded-full border border-rule bg-background" />
            <span className="absolute -right-2 top-0 h-4 w-4 rounded-full border border-rule bg-background" />
            <span className="absolute inset-x-4 top-1/2 border-t border-dashed border-rule" />
          </div>

          <div className="px-4 pb-4 lg:px-6 lg:pb-6">
            <div data-no-swipe>
              <ProgressBar onSeek={seek} />
            </div>

            <div className="mt-2 flex items-center justify-between">
              <ToolButton label="Shuffle" pressed={shuffle} onClick={toggleShuffle}>
                <Shuffle size={20} aria-hidden="true" />
              </ToolButton>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={previous}
                  aria-label="Previous track"
                  className="flex h-12 w-12 items-center justify-center rounded-[4px] text-foreground transition-opacity active:opacity-50"
                >
                  <SkipBack size={24} fill="currentColor" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-16 w-16 items-center justify-center rounded-[6px] bg-signal text-signal-foreground transition-opacity active:opacity-80"
                >
                  {isPlaying
                    ? <Pause size={28} fill="currentColor" aria-hidden="true" />
                    : <Play size={28} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next track"
                  className="flex h-12 w-12 items-center justify-center rounded-[4px] text-foreground transition-opacity active:opacity-50"
                >
                  <SkipForward size={24} fill="currentColor" aria-hidden="true" />
                </button>
              </div>
              <ToolButton label={`Repeat: ${repeat}`} pressed={repeat !== 'none'} onClick={cycleRepeat}>
                {repeat === 'one' ? <Repeat1 size={20} aria-hidden="true" /> : <Repeat size={20} aria-hidden="true" />}
              </ToolButton>
            </div>

            <div className="pb-safe mt-3 flex items-center justify-between border-t border-rule pt-2">
              <div data-no-swipe>
                <VolumeSlider volume={isMuted ? 0 : volume} onVolumeChange={setVolume} />
              </div>
              <div className="flex items-center">
                <ToolButton label="Lyrics" onClick={() => setShowLyrics(true)}>
                  <MessageSquare size={20} aria-hidden="true" />
                </ToolButton>
                <ToolButton label="Queue" onClick={() => setLocation('/queue')}>
                  <ListOrdered size={20} aria-hidden="true" />
                </ToolButton>
              </div>
            </div>
          </div>
        </article>

        <section aria-label="Up next" className="hidden lg:block">
          <div className="flex items-end justify-between border-b border-rule pb-2">
            <h2 className="font-display text-2xl font-semibold uppercase leading-none tracking-[0.02em] text-foreground">Next departures</h2>
            <Link href="/queue" className="board-label text-foreground hover:underline">Full queue</Link>
          </div>
          {upNext.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              {isAiRadioSession ? 'AI Radio is finding the next songs.' : 'Nothing else is queued.'}
            </p>
          ) : (
            <ul>
              {upNext.map((song, i) => (
                <li key={song.id}>
                  <button
                    type="button"
                    onClick={() => skipTo(queueIndex + 1 + i)}
                    className="hover-elevate flex min-h-14 w-full items-center gap-3 border-b border-rule/70 px-1 text-left"
                  >
                    <span className="w-8 font-mono text-[13px] tabular-nums text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                    <CoverArt id={song.albumId || song.id} alt={song.album || ''} size={80} className="h-10 w-10 shrink-0 rounded-[3px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium text-foreground">{song.title}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">{song.artist}</span>
                    </span>
                    <span className="font-mono text-[13px] tabular-nums text-muted-foreground">{formatTime(song.duration)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <LyricsPanel open={showLyrics} onOpenChange={setShowLyrics} />
      <SongInfoModal open={showInfo} onOpenChange={setShowInfo} />
    </div>
  );
}
