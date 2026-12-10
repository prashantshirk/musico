import { useState } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { usePlayerStore } from '../store/playerStore';
import { formatTime } from '../utils/time';
import { cn } from '../lib/utils';

interface ProgressBarProps {
  onSeek: (seconds: number) => void;
  compact?: boolean;
}

export function ProgressBar({ onSeek, compact = false }: ProgressBarProps) {
  const progress = usePlayerStore(state => state.progress);
  const duration = usePlayerStore(state => state.duration);
  const [dragSeconds, setDragSeconds] = useState<number | null>(null);
  const isDragging = dragSeconds !== null;

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const safeProgress = Number.isFinite(progress) && progress >= 0 ? progress : 0;
  const seekable = safeDuration > 0;
  const shown = seekable ? Math.min(dragSeconds ?? safeProgress, safeDuration) : safeProgress;
  const remaining = seekable ? Math.max(0, safeDuration - shown) : 0;

  const slider = (
    <SliderPrimitive.Root
      value={[seekable ? shown : 0]}
      max={seekable ? safeDuration : 1}
      step={1}
      disabled={!seekable}
      aria-label="Seek"
      aria-valuetext={`${formatTime(shown)} of ${formatTime(safeDuration)}`}
      onValueChange={([next]) => setDragSeconds(next)}
      onValueCommit={([next]) => {
        setDragSeconds(null);
        if (seekable) onSeek(next);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="group relative flex h-11 w-full touch-none select-none items-center data-[disabled]:opacity-50"
    >
      <SliderPrimitive.Track
        className={cn(
          'relative w-full grow overflow-hidden bg-foreground/15 transition-[height] duration-150',
          isDragging ? 'h-[6px]' : 'h-1 group-hover:h-[6px]',
        )}
      >
        <SliderPrimitive.Range className="absolute h-full bg-signal" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className={cn(
          'block h-4 w-[6px] bg-foreground transition-opacity duration-150 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        )}
      />
    </SliderPrimitive.Root>
  );

  const elapsed = (
    <span className={cn('font-mono text-xs tabular-nums', isDragging ? 'text-foreground' : 'text-muted-foreground')}>
      {formatTime(shown)}
    </span>
  );
  const left = <span className="font-mono text-xs tabular-nums text-muted-foreground">-{formatTime(remaining)}</span>;

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <span className="w-10 text-right">{elapsed}</span>
        {slider}
        <span className="w-10">{left}</span>
      </div>
    );
  }

  return (
    <div>
      {slider}
      <div className="flex items-baseline justify-between">
        {elapsed}
        {left}
      </div>
    </div>
  );
}
