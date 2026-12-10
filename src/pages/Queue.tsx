import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, GripVertical, Star, Trash2 } from 'lucide-react';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { CoverArt } from '../components/CoverArt';
import { Chip, EmptyState, PlayingBars } from '../components/board';
import { Song } from '../types';
import { star, unstar } from '../api/annotation';
import { formatTime } from '../utils/time';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import {
  Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle,
} from '../components/ui/drawer';

const NOTICE_MS = 2000;

function useMinuteClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function clockTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

function useArrivals(ids: string[]) {
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (known.current === null) {
      known.current = new Set(ids);
      return;
    }
    const arrived = ids.filter(id => !known.current!.has(id));
    ids.forEach(id => known.current!.add(id));
    if (arrived.length) setFresh(prev => new Set([...prev, ...arrived]));
  }, [ids]);

  const notice = (id: string) => setFresh(prev => {
    if (!prev.has(id)) return prev;
    const next = new Set(prev);
    next.delete(id);
    return next;
  });

  return { fresh, notice };
}

function useFlip(order: string[]) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const last = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nodes.current.forEach((node, id) => {
      const top = node.getBoundingClientRect().top;
      const before = last.current.get(id);
      last.current.set(id, top);
      if (reduce || before === undefined || Math.abs(before - top) < 1) return;
      node.animate(
        [{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }],
        { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
    });
  }, [order]);

  return (id: string) => (node: HTMLElement | null) => {
    if (node) nodes.current.set(id, node);
    else nodes.current.delete(id);
  };
}

export default function Queue() {
  const queue = usePlayerStore(state => state.queue);
  const queueIndex = usePlayerStore(state => state.queueIndex);
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const isAiRadioSession = usePlayerStore(state => state.isAiRadioSession);
  const removeFromQueue = usePlayerStore(state => state.removeFromQueue);
  const reorderQueue = usePlayerStore(state => state.reorderQueue);
  const clearQueue = usePlayerStore(state => state.clearQueue);

  const { skipTo } = usePlayer();
  const [selected, setSelected] = useState<{ song: Song; index: number } | null>(null);
  const now = useMinuteClock();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const current = queue[queueIndex];
  const upNext = queue.slice(queueIndex + 1);
  const upNextIds = useMemo(() => upNext.map(s => s.id), [upNext]);
  const { fresh, notice } = useArrivals(upNextIds);
  const flipRef = useFlip(upNextIds);

  const departures = useMemo(() => {
    const { progress, duration } = usePlayerStore.getState();
    let at = now + Math.max(0, (duration || current?.duration || 0) - progress) * 1000;
    return upNext.map(song => {
      const departs = at;
      at += (song.duration || 0) * 1000;
      return departs;
    });
  }, [upNext, current, now]);

  const totalSeconds = upNext.reduce((sum, s) => sum + (s.duration || 0), 0);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = queue.findIndex(s => s.id === active.id);
    const to = queue.findIndex(s => s.id === over.id);
    if (from === -1 || to === -1) return;
    reorderQueue(arrayMove(queue, from, to));
  };

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-2 py-2 lg:px-6">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Back"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground lg:hidden"
            >
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
            <h1 className="font-display text-[28px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
              Up next
            </h1>
          </div>
          <Button
            variant="ghost"
            onClick={clearQueue}
            disabled={queue.length === 0}
            className="board-label min-h-11 shrink-0 px-3 text-foreground"
          >
            Clear queue
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-3 pt-5 lg:px-6">
        {current && (
          <section aria-label="Now playing" className="flex items-center gap-4 border border-rule bg-card p-3">
            <CoverArt
              id={current.albumId || current.id}
              alt={current.album || current.title}
              size={160}
              className="h-16 w-16 shrink-0 rounded-[3px]"
            />
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center gap-2">
                <Chip tone="signal">Now playing</Chip>
                {isAiRadioSession && <Chip>AI Radio</Chip>}
              </div>
              <p className="truncate font-display text-2xl font-semibold leading-tight text-foreground">{current.title}</p>
              <p className="truncate text-[13px] text-muted-foreground">{current.artist}</p>
            </div>
            <PlayingBars active={isPlaying} className="mr-2 h-6" />
          </section>
        )}

        {upNext.length > 0 && (
          <section aria-label="Up next">
            <div className="mb-1 flex items-end justify-between gap-3">
              <span className="board-label">Departures</span>
              <span className="board-label tabular-nums">
                {upNext.length} songs · {formatTime(totalSeconds)}
              </span>
            </div>
            <div aria-hidden className="flex items-center gap-3 border-y border-rule px-1 py-2">
              <span className="w-8" />
              <span className="board-label w-14">Departs</span>
              <span className="board-label flex-1">Title</span>
              <span className="board-label hidden w-14 text-right sm:block">Time</span>
              <span className="w-11" />
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={upNextIds} strategy={verticalListSortingStrategy}>
                <ul>
                  {upNext.map((song, i) => {
                    const actualIndex = queueIndex + 1 + i;
                    return (
                      <SortableQueueRow
                        key={song.id}
                        flipRef={flipRef(song.id)}
                        song={song}
                        departs={clockTime(departures[i])}
                        fresh={fresh.has(song.id)}
                        onNoticed={() => notice(song.id)}
                        onRemove={() => removeFromQueue(actualIndex)}
                        onPlay={() => skipTo(actualIndex)}
                        onLongPress={() => setSelected({ song, index: actualIndex })}
                      />
                    );
                  })}
                </ul>
              </SortableContext>
            </DndContext>
          </section>
        )}

        {queue.length === 0 && (
          <EmptyState
            title="No departures"
            body="Play an album, a playlist or any song and the queue fills up here. With AI Radio on, similar songs keep arriving on their own."
          />
        )}
      </main>

      <Drawer
        open={!!selected}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
        shouldScaleBackground={false}
      >
        <DrawerContent className="border-rule bg-card">
          {selected && (
            <>
              <DrawerHeader className="pb-2 text-left">
                <DrawerTitle className="truncate font-display text-2xl font-semibold">
                  {selected.song.title}
                </DrawerTitle>
                <DrawerDescription className="truncate">{selected.song.artist}</DrawerDescription>
              </DrawerHeader>

              <div className="pb-safe-6 flex flex-col gap-1 px-4 pt-2">
                <Button
                  variant="ghost"
                  onClick={async () => {
                    const song = selected.song;
                    setSelected(null);
                    if (song.starred) await unstar(song.id, 'song');
                    else await star(song.id, 'song');
                  }}
                  className="min-h-14 justify-start gap-4 px-4 text-base font-medium [&_svg]:size-5"
                >
                  <Star fill={selected.song.starred ? 'currentColor' : 'none'} />
                  {selected.song.starred ? 'Remove star' : 'Star song'}
                </Button>

                <Button
                  variant="ghost"
                  onClick={() => {
                    removeFromQueue(selected.index);
                    setSelected(null);
                  }}
                  className="min-h-14 justify-start gap-4 px-4 text-base font-medium text-destructive [&_svg]:size-5"
                >
                  <Trash2 />
                  Remove from queue
                </Button>
              </div>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

interface SortableQueueRowProps {
  song: Song;
  departs: string;
  fresh: boolean;
  flipRef: (node: HTMLElement | null) => void;
  onNoticed: () => void;
  onRemove: () => void;
  onPlay: () => void;
  onLongPress: () => void;
}

const LONG_PRESS_MS = 500;

function SortableQueueRow({ song, departs, fresh, flipRef, onNoticed, onRemove, onPlay, onLongPress }: SortableQueueRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: song.id });

  const rowRef = useRef<HTMLLIElement | null>(null);
  const touchStart = useRef({ x: 0, y: 0 });
  const touchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressFired = useRef(false);

  useEffect(() => {
    const node = rowRef.current;
    if (!fresh || !node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting && document.visibilityState === 'visible') timer = setTimeout(onNoticed, NOTICE_MS);
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [fresh, onNoticed]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    longPressFired.current = false;
    touchTimeout.current = setTimeout(() => {
      longPressFired.current = true;
      onLongPress();
      if (typeof window.navigator?.vibrate === 'function') window.navigator.vibrate(50);
    }, LONG_PRESS_MS);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const dx = Math.abs(e.touches[0].clientX - touchStart.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStart.current.y);
    if (dx > 10 || dy > 10) clearTimeout(touchTimeout.current);
  };

  const handleTouchEnd = () => clearTimeout(touchTimeout.current);

  useEffect(() => () => clearTimeout(touchTimeout.current), []);

  return (
    <li
      ref={(node) => {
        setNodeRef(node);
        flipRef(node);
        rowRef.current = node;
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative flex min-h-14 items-center gap-3 border-b border-rule/70 bg-background px-1',
        fresh && 'row-arrived bg-signal/[0.08]',
        isDragging ? 'z-10 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.5)]' : 'z-0',
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${song.title}`}
        className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-[4px] text-muted-foreground active:cursor-grabbing hover:text-foreground"
      >
        <GripVertical size={16} aria-hidden="true" />
      </button>

      <div
        role="button"
        tabIndex={0}
        onClick={onPlay}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay(); }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClickCapture={(e) => {
          if (!longPressFired.current) return;
          longPressFired.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        aria-label={`Play ${song.title} by ${song.artist}, departs ${departs}`}
        className="flex min-w-0 flex-1 cursor-pointer select-none items-center gap-3 py-1.5"
      >
        <span className="w-14 shrink-0 font-mono text-[13px] tabular-nums text-foreground">{departs}</span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="truncate text-[15px] font-medium text-foreground">{song.title}</span>
            {fresh && <Chip tone="signal">New</Chip>}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">{song.artist}</p>
        </div>
        <span className="hidden w-14 shrink-0 text-right font-mono text-[13px] tabular-nums text-muted-foreground sm:block">
          {formatTime(song.duration)}
        </span>
      </div>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        aria-label={`Remove ${song.title} from queue`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:text-destructive"
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </li>
  );
}
